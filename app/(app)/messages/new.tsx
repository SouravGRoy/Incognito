import React, { useState, useEffect } from "react";
import {
  View,
  Text,
  FlatList,
  TouchableOpacity,
  TextInput,
  ActivityIndicator,
} from "react-native";
import { useRouter } from "expo-router";
import { Search, X } from "lucide-react-native";
import { supabase } from "../../../src/lib/supabase";
import { useAuthStore } from "../../../src/store/authStore";
import { Avatar } from "../../../src/components/Avatar";
import { COLORS } from "../../../src/constants/theme";
import { GradientBackground } from "../../../src/components/GradientBackground";

type User = {
  id: string;
  name: string;
  username: string | null;
  profile_picture: string | null;
  anonymous_id: string;
};

export default function NewMessageScreen() {
  const router = useRouter();
  const { user, currentCommunity } = useAuthStore();
  const [searchQuery, setSearchQuery] = useState("");
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(false);
  const [creating, setCreating] = useState(false);

  useEffect(() => {
    if (searchQuery.trim()) {
      searchUsers();
    } else {
      setUsers([]);
    }
  }, [searchQuery]);

  const searchUsers = async () => {
    try {
      setLoading(true);

      // Search users in the same community
      const { data, error } = await supabase
        .from("community_members")
        .select(
          `
          user_id,
          users!inner (
            id,
            name,
            username,
            profile_picture,
            anonymous_id
          )
        `
        )
        .eq("community_id", currentCommunity?.id)
        .neq("user_id", user?.id)
        .or(`name.ilike.%${searchQuery}%,username.ilike.%${searchQuery}%`, {
          foreignTable: "users",
        });

      if (error) throw error;

      const processedUsers: User[] = (data || []).map((member: any) => ({
        id: member.users.id,
        name: member.users.name,
        username: member.users.username,
        profile_picture: member.users.profile_picture,
        anonymous_id: member.users.anonymous_id,
      }));

      setUsers(processedUsers);
    } catch (error) {
      console.error("Error searching users:", error);
    } finally {
      setLoading(false);
    }
  };

  const createConversation = async (otherUserId: string) => {
    try {
      setCreating(true);

      // Check if conversation already exists - fetch all conversations with these participants
      const { data: existingConversations, error: queryError } = await supabase
        .from("conversations")
        .select("id, community_id, participant_1_id, participant_2_id")
        .or(
          `and(participant_1_id.eq.${user?.id},participant_2_id.eq.${otherUserId}),and(participant_1_id.eq.${otherUserId},participant_2_id.eq.${user?.id})`
        );

      console.log(
        "Existing conversations query result:",
        existingConversations
      );
      console.log("Query error:", queryError);
      console.log("Current community ID:", currentCommunity?.id);

      // Filter by community_id in JavaScript
      const existing = existingConversations?.find(
        (conv) =>
          conv.community_id === currentCommunity?.id ||
          conv.community_id === null
      );

      console.log("Found existing conversation:", existing);

      if (existing) {
        // Navigate to existing conversation
        console.log("Navigating to existing conversation:", existing.id);
        router.replace(`/(app)/messages/${existing.id}`);
        return;
      }

      console.log("Creating new conversation");

      // Create new conversation
      const { data: newConv, error } = await supabase
        .from("conversations")
        .insert({
          community_id: currentCommunity?.id,
          type: "private",
          participant_1_id: user?.id,
          participant_2_id: otherUserId,
          is_accepted: false,
          last_message_at: new Date().toISOString(),
        })
        .select()
        .single();

      if (error) throw error;

      // Navigate to new conversation
      router.replace(`/(app)/messages/${newConv.id}`);
    } catch (error) {
      console.error("Error creating conversation:", error);
    } finally {
      setCreating(false);
    }
  };

  const renderUser = ({ item }: { item: User }) => (
    <TouchableOpacity
      onPress={() => createConversation(item.id)}
      disabled={creating}
      className="flex-row items-center px-4 py-3 border-b border-gray-100"
    >
      <Avatar
        uri={item.profile_picture || undefined}
        name={item.name}
        size={48}
      />
      <View className="flex-1 ml-3">
        <Text className="font-semibold text-gray-800 text-base">
          {item.name}
        </Text>
        {item.username && (
          <Text className="text-gray-500 text-sm">@{item.username}</Text>
        )}
      </View>
    </TouchableOpacity>
  );

  return (
    <GradientBackground>
      <View className="flex-1 bg-white">
        {/* Search Bar */}
        <View className="px-4 py-3 border-b border-gray-200">
          <View className="flex-row items-center bg-gray-100 rounded-full px-4 py-2">
            <Search size={20} color={COLORS.gray[500]} />
            <TextInput
              placeholder="Search users..."
              value={searchQuery}
              onChangeText={setSearchQuery}
              className="flex-1 ml-2 text-gray-800"
              placeholderTextColor={COLORS.gray[500]}
              autoFocus
            />
            {searchQuery.length > 0 && (
              <TouchableOpacity onPress={() => setSearchQuery("")}>
                <X size={20} color={COLORS.gray[500]} />
              </TouchableOpacity>
            )}
          </View>
        </View>

        {/* Results */}
        {loading ? (
          <View className="flex-1 items-center justify-center">
            <ActivityIndicator size="large" color={COLORS.purple[600]} />
          </View>
        ) : (
          <FlatList
            data={users}
            renderItem={renderUser}
            keyExtractor={(item) => item.id}
            ListEmptyComponent={
              searchQuery.trim() ? (
                <View className="flex-1 items-center justify-center py-20">
                  <Text className="text-gray-500 text-base">
                    No users found
                  </Text>
                </View>
              ) : (
                <View className="flex-1 items-center justify-center py-20">
                  <Search size={48} color={COLORS.gray[300]} />
                  <Text className="text-gray-500 text-base mt-4">
                    Search for someone to message
                  </Text>
                </View>
              )
            }
          />
        )}
      </View>
    </GradientBackground>
  );
}

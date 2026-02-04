import React, { useEffect, useState } from "react";
import {
  View,
  Text,
  FlatList,
  TouchableOpacity,
  TextInput,
  ActivityIndicator,
  RefreshControl,
} from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { X, Search } from "lucide-react-native";
import { supabase } from "@/lib/supabase";
import { useAuthStore } from "@/store/authStore";
import { Avatar } from "@/components/Avatar";
import { GradientBackground } from "@/components/GradientBackground";
import { SafeAreaView } from "react-native-safe-area-context";

type FollowingUser = {
  id: string;
  name: string;
  username: string | null;
  anonymous_id: string;
  profile_picture: string | null;
  is_following: boolean;
  follows_back: boolean;
};

export default function FollowingScreen() {
  const { id } = useLocalSearchParams();
  const router = useRouter();
  const { user } = useAuthStore();
  const [following, setFollowing] = useState<FollowingUser[]>([]);
  const [filteredFollowing, setFilteredFollowing] = useState<FollowingUser[]>(
    []
  );
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [followingIds, setFollowingIds] = useState<Set<string>>(new Set());

  useEffect(() => {
    fetchFollowing();
  }, [id]);

  useEffect(() => {
    filterFollowing();
  }, [searchQuery, following]);

  const fetchFollowing = async () => {
    try {
      // Fetch following with user details
      const { data: followingData, error } = await supabase
        .from("follows")
        .select(
          `
          following_id,
          users!follows_following_id_fkey (
            id,
            name,
            username,
            anonymous_id,
            profile_picture
          )
        `
        )
        .eq("follower_id", id);

      if (error) throw error;

      // Fetch current user's following list
      const { data: myFollowingData } = await supabase
        .from("follows")
        .select("following_id")
        .eq("follower_id", user?.id);

      const followingSet = new Set(
        myFollowingData?.map((f) => f.following_id) || []
      );
      setFollowingIds(followingSet);

      // Check which users follow back
      const followingUserIds = followingData?.map((f) => f.following_id) || [];
      const { data: followsBackData } = await supabase
        .from("follows")
        .select("follower_id")
        .eq("following_id", id)
        .in("follower_id", followingUserIds);

      const followsBackSet = new Set(
        followsBackData?.map((f) => f.follower_id) || []
      );

      const formattedFollowing: FollowingUser[] =
        followingData?.map((follow: any) => ({
          id: follow.users.id,
          name: follow.users.name,
          username: follow.users.username,
          anonymous_id: follow.users.anonymous_id,
          profile_picture: follow.users.profile_picture,
          is_following: followingSet.has(follow.users.id),
          follows_back: followsBackSet.has(follow.users.id),
        })) || [];

      setFollowing(formattedFollowing);
      setFilteredFollowing(formattedFollowing);
    } catch (error) {
      console.error("Error fetching following:", error);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const filterFollowing = () => {
    if (!searchQuery.trim()) {
      setFilteredFollowing(following);
      return;
    }

    const query = searchQuery.toLowerCase();
    const filtered = following.filter(
      (user) =>
        user.name.toLowerCase().includes(query) ||
        user.username?.toLowerCase().includes(query) ||
        user.anonymous_id.toLowerCase().includes(query)
    );
    setFilteredFollowing(filtered);
  };

  const handleFollow = async (userId: string) => {
    try {
      const isFollowing = followingIds.has(userId);

      if (isFollowing) {
        // Unfollow
        await supabase
          .from("follows")
          .delete()
          .eq("follower_id", user?.id)
          .eq("following_id", userId);

        setFollowingIds((prev) => {
          const newSet = new Set(prev);
          newSet.delete(userId);
          return newSet;
        });
      } else {
        // Follow
        await supabase.from("follows").insert({
          follower_id: user?.id,
          following_id: userId,
        });

        setFollowingIds((prev) => new Set(prev).add(userId));
      }

      // Update local state
      setFollowing((prev) =>
        prev.map((f) =>
          f.id === userId ? { ...f, is_following: !isFollowing } : f
        )
      );
    } catch (error) {
      console.error("Error toggling follow:", error);
    }
  };

  const onRefresh = () => {
    setRefreshing(true);
    fetchFollowing();
  };

  const renderUser = ({ item }: { item: FollowingUser }) => {
    const isCurrentUser = item.id === user?.id;
    const isFollowing = followingIds.has(item.id);

    return (
      <View className="px-6 py-3 flex-row items-center justify-between">
        <TouchableOpacity
          className="flex-row items-center flex-1"
          onPress={() => {
            if (!isCurrentUser) {
              router.push(`/(app)/(community)/user/${item.id}`);
            }
          }}
        >
          <Avatar
            uri={item.profile_picture || undefined}
            name={item.name}
            anonymousId={item.anonymous_id}
            size={48}
          />
          <View className="ml-3 flex-1">
            <Text className="text-base font-semibold text-white">
              {item.name}
            </Text>
            {item.username && (
              <Text className="text-sm text-white/70">@{item.username}</Text>
            )}
            {item.follows_back && !isCurrentUser && (
              <Text className="text-xs text-white/50">Follows you</Text>
            )}
          </View>
        </TouchableOpacity>

        {!isCurrentUser && (
          <TouchableOpacity
            onPress={() => handleFollow(item.id)}
            className={`px-4 py-2 rounded-full ${
              isFollowing
                ? "bg-white/20 border border-white/30"
                : "bg-purple-500"
            }`}
          >
            <Text
              className={`text-sm font-semibold ${
                isFollowing ? "text-white" : "text-white"
              }`}
            >
              {isFollowing ? "Following" : "Follow"}
            </Text>
          </TouchableOpacity>
        )}
      </View>
    );
  };

  return (
    <GradientBackground>
      <SafeAreaView className="flex-1">
        {/* Header */}
        <View className="px-6 py-4 flex-row items-center justify-between border-b border-white/10">
          <Text className="text-xl font-bold text-white">Following</Text>
          <TouchableOpacity onPress={() => router.back()}>
            <X size={24} color="white" />
          </TouchableOpacity>
        </View>

        {/* Search Bar */}
        <View className="px-6 py-3">
          <View className="flex-row items-center bg-white/10 rounded-2xl px-4 py-3 border border-white/20">
            <Search size={20} color="rgba(255,255,255,0.5)" />
            <TextInput
              value={searchQuery}
              onChangeText={setSearchQuery}
              placeholder="Search following..."
              placeholderTextColor="rgba(255,255,255,0.5)"
              className="flex-1 ml-2 text-white"
            />
          </View>
        </View>

        {/* Following List */}
        {loading ? (
          <View className="flex-1 items-center justify-center">
            <ActivityIndicator size="large" color="white" />
          </View>
        ) : (
          <FlatList
            data={filteredFollowing}
            keyExtractor={(item) => item.id}
            renderItem={renderUser}
            contentContainerStyle={{ paddingBottom: 20 }}
            refreshControl={
              <RefreshControl
                refreshing={refreshing}
                onRefresh={onRefresh}
                tintColor="white"
              />
            }
            ListEmptyComponent={
              <View className="items-center justify-center py-20">
                <Text className="text-white/50 text-base">
                  {searchQuery ? "No users found" : "Not following anyone yet"}
                </Text>
              </View>
            }
          />
        )}
      </SafeAreaView>
    </GradientBackground>
  );
}

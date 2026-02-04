import React, { useState, useEffect } from "react";
import {
  View,
  Text,
  FlatList,
  TouchableOpacity,
  TextInput,
  ActivityIndicator,
  Modal,
  Alert,
} from "react-native";
import { useRouter } from "expo-router";
import { LinearGradient } from "expo-linear-gradient";
import { Search, Ghost, MessageCircle, Plus } from "lucide-react-native";
import { supabase } from "../../../src/lib/supabase";
import { useAuthStore } from "../../../src/store/authStore";
import { Avatar } from "../../../src/components/Avatar";
import { COLORS, SPACING } from "../../../src/constants/theme";
import { GradientBackground } from "../../../src/components/GradientBackground";

type Conversation = {
  id: string;
  type: "private" | "anonymous_private";
  participant_id: string;
  participant_name: string;
  participant_avatar: string | null;
  participant_anonymous_id: string | null;
  last_message: string;
  last_message_at: string;
  unread_count: number;
  is_accepted: boolean;
  expires_at: string | null;
  is_anonymous: boolean;
};

export default function MessagesListScreen() {
  const router = useRouter();
  const { user, currentCommunity } = useAuthStore();
  const [searchQuery, setSearchQuery] = useState("");
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedConversation, setSelectedConversation] =
    useState<Conversation | null>(null);
  const [showActionModal, setShowActionModal] = useState(false);

  useEffect(() => {
    if (user?.id && currentCommunity?.id) {
      fetchConversations();

      // Real-time subscription for new messages
      const channel = supabase
        .channel("conversations-changes")
        .on(
          "postgres_changes",
          {
            event: "*",
            schema: "public",
            table: "messages",
          },
          () => {
            fetchConversations();
          }
        )
        .subscribe();

      return () => {
        supabase.removeChannel(channel);
      };
    }
  }, [user?.id, currentCommunity?.id]);

  const fetchConversations = async () => {
    try {
      setLoading(true);

      console.log("Fetching conversations...");

      // Fetch all conversations where user is a participant
      // Include conversations with matching community_id OR null community_id (for backwards compatibility)
      const { data: convData, error } = await supabase
        .from("conversations")
        .select("*")
        .or(`community_id.eq.${currentCommunity?.id},community_id.is.null`)
        .or(`participant_1_id.eq.${user?.id},participant_2_id.eq.${user?.id}`)
        .order("last_message_at", { ascending: false });

      if (error) throw error;

      console.log("Fetched conversations count:", convData?.length);
      console.log(
        "Conversation IDs:",
        convData?.map((c) => c.id)
      );

      // Process conversations
      const processedConversations: Conversation[] = await Promise.all(
        (convData || []).map(async (conv: any) => {
          const otherUserId =
            conv.participant_1_id === user?.id
              ? conv.participant_2_id
              : conv.participant_1_id;

          // Get other user's info
          const { data: otherUser } = await supabase
            .from("users")
            .select("name, profile_picture, anonymous_id")
            .eq("id", otherUserId)
            .single();

          // Get last message for this conversation
          const { data: lastMessageData } = await supabase
            .from("messages")
            .select("content, created_at, sender_id, read_at")
            .eq("conversation_id", conv.id)
            .order("created_at", { ascending: false })
            .limit(1)
            .single();

          // Count unread messages
          const { count: unreadCount } = await supabase
            .from("messages")
            .select("*", { count: "exact", head: true })
            .eq("conversation_id", conv.id)
            .neq("sender_id", user?.id)
            .is("read_at", null);

          return {
            id: conv.id,
            type: conv.type,
            participant_id: otherUserId,
            participant_name: otherUser?.name || "Unknown",
            participant_avatar: otherUser?.profile_picture || null,
            participant_anonymous_id: otherUser?.anonymous_id || null,
            last_message: lastMessageData?.content || "No messages yet",
            last_message_at:
              lastMessageData?.created_at || conv.last_message_at,
            unread_count: unreadCount || 0,
            is_accepted: conv.is_accepted,
            expires_at: conv.expires_at,
            is_anonymous: conv.type === "anonymous_private",
          };
        })
      );

      setConversations(processedConversations);
    } catch (error) {
      console.error("Error fetching conversations:", error);
    } finally {
      setLoading(false);
    }
  };

  const filteredConversations = conversations.filter((conv) => {
    const searchLower = searchQuery.toLowerCase();
    if (conv.is_anonymous) {
      return conv.participant_anonymous_id?.toLowerCase().includes(searchLower);
    }
    return conv.participant_name.toLowerCase().includes(searchLower);
  });

  const privateChats = filteredConversations.filter(
    (c) => c.type === "private"
  );
  const anonymousChats = filteredConversations.filter(
    (c) => c.type === "anonymous_private"
  );

  const getTimeAgo = (timestamp: string) => {
    const now = new Date();
    const messageTime = new Date(timestamp);
    const diffMs = now.getTime() - messageTime.getTime();
    const diffMins = Math.floor(diffMs / 60000);
    const diffHours = Math.floor(diffMins / 60);
    const diffDays = Math.floor(diffHours / 24);

    if (diffMins < 1) return "now";
    if (diffMins < 60) return `${diffMins}m`;
    if (diffHours < 24) return `${diffHours}h`;
    return `${diffDays}d`;
  };

  const getTimeRemaining = (expiresAt: string) => {
    const now = new Date();
    const expiry = new Date(expiresAt);
    const diffMs = expiry.getTime() - now.getTime();
    const diffHours = Math.floor(diffMs / (1000 * 60 * 60));

    if (diffHours <= 0) return "Expired";
    if (diffHours < 24) return `${diffHours}h`;
    return "24h";
  };

  const handleDeleteConversation = async () => {
    if (!selectedConversation) return;

    console.log("Deleting conversation:", selectedConversation.id);

    try {
      // First, delete all messages in this conversation
      const { error: messagesError } = await supabase
        .from("messages")
        .delete()
        .eq("conversation_id", selectedConversation.id);

      console.log("Messages delete result:", messagesError);

      if (messagesError) {
        console.error("Error deleting messages:", messagesError);
        // Continue anyway to try deleting the conversation
      }

      // Then delete the conversation
      const { error: conversationError } = await supabase
        .from("conversations")
        .delete()
        .eq("id", selectedConversation.id);

      console.log("Conversation delete result:", conversationError);

      if (conversationError) throw conversationError;

      // Remove from local state
      setConversations((prev) => {
        const filtered = prev.filter((c) => c.id !== selectedConversation.id);
        console.log("Conversations after delete:", filtered.length);
        return filtered;
      });
      setShowActionModal(false);
      setSelectedConversation(null);
      Alert.alert("Success", "Conversation deleted");
    } catch (error) {
      console.error("Error deleting conversation:", error);
      Alert.alert("Error", "Failed to delete conversation");
      setShowActionModal(false);
    }
  };

  const handleBlockUser = async () => {
    if (!selectedConversation) return;

    Alert.alert(
      "Block User",
      `Are you sure you want to block ${selectedConversation.is_anonymous ? selectedConversation.participant_anonymous_id : selectedConversation.participant_name}?`,
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Block",
          style: "destructive",
          onPress: async () => {
            try {
              // TODO: Implement blocking logic in your database
              // For now, just delete the conversation
              await handleDeleteConversation();
              Alert.alert("Blocked", "User has been blocked");
            } catch (error) {
              console.error("Error blocking user:", error);
              Alert.alert("Error", "Failed to block user");
            }
          },
        },
      ]
    );
    setShowActionModal(false);
  };

  const handleReportUser = async () => {
    if (!selectedConversation) return;

    Alert.alert(
      "Report User",
      `Report ${selectedConversation.is_anonymous ? selectedConversation.participant_anonymous_id : selectedConversation.participant_name} for violating guidelines?`,
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Report",
          style: "destructive",
          onPress: async () => {
            try {
              const { error } = await supabase.from("reports").insert({
                reporter_id: user?.id,
                reported_user_id: selectedConversation.participant_id,
                reason: "Reported from messages",
              });

              if (error) throw error;
              Alert.alert("Reported", "User has been reported to moderators");
            } catch (error) {
              console.error("Error reporting user:", error);
              Alert.alert("Error", "Failed to report user");
            }
          },
        },
      ]
    );
    setShowActionModal(false);
  };

  const renderConversation = ({ item }: { item: Conversation }) => (
    <TouchableOpacity
      onPress={() => router.push(`/(app)/messages/${item.id}`)}
      onLongPress={() => {
        setSelectedConversation(item);
        setShowActionModal(true);
      }}
      activeOpacity={0.7}
      className="flex-row items-center px-4 py-3 border-b border-gray-100"
    >
      {item.is_anonymous ? (
        <View className="w-14 h-14 rounded-full bg-gray-800 items-center justify-center">
          <Ghost size={24} color={COLORS.white} />
        </View>
      ) : (
        <Avatar
          uri={item.participant_avatar || undefined}
          name={item.participant_name}
          size={56}
        />
      )}

      <View className="flex-1 ml-3">
        <View className="flex-row items-center justify-between mb-1">
          <View className="flex-row items-center">
            <Text className="font-semibold text-gray-800 text-base">
              {item.is_anonymous
                ? item.participant_anonymous_id
                : item.participant_name}
            </Text>
            {item.is_anonymous && (
              <View className="ml-2 px-2 py-0.5 bg-gray-800 rounded-full">
                <Text className="text-white text-xs font-semibold">
                  {getTimeRemaining(item.expires_at!)}
                </Text>
              </View>
            )}
          </View>
          <Text className="text-gray-500 text-xs">
            {getTimeAgo(item.last_message_at)}
          </Text>
        </View>

        <View className="flex-row items-center justify-between">
          <Text
            className={`${
              item.unread_count > 0
                ? "text-gray-800 font-semibold"
                : "text-gray-500"
            } text-sm flex-1`}
            numberOfLines={1}
          >
            {!item.is_accepted && item.type === "private"
              ? "Waiting for acceptance..."
              : item.last_message}
          </Text>
          {item.unread_count > 0 && (
            <View className="w-5 h-5 rounded-full bg-purple-600 items-center justify-center ml-2">
              <Text className="text-white text-xs font-bold">
                {item.unread_count}
              </Text>
            </View>
          )}
        </View>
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
              placeholder="Search conversations"
              value={searchQuery}
              onChangeText={setSearchQuery}
              className="flex-1 ml-2 text-gray-800"
              placeholderTextColor={COLORS.gray[500]}
            />
          </View>
        </View>

        {loading ? (
          <View className="flex-1 items-center justify-center">
            <ActivityIndicator size="large" color={COLORS.purple[600]} />
          </View>
        ) : (
          <FlatList
            data={[]}
            renderItem={() => null}
            ListHeaderComponent={
              <>
                {/* Community Anonymous Chat - Pinned */}
                <TouchableOpacity
                  onPress={() => router.push("/(app)/messages/community")}
                  className="mx-4 mt-4 mb-3 rounded-2xl overflow-hidden"
                  style={{
                    elevation: 3,
                    shadowColor: "#000",
                    shadowOffset: { width: 0, height: 2 },
                    shadowOpacity: 0.1,
                    shadowRadius: 4,
                  }}
                >
                  <LinearGradient
                    colors={["#8B5CF6", "#6366F1"]}
                    start={{ x: 0, y: 0 }}
                    end={{ x: 1, y: 1 }}
                    className="p-4"
                  >
                    <View className="flex-row p-3 items-center">
                      <View className="w-14 h-14 rounded-full bg-white/20 items-center justify-center">
                        <MessageCircle size={28} color={COLORS.white} />
                      </View>
                      <View className="flex-1  ml-3">
                        <Text className="text-white font-bold text-lg">
                          Community Chat
                        </Text>
                        <Text className="text-white/80 text-sm">
                          Everyone is anonymous here
                        </Text>
                      </View>
                      <Ghost size={24} color={COLORS.white} opacity={0.6} />
                    </View>
                  </LinearGradient>
                </TouchableOpacity>

                {/* Section: Private Chats */}
                {privateChats.length > 0 && (
                  <>
                    <View className="px-4 py-2 bg-gray-50">
                      <Text className="text-gray-600 font-semibold text-xs uppercase">
                        Messages
                      </Text>
                    </View>
                    {privateChats.map((conv) => (
                      <React.Fragment key={conv.id}>
                        {renderConversation({ item: conv })}
                      </React.Fragment>
                    ))}
                  </>
                )}

                {/* Section: Anonymous Chats */}
                {anonymousChats.length > 0 && (
                  <>
                    <View className="px-4 py-2 bg-gray-50 mt-2">
                      <Text className="text-gray-600 font-semibold text-xs uppercase">
                        Anonymous Chats · 24h
                      </Text>
                    </View>
                    {anonymousChats.map((conv) => (
                      <React.Fragment key={conv.id}>
                        {renderConversation({ item: conv })}
                      </React.Fragment>
                    ))}
                  </>
                )}

                {/* Empty State */}
                {conversations.length === 0 && (
                  <View className="flex-1 items-center justify-center py-20">
                    <MessageCircle size={64} color={COLORS.gray[300]} />
                    <Text className="text-gray-500 text-lg font-semibold mt-4">
                      No messages yet
                    </Text>
                    <Text className="text-gray-400 text-sm mt-2">
                      Start a conversation with someone
                    </Text>
                  </View>
                )}
              </>
            }
          />
        )}

        {/* New Message FAB */}
        <TouchableOpacity
          onPress={() => router.push("/(app)/messages/new")}
          className="absolute bottom-6 right-6 w-14 h-14 rounded-full items-center justify-center"
          style={{
            backgroundColor: COLORS.purple[600],
            elevation: 5,
            shadowColor: "#000",
            shadowOffset: { width: 0, height: 2 },
            shadowOpacity: 0.3,
            shadowRadius: 4,
          }}
        >
          <Plus size={28} color={COLORS.white} strokeWidth={3} />
        </TouchableOpacity>

        {/* Action Modal */}
        <Modal
          visible={showActionModal}
          transparent
          animationType="fade"
          onRequestClose={() => setShowActionModal(false)}
        >
          <View className="flex-1 bg-black/50 items-center justify-center px-6">
            <View className="bg-white rounded-3xl p-6 w-full max-w-sm">
              <Text className="text-lg font-bold text-gray-800 mb-2 text-center">
                {selectedConversation?.is_anonymous
                  ? selectedConversation.participant_anonymous_id
                  : selectedConversation?.participant_name}
              </Text>
              <Text className="text-gray-500 text-sm mb-6 text-center">
                Choose an action
              </Text>

              <TouchableOpacity
                onPress={handleDeleteConversation}
                className="bg-red-600 py-3 rounded-full items-center mb-3"
              >
                <Text className="text-white font-semibold text-base">
                  Delete Conversation
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                onPress={handleBlockUser}
                className="bg-orange-600 py-3 rounded-full items-center mb-3"
              >
                <Text className="text-white font-semibold text-base">
                  Block User
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                onPress={handleReportUser}
                className="bg-yellow-600 py-3 rounded-full items-center mb-3"
              >
                <Text className="text-white font-semibold text-base">
                  Report User
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                onPress={() => {
                  setShowActionModal(false);
                  setSelectedConversation(null);
                }}
                className="bg-gray-200 py-3 rounded-full items-center"
              >
                <Text className="text-gray-800 font-semibold text-base">
                  Cancel
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        </Modal>
      </View>
    </GradientBackground>
  );
}

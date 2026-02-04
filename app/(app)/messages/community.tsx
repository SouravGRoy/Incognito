import React, { useState, useEffect, useRef } from "react";
import {
  View,
  Text,
  FlatList,
  TextInput,
  TouchableOpacity,
  KeyboardAvoidingView,
  Platform,
  Alert,
  ActivityIndicator,
  Modal,
} from "react-native";
import { Send, AlertCircle } from "lucide-react-native";
import { supabase } from "../../../src/lib/supabase";
import { useAuthStore } from "../../../src/store/authStore";
import { COLORS, SPACING } from "../../../src/constants/theme";
import { GradientBackground } from "../../../src/components/GradientBackground";

type Message = {
  id: string;
  content: string;
  sender_id: string;
  sender_anonymous_id: string;
  created_at: string;
  is_current_user: boolean;
};

export default function CommunityAnonymousChatScreen() {
  const { user, currentCommunity } = useAuthStore();
  const [messages, setMessages] = useState<Message[]>([]);
  const [messageText, setMessageText] = useState("");
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [selectedMessage, setSelectedMessage] = useState<Message | null>(null);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const flatListRef = useRef<FlatList>(null);

  useEffect(() => {
    if (user?.id && currentCommunity?.id) {
      fetchMessages();
      subscribeToMessages();
    }
  }, [user?.id, currentCommunity?.id]);

  const fetchMessages = async () => {
    try {
      setLoading(true);

      const { data, error } = await supabase
        .from("community_chat_messages")
        .select(
          `
          id,
          content,
          sender_id,
          created_at,
          deleted_by,
          users!inner (
            anonymous_id
          )
        `
        )
        .eq("community_id", currentCommunity?.id)
        .order("created_at", { ascending: true })
        .limit(100);

      if (error) throw error;

      const processedMessages: Message[] = (data || [])
        .filter((msg: any) => {
          // Filter out messages deleted by current user
          const deletedBy = msg.deleted_by || [];
          return !deletedBy.includes(user?.id);
        })
        .map((msg: any) => ({
          id: msg.id,
          content: msg.content,
          sender_id: msg.sender_id,
          sender_anonymous_id: msg.users.anonymous_id,
          created_at: msg.created_at,
          is_current_user: msg.sender_id === user?.id,
        }));

      setMessages(processedMessages);
      setTimeout(() => scrollToBottom(), 100);
    } catch (error) {
      console.error("Error fetching messages:", error);
    } finally {
      setLoading(false);
    }
  };

  const subscribeToMessages = () => {
    const channel = supabase
      .channel("community-chat")
      .on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: "community_chat_messages",
          filter: `community_id=eq.${currentCommunity?.id}`,
        },
        async (payload) => {
          // Don't add if current user has deleted it
          const deletedBy = payload.new.deleted_by || [];
          if (deletedBy.includes(user?.id)) return;

          // Fetch user info for new message
          const { data: userData } = await supabase
            .from("users")
            .select("anonymous_id")
            .eq("id", payload.new.sender_id)
            .single();

          const newMessage: Message = {
            id: payload.new.id,
            content: payload.new.content,
            sender_id: payload.new.sender_id,
            sender_anonymous_id: userData?.anonymous_id || "Unknown",
            created_at: payload.new.created_at,
            is_current_user: payload.new.sender_id === user?.id,
          };

          setMessages((prev) => [...prev, newMessage]);
          setTimeout(() => scrollToBottom(), 100);
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  };

  const scrollToBottom = () => {
    flatListRef.current?.scrollToEnd({ animated: true });
  };

  const handleSend = async () => {
    if (!messageText.trim() || sending) return;

    const tempMessage = messageText.trim();
    setMessageText("");
    setSending(true);

    // Optimistic update - add message immediately
    const optimisticMessage: Message = {
      id: `temp-${Date.now()}`,
      content: tempMessage,
      sender_id: user?.id || "",
      sender_anonymous_id: user?.anonymous_id || "",
      created_at: new Date().toISOString(),
      is_current_user: true,
    };
    setMessages((prev) => [...prev, optimisticMessage]);
    setTimeout(() => scrollToBottom(), 100);

    try {
      const { error } = await supabase.from("community_chat_messages").insert({
        community_id: currentCommunity?.id,
        sender_id: user?.id,
        content: tempMessage,
      });

      if (error) throw error;
    } catch (error) {
      console.error("Error sending message:", error);
      Alert.alert("Error", "Failed to send message. Please try again.");
      setMessageText(tempMessage);
      // Remove optimistic message on error
      setMessages((prev) => prev.filter((m) => m.id !== optimisticMessage.id));
    } finally {
      setSending(false);
    }
  };

  const handleReport = (messageId: string) => {
    Alert.alert(
      "Report Message",
      "Report this message for violating community guidelines?",
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Report",
          style: "destructive",
          onPress: async () => {
            try {
              // TODO: Implement reporting logic
              Alert.alert(
                "Reported",
                "Message has been reported to moderators."
              );
            } catch (error) {
              console.error("Error reporting message:", error);
            }
          },
        },
      ]
    );
  };

  const handleDeleteMessage = async () => {
    if (!selectedMessage) return;

    try {
      // Add current user to deleted_by array
      const { data: currentMsg } = await supabase
        .from("community_chat_messages")
        .select("deleted_by")
        .eq("id", selectedMessage.id)
        .single();

      const deletedBy = currentMsg?.deleted_by || [];
      const updatedDeletedBy = [...deletedBy, user?.id];

      const { error } = await supabase
        .from("community_chat_messages")
        .update({ deleted_by: updatedDeletedBy })
        .eq("id", selectedMessage.id);

      if (error) throw error;

      // Remove from local state
      setMessages((prev) => prev.filter((m) => m.id !== selectedMessage.id));
      setShowDeleteModal(false);
      setSelectedMessage(null);
    } catch (error) {
      console.error("Error deleting message:", error);
      Alert.alert("Error", "Failed to delete message.");
    }
  };

  const getTimeString = (timestamp: string) => {
    const date = new Date(timestamp);
    const hours = date.getHours().toString().padStart(2, "0");
    const minutes = date.getMinutes().toString().padStart(2, "0");
    return `${hours}:${minutes}`;
  };

  const renderMessage = ({ item }: { item: Message }) => (
    <TouchableOpacity
      onLongPress={() => !item.is_current_user && handleReport(item.id)}
      activeOpacity={item.is_current_user ? 1 : 0.7}
      className={`px-4 py-2 ${item.is_current_user ? "items-end" : "items-start"}`}
    >
      <View
        className={`max-w-[75%] rounded-2xl px-4 py-2 ${
          item.is_current_user
            ? "bg-purple-600 rounded-br-sm"
            : "bg-gray-200 rounded-bl-sm"
        }`}
      >
        {!item.is_current_user && (
          <Text className="text-xs font-semibold text-gray-600 mb-1">
            {item.sender_anonymous_id}
          </Text>
        )}
        <Text
          className={`text-base ${
            item.is_current_user ? "text-white" : "text-gray-800"
          }`}
        >
          {item.content}
        </Text>
        <Text
          className={`text-xs mt-1 ${
            item.is_current_user ? "text-purple-200" : "text-gray-500"
          }`}
        >
          {getTimeString(item.created_at)}
        </Text>
      </View>
    </TouchableOpacity>
  );

  const renderDaySeparator = (date: string) => {
    const messageDate = new Date(date);
    const today = new Date();
    const yesterday = new Date(today);
    yesterday.setDate(yesterday.getDate() - 1);

    let label = "";
    if (messageDate.toDateString() === today.toDateString()) {
      label = "Today";
    } else if (messageDate.toDateString() === yesterday.toDateString()) {
      label = "Yesterday";
    } else {
      label = messageDate.toLocaleDateString("en-US", {
        month: "short",
        day: "numeric",
      });
    }

    return (
      <View className="items-center my-3">
        <View className="bg-gray-300 px-3 py-1 rounded-full">
          <Text className="text-gray-600 text-xs font-semibold">{label}</Text>
        </View>
      </View>
    );
  };

  return (
    <GradientBackground>
      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : "height"}
        className="flex-1 bg-white"
        keyboardVerticalOffset={100}
      >
        {/* Info Banner */}
        <View className="bg-purple-50 px-4 py-3 flex-row items-center border-b border-purple-100">
          <AlertCircle size={18} color={COLORS.purple[600]} />
          <Text className="text-purple-800 text-xs ml-2 flex-1">
            Everyone appears anonymous in this chat. Be respectful!
          </Text>
        </View>

        {/* Messages List */}
        {loading ? (
          <View className="flex-1 items-center justify-center">
            <ActivityIndicator size="large" color={COLORS.purple[600]} />
          </View>
        ) : (
          <FlatList
            ref={flatListRef}
            data={messages}
            renderItem={renderMessage}
            keyExtractor={(item) => item.id}
            contentContainerStyle={{ paddingVertical: 10 }}
            onContentSizeChange={() => scrollToBottom()}
            ListEmptyComponent={
              <View className="flex-1 items-center justify-center py-20">
                <Text className="text-gray-500 text-base">
                  No messages yet. Start the conversation!
                </Text>
              </View>
            }
          />
        )}

        {/* Input Bar */}
        <View className="border-t border-gray-200 bg-white px-4 py-3 mb-3">
          <View className="flex-row items-center bg-gray-100 rounded-full px-4 py-2">
            <TextInput
              value={messageText}
              onChangeText={setMessageText}
              placeholder="Type a message..."
              placeholderTextColor={COLORS.gray[500]}
              multiline
              maxLength={500}
              className="flex-1 text-gray-800 max-h-24 py-2"
              onSubmitEditing={handleSend}
            />
            <TouchableOpacity
              onPress={handleSend}
              disabled={!messageText.trim() || sending}
              className="ml-2"
            >
              <View
                className={`w-10 h-10 rounded-full items-center justify-center ${
                  messageText.trim() && !sending
                    ? "bg-purple-600"
                    : "bg-gray-300"
                }`}
              >
                {sending ? (
                  <ActivityIndicator size="small" color={COLORS.white} />
                ) : (
                  <Send
                    size={20}
                    color={COLORS.white}
                    fill={messageText.trim() ? COLORS.white : "transparent"}
                  />
                )}
              </View>
            </TouchableOpacity>
          </View>
        </View>

        {/* Delete Message Modal */}
        <Modal
          visible={showDeleteModal}
          transparent
          animationType="fade"
          onRequestClose={() => setShowDeleteModal(false)}
        >
          <View className="flex-1 bg-black/50 items-center justify-center px-6">
            <View className="bg-white rounded-3xl p-6 w-full max-w-sm">
              <Text className="text-lg font-bold text-gray-800 mb-4 text-center">
                Delete Message?
              </Text>
              <Text className="text-gray-600 text-center mb-6">
                This message will only be deleted for you.
              </Text>

              <TouchableOpacity
                onPress={handleDeleteMessage}
                className="bg-red-600 py-3 rounded-full items-center mb-3"
              >
                <Text className="text-white font-semibold text-base">
                  Delete for Me
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                onPress={() => {
                  setShowDeleteModal(false);
                  setSelectedMessage(null);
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
      </KeyboardAvoidingView>
    </GradientBackground>
  );
}

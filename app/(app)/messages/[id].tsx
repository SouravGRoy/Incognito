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
  Image,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useLocalSearchParams, useRouter } from "expo-router";
import {
  Send,
  Image as ImageIcon,
  Ghost,
  UserCheck,
  Clock,
  ChevronLeft,
  Mic,
  Smile,
} from "lucide-react-native";
import * as ImagePicker from "expo-image-picker";
import { supabase } from "../../../src/lib/supabase";
import { useAuthStore } from "../../../src/store/authStore";
import { Avatar } from "../../../src/components/Avatar";
import { COLORS } from "../../../src/constants/theme";
import { GradientBackground } from "../../../src/components/GradientBackground";

type Message = {
  id: string;
  content: string;
  image_url: string | null;
  sender_id: string;
  created_at: string;
  read_at: string | null;
  is_current_user: boolean;
};

type Conversation = {
  id: string;
  type: "private" | "anonymous_private";
  participant_id: string;
  participant_name: string;
  participant_username: string | null;
  participant_avatar: string | null;
  participant_anonymous_id: string | null;
  is_accepted: boolean;
  expires_at: string | null;
  message_count: number;
};

export default function ChatScreen() {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { user } = useAuthStore();
  const [conversation, setConversation] = useState<Conversation | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [messageText, setMessageText] = useState("");
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [showRevealModal, setShowRevealModal] = useState(false);
  const [revealChoice, setRevealChoice] = useState<"reveal" | "ignore" | null>(
    null
  );
  const [selectedMessage, setSelectedMessage] = useState<Message | null>(null);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const flatListRef = useRef<FlatList>(null);

  useEffect(() => {
    if (id && user?.id) {
      fetchConversation();
      fetchMessages();
      subscribeToMessages();
      markMessagesAsRead();
    }
  }, [id, user?.id]);

  useEffect(() => {
    // Check if anonymous chat has expired
    if (conversation?.type === "anonymous_private" && conversation.expires_at) {
      const expiryTime = new Date(conversation.expires_at).getTime();
      const now = new Date().getTime();

      if (now >= expiryTime) {
        setShowRevealModal(true);
      }
    }
  }, [conversation]);

  const fetchConversation = async () => {
    try {
      const { data, error } = await supabase
        .from("conversations")
        .select("*")
        .eq("id", id)
        .single();

      if (error) throw error;

      const otherUserId =
        data.participant_1_id === user?.id
          ? data.participant_2_id
          : data.participant_1_id;

      // Get other user's info
      const { data: otherUser, error: userError } = await supabase
        .from("users")
        .select("name, username, profile_picture, anonymous_id")
        .eq("id", otherUserId)
        .single();

      console.log("Other user data:", otherUser);
      console.log("Username:", otherUser?.username);

      if (userError) {
        console.error("Error fetching user:", userError);
      }

      // Count messages sent by current user
      const { count } = await supabase
        .from("messages")
        .select("*", { count: "exact", head: true })
        .eq("conversation_id", id)
        .eq("sender_id", user?.id);

      setConversation({
        id: data.id,
        type: data.type,
        participant_id: otherUserId,
        participant_name: otherUser?.name || "Unknown",
        participant_username: otherUser?.username || null,
        participant_avatar: otherUser?.profile_picture || null,
        participant_anonymous_id: otherUser?.anonymous_id || null,
        is_accepted: data.is_accepted,
        expires_at: data.expires_at,
        message_count: count || 0,
      });
    } catch (error) {
      console.error("Error fetching conversation:", error);
    }
  };

  const fetchMessages = async () => {
    try {
      setLoading(true);

      const { data, error } = await supabase
        .from("messages")
        .select("*")
        .eq("conversation_id", id)
        .order("created_at", { ascending: true });

      if (error) throw error;

      const processedMessages: Message[] = (data || [])
        .filter((msg) => {
          // Filter out messages deleted by current user
          const deletedBy = msg.deleted_by || [];
          return !deletedBy.includes(user?.id);
        })
        .map((msg) => ({
          id: msg.id,
          content: msg.content,
          image_url: msg.image_url,
          sender_id: msg.sender_id,
          created_at: msg.created_at,
          read_at: msg.read_at,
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
      .channel(`chat-${id}`)
      .on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: "messages",
          filter: `conversation_id=eq.${id}`,
        },
        (payload) => {
          // Don't add if current user has deleted it
          const deletedBy = payload.new.deleted_by || [];
          if (deletedBy.includes(user?.id)) return;

          const newMessage: Message = {
            id: payload.new.id,
            content: payload.new.content,
            image_url: payload.new.image_url,
            sender_id: payload.new.sender_id,
            created_at: payload.new.created_at,
            read_at: payload.new.read_at,
            is_current_user: payload.new.sender_id === user?.id,
          };

          setMessages((prev) => [...prev, newMessage]);
          setTimeout(() => scrollToBottom(), 100);

          if (!newMessage.is_current_user) {
            markMessagesAsRead();
          }
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  };

  const markMessagesAsRead = async () => {
    try {
      await supabase
        .from("messages")
        .update({ read_at: new Date().toISOString() })
        .eq("conversation_id", id)
        .neq("sender_id", user?.id)
        .is("read_at", null);
    } catch (error) {
      console.error("Error marking messages as read:", error);
    }
  };

  const scrollToBottom = () => {
    flatListRef.current?.scrollToEnd({ animated: true });
  };

  const canSendMessage = () => {
    if (!conversation) return false;

    // If private and not accepted, limit to 2 messages
    if (conversation.type === "private" && !conversation.is_accepted) {
      return conversation.message_count < 2;
    }

    return true;
  };

  const handleSend = async () => {
    if (!messageText.trim() || sending || !canSendMessage()) return;

    const tempMessage = messageText.trim();
    setMessageText("");
    setSending(true);

    // Optimistic update - add message immediately
    const optimisticMessage: Message = {
      id: `temp-${Date.now()}`,
      content: tempMessage,
      image_url: null,
      sender_id: user?.id || "",
      created_at: new Date().toISOString(),
      read_at: null,
      is_current_user: true,
    };
    setMessages((prev) => [...prev, optimisticMessage]);
    setTimeout(() => scrollToBottom(), 100);

    try {
      const { error } = await supabase.from("messages").insert({
        conversation_id: id,
        sender_id: user?.id,
        content: tempMessage,
        is_anonymous: conversation?.type === "anonymous_private",
      });

      if (error) throw error;

      // Update conversation's last_message_at
      await supabase
        .from("conversations")
        .update({ last_message_at: new Date().toISOString() })
        .eq("id", id);

      // Refresh conversation to update message count
      await fetchConversation();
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

  const handleImagePick = async () => {
    try {
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        allowsEditing: true,
        aspect: [4, 3],
        quality: 0.7,
      });

      if (!result.canceled && result.assets[0]) {
        await uploadImage(result.assets[0].uri);
      }
    } catch (error) {
      console.error("Error picking image:", error);
    }
  };

  const uploadImage = async (uri: string) => {
    try {
      setSending(true);

      const response = await fetch(uri);
      const blob = await response.blob();
      const fileName = `chat-${Date.now()}.jpg`;

      const { data: uploadData, error: uploadError } = await supabase.storage
        .from("chat-images")
        .upload(fileName, blob);

      if (uploadError) throw uploadError;

      const {
        data: { publicUrl },
      } = supabase.storage.from("chat-images").getPublicUrl(fileName);

      // Send message with image
      const { error } = await supabase.from("messages").insert({
        conversation_id: id,
        sender_id: user?.id,
        content: "",
        image_url: publicUrl,
        is_anonymous: conversation?.type === "anonymous_private",
      });

      if (error) throw error;

      await supabase
        .from("conversations")
        .update({ last_message_at: new Date().toISOString() })
        .eq("id", id);
    } catch (error) {
      console.error("Error uploading image:", error);
      Alert.alert("Error", "Failed to send image. Please try again.");
    } finally {
      setSending(false);
    }
  };

  const handleAcceptChat = async () => {
    try {
      const { error } = await supabase
        .from("conversations")
        .update({ is_accepted: true })
        .eq("id", id);

      if (error) throw error;

      setConversation((prev) => (prev ? { ...prev, is_accepted: true } : null));
      Alert.alert("Success", "Chat request accepted!");
    } catch (error) {
      console.error("Error accepting chat:", error);
      Alert.alert("Error", "Failed to accept chat.");
    }
  };

  const handleReveal = async (choice: "reveal" | "ignore") => {
    setRevealChoice(choice);

    try {
      // Update user's choice
      await supabase.from("conversation_reveals").insert({
        conversation_id: id,
        user_id: user?.id,
        choice: choice,
      });

      // Check if both users chose reveal
      const { data } = await supabase
        .from("conversation_reveals")
        .select("choice")
        .eq("conversation_id", id);

      if (data?.length === 2 && data.every((r) => r.choice === "reveal")) {
        // Convert to normal private chat
        await supabase
          .from("conversations")
          .update({
            type: "private",
            expires_at: null,
            is_accepted: true,
          })
          .eq("id", id);

        Alert.alert(
          "Profiles Revealed!",
          "You can now see each other's real profiles."
        );
        await fetchConversation();
      } else {
        // Delete conversation
        await supabase.from("conversations").delete().eq("id", id);
        Alert.alert("Chat Ended", "This anonymous chat has been removed.");
        router.back();
      }

      setShowRevealModal(false);
    } catch (error) {
      console.error("Error handling reveal:", error);
    }
  };

  const handleDeleteMessage = async () => {
    if (!selectedMessage) return;

    try {
      // Add current user to deleted_by array
      const { data: currentMsg } = await supabase
        .from("messages")
        .select("deleted_by")
        .eq("id", selectedMessage.id)
        .single();

      const deletedBy = currentMsg?.deleted_by || [];
      const updatedDeletedBy = [...deletedBy, user?.id];

      const { error } = await supabase
        .from("messages")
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
    <View
      className={`px-4 py-1 ${
        item.is_current_user ? "items-end" : "items-start"
      }`}
    >
      <TouchableOpacity
        onLongPress={() => {
          setSelectedMessage(item);
          setShowDeleteModal(true);
        }}
        activeOpacity={0.7}
        className={`max-w-[75%] rounded-3xl px-4 py-2.5 ${
          item.is_current_user ? "bg-purple-600" : "bg-white/90"
        }`}
        style={{
          shadowColor: "#000",
          shadowOffset: { width: 0, height: 1 },
          shadowOpacity: 0.1,
          shadowRadius: 2,
          elevation: 2,
        }}
      >
        {item.image_url && (
          <Image
            source={{ uri: item.image_url }}
            className="w-48 h-48 rounded-lg mb-1"
            resizeMode="cover"
          />
        )}
        {item.content && (
          <Text
            className={`text-base ${
              item.is_current_user ? "text-white" : "text-gray-800"
            }`}
          >
            {item.content}
          </Text>
        )}
        <View className="flex-row items-center justify-end mt-1">
          <Text
            className={`text-xs ${
              item.is_current_user ? "text-purple-200" : "text-gray-500"
            }`}
          >
            {getTimeString(item.created_at)}
          </Text>
          {item.is_current_user && item.read_at && (
            <Text className="text-purple-200 text-xs ml-1">· Read</Text>
          )}
        </View>
      </TouchableOpacity>
    </View>
  );

  if (loading) {
    return (
      <GradientBackground>
        <View className="flex-1 items-center justify-center bg-white">
          <ActivityIndicator size="large" color={COLORS.purple[600]} />
        </View>
      </GradientBackground>
    );
  }

  return (
    <GradientBackground>
      <View className="flex-1 py-3 ">
        <KeyboardAvoidingView
          behavior={Platform.OS === "ios" ? "padding" : "height"}
          className="flex-1"
          keyboardVerticalOffset={0}
        >
          {/* Header */}
          <View className=" mt-12 flex-row items-center border-b border-black/25 pb-3">
            <TouchableOpacity onPress={() => router.back()} className="px-1">
              <ChevronLeft size={30} color={COLORS.white} strokeWidth={2} />
            </TouchableOpacity>

            <TouchableOpacity
              onPress={() =>
                conversation?.type !== "anonymous_private" &&
                router.push(
                  `/(app)/(community)/user/${conversation?.participant_id}`
                )
              }
              disabled={conversation?.type === "anonymous_private"}
              className="flex-row items-center flex-1"
            >
              {conversation?.type === "anonymous_private" ? (
                <View className="w-12 h-12 rounded-full bg-white/20 items-center justify-center">
                  <Ghost size={24} color={COLORS.white} />
                </View>
              ) : (
                <Avatar
                  uri={conversation?.participant_avatar || undefined}
                  name={conversation?.participant_name || ""}
                  size={36}
                />
              )}
              <View className="ml-3 flex-1 ">
                <Text className="font-bold text-white text-lg">
                  {conversation?.type === "anonymous_private"
                    ? conversation.participant_anonymous_id
                    : conversation?.participant_name}
                </Text>
                {conversation?.type === "anonymous_private" ? (
                  <Text className="text-white/70 text-sm">Anonymous</Text>
                ) : (
                  <Text className="text-white text-sm">
                    {conversation?.participant_username
                      ? `@${conversation.participant_username}`
                      : ""}
                  </Text>
                )}
              </View>
            </TouchableOpacity>

            {conversation?.type === "anonymous_private" &&
              conversation.expires_at && (
                <View className="flex-row items-center bg-white/20 px-3 py-1.5 rounded-full">
                  <Clock size={14} color={COLORS.white} />
                  <Text className="text-white text-xs ml-1 font-semibold">
                    24h
                  </Text>
                </View>
              )}
          </View>

          {/* Accept Request Banner */}
          {conversation?.type === "private" &&
            !conversation.is_accepted &&
            messages.length > 0 &&
            messages[0].sender_id !== user?.id && (
              <View className="bg-white/20 mx-4 mb-3 px-4 py-3 rounded-2xl">
                <Text className="text-white text-sm font-semibold mb-2">
                  {conversation.participant_name} wants to chat with you
                </Text>
                <TouchableOpacity
                  onPress={handleAcceptChat}
                  className="bg-white py-2 rounded-full items-center"
                >
                  <Text className="text-purple-600 font-bold">Accept</Text>
                </TouchableOpacity>
              </View>
            )}

          {/* Messages */}
          <FlatList
            ref={flatListRef}
            data={messages}
            renderItem={renderMessage}
            keyExtractor={(item) => item.id}
            contentContainerStyle={{ paddingVertical: 10 }}
            onContentSizeChange={() => scrollToBottom()}
            ListEmptyComponent={
              <View className="flex-1 items-center justify-center py-20">
                <Text className="text-white/70 text-base font-medium">
                  No messages yet. Say hi!
                </Text>
              </View>
            }
          />

          {/* Message Limit Warning */}
          {conversation?.type === "private" &&
            !conversation.is_accepted &&
            conversation.message_count >= 2 && (
              <View className="bg-white/20 mx-4 mb-3 px-4 py-2 rounded-full">
                <Text className="text-white text-sm text-center font-medium">
                  Waiting for {conversation.participant_name} to accept...
                </Text>
              </View>
            )}

          {/* Input Bar */}
          <View className="px-4 py-3 mb-2 pb-6">
            <View className="flex-row items-center">
              <TouchableOpacity
                disabled={!canSendMessage() || sending}
                className="mr-3"
              >
                <View className="w-10 h-10 rounded-full bg-purple-600 items-center justify-center">
                  <ImageIcon size={22} color={COLORS.white} />
                </View>
              </TouchableOpacity>

              <View className="flex-1 flex-row items-center bg-white/90 rounded-full px-4 py-2.5">
                <TextInput
                  value={messageText}
                  onChangeText={setMessageText}
                  placeholder={
                    canSendMessage() ? "Message..." : "Message limit reached"
                  }
                  placeholderTextColor={COLORS.gray[400]}
                  multiline
                  maxLength={500}
                  editable={canSendMessage() && !sending}
                  className="flex-1 text-gray-800 max-h-24"
                  onSubmitEditing={handleSend}
                />
                <TouchableOpacity className="ml-2">
                  <Mic size={22} color={COLORS.gray[600]} />
                </TouchableOpacity>
                <TouchableOpacity onPress={handleImagePick} className="ml-2">
                  <ImageIcon size={22} color={COLORS.gray[600]} />
                </TouchableOpacity>
                <TouchableOpacity className="ml-2">
                  <Smile size={22} color={COLORS.gray[600]} />
                </TouchableOpacity>
              </View>

              <TouchableOpacity
                onPress={handleSend}
                disabled={!messageText.trim() || sending || !canSendMessage()}
                className="ml-3"
              >
                <View
                  className={`w-10 h-10 rounded-full items-center justify-center ${
                    messageText.trim() && !sending && canSendMessage()
                      ? "bg-purple-600"
                      : "bg-gray-400"
                  }`}
                >
                  {sending ? (
                    <ActivityIndicator size="small" color={COLORS.white} />
                  ) : (
                    <Send size={20} color={COLORS.white} fill={COLORS.white} />
                  )}
                </View>
              </TouchableOpacity>
            </View>
          </View>

          {/* Reveal Modal */}
          <Modal
            visible={showRevealModal}
            transparent
            animationType="fade"
            onRequestClose={() => {}}
          >
            <View className="flex-1 bg-black/50 items-center justify-center px-6">
              <View className="bg-white rounded-3xl p-6 w-full max-w-sm">
                <View className="items-center mb-4">
                  <Ghost size={48} color={COLORS.purple[600]} />
                  <Text className="text-xl font-bold text-gray-800 mt-4">
                    24 Hours Are Up!
                  </Text>
                  <Text className="text-gray-600 text-center mt-2">
                    Do you want to reveal your profiles and continue chatting?
                  </Text>
                </View>

                <TouchableOpacity
                  onPress={() => handleReveal("reveal")}
                  className="bg-purple-600 py-3 rounded-full items-center mb-3"
                >
                  <Text className="text-white font-semibold text-base">
                    Reveal Profile
                  </Text>
                </TouchableOpacity>

                <TouchableOpacity
                  onPress={() => handleReveal("ignore")}
                  className="bg-gray-200 py-3 rounded-full items-center"
                >
                  <Text className="text-gray-800 font-semibold text-base">
                    Ignore & Delete Chat
                  </Text>
                </TouchableOpacity>
              </View>
            </View>
          </Modal>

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
      </View>
    </GradientBackground>
  );
}

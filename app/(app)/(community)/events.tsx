import React, { useEffect, useState } from "react";
import {
  View,
  Text,
  FlatList,
  TouchableOpacity,
  Alert,
  Modal,
  TextInput,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
} from "react-native";
import { router } from "expo-router";
import { supabase } from "@/lib/supabase";
import { useAuthStore } from "@/store/authStore";
import { formatDistanceToNow } from "date-fns";
import {
  Calendar,
  Clock,
  MapPin,
  Users,
  MessageCircle,
  X,
  Send,
} from "lucide-react-native";
import { LinearGradient } from "expo-linear-gradient";
import { Image } from "expo-image";

interface Event {
  id: string;
  title: string;
  description?: string;
  location: string;
  event_date: string;
  max_attendees?: number;
  is_18_plus: boolean;
  created_at: string;
  event_responses?: { user_id: string; response_type: string }[];
  event_comments?: any[];
}

export default function EventsScreen() {
  const { user, currentCommunity } = useAuthStore();
  const [events, setEvents] = useState<Event[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [selectedEvent, setSelectedEvent] = useState<Event | null>(null);
  const [eventComments, setEventComments] = useState<any[]>([]);
  const [newComment, setNewComment] = useState("");
  const [submittingComment, setSubmittingComment] = useState(false);

  useEffect(() => {
    if (currentCommunity) {
      fetchEvents();
    }
  }, [currentCommunity]);

  const fetchEvents = async () => {
    if (!currentCommunity) return;

    try {
      let query = supabase
        .from("events")
        .select("*")
        .eq("community_id", currentCommunity.id)
        .gte("event_date", new Date().toISOString().split("T")[0])
        .order("event_date", { ascending: true });

      // Filter out 18+ events if in school mode
      if (user?.school_mode) {
        query = query.eq("is_18_plus", false);
      }

      const { data, error } = await query;

      if (error) throw error;

      // Check user responses
      const enrichedEvents = await Promise.all(
        (data || []).map(async (event) => {
          const { data: responseData } = await supabase
            .from("event_responses")
            .select("response_type")
            .eq("event_id", event.id)
            .eq("user_id", user?.id)
            .single();

          return {
            ...event,
            user_response: responseData?.response_type || null,
          };
        })
      );

      setEvents(enrichedEvents as Event[]);
    } catch (error) {
      console.error("Error fetching events:", error);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const onRefresh = () => {
    setRefreshing(true);
    fetchEvents();
  };

  const handleResponse = async (
    eventId: string,
    responseType: "interested" | "going"
  ) => {
    if (!user) return;

    try {
      const { error } = await supabase.from("event_responses").upsert(
        {
          event_id: eventId,
          user_id: user.id,
          response_type: responseType,
        },
        { onConflict: "event_id,user_id" }
      );

      if (error) throw error;

      // Award points
      await supabase.rpc("award_points", {
        p_user_id: user.id,
        p_points: 3,
        p_action_type: "event_response",
        p_description: `Responded to event: ${responseType}`,
      });

      // Refresh events
      fetchEvents();
    } catch (error) {
      console.error("Error responding to event:", error);
    }
  };

  const fetchEventComments = async (eventId: string) => {
    try {
      const { data, error } = await supabase
        .from("event_comments")
        .select(
          `
          *,
          user:users(name, gender, anonymous_id, profile_picture)
        `
        )
        .eq("event_id", eventId)
        .order("created_at", { ascending: false });

      if (error) throw error;
      setEventComments(data || []);
    } catch (error) {
      console.error("Error fetching comments:", error);
    }
  };

  const handleAddComment = async () => {
    if (!newComment.trim() || !selectedEvent || !user) return;

    setSubmittingComment(true);
    try {
      const { error } = await supabase.from("event_comments").insert({
        event_id: selectedEvent.id,
        user_id: user.id,
        content: newComment.trim(),
        is_anonymous: true,
      });

      if (error) throw error;

      // Award points
      await supabase.rpc("award_points", {
        p_user_id: user.id,
        p_points: 2,
        p_action_type: "comment",
        p_description: "Commented on event",
      });

      setNewComment("");
      fetchEventComments(selectedEvent.id);
    } catch (error) {
      console.error("Error adding comment:", error);
      Alert.alert("Error", "Failed to add comment");
    } finally {
      setSubmittingComment(false);
    }
  };

  const openEventDetails = (event: Event) => {
    setSelectedEvent(event);
    fetchEventComments(event.id);
  };

  const renderEvent = ({ item }: { item: Event }) => {
    const eventDate = new Date(item.event_date);
    const userResponse = item.event_responses?.find(
      (r) => r.user_id === user?.id
    );

    return (
      <TouchableOpacity
        onPress={() => openEventDetails(item)}
        className="mb-4 mx-4 mt-4  rounded-3xl overflow-hidden"
      >
        <LinearGradient
          colors={["#667eea", "#764ba2"]}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          className="p-4"
        >
          <View className="flex-row p-3 items-start justify-between ">
            <View className="flex-1">
              <View className="flex-row items-center gap-2 mb-1">
                <Text className="text-white font-bold text-lg flex-1">
                  {item.title}
                </Text>
                {item.is_18_plus && (
                  <View className="bg-red-500 px-2 py-0.5 rounded-full">
                    <Text className="text-white text-xs font-bold">18+</Text>
                  </View>
                )}
              </View>
              <View className="flex-row  items-center gap-1 mb-2">
                <MapPin size={14} color="rgba(255,255,255,0.8)" />
                <Text className="text-white/80 text-sm">{item.location}</Text>
              </View>
            </View>
          </View>

          <View className="flex-row items-center gap-4 px-3 mb-3">
            <View className="flex-row items-center gap-1">
              <Calendar size={14} color="rgba(255,255,255,0.9)" />
              <Text className="text-white/90 text-sm">
                {eventDate.toLocaleDateString()}
              </Text>
            </View>
            <View className="flex-row items-center gap-1">
              <Clock size={14} color="rgba(255,255,255,0.9)" />
              <Text className="text-white/90 text-sm">
                {eventDate.toLocaleTimeString([], {
                  hour: "2-digit",
                  minute: "2-digit",
                })}
              </Text>
            </View>
          </View>

          {item.description && (
            <Text className="text-white/90 px-3 text-sm mb-3" numberOfLines={2}>
              {item.description}
            </Text>
          )}

          <View className="flex-row px-3 items-center gap-2">
            <TouchableOpacity
              onPress={() => handleResponse(item.id, "interested")}
              className={`flex-1 py-2.5 rounded-full ${
                userResponse?.response_type === "interested"
                  ? "bg-white"
                  : "bg-white/20"
              }`}
            >
              <Text
                className={`text-center font-semibold ${
                  userResponse?.response_type === "interested"
                    ? "text-purple-600"
                    : "text-white"
                }`}
              >
                ⭐ Interested
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              onPress={() => handleResponse(item.id, "going")}
              className={`flex-1 py-2.5 rounded-full ${
                userResponse?.response_type === "going"
                  ? "bg-white"
                  : "bg-white/20"
              }`}
            >
              <Text
                className={`text-center  font-semibold ${
                  userResponse?.response_type === "going"
                    ? "text-purple-600"
                    : "text-white"
                }`}
              >
                ✓ Going
              </Text>
            </TouchableOpacity>
          </View>

          <View className="flex-row p-3 items-center justify-between mt-3 pt-3 border-t border-white/20">
            <View className="flex-row items-center gap-3">
              <View className="flex-row items-center gap-1">
                <Users size={14} color="rgba(255,255,255,0.8)" />
                <Text className="text-white/80 text-xs">
                  {item.event_responses?.filter(
                    (r) => r.response_type === "going"
                  ).length || 0}{" "}
                  going
                </Text>
              </View>
              <View className="flex-row items-center gap-1">
                <MessageCircle size={14} color="rgba(255,255,255,0.8)" />
                <Text className="text-white/80 text-xs">
                  {item.event_comments?.length || 0} comments
                </Text>
              </View>
            </View>
            <Text className="text-white/60 text-xs">
              {formatDistanceToNow(new Date(item.created_at), {
                addSuffix: true,
              })}
            </Text>
          </View>
        </LinearGradient>
      </TouchableOpacity>
    );
  };

  if (!user) {
    return (
      <LinearGradient
        colors={["#667eea", "#764ba2"]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        className="flex-1 items-center justify-center"
      >
        <Text className="text-white text-lg">Please log in to view events</Text>
      </LinearGradient>
    );
  }

  return (
    <LinearGradient
      colors={["#667eea", "#764ba2"]}
      start={{ x: 0, y: 0 }}
      end={{ x: 1, y: 1 }}
      style={{ flex: 1 }}
    >
      <FlatList
        data={events}
        renderItem={renderEvent}
        keyExtractor={(item) => item.id}
        contentContainerStyle={{
          paddingTop: 110,
          paddingBottom: 16,
          flexGrow: 1,
        }}
        style={{ backgroundColor: "transparent" }}
        refreshing={refreshing}
        onRefresh={onRefresh}
        ListEmptyComponent={
          <View className="items-center justify-center py-20">
            <Text className="text-white text-lg">No events yet</Text>
          </View>
        }
      />

      {/* Event Details Modal */}
      <Modal
        visible={selectedEvent !== null}
        animationType="slide"
        presentationStyle="pageSheet"
        onRequestClose={() => setSelectedEvent(null)}
      >
        {selectedEvent && (
          <KeyboardAvoidingView
            behavior={Platform.OS === "ios" ? "padding" : "height"}
            className="flex-1"
          >
            <View className="flex-1 bg-white">
              {/* Header */}
              <View className="flex-row items-center justify-between px-4 py-3 border-b border-gray-200">
                <Text className="text-xl font-bold">Event Details</Text>
                <TouchableOpacity onPress={() => setSelectedEvent(null)}>
                  <X size={24} color="#000" />
                </TouchableOpacity>
              </View>

              <ScrollView className="flex-1">
                {/* Event Info */}
                <View className="p-4">
                  <View className="flex-row items-start justify-between mb-3">
                    <Text className="text-2xl font-bold flex-1">
                      {selectedEvent.title}
                    </Text>
                    {selectedEvent.is_18_plus && (
                      <View className="bg-red-500 px-3 py-1 rounded-full">
                        <Text className="text-white text-sm font-bold">
                          18+
                        </Text>
                      </View>
                    )}
                  </View>

                  {selectedEvent.description && (
                    <Text className="text-gray-700 text-base mb-4">
                      {selectedEvent.description}
                    </Text>
                  )}

                  {/* Details */}
                  <View className="space-y-3 mb-6">
                    <View className="flex-row items-center gap-3">
                      <View className="bg-purple-100 p-2 rounded-full">
                        <MapPin size={20} color="#9333ea" />
                      </View>
                      <View className="flex-1">
                        <Text className="text-gray-500 text-xs">Location</Text>
                        <Text className="text-gray-900 font-medium">
                          {selectedEvent.location}
                        </Text>
                      </View>
                    </View>

                    <View className="flex-row items-center gap-3">
                      <View className="bg-purple-100 p-2 rounded-full">
                        <Calendar size={20} color="#9333ea" />
                      </View>
                      <View className="flex-1">
                        <Text className="text-gray-500 text-xs">
                          Date & Time
                        </Text>
                        <Text className="text-gray-900 font-medium">
                          {new Date(
                            selectedEvent.event_date
                          ).toLocaleDateString()}{" "}
                          at{" "}
                          {new Date(
                            selectedEvent.event_date
                          ).toLocaleTimeString([], {
                            hour: "2-digit",
                            minute: "2-digit",
                          })}
                        </Text>
                      </View>
                    </View>

                    {selectedEvent.max_attendees && (
                      <View className="flex-row items-center gap-3">
                        <View className="bg-purple-100 p-2 rounded-full">
                          <Users size={20} color="#9333ea" />
                        </View>
                        <View className="flex-1">
                          <Text className="text-gray-500 text-xs">
                            Attendees
                          </Text>
                          <Text className="text-gray-900 font-medium">
                            {selectedEvent.event_responses?.filter(
                              (r) => r.response_type === "going"
                            ).length || 0}{" "}
                            / {selectedEvent.max_attendees}
                          </Text>
                        </View>
                      </View>
                    )}
                  </View>

                  {/* Comments Section */}
                  <View>
                    <Text className="text-lg font-bold mb-3">
                      Comments ({eventComments.length})
                    </Text>

                    {eventComments.map((comment) => (
                      <View
                        key={comment.id}
                        className="flex-row gap-3 mb-4 pb-4 border-b border-gray-100"
                      >
                        {comment.user?.profile_picture ? (
                          <Image
                            source={{ uri: comment.user.profile_picture }}
                            className="w-9 h-9 rounded-full"
                          />
                        ) : (
                          <View className="w-9 h-9 rounded-full bg-purple-500 items-center justify-center">
                            <Text className="text-white font-bold text-sm">
                              {comment.user?.anonymous_id
                                ?.charAt(0)
                                .toUpperCase() || "?"}
                            </Text>
                          </View>
                        )}
                        <View className="flex-1">
                          <View className="flex-row items-center gap-2 mb-1">
                            <Text className="font-semibold text-gray-900">
                              @{comment.user?.anonymous_id}
                            </Text>
                            <View
                              className={`px-2 py-0.5 rounded-full ${
                                comment.user?.gender === "M"
                                  ? "bg-blue-100"
                                  : "bg-pink-100"
                              }`}
                            >
                              <Text
                                className={`text-xs font-bold ${
                                  comment.user?.gender === "M"
                                    ? "text-blue-600"
                                    : "text-pink-600"
                                }`}
                              >
                                {comment.user?.gender}
                              </Text>
                            </View>
                            <Text className="text-xs text-gray-500">
                              {formatDistanceToNow(
                                new Date(comment.created_at),
                                { addSuffix: true }
                              )}
                            </Text>
                          </View>
                          <Text className="text-gray-700">
                            {comment.content}
                          </Text>
                        </View>
                      </View>
                    ))}

                    {/* Add Comment */}
                    <View className="flex-row items-center gap-2 mt-2">
                      <TextInput
                        className="flex-1 bg-gray-100 px-4 py-3 rounded-full text-base"
                        placeholder="Add a comment..."
                        value={newComment}
                        onChangeText={setNewComment}
                        multiline
                        maxLength={500}
                      />
                      <TouchableOpacity
                        onPress={handleAddComment}
                        disabled={!newComment.trim() || submittingComment}
                        className={`p-3 rounded-full ${
                          newComment.trim() && !submittingComment
                            ? "bg-purple-600"
                            : "bg-gray-300"
                        }`}
                      >
                        <Send size={20} color="#fff" />
                      </TouchableOpacity>
                    </View>
                  </View>
                </View>
              </ScrollView>
            </View>
          </KeyboardAvoidingView>
        )}
      </Modal>
    </LinearGradient>
  );
}

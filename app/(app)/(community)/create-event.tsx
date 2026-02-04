import React, { useState } from "react";
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  TextInput,
  Alert,
  Switch,
  Platform,
  Modal,
  KeyboardAvoidingView,
} from "react-native";
import { router } from "expo-router";
import {
  Calendar,
  Clock,
  MapPin,
  Users,
  X,
  ArrowLeft,
} from "lucide-react-native";
import DateTimePicker from "@react-native-community/datetimepicker";
import { supabase } from "@/lib/supabase";
import { useAuthStore } from "@/store/authStore";
import { SafeAreaView } from "react-native-safe-area-context";
import { LinearGradient } from "expo-linear-gradient";

export default function CreateEventScreen() {
  const { user, currentCommunity } = useAuthStore();
  const [loading, setLoading] = useState(false);

  const [eventData, setEventData] = useState({
    title: "",
    description: "",
    location: "",
    eventDate: new Date(),
    eventTime: new Date(),
    maxAttendees: "",
    is18Plus: false,
  });

  const [showDatePicker, setShowDatePicker] = useState(false);
  const [showTimePicker, setShowTimePicker] = useState(false);

  const handleCreateEvent = async () => {
    // Validation
    if (!eventData.title.trim()) {
      Alert.alert("Error", "Please enter an event title");
      return;
    }

    if (!eventData.location.trim()) {
      Alert.alert("Error", "Please enter event location");
      return;
    }

    setLoading(true);
    try {
      // Combine date and time
      const eventDateTime = new Date(eventData.eventDate);
      eventDateTime.setHours(eventData.eventTime.getHours());
      eventDateTime.setMinutes(eventData.eventTime.getMinutes());

      const { error } = await supabase.from("events").insert({
        community_id: currentCommunity?.id,
        created_by: user?.id,
        title: eventData.title.trim(),
        description: eventData.description.trim() || null,
        location: eventData.location.trim(),
        event_date: eventDateTime.toISOString(),
        is_18_plus: eventData.is18Plus,
      });

      if (error) throw error;

      // Award points
      await supabase.rpc("award_points", {
        p_user_id: user?.id,
        p_points: 10,
        p_action_type: "create_event",
        p_description: "Created an event",
      });

      Alert.alert("Success", "Event created successfully!");
      router.back();
    } catch (error: any) {
      console.error("Error creating event:", error);
      Alert.alert("Error", error.message || "Failed to create event");
    } finally {
      setLoading(false);
    }
  };

  return (
    <LinearGradient
      colors={["#667eea", "#764ba2"]}
      start={{ x: 0, y: 0 }}
      end={{ x: 1, y: 1 }}
      style={{ flex: 1 }}
    >
      <SafeAreaView style={{ flex: 1 }}>
        <KeyboardAvoidingView
          behavior={Platform.OS === "ios" ? "padding" : "height"}
          style={{ flex: 1 }}
        >
          {/* Header */}
          <View className="flex-row justify-between items-center px-6 py-4">
            <TouchableOpacity onPress={() => router.back()}>
              <ArrowLeft size={24} color="#fff" />
            </TouchableOpacity>
            <Text className="text-xl font-bold text-white">Create Event</Text>
            <TouchableOpacity onPress={handleCreateEvent} disabled={loading}>
              <Text className="text-lg font-semibold text-white">
                {loading ? "..." : "Create"}
              </Text>
            </TouchableOpacity>
          </View>

          <ScrollView className="flex-1 px-6">
            {/* Title */}
            <View className="mb-4">
              <Text className="text-base font-semibold text-white mb-2">
                Event Title *
              </Text>
              <TextInput
                value={eventData.title}
                onChangeText={(text) =>
                  setEventData({ ...eventData, title: text })
                }
                placeholder="Enter event title"
                placeholderTextColor="rgba(255,255,255,0.5)"
                className="bg-white/10 rounded-2xl px-4 py-3 text-white border border-white/20"
              />
            </View>

            {/* Description */}
            <View className="mb-4">
              <Text className="text-base font-semibold text-white mb-2">
                Description
              </Text>
              <TextInput
                value={eventData.description}
                onChangeText={(text) =>
                  setEventData({ ...eventData, description: text })
                }
                placeholder="Tell us about the event"
                placeholderTextColor="rgba(255,255,255,0.5)"
                multiline
                numberOfLines={4}
                className="bg-white/10 rounded-2xl px-4 py-3 text-white border border-white/20"
                style={{ minHeight: 100, textAlignVertical: "top" }}
              />
            </View>

            {/* Location */}
            <View className="mb-4">
              <Text className="text-base font-semibold text-white mb-2">
                Location *
              </Text>
              <TextInput
                value={eventData.location}
                onChangeText={(text) =>
                  setEventData({ ...eventData, location: text })
                }
                placeholder="Event location or venue"
                placeholderTextColor="rgba(255,255,255,0.5)"
                className="bg-white/10 rounded-2xl px-4 py-3 text-white border border-white/20"
              />
            </View>

            {/* Date */}
            <View className="mb-4">
              <Text className="text-base font-semibold text-white mb-2">
                Event Date *
              </Text>
              <TouchableOpacity
                onPress={() => setShowDatePicker(true)}
                className="bg-white/10 rounded-2xl px-4 py-3 border border-white/20 flex-row items-center justify-between"
              >
                <Text className="text-white">
                  {eventData.eventDate.toLocaleDateString()}
                </Text>
                <Calendar size={20} color="white" />
              </TouchableOpacity>
            </View>

            {/* Time */}
            <View className="mb-4">
              <Text className="text-base font-semibold text-white mb-2">
                Event Time *
              </Text>
              <TouchableOpacity
                onPress={() => setShowTimePicker(true)}
                className="bg-white/10 rounded-2xl px-4 py-3 border border-white/20 flex-row items-center justify-between"
              >
                <Text className="text-white">
                  {eventData.eventTime.toLocaleTimeString([], {
                    hour: "2-digit",
                    minute: "2-digit",
                  })}
                </Text>
                <Clock size={20} color="white" />
              </TouchableOpacity>
            </View>

            {/* Max Attendees */}
            <View className="mb-4">
              <Text className="text-base font-semibold text-white mb-2">
                Max Attendees (Optional)
              </Text>
              <TextInput
                value={eventData.maxAttendees}
                onChangeText={(text) =>
                  setEventData({
                    ...eventData,
                    maxAttendees: text.replace(/[^0-9]/g, ""),
                  })
                }
                placeholder="Leave empty for unlimited"
                placeholderTextColor="rgba(255,255,255,0.5)"
                keyboardType="number-pad"
                className="bg-white/10 rounded-2xl px-4 py-3 text-white border border-white/20"
              />
            </View>

            {/* 18+ Toggle */}
            <View className="mb-6">
              <View className="bg-white/10 rounded-2xl px-4 py-4 border border-white/20 flex-row items-center justify-between">
                <View className="flex-1 mr-4">
                  <Text className="text-base font-semibold text-white mb-1">
                    18+ Event
                  </Text>
                  <Text className="text-sm text-white/70">
                    Restrict to adult users only
                  </Text>
                </View>
                <Switch
                  value={eventData.is18Plus}
                  onValueChange={(value) =>
                    setEventData({ ...eventData, is18Plus: value })
                  }
                  trackColor={{
                    false: "#767577",
                    true: "#a78bfa",
                  }}
                  thumbColor={eventData.is18Plus ? "#fff" : "#f4f3f4"}
                />
              </View>
            </View>

            <View className="pb-8">
              <Text className="text-white/60 text-sm text-center">
                💡 Events are location-based and visible to your community
                members
              </Text>
            </View>
          </ScrollView>

          {/* Date Picker Modal for iOS */}
          {showDatePicker && Platform.OS === "ios" && (
            <Modal
              transparent
              animationType="slide"
              visible={showDatePicker}
              onRequestClose={() => setShowDatePicker(false)}
            >
              <View className="flex-1 justify-end">
                <TouchableOpacity
                  className="flex-1 bg-black/50"
                  activeOpacity={1}
                  onPress={() => setShowDatePicker(false)}
                />
                <View className="bg-white rounded-t-3xl p-4">
                  <View className="flex-row justify-between items-center mb-2">
                    <TouchableOpacity onPress={() => setShowDatePicker(false)}>
                      <Text className="text-purple-600 text-lg font-semibold">
                        Cancel
                      </Text>
                    </TouchableOpacity>
                    <Text className="text-lg font-bold">Select Date</Text>
                    <TouchableOpacity onPress={() => setShowDatePicker(false)}>
                      <Text className="text-purple-600 text-lg font-semibold">
                        Done
                      </Text>
                    </TouchableOpacity>
                  </View>
                  <DateTimePicker
                    value={eventData.eventDate}
                    mode="date"
                    display="spinner"
                    minimumDate={new Date()}
                    onChange={(event, selectedDate) => {
                      if (selectedDate) {
                        setEventData({ ...eventData, eventDate: selectedDate });
                      }
                    }}
                    textColor="#000000"
                    style={{ height: 200, width: "100%" }}
                  />
                </View>
              </View>
            </Modal>
          )}

          {/* Date Picker for Android */}
          {showDatePicker && Platform.OS === "android" && (
            <DateTimePicker
              value={eventData.eventDate}
              mode="date"
              display="default"
              minimumDate={new Date()}
              onChange={(event, selectedDate) => {
                setShowDatePicker(false);
                if (selectedDate) {
                  setEventData({ ...eventData, eventDate: selectedDate });
                }
              }}
            />
          )}

          {/* Time Picker Modal for iOS */}
          {showTimePicker && Platform.OS === "ios" && (
            <Modal
              transparent
              animationType="slide"
              visible={showTimePicker}
              onRequestClose={() => setShowTimePicker(false)}
            >
              <View className="flex-1 justify-end">
                <TouchableOpacity
                  className="flex-1 bg-black/50"
                  activeOpacity={1}
                  onPress={() => setShowTimePicker(false)}
                />
                <View className="bg-white rounded-t-3xl p-4">
                  <View className="flex-row justify-between items-center mb-2">
                    <TouchableOpacity onPress={() => setShowTimePicker(false)}>
                      <Text className="text-purple-600 text-lg font-semibold">
                        Cancel
                      </Text>
                    </TouchableOpacity>
                    <Text className="text-lg font-bold">Select Time</Text>
                    <TouchableOpacity onPress={() => setShowTimePicker(false)}>
                      <Text className="text-purple-600 text-lg font-semibold">
                        Done
                      </Text>
                    </TouchableOpacity>
                  </View>
                  <DateTimePicker
                    value={eventData.eventTime}
                    mode="time"
                    display="spinner"
                    onChange={(event, selectedTime) => {
                      if (selectedTime) {
                        setEventData({ ...eventData, eventTime: selectedTime });
                      }
                    }}
                    textColor="#000000"
                    style={{ height: 200, width: "100%" }}
                  />
                </View>
              </View>
            </Modal>
          )}

          {/* Time Picker for Android */}
          {showTimePicker && Platform.OS === "android" && (
            <DateTimePicker
              value={eventData.eventTime}
              mode="time"
              display="default"
              onChange={(event, selectedTime) => {
                setShowTimePicker(false);
                if (selectedTime) {
                  setEventData({ ...eventData, eventTime: selectedTime });
                }
              }}
            />
          )}
        </KeyboardAvoidingView>
      </SafeAreaView>
    </LinearGradient>
  );
}

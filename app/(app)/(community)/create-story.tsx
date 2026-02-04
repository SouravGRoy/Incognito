import React, { useState } from "react";
import {
  View,
  Text,
  TouchableOpacity,
  Image,
  Alert,
  Switch,
  ActivityIndicator,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
} from "react-native";
import { router } from "expo-router";
import { ArrowLeft, Upload, X } from "lucide-react-native";
import * as ImagePicker from "expo-image-picker";
import * as FileSystem from "expo-file-system/legacy";
import { supabase } from "@/lib/supabase";
import { useAuthStore } from "@/store/authStore";
import { SafeAreaView } from "react-native-safe-area-context";
import { LinearGradient } from "expo-linear-gradient";

export default function CreateStoryScreen() {
  const { user, currentCommunity } = useAuthStore();
  const [mediaUri, setMediaUri] = useState<string | null>(null);
  const [mediaType, setMediaType] = useState<"image" | "video" | null>(null);
  const [isAnonymous, setIsAnonymous] = useState(false);
  const [loading, setLoading] = useState(false);

  const pickMedia = async () => {
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();

    if (status !== "granted") {
      Alert.alert(
        "Permission needed",
        "Please grant camera roll permissions to upload media.",
      );
      return;
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ["images", "videos"],
      allowsEditing: true,
      aspect: [9, 16],
      quality: 0.7, // Reduced quality for faster uploads
      videoMaxDuration: 30,
      allowsMultipleSelection: false,
      selectionLimit: 1,
      exif: false,
    });

    if (!result.canceled && result.assets[0]) {
      const asset = result.assets[0];
      setMediaUri(asset.uri);
      setMediaType(asset.type === "video" ? "video" : "image");
    }
  };

  const handleCreateStory = async () => {
    if (!mediaUri || !mediaType) {
      Alert.alert("Error", "Please select an image or video");
      return;
    }

    setLoading(true);
    try {
      // Upload media to stories bucket
      const fileExt = mediaUri.split(".").pop();
      const fileName = `${user?.id}-${Date.now()}.${fileExt}`;

      // Use FormData for more reliable uploads
      const formData = new FormData();
      formData.append("file", {
        uri: mediaUri,
        type: mediaType === "video" ? `video/${fileExt}` : `image/${fileExt}`,
        name: fileName,
      } as any);

      // Upload with retry logic
      let uploadSuccess = false;
      let uploadData;
      let attempts = 0;
      const maxAttempts = 3;

      while (!uploadSuccess && attempts < maxAttempts) {
        attempts++;
        try {
          const { data, error } = await supabase.storage
            .from("stories")
            .upload(fileName, formData, {
              contentType:
                mediaType === "video" ? `video/${fileExt}` : `image/${fileExt}`,
              upsert: false,
            });

          if (error) {
            if (attempts < maxAttempts) {
              console.log(`Upload attempt ${attempts} failed, retrying...`);
              await new Promise((resolve) =>
                setTimeout(resolve, 1000 * attempts),
              );
              continue;
            }
            throw error;
          }

          uploadData = data;
          uploadSuccess = true;
        } catch (error: any) {
          if (attempts >= maxAttempts) {
            console.error("Upload error after retries:", error);
            throw new Error(
              "Upload failed. Please check your internet connection and try again.",
            );
          }
        }
      }

      console.log("Upload successful:", uploadData);

      const { data: urlData } = supabase.storage
        .from("stories")
        .getPublicUrl(fileName);

      console.log("Public URL:", urlData.publicUrl);

      // Calculate expiry (24 hours from now)
      const expiresAt = new Date();
      expiresAt.setHours(expiresAt.getHours() + 24);

      // Create story
      const { error } = await supabase.from("stories").insert({
        user_id: user?.id,
        community_id: currentCommunity?.id,
        media_url: urlData.publicUrl,
        media_type: mediaType,
        is_anonymous: isAnonymous,
        expires_at: expiresAt.toISOString(),
      });

      if (error) throw error;

      // Award points
      await supabase.rpc("award_points", {
        p_user_id: user?.id,
        p_points: 3,
        p_action_type: "story",
        p_description: "Created a story",
      });

      Alert.alert("Success", "Story posted successfully!");
      router.back();
    } catch (error: any) {
      console.error("Error creating story:", error);
      Alert.alert(
        "Upload Failed",
        error.message ||
          "Failed to upload story. Please check your internet connection and try again.",
      );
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
        {/* Header */}
        <View className="flex-row justify-between items-center px-6 py-4">
          <TouchableOpacity onPress={() => router.back()}>
            <ArrowLeft size={24} color="#fff" />
          </TouchableOpacity>
          <Text className="text-xl font-bold text-white">Create Story</Text>
          <TouchableOpacity onPress={handleCreateStory} disabled={loading}>
            <Text className="text-lg font-semibold text-white">
              {loading ? "..." : "Post"}
            </Text>
          </TouchableOpacity>
        </View>

        {/* Content */}
        <ScrollView
          className="flex-1 px-6"
          contentContainerStyle={{ paddingBottom: 120 }}
          showsVerticalScrollIndicator={false}
        >
          {mediaUri ? (
            <View className="items-center justify-center py-6">
              {/* Preview */}
              <View className="w-full aspect-[9/16] max-h-[500px] rounded-3xl overflow-hidden relative">
                <Image
                  source={{ uri: mediaUri }}
                  className="w-full h-full"
                  resizeMode="cover"
                />
                <TouchableOpacity
                  onPress={() => setMediaUri(null)}
                  className="absolute top-4 right-4 bg-black/50 p-2 rounded-full"
                >
                  <X size={20} color="#fff" />
                </TouchableOpacity>
              </View>

              {/* Anonymous Toggle */}
              <View className="mt-6 bg-white/10 rounded-2xl px-4 py-4 border border-white/20 flex-row items-center justify-between w-full">
                <View className="flex-1 mr-4">
                  <Text className="text-base font-semibold text-white mb-1">
                    Post Anonymously
                  </Text>
                  <Text className="text-sm text-white/70">
                    Your identity will be hidden
                  </Text>
                </View>
                <Switch
                  value={isAnonymous}
                  onValueChange={setIsAnonymous}
                  trackColor={{
                    false: "#767577",
                    true: "#a78bfa",
                  }}
                  thumbColor={isAnonymous ? "#fff" : "#f4f3f4"}
                />
              </View>
            </View>
          ) : (
            <View className="flex-1 items-center justify-center py-20">
              <TouchableOpacity
                onPress={pickMedia}
                className="bg-white/10 rounded-3xl px-8 py-6 border-2 border-white/30 border-dashed items-center"
              >
                <Upload size={48} color="rgba(255,255,255,0.8)" />
                <Text className="text-white text-lg font-semibold mt-4">
                  Upload Photo or Video
                </Text>
                <Text className="text-white/60 text-sm mt-2">
                  Videos max 30 seconds
                </Text>
              </TouchableOpacity>
            </View>
          )}
        </ScrollView>
      </SafeAreaView>
    </LinearGradient>
  );
}

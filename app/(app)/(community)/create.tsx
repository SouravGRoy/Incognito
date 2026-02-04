import React, { useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  Modal,
  TouchableOpacity,
  ScrollView,
  TextInput,
  Image,
  Alert,
  Switch,
} from "react-native";
import { useRouter } from "expo-router";
import * as ImagePicker from "expo-image-picker";
import { Ionicons } from "@expo/vector-icons";
import { GradientBackground } from "../../../src/components/GradientBackground";
import { GlassCard } from "../../../src/components/GlassCard";
import { Button } from "../../../src/components/Button";
import { supabase } from "../../../src/lib/supabase";
import { useAuthStore } from "../../../src/store/authStore";
import {
  SPACING,
  FONT_SIZES,
  COLORS,
  BORDER_RADIUS,
  SHADOWS,
} from "../../../src/constants/theme";
import { SafeAreaView } from "react-native-safe-area-context";

export default function CreateScreen() {
  const router = useRouter();
  const { user, currentCommunity } = useAuthStore();
  const [modalVisible, setModalVisible] = useState(false);
  const [createType, setCreateType] = useState<"post" | "event" | null>(null);

  // Post state
  const [content, setContent] = useState("");
  const [mediaUri, setMediaUri] = useState<string | null>(null);
  const [isAnonymous, setIsAnonymous] = useState(false);
  const [loading, setLoading] = useState(false);

  const pickMedia = async () => {
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.All,
      allowsEditing: true,
      quality: 0.8,
    });

    if (!result.canceled) {
      setMediaUri(result.assets[0].uri);
    }
  };

  const handleCreatePost = async () => {
    if (!content.trim() && !mediaUri) {
      Alert.alert("Error", "Please add some content or media");
      return;
    }

    setLoading(true);
    try {
      let mediaUrl = null;

      // Upload media if exists
      if (mediaUri) {
        const ext = mediaUri.split(".").pop();
        const fileName = `${Date.now()}.${ext}`;
        const formData = new FormData();
        formData.append("file", {
          uri: mediaUri,
          name: fileName,
          type: `image/${ext}`,
        } as any);

        const { data: uploadData, error: uploadError } = await supabase.storage
          .from("Posts")
          .upload(fileName, formData);

        if (uploadError) throw uploadError;

        const { data: urlData } = supabase.storage
          .from("Posts")
          .getPublicUrl(fileName);

        mediaUrl = urlData.publicUrl;
      }

      // Create post
      const { error } = await supabase.from("posts").insert({
        community_id: currentCommunity?.id,
        user_id: user?.id,
        content: content.trim() || null,
        media_urls: mediaUrl ? [mediaUrl] : null,
        media_type: mediaUrl ? "image" : "text",
        is_anonymous: isAnonymous,
      });

      if (error) throw error;

      // Award points
      await supabase.rpc("award_points", {
        p_user_id: user?.id,
        p_points: 5,
        p_action_type: "post",
        p_description: "Created a post",
      });

      Alert.alert("Success", "Post created successfully!");
      setContent("");
      setMediaUri(null);
      setIsAnonymous(false);
      setModalVisible(false);
      router.back();
    } catch (error: any) {
      Alert.alert("Error", error.message);
    } finally {
      setLoading(false);
    }
  };

  const handleCreateEvent = () => {
    if (!user?.is_premium) {
      Alert.alert(
        "Premium Feature",
        "Creating events is a premium feature. Upgrade to create events!",
        [
          { text: "Cancel", style: "cancel" },
          {
            text: "Upgrade",
            onPress: () => router.push("/(app)/(community)/profile"),
          },
        ],
      );
      return;
    }
    // Navigate to event creation screen (to be implemented)
    Alert.alert("Coming Soon", "Event creation screen coming soon!");
  };

  return (
    <>
      <GradientBackground>
        <SafeAreaView style={styles.container}>
          <View style={styles.header}>
            <TouchableOpacity onPress={() => router.back()}>
              <Ionicons name="close" size={28} color={COLORS.white} />
            </TouchableOpacity>
            <Text style={styles.title}>Create</Text>
            <View style={{ width: 28 }} />
          </View>

          <ScrollView contentContainerStyle={styles.content}>
            <TouchableOpacity
              style={styles.optionCard}
              onPress={() => {
                setCreateType("post");
                setModalVisible(true);
              }}
            >
              <View style={styles.optionIcon}>
                <Ionicons name="create" size={32} color={COLORS.white} />
              </View>
              <View style={styles.optionInfo}>
                <Text style={styles.optionTitle}>Create Post</Text>
                <Text style={styles.optionDescription}>
                  Share text, photos, videos, or polls
                </Text>
              </View>
              <Ionicons name="chevron-forward" size={24} color={COLORS.white} />
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.optionCard}
              onPress={handleCreateEvent}
            >
              <View
                style={[
                  styles.optionIcon,
                  { backgroundColor: COLORS.pastel.pink },
                ]}
              >
                <Ionicons name="calendar" size={32} color={COLORS.white} />
              </View>
              <View style={styles.optionInfo}>
                <Text style={styles.optionTitle}>Create Event</Text>
                <Text style={styles.optionDescription}>
                  Organize college events
                  {!user?.is_premium && " (Premium)"}
                </Text>
              </View>
              <Ionicons name="chevron-forward" size={24} color={COLORS.white} />
            </TouchableOpacity>
          </ScrollView>
        </SafeAreaView>
      </GradientBackground>

      <Modal
        visible={modalVisible}
        animationType="slide"
        presentationStyle="pageSheet"
      >
        <GradientBackground>
          <SafeAreaView style={styles.modalContainer}>
            <View style={styles.modalHeader}>
              <TouchableOpacity onPress={() => setModalVisible(false)}>
                <Text style={styles.cancelButton}>Cancel</Text>
              </TouchableOpacity>
              <Text style={styles.modalTitle}>New Post</Text>
              <TouchableOpacity onPress={handleCreatePost} disabled={loading}>
                <Text style={[styles.postButton, loading && styles.disabled]}>
                  Post
                </Text>
              </TouchableOpacity>
            </View>

            <ScrollView style={styles.modalContent}>
              <GlassCard>
                <TextInput
                  style={styles.textArea}
                  placeholder="What's on your mind?"
                  placeholderTextColor={COLORS.gray[400]}
                  value={content}
                  onChangeText={setContent}
                  multiline
                  numberOfLines={6}
                  autoFocus
                />

                {mediaUri && (
                  <View style={styles.mediaPreview}>
                    <Image
                      source={{ uri: mediaUri }}
                      style={styles.mediaImage}
                      resizeMode="cover"
                    />
                    <TouchableOpacity
                      style={styles.removeMedia}
                      onPress={() => setMediaUri(null)}
                    >
                      <Ionicons
                        name="close-circle"
                        size={28}
                        color={COLORS.white}
                      />
                    </TouchableOpacity>
                  </View>
                )}

                <View style={styles.anonymousToggle}>
                  <Text style={styles.toggleLabel}>Post Anonymously</Text>
                  <Switch
                    value={isAnonymous}
                    onValueChange={setIsAnonymous}
                    trackColor={{
                      false: COLORS.gray[300],
                      true: COLORS.pastel.lavender,
                    }}
                    thumbColor={COLORS.white}
                  />
                </View>

                <View style={styles.actions}>
                  <TouchableOpacity
                    style={styles.actionButton}
                    onPress={pickMedia}
                  >
                    <Ionicons name="image" size={24} color={COLORS.white} />
                    <Text style={styles.actionText}>Photo/Video</Text>
                  </TouchableOpacity>
                </View>
              </GlassCard>
            </ScrollView>
          </SafeAreaView>
        </GradientBackground>
      </Modal>
    </>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    padding: SPACING.xl,
  },
  title: {
    fontSize: FONT_SIZES.xxl,
    fontWeight: "800",
    color: COLORS.white,
  },
  content: {
    padding: SPACING.xl,
    gap: SPACING.md,
  },
  optionCard: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "rgba(255, 255, 255, 0.2)",
    padding: SPACING.lg,
    borderRadius: BORDER_RADIUS.lg,
    gap: SPACING.md,
  },
  optionIcon: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: COLORS.pastel.lavender,
    alignItems: "center",
    justifyContent: "center",
  },
  optionInfo: {
    flex: 1,
  },
  optionTitle: {
    fontSize: FONT_SIZES.lg,
    fontWeight: "700",
    color: COLORS.white,
    marginBottom: SPACING.xs,
  },
  optionDescription: {
    fontSize: FONT_SIZES.sm,
    color: COLORS.white,
    opacity: 0.9,
  },
  modalContainer: {
    flex: 1,
  },
  modalHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    padding: SPACING.lg,
    borderBottomWidth: 1,
    borderBottomColor: "rgba(255, 255, 255, 0.2)",
  },
  modalTitle: {
    fontSize: FONT_SIZES.lg,
    fontWeight: "700",
    color: COLORS.white,
  },
  cancelButton: {
    fontSize: FONT_SIZES.md,
    color: COLORS.white,
  },
  postButton: {
    fontSize: FONT_SIZES.md,
    fontWeight: "600",
    color: COLORS.white,
  },
  disabled: {
    opacity: 0.5,
  },
  modalContent: {
    flex: 1,
    padding: SPACING.lg,
  },
  textArea: {
    fontSize: FONT_SIZES.md,
    color: COLORS.gray[900],
    minHeight: 150,
    textAlignVertical: "top",
  },
  mediaPreview: {
    marginTop: SPACING.md,
    position: "relative",
  },
  mediaImage: {
    width: "100%",
    height: 200,
    borderRadius: BORDER_RADIUS.md,
  },
  removeMedia: {
    position: "absolute",
    top: SPACING.sm,
    right: SPACING.sm,
  },
  anonymousToggle: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingVertical: SPACING.md,
    borderTopWidth: 1,
    borderTopColor: COLORS.gray[200],
    marginTop: SPACING.md,
  },
  toggleLabel: {
    fontSize: FONT_SIZES.md,
    fontWeight: "600",
    color: COLORS.white,
  },
  actions: {
    flexDirection: "row",
    gap: SPACING.md,
    paddingTop: SPACING.md,
    borderTopWidth: 1,
    borderTopColor: COLORS.gray[200],
  },
  actionButton: {
    flexDirection: "row",
    alignItems: "center",
    gap: SPACING.xs,
    padding: SPACING.sm,
  },
  actionText: {
    fontSize: FONT_SIZES.sm,
    fontWeight: "600",
    color: COLORS.white,
  },
});

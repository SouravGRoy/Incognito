import React, { useEffect, useState } from "react";
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  Image,
  FlatList,
  Alert,
  Modal,
  TextInput,
  KeyboardAvoidingView,
  Platform,
} from "react-native";
import { useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { Settings2, ChevronRight } from "lucide-react-native";
import * as ImagePicker from "expo-image-picker";
import { GradientBackground } from "../../../src/components/GradientBackground";
import { Avatar } from "../../../src/components/Avatar";
import { Button } from "../../../src/components/Button";
import { supabase } from "../../../src/lib/supabase";
import { useAuthStore } from "../../../src/store/authStore";
import { Post } from "../../../src/types";
import { COLORS } from "../../../src/constants/theme";
import { SafeAreaView } from "react-native-safe-area-context";

export default function ProfileScreen() {
  const router = useRouter();
  const { user, signOut } = useAuthStore();
  const [posts, setPosts] = useState<Post[]>([]);
  const [photos, setPhotos] = useState<string[]>([]);
  const [backgroundImage, setBackgroundImage] = useState<string | undefined>(
    user?.cover_photo,
  );
  const [editModalVisible, setEditModalVisible] = useState(false);
  const [editForm, setEditForm] = useState({
    name: user?.name || "",
    username: user?.username || "",
    bio: user?.bio || "",
    hashtags: user?.interest_hashtags?.join(", ") || "",
  });
  const [saving, setSaving] = useState(false);
  const [stats, setStats] = useState({
    postsCount: 0,
    followersCount: 0,
    followingCount: 0,
  });

  useEffect(() => {
    if (user) {
      fetchUserData();
    }
  }, [user]);

  const fetchUserData = async () => {
    if (!user) return;

    try {
      // Fetch posts
      const { data: postsData } = await supabase
        .from("posts")
        .select("*")
        .eq("user_id", user.id)
        .order("created_at", { ascending: false })
        .limit(20);

      if (postsData) {
        setPosts(postsData as Post[]);

        // Extract photos
        const photoUrls = postsData
          .filter((p) => p.media_urls && p.media_urls.length > 0)
          .flatMap((p) => p.media_urls || []);
        setPhotos(photoUrls);
      }

      // Fetch stats
      const [postsCount, followersCount, followingCount] = await Promise.all([
        supabase
          .from("posts")
          .select("id", { count: "exact", head: true })
          .eq("user_id", user.id),
        supabase
          .from("follows")
          .select("id", { count: "exact", head: true })
          .eq("following_id", user.id),
        supabase
          .from("follows")
          .select("id", { count: "exact", head: true })
          .eq("follower_id", user.id),
      ]);

      setStats({
        postsCount: postsCount.count || 0,
        followersCount: followersCount.count || 0,
        followingCount: followingCount.count || 0,
      });
    } catch (error) {
      console.error("Error fetching user data:", error);
    }
  };

  const handleSignOut = () => {
    Alert.alert("Sign Out", "Are you sure you want to sign out?", [
      { text: "Cancel", style: "cancel" },
      {
        text: "Sign Out",
        style: "destructive",
        onPress: async () => {
          await signOut();
          router.replace("/(auth)/welcome");
        },
      },
    ]);
  };

  const handleUpgradePremium = () => {
    Alert.alert(
      "Go Premium",
      "Upgrade to Premium for exclusive features:\n\n• Join multiple communities\n• 48-hour anonymous chats\n• Create events\n• Extra Crush Mode\n• 3× points multiplier\n• Premium badge",
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Upgrade",
          onPress: () => {
            // Implement payment flow
            Alert.alert("Coming Soon", "Payment integration coming soon!");
          },
        },
      ],
    );
  };

  const pickBackgroundImage = async () => {
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();

    if (status !== "granted") {
      Alert.alert(
        "Permission needed",
        "Please grant camera roll permissions to upload images.",
      );
      return;
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: true,
      aspect: [16, 9],
      quality: 0.8,
    });

    if (!result.canceled && result.assets[0]) {
      const imageUri = result.assets[0].uri;
      setBackgroundImage(imageUri);

      // Upload to Supabase
      try {
        const fileExt = imageUri.split(".").pop();
        const fileName = `${user?.id}-cover-${Date.now()}.${fileExt}`;

        const formData = new FormData();
        formData.append("file", {
          uri: imageUri,
          type: `image/${fileExt}`,
          name: fileName,
        } as any);

        const { data, error } = await supabase.storage
          .from("profiles")
          .upload(fileName, formData);

        if (error) {
          console.error("Background image upload error:", error);
          Alert.alert(
            "Upload Failed",
            "Failed to upload your background image. Please try again or choose a different image.",
          );
          setBackgroundImage(undefined);
          return;
        }

        const { data: urlData } = supabase.storage
          .from("profiles")
          .getPublicUrl(fileName);

        // Update user profile
        const { error: updateError } = await supabase
          .from("users")
          .update({ cover_photo: urlData.publicUrl })
          .eq("id", user?.id);

        if (updateError) {
          console.error("Profile update error:", updateError);
          Alert.alert(
            "Update Failed",
            "Background image uploaded but failed to update your profile. Please try again.",
          );
          setBackgroundImage(undefined);
          return;
        }

        Alert.alert("Success", "Background image updated!");
        fetchUserData();
      } catch (error) {
        console.error("Error uploading background:", error);
        Alert.alert(
          "Upload Failed",
          "Unable to upload background image. Please check your internet connection and try again.",
        );
        setBackgroundImage(undefined);
      }
    }
  };

  const pickProfilePicture = async () => {
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();

    if (status !== "granted") {
      Alert.alert("Permission needed", "Please grant camera roll permissions.");
      return;
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.8,
    });

    if (!result.canceled && result.assets[0]) {
      const imageUri = result.assets[0].uri;

      try {
        const fileExt = imageUri.split(".").pop();
        const fileName = `${user?.id}-profile-${Date.now()}.${fileExt}`;

        const formData = new FormData();
        formData.append("file", {
          uri: imageUri,
          type: `image/${fileExt}`,
          name: fileName,
        } as any);

        const { data, error } = await supabase.storage
          .from("profiles")
          .upload(fileName, formData);

        if (error) {
          console.error("Profile picture upload error:", error);
          Alert.alert(
            "Upload Failed",
            "Failed to upload your profile picture. Please try again or choose a different image.",
          );
          return;
        }

        const { data: urlData } = supabase.storage
          .from("profiles")
          .getPublicUrl(fileName);

        const { error: updateError } = await supabase
          .from("users")
          .update({ profile_picture: urlData.publicUrl })
          .eq("id", user?.id);

        if (updateError) {
          console.error("Profile update error:", updateError);
          Alert.alert(
            "Update Failed",
            "Profile picture uploaded but failed to update your profile. Please try again.",
          );
          return;
        }

        Alert.alert("Success", "Profile picture updated!");
        fetchUserData();
      } catch (error) {
        console.error("Error uploading profile picture:", error);
        Alert.alert(
          "Upload Failed",
          "Unable to upload profile picture. Please check your internet connection and try again.",
        );
      }
    }
  };

  const handleSaveProfile = async () => {
    if (!editForm.name.trim()) {
      Alert.alert("Error", "Name is required");
      return;
    }

    setSaving(true);
    try {
      const hashtags = editForm.hashtags
        .split(",")
        .map((tag) => tag.trim())
        .filter((tag) => tag.length > 0);

      const { error } = await supabase
        .from("users")
        .update({
          name: editForm.name.trim(),
          username: editForm.username.trim() || null,
          bio: editForm.bio.trim() || null,
          interest_hashtags: hashtags.length > 0 ? hashtags : null,
        })
        .eq("id", user?.id);

      if (error) throw error;

      Alert.alert("Success", "Profile updated successfully!");
      setEditModalVisible(false);
      fetchUserData();
    } catch (error: any) {
      console.error("Error updating profile:", error);
      Alert.alert("Error", error.message || "Failed to update profile");
    } finally {
      setSaving(false);
    }
  };

  const renderPost = ({ item }: { item: Post }) => (
    <TouchableOpacity className="flex-1 aspect-square relative">
      {item.media_urls && item.media_urls.length > 0 ? (
        <Image
          source={{ uri: item.media_urls[0] }}
          className="w-full h-full"
          resizeMode="cover"
        />
      ) : (
        <View
          className="w-full h-full p-2 justify-center"
          style={{ backgroundColor: COLORS.pastel.lavender }}
        >
          <Text className="text-sm text-white text-center" numberOfLines={4}>
            {item.content}
          </Text>
        </View>
      )}
      <View className="absolute bottom-0 left-0 right-0 flex-row gap-4 p-2 bg-black/50">
        <View className="flex-row items-center gap-1">
          <Ionicons name="heart" size={16} color={COLORS.white} />
          <Text className="text-xs text-white font-semibold">
            {item.likes_count}
          </Text>
        </View>
        <View className="flex-row items-center gap-1">
          <Ionicons name="chatbubble" size={16} color={COLORS.white} />
          <Text className="text-xs text-white font-semibold">
            {item.comments_count}
          </Text>
        </View>
      </View>
    </TouchableOpacity>
  );

  const renderPhoto = ({ item, index }: { item: string; index: number }) => {
    const displayPhotos = photos.slice(0, 5);
    const remainingCount = photos.length - 5;

    if (index === 4 && remainingCount > 0) {
      return (
        <TouchableOpacity className="flex-1 aspect-square bg-white/10 items-center justify-center rounded-2xl">
          <Text className="text-4xl font-bold text-white">
            +{remainingCount}
          </Text>
        </TouchableOpacity>
      );
    }

    return (
      <TouchableOpacity className="flex-1 aspect-square rounded-2xl overflow-hidden">
        <Image
          source={{ uri: item }}
          className="w-full h-full"
          resizeMode="cover"
        />
      </TouchableOpacity>
    );
  };

  return (
    <GradientBackground>
      <SafeAreaView className="flex-1">
        <ScrollView showsVerticalScrollIndicator={false} className="flex-1">
          {/* Header */}
          <View className="flex-row justify-between p-6">
            <TouchableOpacity onPress={() => router.back()}>
              <Ionicons name="chevron-back" size={28} color={COLORS.white} />
            </TouchableOpacity>
            <TouchableOpacity onPress={handleSignOut}>
              <Ionicons name="log-out-outline" size={28} color={COLORS.white} />
            </TouchableOpacity>
          </View>

          <View className="px-6 ">
            {/* Main Profile Card */}
            <View className="bg-white/10 backdrop-blur-xl rounded-3xl overflow-hidden border border-white/20 mb-6 ">
              {/* Background/Cover Image */}
              <TouchableOpacity
                onPress={pickBackgroundImage}
                activeOpacity={0.8}
              >
                {backgroundImage || user?.cover_photo ? (
                  <Image
                    source={{ uri: backgroundImage || user?.cover_photo }}
                    className="w-full h-40"
                    resizeMode="cover"
                  />
                ) : (
                  <View className="w-full h-36 bg-gradient-to-r from-purple-400 to-pink-400" />
                )}
              </TouchableOpacity>

              {/* Avatar - Overlapping */}
              <View className="items-center -mt-16 mb-4">
                <View className=" rounded-full bg-white">
                  <Avatar
                    uri={user?.profile_picture}
                    name={user?.name || ""}
                    anonymousId={user?.anonymous_id || ""}
                    size={100}
                    badge={user?.is_premium ? "premium" : undefined}
                  />
                </View>
              </View>

              {/* User Info */}
              <View className="items-center px-6 pb-6">
                <Text className="text-2xl font-bold text-white mb-1">
                  @{user?.name}
                </Text>

                {user?.username && (
                  <Text className="text-base text-gray-600 mb-2">
                    @{user.username}
                  </Text>
                )}

                <Text className="text-sm text-slate-100 font-medium mb-2">
                  {user?.anonymous_id}
                </Text>

                {/* Hashtags */}
                {user?.interest_hashtags &&
                  user.interest_hashtags.length > 0 && (
                    <View className="flex-row flex-wrap gap-2 mb-6 justify-center">
                      {user.interest_hashtags.slice(0, 3).map((tag, index) => (
                        <View
                          key={index}
                          className="bg-purple-100 px-4 py-2 rounded-full"
                        >
                          <Text className="text-sm text-gray-800 font-semibold">
                            #{tag}
                          </Text>
                        </View>
                      ))}
                    </View>
                  )}

                {/* Edit Profile Button with Settings */}
                <View className="flex-row items-center gap-3 w-full mb-6">
                  <TouchableOpacity
                    className="flex-1 bg-purple-100 py-3 rounded-full items-center"
                    onPress={() => {
                      setEditForm({
                        name: user?.name || "",
                        username: user?.username || "",
                        bio: user?.bio || "",
                        hashtags: user?.interest_hashtags?.join(", ") || "",
                      });
                      setEditModalVisible(true);
                    }}
                  >
                    <Text className="text-base font-semibold text-gray-800">
                      Edit profile
                    </Text>
                  </TouchableOpacity>
                  <TouchableOpacity className="bg-purple-100 p-3 rounded-full">
                    <Settings2 size={20} color="#1F2937" />
                  </TouchableOpacity>
                </View>

                {/* Stats */}
                <View className="flex-row justify-around w-full">
                  <TouchableOpacity
                    className="items-center"
                    activeOpacity={0.7}
                  >
                    <Text className="text-2xl font-bold text-white">
                      {stats.postsCount}
                    </Text>
                    <Text className="text-sm text-white">posts</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    className="items-center"
                    activeOpacity={0.7}
                    onPress={() =>
                      router.push(`/(app)/(community)/followers/${user?.id}`)
                    }
                  >
                    <Text className="text-2xl font-bold text-white">
                      {stats.followersCount > 1000
                        ? `${(stats.followersCount / 1000).toFixed(0)}k`
                        : stats.followersCount}
                    </Text>
                    <Text className="text-sm text-white">followers</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    className="items-center"
                    activeOpacity={0.7}
                    onPress={() =>
                      router.push(`/(app)/(community)/following/${user?.id}`)
                    }
                  >
                    <Text className="text-2xl font-bold text-white">
                      {stats.followingCount}
                    </Text>
                    <Text className="text-sm text-white">following</Text>
                  </TouchableOpacity>
                </View>
                {user?.bio && (
                  <Text className="text-md text-white font-bold  mt-8 text-center">
                    {user.bio}
                  </Text>
                )}
              </View>
            </View>

            {/* Photos Section Card */}
            {photos.length > 0 && (
              <View className="bg-white/10 backdrop-blur-xl rounded-3xl border border-white/20 p-6">
                <View className="flex-row justify-between items-center mb-4">
                  <Text className="text-xl font-bold text-white">Photos</Text>
                  <TouchableOpacity>
                    <ChevronRight size={24} color="#1F2937" />
                  </TouchableOpacity>
                </View>

                <View className="gap-3">
                  {/* First Row - Large Image */}
                  <TouchableOpacity className="w-full h-48 rounded-2xl overflow-hidden">
                    <Image
                      source={{ uri: photos[0] }}
                      className="w-full h-full"
                      resizeMode="cover"
                    />
                  </TouchableOpacity>

                  {/* Second Row - Two Images */}
                  {photos.length > 1 && (
                    <View className="flex-row gap-3">
                      <TouchableOpacity className="flex-1 h-40 rounded-2xl overflow-hidden">
                        <Image
                          source={{ uri: photos[1] }}
                          className="w-full h-full"
                          resizeMode="cover"
                        />
                      </TouchableOpacity>
                      {photos.length > 2 && (
                        <TouchableOpacity className="flex-1 h-40 rounded-2xl overflow-hidden">
                          <Image
                            source={{ uri: photos[2] }}
                            className="w-full h-full"
                            resizeMode="cover"
                          />
                        </TouchableOpacity>
                      )}
                    </View>
                  )}

                  {/* Third Row - Two Images (one with count overlay) */}
                  {photos.length > 3 && (
                    <View className="flex-row gap-3">
                      <TouchableOpacity className="flex-1 h-40 rounded-2xl overflow-hidden">
                        <Image
                          source={{ uri: photos[3] }}
                          className="w-full h-full"
                          resizeMode="cover"
                        />
                      </TouchableOpacity>
                      {photos.length > 4 ? (
                        <TouchableOpacity className="flex-1 h-40 rounded-2xl bg-purple-100 items-center justify-center">
                          <Text className="text-4xl font-bold text-gray-800">
                            +{photos.length - 4}
                          </Text>
                        </TouchableOpacity>
                      ) : (
                        <TouchableOpacity className="flex-1 h-40 rounded-2xl overflow-hidden">
                          <Image
                            source={{ uri: photos[4] }}
                            className="w-full h-full"
                            resizeMode="cover"
                          />
                        </TouchableOpacity>
                      )}
                    </View>
                  )}
                </View>
              </View>
            )}

            {/* Premium Upgrade */}
            {!user?.is_premium && (
              <TouchableOpacity
                className="bg-white/10 backdrop-blur-xl my-4 rounded-3xl border border-white/20 p-6 "
                onPress={handleUpgradePremium}
              >
                <View className="flex-row items-center  justify-between">
                  <View>
                    <Text className="text-xl font-bold text-white mb-1">
                      Go Premium ⭐
                    </Text>
                    <Text className="text-sm text-gray-600">
                      Unlock exclusive features
                    </Text>
                  </View>
                  <ChevronRight size={24} color="#1F2937" />
                </View>
              </TouchableOpacity>
            )}
          </View>
        </ScrollView>
      </SafeAreaView>

      {/* Edit Profile Modal */}
      <Modal
        visible={editModalVisible}
        animationType="slide"
        presentationStyle="pageSheet"
        onRequestClose={() => setEditModalVisible(false)}
      >
        <GradientBackground>
          <SafeAreaView className="flex-1">
            <KeyboardAvoidingView
              behavior={Platform.OS === "ios" ? "padding" : "height"}
              className="flex-1"
            >
              <ScrollView className="flex-1">
                {/* Header */}
                <View className="flex-row justify-between items-center p-6">
                  <TouchableOpacity onPress={() => setEditModalVisible(false)}>
                    <Text className="text-lg font-semibold text-white">
                      Cancel
                    </Text>
                  </TouchableOpacity>
                  <Text className="text-xl font-bold text-white">
                    Edit Profile
                  </Text>
                  <TouchableOpacity
                    onPress={handleSaveProfile}
                    disabled={saving}
                  >
                    <Text
                      className="text-lg font-semibold"
                      style={{ color: COLORS.white }}
                    >
                      {saving ? "Saving..." : "Save"}
                    </Text>
                  </TouchableOpacity>
                </View>

                <View className="px-6 pb-6">
                  {/* Background Image */}
                  <View className="mb-6">
                    <Text className="text-base font-semibold text-white mb-3">
                      Background Image
                    </Text>
                    <TouchableOpacity
                      onPress={pickBackgroundImage}
                      className="bg-white/10 rounded-2xl overflow-hidden border border-white/20"
                    >
                      {backgroundImage || user?.cover_photo ? (
                        <Image
                          source={{ uri: backgroundImage || user?.cover_photo }}
                          className="w-full h-40"
                          resizeMode="cover"
                        />
                      ) : (
                        <View className="w-full h-40 items-center justify-center bg-white/5">
                          <Ionicons
                            name="image-outline"
                            size={40}
                            color="rgba(255,255,255,0.5)"
                          />
                          <Text className="text-white/70 mt-2">
                            Tap to add background
                          </Text>
                        </View>
                      )}
                    </TouchableOpacity>
                  </View>

                  {/* Profile Picture */}
                  <View className="mb-6">
                    <Text className="text-base font-semibold text-white mb-3">
                      Profile Picture
                    </Text>
                    <TouchableOpacity
                      onPress={pickProfilePicture}
                      className="self-center"
                    >
                      <View className="border-4 border-white rounded-full">
                        <Avatar
                          uri={user?.profile_picture}
                          name={user?.name || ""}
                          size={100}
                        />
                      </View>
                      <View className="absolute bottom-0 right-0 bg-purple-500 p-2 rounded-full border-2 border-white">
                        <Ionicons name="camera" size={20} color="white" />
                      </View>
                    </TouchableOpacity>
                  </View>

                  {/* Name */}
                  <View className="mb-4">
                    <Text className="text-base font-semibold text-white mb-2">
                      Name
                    </Text>
                    <TextInput
                      value={editForm.name}
                      onChangeText={(text) =>
                        setEditForm({ ...editForm, name: text })
                      }
                      placeholder="Enter your name"
                      placeholderTextColor="rgba(255,255,255,0.5)"
                      className="bg-white/10 rounded-2xl px-4 py-3 text-white border border-white/20"
                    />
                  </View>

                  {/* Username */}
                  <View className="mb-4">
                    <Text className="text-base font-semibold text-white mb-2">
                      Username
                    </Text>
                    <TextInput
                      value={editForm.username}
                      onChangeText={(text) =>
                        setEditForm({ ...editForm, username: text })
                      }
                      placeholder="@username"
                      placeholderTextColor="rgba(255,255,255,0.5)"
                      autoCapitalize="none"
                      className="bg-white/10 rounded-2xl px-4 py-3 text-white border border-white/20"
                    />
                  </View>

                  {/* Bio */}
                  <View className="mb-4">
                    <Text className="text-base font-semibold text-white mb-2">
                      Bio
                    </Text>
                    <TextInput
                      value={editForm.bio}
                      onChangeText={(text) =>
                        setEditForm({ ...editForm, bio: text })
                      }
                      placeholder="Tell us about yourself"
                      placeholderTextColor="rgba(255,255,255,0.5)"
                      multiline
                      numberOfLines={3}
                      className="bg-white/10 rounded-2xl px-4 py-3 text-white border border-white/20"
                      style={{ minHeight: 80, textAlignVertical: "top" }}
                    />
                  </View>

                  {/* Hashtags */}
                  <View className="mb-4">
                    <Text className="text-base font-semibold text-white mb-2">
                      Interests (comma separated)
                    </Text>
                    <TextInput
                      value={editForm.hashtags}
                      onChangeText={(text) =>
                        setEditForm({ ...editForm, hashtags: text })
                      }
                      placeholder="art, music, design"
                      placeholderTextColor="rgba(255,255,255,0.5)"
                      autoCapitalize="none"
                      className="bg-white/10 rounded-2xl px-4 py-3 text-white border border-white/20"
                    />
                    <Text className="text-white/60 text-sm mt-2">
                      Separate interests with commas
                    </Text>
                  </View>
                </View>
              </ScrollView>
            </KeyboardAvoidingView>
          </SafeAreaView>
        </GradientBackground>
      </Modal>
    </GradientBackground>
  );
}

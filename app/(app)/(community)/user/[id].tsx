import React, { useEffect, useState } from "react";
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  Image,
  Alert,
  ActivityIndicator,
} from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { ChevronRight, MessageCircle } from "lucide-react-native";
import { GradientBackground } from "@/components/GradientBackground";
import { Avatar } from "@/components/Avatar";
import { supabase } from "@/lib/supabase";
import { useAuthStore } from "@/store/authStore";
import { Post } from "@/types";
import { COLORS } from "@/constants/theme";
import { SafeAreaView } from "react-native-safe-area-context";

export default function UserProfileScreen() {
  const { id } = useLocalSearchParams();
  const router = useRouter();
  const { user: currentUser, currentCommunity } = useAuthStore();
  const [user, setUser] = useState<any>(null);
  const [posts, setPosts] = useState<Post[]>([]);
  const [photos, setPhotos] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [isFollowing, setIsFollowing] = useState(false);
  const [followLoading, setFollowLoading] = useState(false);
  const [stats, setStats] = useState({
    postsCount: 0,
    followersCount: 0,
    followingCount: 0,
  });

  useEffect(() => {
    fetchUserData();
    checkFollowStatus();
  }, [id]);

  const fetchUserData = async () => {
    try {
      // Fetch user details
      const { data: userData, error: userError } = await supabase
        .from("users")
        .select("*")
        .eq("id", id)
        .single();

      if (userError) throw userError;
      setUser(userData);

      // Fetch posts
      const { data: postsData } = await supabase
        .from("posts")
        .select("*")
        .eq("user_id", id)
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
          .eq("user_id", id),
        supabase
          .from("follows")
          .select("id", { count: "exact", head: true })
          .eq("following_id", id),
        supabase
          .from("follows")
          .select("id", { count: "exact", head: true })
          .eq("follower_id", id),
      ]);

      setStats({
        postsCount: postsCount.count || 0,
        followersCount: followersCount.count || 0,
        followingCount: followingCount.count || 0,
      });
    } catch (error) {
      console.error("Error fetching user data:", error);
    } finally {
      setLoading(false);
    }
  };

  const checkFollowStatus = async () => {
    try {
      const { data, error } = await supabase
        .from("follows")
        .select("id")
        .eq("follower_id", currentUser?.id)
        .eq("following_id", id)
        .single();

      setIsFollowing(!!data);
    } catch (error) {
      // Not following
      setIsFollowing(false);
    }
  };

  const handleFollowToggle = async () => {
    setFollowLoading(true);
    try {
      if (isFollowing) {
        // Unfollow
        await supabase
          .from("follows")
          .delete()
          .eq("follower_id", currentUser?.id)
          .eq("following_id", id);

        setIsFollowing(false);
        setStats((prev) => ({
          ...prev,
          followersCount: prev.followersCount - 1,
        }));
      } else {
        // Follow
        await supabase.from("follows").insert({
          follower_id: currentUser?.id,
          following_id: id,
        });

        setIsFollowing(true);
        setStats((prev) => ({
          ...prev,
          followersCount: prev.followersCount + 1,
        }));
      }
    } catch (error) {
      console.error("Error toggling follow:", error);
      Alert.alert("Error", "Failed to update follow status");
    } finally {
      setFollowLoading(false);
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

  if (loading) {
    return (
      <GradientBackground>
        <SafeAreaView className="flex-1 items-center justify-center">
          <ActivityIndicator size="large" color="white" />
        </SafeAreaView>
      </GradientBackground>
    );
  }

  return (
    <GradientBackground>
      <SafeAreaView className="flex-1">
        <ScrollView showsVerticalScrollIndicator={false} className="flex-1">
          {/* Header */}
          <View className="flex-row justify-between p-6">
            <TouchableOpacity onPress={() => router.back()}>
              <Ionicons name="chevron-back" size={28} color={COLORS.white} />
            </TouchableOpacity>
          </View>

          <View className="px-6">
            {/* Main Profile Card */}
            <View className="bg-white/10 backdrop-blur-xl rounded-3xl overflow-hidden border border-white/20 mb-6">
              {/* Background/Cover Image */}
              {user?.cover_photo ? (
                <Image
                  source={{ uri: user.cover_photo }}
                  className="w-full h-40"
                  resizeMode="cover"
                />
              ) : (
                <View className="w-full h-36 bg-gradient-to-r from-purple-400 to-pink-400" />
              )}

              {/* Avatar - Overlapping */}
              <View className="items-center -mt-16 mb-4">
                <View className="rounded-full bg-white">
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
                      {user.interest_hashtags
                        .slice(0, 3)
                        .map((tag: string, index: number) => (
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

                {/* Follow and Message Buttons */}
                <View className="flex-row gap-3 w-full mb-6">
                  <TouchableOpacity
                    className={`flex-1 py-3 rounded-full items-center ${
                      isFollowing
                        ? "bg-white/20 border border-white/30"
                        : "bg-purple-500"
                    }`}
                    onPress={handleFollowToggle}
                    disabled={followLoading}
                  >
                    {followLoading ? (
                      <ActivityIndicator size="small" color="white" />
                    ) : (
                      <Text className="text-base font-semibold text-white">
                        {isFollowing ? "Following ✓" : "Follow"}
                      </Text>
                    )}
                  </TouchableOpacity>

                  <TouchableOpacity
                    className="py-3 px-6 rounded-full items-center justify-center bg-white/20 border border-white/30"
                    onPress={async () => {
                      try {
                        // Check if conversation exists - fetch all conversations with these participants
                        const {
                          data: existingConversations,
                          error: queryError,
                        } = await supabase
                          .from("conversations")
                          .select(
                            "id, community_id, participant_1_id, participant_2_id",
                          )
                          .or(
                            `and(participant_1_id.eq.${currentUser?.id},participant_2_id.eq.${id}),and(participant_1_id.eq.${id},participant_2_id.eq.${currentUser?.id})`,
                          );

                        console.log(
                          "Existing conversations query result:",
                          existingConversations,
                        );
                        console.log("Query error:", queryError);
                        console.log(
                          "Current community ID:",
                          currentCommunity?.id,
                        );

                        // Filter by community_id in JavaScript
                        const existing = existingConversations?.find(
                          (conv) =>
                            conv.community_id === currentCommunity?.id ||
                            conv.community_id === null,
                        );

                        console.log("Found existing conversation:", existing);

                        if (existing) {
                          console.log(
                            "Navigating to existing conversation:",
                            existing.id,
                          );
                          router.push(`/(app)/messages/${existing.id}`);
                        } else {
                          console.log("Creating new conversation");
                          // Create new conversation with community_id
                          const { data: newConv } = await supabase
                            .from("conversations")
                            .insert({
                              community_id: currentCommunity?.id,
                              type: "private",
                              participant_1_id: currentUser?.id,
                              participant_2_id: id,
                              is_accepted: false,
                              last_message_at: new Date().toISOString(),
                            })
                            .select()
                            .single();

                          if (newConv) {
                            router.push(`/(app)/messages/${newConv.id}`);
                          }
                        }
                      } catch (error) {
                        console.error("Error opening chat:", error);
                      }
                    }}
                  >
                    <MessageCircle size={20} color={COLORS.white} />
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
                      router.push(`/(app)/(community)/followers/${id}`)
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
                      router.push(`/(app)/(community)/following/${id}`)
                    }
                  >
                    <Text className="text-2xl font-bold text-white">
                      {stats.followingCount}
                    </Text>
                    <Text className="text-sm text-white">following</Text>
                  </TouchableOpacity>
                </View>

                {user?.bio && (
                  <Text className="text-md text-white font-bold mt-8 text-center">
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
          </View>
        </ScrollView>
      </SafeAreaView>
    </GradientBackground>
  );
}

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

type FollowerUser = {
  id: string;
  name: string;
  username: string | null;
  anonymous_id: string;
  profile_picture: string | null;
  is_following: boolean;
  follows_back: boolean;
};

export default function FollowersScreen() {
  const { id } = useLocalSearchParams();
  const router = useRouter();
  const { user } = useAuthStore();
  const [followers, setFollowers] = useState<FollowerUser[]>([]);
  const [filteredFollowers, setFilteredFollowers] = useState<FollowerUser[]>(
    []
  );
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [followingIds, setFollowingIds] = useState<Set<string>>(new Set());

  useEffect(() => {
    fetchFollowers();
  }, [id]);

  useEffect(() => {
    filterFollowers();
  }, [searchQuery, followers]);

  const fetchFollowers = async () => {
    try {
      // Fetch followers with user details
      const { data: followersData, error } = await supabase
        .from("follows")
        .select(
          `
          follower_id,
          users!follows_follower_id_fkey (
            id,
            name,
            username,
            anonymous_id,
            profile_picture
          )
        `
        )
        .eq("following_id", id);

      if (error) throw error;

      // Fetch current user's following list
      const { data: followingData } = await supabase
        .from("follows")
        .select("following_id")
        .eq("follower_id", user?.id);

      const followingSet = new Set(
        followingData?.map((f) => f.following_id) || []
      );
      setFollowingIds(followingSet);

      // Check which followers also follow the profile being viewed
      const followerIds = followersData?.map((f) => f.follower_id) || [];
      const { data: mutualData } = await supabase
        .from("follows")
        .select("follower_id")
        .eq("following_id", user?.id)
        .in("follower_id", followerIds);

      const mutualSet = new Set(mutualData?.map((m) => m.follower_id) || []);

      const formattedFollowers: FollowerUser[] =
        followersData?.map((follow: any) => ({
          id: follow.users.id,
          name: follow.users.name,
          username: follow.users.username,
          anonymous_id: follow.users.anonymous_id,
          profile_picture: follow.users.profile_picture,
          is_following: followingSet.has(follow.users.id),
          follows_back: mutualSet.has(follow.users.id),
        })) || [];

      setFollowers(formattedFollowers);
      setFilteredFollowers(formattedFollowers);
    } catch (error) {
      console.error("Error fetching followers:", error);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const filterFollowers = () => {
    if (!searchQuery.trim()) {
      setFilteredFollowers(followers);
      return;
    }

    const query = searchQuery.toLowerCase();
    const filtered = followers.filter(
      (follower) =>
        follower.name.toLowerCase().includes(query) ||
        follower.username?.toLowerCase().includes(query) ||
        follower.anonymous_id.toLowerCase().includes(query)
    );
    setFilteredFollowers(filtered);
  };

  const handleFollow = async (followerId: string) => {
    try {
      const isFollowing = followingIds.has(followerId);

      if (isFollowing) {
        // Unfollow
        await supabase
          .from("follows")
          .delete()
          .eq("follower_id", user?.id)
          .eq("following_id", followerId);

        setFollowingIds((prev) => {
          const newSet = new Set(prev);
          newSet.delete(followerId);
          return newSet;
        });
      } else {
        // Follow
        await supabase.from("follows").insert({
          follower_id: user?.id,
          following_id: followerId,
        });

        setFollowingIds((prev) => new Set(prev).add(followerId));
      }

      // Update local state
      setFollowers((prev) =>
        prev.map((f) =>
          f.id === followerId ? { ...f, is_following: !isFollowing } : f
        )
      );
    } catch (error) {
      console.error("Error toggling follow:", error);
    }
  };

  const onRefresh = () => {
    setRefreshing(true);
    fetchFollowers();
  };

  const renderFollower = ({ item }: { item: FollowerUser }) => {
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
          <Text className="text-xl font-bold text-white">Followers</Text>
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
              placeholder="Search followers..."
              placeholderTextColor="rgba(255,255,255,0.5)"
              className="flex-1 ml-2 text-white"
            />
          </View>
        </View>

        {/* Followers List */}
        {loading ? (
          <View className="flex-1 items-center justify-center">
            <ActivityIndicator size="large" color="white" />
          </View>
        ) : (
          <FlatList
            data={filteredFollowers}
            keyExtractor={(item) => item.id}
            renderItem={renderFollower}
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
                  {searchQuery ? "No followers found" : "No followers yet"}
                </Text>
              </View>
            }
          />
        )}
      </SafeAreaView>
    </GradientBackground>
  );
}

import React, { useEffect, useState } from "react";
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  RefreshControl,
  Image,
} from "react-native";
import { useRouter } from "expo-router";
import {
  ChevronRight,
  Crown,
  EllipsisVertical,
  Sparkles,
  TrendingUp,
  Users,
} from "lucide-react-native";
import { GradientBackground } from "../../src/components/GradientBackground";
import { Avatar } from "../../src/components/Avatar";
import { Loading } from "../../src/components/Loading";
import { supabase } from "../../src/lib/supabase";
import { useAuthStore, Community } from "../../src/store/authStore";
import { COLORS } from "../../src/constants/theme";
import { SafeAreaView } from "react-native-safe-area-context";
import { formatDistanceToNow } from "date-fns";
import { LinearGradient } from "expo-linear-gradient";

// Generate background image URL based on community name
const getCommunityImage = (name: string, type: string): string => {
  const imageThemes = [
    "photo-1523050854058-8df90110c9f1", // University campus
    "photo-1541339907198-e08756dedf3f", // Library
    "photo-1519452635265-7b1fbfd1e4e0", // Students studying
    "photo-1517486808906-6ca8b3f04846", // Campus building
    "photo-1562774053-701939374585", // Graduation
    "photo-1523240795612-9a054b0db644", // Classroom
    "photo-1498243691581-b145c3f54a5a", // Book stack
    "photo-1427504494785-3a9ca7044f45", // Stadium
    "photo-1522202176988-66273c2fd55f", // Students chatting
    "photo-1524178232363-1fb2b075b655", // Lecture hall
    "photo-1571260899304-425eee4c7efc", // College campus aerial
    "photo-1607237138185-eedd9c632b0b", // University hall
    "photo-1534337621606-e3df5ee0e97f", // Study group
    "photo-1503676260728-1c00da094a0b", // College quad
    "photo-1498243691581-b145c3f54a5a", // Education concept
  ];

  // Create a hash from the community name for consistent image selection
  const hash = name
    .split("")
    .reduce((acc, char) => acc + char.charCodeAt(0), 0);
  const imageId = imageThemes[hash % imageThemes.length];

  return `https://images.unsplash.com/${imageId}?w=800&h=600&fit=crop&q=80`;
};

export default function CommunitiesScreen() {
  const router = useRouter();
  const { user, setCurrentCommunity } = useAuthStore();
  const [communities, setCommunities] = useState<Community[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => {
    fetchCommunities();
  }, [user]);

  const fetchCommunities = async () => {
    if (!user) return;

    try {
      const { data: membershipData, error: membershipError } = await supabase
        .from("community_members")
        .select("community_id")
        .eq("user_id", user.id);

      if (membershipError) throw membershipError;

      const communityIds = membershipData.map((m) => m.community_id);

      if (communityIds.length > 0) {
        const { data: communitiesData, error: communitiesError } =
          await supabase
            .from("communities")
            .select("*")
            .in("id", communityIds)
            .order("last_active", { ascending: false });

        if (communitiesError) throw communitiesError;

        setCommunities(communitiesData as Community[]);
      }
    } catch (error) {
      console.error("Error fetching communities:", error);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const onRefresh = () => {
    setRefreshing(true);
    fetchCommunities();
  };

  const handleCommunityPress = (community: Community) => {
    setCurrentCommunity(community);
    router.push("/(app)/(community)/home");
  };

  // Render community card with dynamic background image
  const renderCommunityCard = (item: Community, index: number) => {
    // Always use Unsplash images - either custom avatar or generated
    const heroImage =
      item.avatar_url && item.avatar_url.trim() !== ""
        ? item.avatar_url
        : getCommunityImage(item.name, item.type);

    return (
      <TouchableOpacity
        key={item.id}
        onPress={() => handleCommunityPress(item)}
        className="bg-white/10 rounded-3xl overflow-hidden mb-4 border border-white/20"
        activeOpacity={0.9}
      >
        {/* Hero Image with Gradient Overlay */}
        <View className="relative h-48">
          <Image
            source={{ uri: heroImage }}
            className="w-full h-full"
            resizeMode="cover"
          />
          <LinearGradient
            colors={["transparent", "rgba(0,0,0,0.3)", "rgba(0,0,0,0.7)"]}
            style={{
              position: "absolute",
              left: 0,
              right: 0,
              top: 0,
              bottom: 0,
            }}
          />

          {/* Category/Type Badge */}
          <View className="absolute top-3 left-3 bg-white/20 backdrop-blur-xl px-3 py-1.5 rounded-full">
            <Text className="text-white text-xs font-semibold">
              {item.type === "college" ? "🎓 College" : "🏙️ City Hub"}
            </Text>
          </View>

          {/* Member Count Badge */}
          {item.member_count > 10 && (
            <View className="absolute top-3 right-3 bg-white/20 backdrop-blur-xl px-3 py-1.5 rounded-full flex-row items-center">
              <TrendingUp size={12} color="#FB923C" />
              <Text className="text-white text-xs ml-1.5 font-semibold">
                Popular
              </Text>
            </View>
          )}

          {/* Bottom Info */}
          <View className="absolute bottom-0 left-0 right-0 p-4">
            <Text
              className="text-white text-lg font-bold mb-2"
              numberOfLines={2}
            >
              {item.name}
            </Text>

            <View className="flex-row items-center justify-between">
              {/* Members Info */}
              <View className="flex-row items-center">
                <View className="bg-white/20 backdrop-blur-xl px-3 py-1.5 rounded-full">
                  <Text className="text-white text-xs font-semibold">
                    {item.member_count}{" "}
                    {item.member_count === 1 ? "member" : "members"}
                  </Text>
                </View>
              </View>

              {/* Active Indicator */}
              <View className="bg-white/20 backdrop-blur-xl px-2.5 py-1 rounded-full flex-row items-center">
                <View className="w-2 h-2 bg-green-400 rounded-full mr-1.5" />
                <Text className="text-white text-xs font-semibold">Active</Text>
              </View>
            </View>
          </View>
        </View>

        {/* Card Footer */}
        <View className="p-4 flex-row items-center justify-between">
          <View className="flex-1">
            <Text className="text-white font-bold text-xs mb-1">
              Last active •{" "}
              {formatDistanceToNow(new Date(item.last_active), {
                addSuffix: true,
              })}
            </Text>
            {item.subtitle && (
              <Text className="text-white text-sm" numberOfLines={1}>
                {item.subtitle}
              </Text>
            )}
          </View>
          <ChevronRight size={20} color="rgba(255,255,255,0.6)" />
        </View>
      </TouchableOpacity>
    );
  };

  if (loading) {
    return (
      <GradientBackground>
        <Loading />
      </GradientBackground>
    );
  }

  return (
    <GradientBackground>
      <SafeAreaView className="flex-1">
        {/* Header */}
        <View className="flex-row  justify-between items-center px-6 py-4 bg-white/10 border-b border-white/20 ">
          <View className="flex-row items-center">
            <TouchableOpacity
              onPress={() => router.push("/(app)/(community)/profile")}
            >
              <Avatar
                uri={user?.profile_picture}
                name={user?.name || ""}
                size={40}
                badge={user?.is_premium ? "premium" : undefined}
              />
            </TouchableOpacity>
            <View className="ml-4">
              <Text className="text-base text-white" style={{ opacity: 0.9 }}>
                Welcome back,
              </Text>
              <Text className="text-2xl font-extrabold text-white">
                {user?.name}
              </Text>
            </View>
          </View>
          <TouchableOpacity>
            <EllipsisVertical size={24} color="white" />
          </TouchableOpacity>
        </View>

        {/* Content */}
        <ScrollView
          className="flex-1 px-6"
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={onRefresh}
              tintColor={COLORS.white}
            />
          }
        >
          {/* Title */}
          {/* <View className="items-center py-4">
            <Text className="text-3xl font-extrabold text-white mb-2">
              Your Communities
            </Text>
          </View> */}
          <View className="flex-row py-4 items-center justify-between px-1">
            <View className="flex-row items-center gap-2">
              <Crown size={20} color="gold" />
              <Text className="text-md font-semibold text-white">
                Featured Communities
              </Text>
            </View>

            <Sparkles size={20} color="white" opacity={0.6} />
          </View>

          {/* Communities List */}
          {communities.length > 0 ? (
            <View className="mb-6">
              {communities.map((item, index) =>
                renderCommunityCard(item, index),
              )}
            </View>
          ) : (
            <View className="items-center justify-center py-12">
              <Text className="text-6xl mb-4">🏫</Text>
              <Text className="text-xl font-bold text-white mb-2">
                No communities yet
              </Text>
              <Text
                className="text-base text-white text-center"
                style={{ opacity: 0.8 }}
              >
                You'll see your college and city communities here
              </Text>
            </View>
          )}

          {/* Discover More Section (Static) */}
          <View className="bg-white/10 backdrop-blur-xl rounded-3xl p-6 items-center mb-6 border border-white/20">
            <View className="w-16 h-16 bg-white/10 rounded-full items-center justify-center mb-3">
              <Users size={32} color="rgba(255,255,255,0.7)" />
            </View>
            <Text className="text-white text-xl font-bold mb-2">
              Discover New Groups
            </Text>
            <Text className="text-white/70 text-sm text-center mb-4">
              Find communities that match your interests
            </Text>
            <TouchableOpacity className="bg-white/20 backdrop-blur-xl px-6 py-3 rounded-full">
              <Text className="text-white font-semibold">Explore</Text>
            </TouchableOpacity>
          </View>
        </ScrollView>
      </SafeAreaView>
    </GradientBackground>
  );
}

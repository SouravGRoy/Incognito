import React, { useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  TextInput,
  FlatList,
  TouchableOpacity,
  Image,
} from "react-native";
import { useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { GradientBackground } from "../../../src/components/GradientBackground";
import { Avatar } from "../../../src/components/Avatar";
import { supabase } from "../../../src/lib/supabase";
import { useAuthStore } from "../../../src/store/authStore";
import { User, Post } from "../../../src/types";
import {
  SPACING,
  FONT_SIZES,
  COLORS,
  BORDER_RADIUS,
  SHADOWS,
} from "../../../src/constants/theme";

type SearchTab = "top" | "users" | "hashtags" | "posts";

export default function SearchScreen() {
  const router = useRouter();
  const { currentCommunity, user: currentUser } = useAuthStore();
  const [activeTab, setActiveTab] = useState<SearchTab>("top");
  const [searchQuery, setSearchQuery] = useState("");
  const [users, setUsers] = useState<User[]>([]);
  const [posts, setPosts] = useState<Post[]>([]);
  const [loading, setLoading] = useState(false);

  const handleSearch = async (query: string) => {
    setSearchQuery(query);
    if (!query.trim() || !currentCommunity) return;

    setLoading(true);
    try {
      if (activeTab === "users" || activeTab === "top") {
        // Search users in community
        const { data: memberData } = await supabase
          .from("community_members")
          .select("user_id")
          .eq("community_id", currentCommunity.id);

        const userIds = memberData?.map((m) => m.user_id) || [];

        const { data: userData } = await supabase
          .from("users")
          .select("*")
          .in("id", userIds)
          .or(`name.ilike.%${query}%,username.ilike.%${query}%`)
          .limit(20);

        if (userData) setUsers(userData as User[]);
      }

      if (activeTab === "posts" || activeTab === "top") {
        // Search posts in community
        const { data: postData } = await supabase
          .from("posts")
          .select(
            `
            *,
            user:users(name, username, anonymous_id, profile_picture)
          `
          )
          .eq("community_id", currentCommunity.id)
          .ilike("content", `%${query}%`)
          .limit(20);

        if (postData) setPosts(postData as any);
      }
    } catch (error) {
      console.error("Error searching:", error);
    } finally {
      setLoading(false);
    }
  };

  const renderUser = ({ item }: { item: User }) => (
    <TouchableOpacity
      style={styles.userCard}
      onPress={() => {
        if (item.id !== currentUser?.id) {
          router.push(`/(app)/(community)/user/${item.id}`);
        }
      }}
    >
      <Avatar
        uri={item.profile_picture}
        name={item.name}
        size={48}
        badge={item.is_premium ? "premium" : undefined}
      />
      <View style={styles.userInfo}>
        <Text style={styles.userName}>{item.name}</Text>
        {item.username && <Text style={styles.username}>@{item.username}</Text>}
        {item.bio && (
          <Text style={styles.bio} numberOfLines={2}>
            {item.bio}
          </Text>
        )}
      </View>
      <Ionicons name="chevron-forward" size={20} color={COLORS.gray[400]} />
    </TouchableOpacity>
  );

  const renderPost = ({ item }: { item: Post }) => (
    <TouchableOpacity style={styles.postCard}>
      <View style={styles.postHeader}>
        <Avatar
          uri={item.is_anonymous ? undefined : item.user?.profile_picture}
          name={item.is_anonymous ? item.user?.anonymous_id : item.user?.name}
          anonymousId={item.is_anonymous ? item.user?.anonymous_id : undefined}
          size={32}
        />
        <Text style={styles.postAuthor}>
          {item.is_anonymous
            ? item.user?.anonymous_id
            : item.user?.username || item.user?.name}
        </Text>
      </View>
      {item.content && (
        <Text style={styles.postContent} numberOfLines={3}>
          {item.content}
        </Text>
      )}
      {item.media_urls && item.media_urls.length > 0 && (
        <Image
          source={{ uri: item.media_urls[0] }}
          style={styles.postImage}
          resizeMode="cover"
        />
      )}
    </TouchableOpacity>
  );

  return (
    <GradientBackground>
      <View style={styles.container}>
        <View style={styles.searchContainer}>
          <View style={styles.searchBar}>
            <Ionicons name="search" size={20} color={COLORS.gray[400]} />
            <TextInput
              style={styles.searchInput}
              placeholder="Search..."
              placeholderTextColor={COLORS.gray[400]}
              value={searchQuery}
              onChangeText={handleSearch}
              autoCapitalize="none"
            />
            {searchQuery.length > 0 && (
              <TouchableOpacity onPress={() => setSearchQuery("")}>
                <Ionicons
                  name="close-circle"
                  size={20}
                  color={COLORS.gray[400]}
                />
              </TouchableOpacity>
            )}
          </View>
        </View>

        <View style={styles.tabs}>
          {(["top", "users", "hashtags", "posts"] as SearchTab[]).map((tab) => (
            <TouchableOpacity
              key={tab}
              onPress={() => setActiveTab(tab)}
              style={styles.tab}
            >
              <Text
                style={[
                  styles.tabText,
                  activeTab === tab && styles.tabTextActive,
                ]}
              >
                {tab.charAt(0).toUpperCase() + tab.slice(1)}
              </Text>
              {activeTab === tab && <View style={styles.tabIndicator} />}
            </TouchableOpacity>
          ))}
        </View>

        <View style={styles.results}>
          {activeTab === "users" || activeTab === "top" ? (
            <FlatList
              key="users-list"
              data={users}
              renderItem={renderUser}
              keyExtractor={(item) => item.id}
              contentContainerStyle={styles.list}
              ListEmptyComponent={
                searchQuery ? (
                  <View style={styles.emptyState}>
                    <Text style={styles.emptyStateText}>No users found</Text>
                  </View>
                ) : null
              }
            />
          ) : activeTab === "posts" ? (
            <FlatList
              key="posts-grid"
              data={posts}
              renderItem={renderPost}
              keyExtractor={(item) => item.id}
              contentContainerStyle={styles.list}
              numColumns={2}
              columnWrapperStyle={styles.postGrid}
              ListEmptyComponent={
                searchQuery ? (
                  <View style={styles.emptyState}>
                    <Text style={styles.emptyStateText}>No posts found</Text>
                  </View>
                ) : null
              }
            />
          ) : (
            <View style={styles.emptyState}>
              <Text style={styles.emptyStateText}>Coming soon!</Text>
            </View>
          )}
        </View>
      </View>
    </GradientBackground>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    paddingTop: 55,
  },
  searchContainer: {
    paddingHorizontal: SPACING.md,
    marginBottom: SPACING.md,
  },
  searchBar: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: COLORS.white,
    borderRadius: BORDER_RADIUS.full,
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.sm,
    gap: SPACING.sm,
    ...SHADOWS.sm,
  },
  searchInput: {
    flex: 1,
    fontSize: FONT_SIZES.md,
    color: COLORS.gray[900],
  },
  tabs: {
    flexDirection: "row",
    backgroundColor: COLORS.white,
    marginHorizontal: SPACING.md,
    borderRadius: BORDER_RADIUS.md,
    padding: SPACING.xs,
    marginBottom: SPACING.md,
    ...SHADOWS.sm,
  },
  tab: {
    flex: 1,
    alignItems: "center",
    paddingVertical: SPACING.sm,
  },
  tabText: {
    fontSize: FONT_SIZES.sm,
    fontWeight: "600",
    color: COLORS.gray[600],
  },
  tabTextActive: {
    color: COLORS.gray[900],
  },
  tabIndicator: {
    position: "absolute",
    bottom: 0,
    width: "80%",
    height: 2,
    backgroundColor: COLORS.gray[900],
    borderRadius: 1,
  },
  results: {
    flex: 1,
  },
  list: {
    padding: SPACING.md,
  },
  userCard: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: COLORS.white,
    padding: SPACING.md,
    borderRadius: BORDER_RADIUS.md,
    marginBottom: SPACING.sm,
    ...SHADOWS.sm,
  },
  userInfo: {
    flex: 1,
    marginLeft: SPACING.md,
  },
  userName: {
    fontSize: FONT_SIZES.md,
    fontWeight: "600",
    color: COLORS.gray[900],
  },
  username: {
    fontSize: FONT_SIZES.sm,
    color: COLORS.gray[600],
  },
  bio: {
    fontSize: FONT_SIZES.sm,
    color: COLORS.gray[700],
    marginTop: SPACING.xs,
  },
  postGrid: {
    gap: SPACING.sm,
  },
  postCard: {
    flex: 1,
    backgroundColor: COLORS.white,
    borderRadius: BORDER_RADIUS.md,
    padding: SPACING.sm,
    marginBottom: SPACING.sm,
    ...SHADOWS.sm,
  },
  postHeader: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: SPACING.sm,
    gap: SPACING.xs,
  },
  postAuthor: {
    fontSize: FONT_SIZES.xs,
    fontWeight: "600",
    color: COLORS.gray[900],
    flex: 1,
  },
  postContent: {
    fontSize: FONT_SIZES.sm,
    color: COLORS.gray[700],
    marginBottom: SPACING.sm,
  },
  postImage: {
    width: "100%",
    height: 120,
    borderRadius: BORDER_RADIUS.sm,
  },
  emptyState: {
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: SPACING.xxl,
  },
  emptyStateText: {
    fontSize: FONT_SIZES.md,
    color: COLORS.white,
    opacity: 0.8,
  },
});

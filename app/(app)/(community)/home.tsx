import React, { useEffect, useState, useMemo } from "react";
import {
  View,
  Text,
  FlatList,
  TouchableOpacity,
  Image,
  RefreshControl,
  Modal,
  Pressable,
  Alert,
  TextInput,
  KeyboardAvoidingView,
  Platform,
  Animated,
  PanResponder,
  Dimensions,
} from "react-native";
import { Image as ExpoImage } from "expo-image";
import { router } from "expo-router";
import {
  Heart,
  MessageCircle,
  Send,
  Bookmark,
  MoreVertical,
  Plus,
  X,
} from "lucide-react-native";
import { GradientBackground } from "../../../src/components/GradientBackground";
import { Avatar } from "../../../src/components/Avatar";
import { Loading } from "../../../src/components/Loading";
import { supabase } from "../../../src/lib/supabase";
import { useAuthStore } from "../../../src/store/authStore";
import { Post, Story } from "../../../src/types";
import { COLORS } from "../../../src/constants/theme";
import { formatDistanceToNow } from "date-fns";
import { LinearGradient } from "expo-linear-gradient";

const { height: SCREEN_HEIGHT } = Dimensions.get("window");

// Extended types for posts with user data
interface PostWithUser extends Post {
  user?: {
    name: string;
    username?: string;
    anonymous_id: string;
    profile_picture?: string;
  };
  liked_by_user?: boolean;
  bookmarked_by_user?: boolean;
}

// Story item type for the list - not extending Story to avoid type conflicts
interface StoryItem {
  id: string;
  user_id?: string;
  is_own?: boolean;
  is_anonymous?: boolean;
  user?: {
    name: string;
    username?: string;
    anonymous_id: string;
    profile_picture?: string;
  } | null;
}

export default function HomeScreen() {
  const { user, currentCommunity } = useAuthStore();
  const [stories, setStories] = useState<Story[]>([]);
  const [posts, setPosts] = useState<PostWithUser[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [selectedStory, setSelectedStory] = useState<Story | null>(null);
  const [storyIndex, setStoryIndex] = useState(0);
  const [viewedStories, setViewedStories] = useState<Set<string>>(new Set());
  const [storyViews, setStoryViews] = useState<any[]>([]);
  const [showViewers, setShowViewers] = useState(false);
  const [selectedPost, setSelectedPost] = useState<PostWithUser | null>(null);
  const [postComments, setPostComments] = useState<any[]>([]);
  const [newComment, setNewComment] = useState("");
  const [submittingComment, setSubmittingComment] = useState(false);
  const [replyingTo, setReplyingTo] = useState<any>(null);
  const sheetPosition = useMemo(() => new Animated.Value(SCREEN_HEIGHT), []);
  const overlayOpacity = useMemo(() => new Animated.Value(0), []);
  const [isDragging, setIsDragging] = useState(false);

  useEffect(() => {
    if (currentCommunity) {
      fetchFeed();
    }
  }, [currentCommunity]);

  const fetchFeed = async () => {
    if (!currentCommunity) return;

    try {
      // Fetch stories
      const { data: storiesData } = await supabase
        .from("stories")
        .select(
          `
          *,
          user:users(name, username, anonymous_id, profile_picture)
        `,
        )
        .eq("community_id", currentCommunity.id)
        .gt("expires_at", new Date().toISOString())
        .order("created_at", { ascending: false })
        .limit(20);

      if (storiesData) setStories(storiesData as any);

      // Fetch posts
      const { data: postsData } = await supabase
        .from("posts")
        .select(
          `
          *,
          user:users(name, username, anonymous_id, profile_picture)
        `,
        )
        .eq("community_id", currentCommunity.id)
        .order("created_at", { ascending: false })
        .limit(20);

      if (postsData) {
        // Check if user liked/bookmarked
        const enrichedPosts = await Promise.all(
          postsData.map(async (post) => {
            const [likeData, bookmarkData] = await Promise.all([
              supabase
                .from("likes")
                .select("id")
                .eq("post_id", post.id)
                .eq("user_id", user?.id)
                .single(),
              supabase
                .from("bookmarks")
                .select("id")
                .eq("post_id", post.id)
                .eq("user_id", user?.id)
                .single(),
            ]);

            return {
              ...post,
              liked_by_user: !!likeData.data,
              bookmarked_by_user: !!bookmarkData.data,
            };
          }),
        );

        setPosts(enrichedPosts as PostWithUser[]);
      }
    } catch (error) {
      console.error("Error fetching feed:", error);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const onRefresh = () => {
    setRefreshing(true);
    fetchFeed();
  };

  const handleLike = async (postId: string, isLiked: boolean) => {
    if (!user) return;

    try {
      if (isLiked) {
        await supabase
          .from("likes")
          .delete()
          .eq("post_id", postId)
          .eq("user_id", user.id);
      } else {
        await supabase.from("likes").insert({
          post_id: postId,
          user_id: user.id,
        });

        // Award points
        await supabase.rpc("award_points", {
          p_user_id: user.id,
          p_points: 2,
          p_action_type: "like",
          p_description: "Liked a post",
        });
      }

      // Update local state
      setPosts((prev) =>
        prev.map((p) =>
          p.id === postId
            ? {
                ...p,
                liked_by_user: !isLiked,
                likes_count: p.likes_count + (isLiked ? -1 : 1),
              }
            : p,
        ),
      );
    } catch (error) {
      console.error("Error toggling like:", error);
    }
  };

  const handleBookmark = async (postId: string, isBookmarked: boolean) => {
    if (!user) return;

    try {
      if (isBookmarked) {
        await supabase
          .from("bookmarks")
          .delete()
          .eq("post_id", postId)
          .eq("user_id", user.id);
      } else {
        await supabase.from("bookmarks").insert({
          post_id: postId,
          user_id: user.id,
        });
      }

      setPosts((prev) =>
        prev.map((p) =>
          p.id === postId ? { ...p, bookmarked_by_user: !isBookmarked } : p,
        ),
      );
    } catch (error) {
      console.error("Error bookmarking post:", error);
    }
  };

  const fetchPostComments = async (postId: string) => {
    try {
      // First fetch all comments
      const { data: allComments, error } = await supabase
        .from("comments")
        .select(
          `
          *,
          user:users(name, username, anonymous_id, profile_picture, gender)
        `,
        )
        .eq("post_id", postId)
        .order("created_at", { ascending: true });

      if (error) throw error;

      // Group comments by parent_comment_id
      const commentsMap = new Map();
      const rootComments: any[] = [];

      (allComments || []).forEach((comment: any) => {
        commentsMap.set(comment.id, { ...comment, replies: [] });
      });

      (allComments || []).forEach((comment: any) => {
        const commentWithReplies = commentsMap.get(comment.id);
        if (comment.parent_comment_id) {
          const parent = commentsMap.get(comment.parent_comment_id);
          if (parent) {
            parent.replies.push(commentWithReplies);
          }
        } else {
          rootComments.push(commentWithReplies);
        }
      });

      setPostComments(rootComments);
    } catch (error) {
      console.error("Error fetching comments:", error);
    }
  };

  const openBottomSheet = () => {
    Animated.parallel([
      Animated.spring(sheetPosition, {
        toValue: 0,
        useNativeDriver: false,
        tension: 65,
        friction: 11,
      }),
      Animated.timing(overlayOpacity, {
        toValue: 1,
        duration: 300,
        useNativeDriver: false,
      }),
    ]).start();
  };

  const closeBottomSheet = () => {
    Animated.parallel([
      Animated.timing(sheetPosition, {
        toValue: SCREEN_HEIGHT,
        duration: 250,
        useNativeDriver: false,
      }),
      Animated.timing(overlayOpacity, {
        toValue: 0,
        duration: 250,
        useNativeDriver: false,
      }),
    ]).start(() => {
      setSelectedPost(null);
      setPostComments([]);
      setNewComment("");
      // Reset the animation values for next use
      sheetPosition.setValue(SCREEN_HEIGHT);
      overlayOpacity.setValue(0);
    });
  };

  const panResponder = PanResponder.create({
    onStartShouldSetPanResponder: () => true,
    onStartShouldSetPanResponderCapture: () => true,
    onMoveShouldSetPanResponder: (_, gestureState) => {
      const { dy, dx } = gestureState;
      return Math.abs(dy) > 5 && Math.abs(dy) > Math.abs(dx);
    },
    onMoveShouldSetPanResponderCapture: (_, gestureState) => {
      const { dy, dx } = gestureState;
      return Math.abs(dy) > 5 && Math.abs(dy) > Math.abs(dx);
    },
    onPanResponderGrant: () => {
      setIsDragging(true);
    },
    onPanResponderMove: (_, gestureState) => {
      if (gestureState.dy > 0) {
        sheetPosition.setValue(gestureState.dy);
        // Fade overlay as sheet is dragged down
        const opacity = Math.max(0, 1 - gestureState.dy / SCREEN_HEIGHT);
        overlayOpacity.setValue(opacity);
      }
    },
    onPanResponderRelease: (_, gestureState) => {
      setIsDragging(false);

      const { dy, vy } = gestureState;
      const shouldClose = dy > 100 || vy > 0.5;

      if (shouldClose) {
        closeBottomSheet();
      } else {
        Animated.parallel([
          Animated.spring(sheetPosition, {
            toValue: 0,
            useNativeDriver: false,
            tension: 65,
            friction: 11,
          }),
          Animated.timing(overlayOpacity, {
            toValue: 1,
            duration: 200,
            useNativeDriver: false,
          }),
        ]).start();
      }
    },
  });

  useEffect(() => {
    if (selectedPost) {
      openBottomSheet();
    }
  }, [selectedPost]);

  const handleAddComment = async () => {
    if (!newComment.trim() || !selectedPost || !user) return;

    setSubmittingComment(true);
    try {
      const { error } = await supabase.from("comments").insert({
        post_id: selectedPost.id,
        user_id: user.id,
        content: newComment.trim(),
        is_anonymous: selectedPost.is_anonymous,
        parent_comment_id: replyingTo?.id || null,
      });

      if (error) throw error;

      // Award points
      await supabase.rpc("award_points", {
        p_user_id: user.id,
        p_points: 3,
        p_action_type: "comment",
        p_description: replyingTo
          ? "Replied to a comment"
          : "Commented on a post",
      });

      setNewComment("");
      setReplyingTo(null);
      fetchPostComments(selectedPost.id);

      // Update comments count
      setPosts((prev) =>
        prev.map((p) =>
          p.id === selectedPost.id
            ? { ...p, comments_count: (p.comments_count || 0) + 1 }
            : p,
        ),
      );
    } catch (error) {
      console.error("Error adding comment:", error);
      Alert.alert("Error", "Failed to add comment");
    } finally {
      setSubmittingComment(false);
    }
  };

  const handleDeleteComment = async (commentId: string) => {
    if (!selectedPost || !user) return;

    Alert.alert(
      "Delete Comment",
      "Are you sure you want to delete this comment?",
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Delete",
          style: "destructive",
          onPress: async () => {
            try {
              const { error } = await supabase
                .from("comments")
                .delete()
                .eq("id", commentId)
                .eq("user_id", user.id);

              if (error) throw error;

              // Refresh comments
              fetchPostComments(selectedPost.id);

              // Update comments count
              setPosts((prev) =>
                prev.map((p) =>
                  p.id === selectedPost.id
                    ? {
                        ...p,
                        comments_count: Math.max(
                          0,
                          (p.comments_count || 1) - 1,
                        ),
                      }
                    : p,
                ),
              );

              Alert.alert("Success", "Comment deleted");
            } catch (error) {
              console.error("Error deleting comment:", error);
              Alert.alert("Error", "Failed to delete comment");
            }
          },
        },
      ],
    );
  };

  const handleDeletePost = async (postId: string) => {
    if (!user) return;

    Alert.alert("Delete Post", "Are you sure you want to delete this post?", [
      { text: "Cancel", style: "cancel" },
      {
        text: "Delete",
        style: "destructive",
        onPress: async () => {
          try {
            const { error } = await supabase
              .from("posts")
              .delete()
              .eq("id", postId)
              .eq("user_id", user.id);

            if (error) throw error;

            // Remove post from local state
            setPosts((prev) => prev.filter((p) => p.id !== postId));

            Alert.alert("Success", "Post deleted");
          } catch (error) {
            console.error("Error deleting post:", error);
            Alert.alert("Error", "Failed to delete post");
          }
        },
      },
    ]);
  };

  const handleStoryPress = async (
    story: StoryItem,
    index: number,
    fromPlusIcon?: boolean,
  ) => {
    const isOwnStory = story.is_own || story.user_id === user?.id;
    const userHasActiveStory = stories.some((s) => s.user_id === user?.id);

    // Always navigate to create story when clicking + icon
    if (fromPlusIcon) {
      router.push("/(app)/(community)/create-story");
      return;
    }

    if (isOwnStory && !userHasActiveStory) {
      // No active story - navigate to create story
      router.push("/(app)/(community)/create-story");
    } else {
      // Has active story or viewing others - open story viewer
      // For own story, find the actual story index
      const actualIndex = isOwnStory
        ? stories.findIndex((s) => s.user_id === user?.id)
        : index - 1; // Adjust for "Your Story" placeholder

      const actualStory = stories[actualIndex];

      setStoryIndex(actualIndex);
      setSelectedStory(actualStory as any);

      // Track view in database if not own story
      if (!isOwnStory && user?.id) {
        await supabase.from("story_views").insert({
          story_id: actualStory.id,
          user_id: user.id,
        });

        // Mark as viewed locally
        setViewedStories((prev) => new Set([...prev, actualStory.id]));
      }

      // Fetch view data if own story
      if (isOwnStory) {
        const { data: views } = await supabase
          .from("story_views")
          .select(
            `
            *,
            user:users(name, username, anonymous_id, profile_picture)
          `,
          )
          .eq("story_id", actualStory.id);

        if (views) setStoryViews(views);
      }
    }
  };

  const renderStory = ({ item, index }: { item: StoryItem; index: number }) => {
    const isOwnStory = item.is_own || item.user_id === user?.id;
    const userHasActiveStory = stories.some((s) => s.user_id === user?.id);

    const hasViewed = item.id && viewedStories.has(item.id);

    return (
      <TouchableOpacity
        onPress={() => handleStoryPress(item, index)}
        className="items-center mr-4"
      >
        {/* Story Ring - Show for all stories except placeholder without active story */}
        {!isOwnStory || userHasActiveStory ? (
          <View className="relative">
            <LinearGradient
              colors={
                hasViewed
                  ? ["#9CA3AF", "#D1D5DB"]
                  : ["#F59E0B", "#EC4899", "#A855F7"]
              }
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={{
                padding: 2,
                borderRadius: 9999,
                overflow: "hidden",
                opacity: hasViewed ? 0.5 : 1,
              }}
            >
              <View
                style={{
                  backgroundColor: "white",
                  padding: 3,
                  borderRadius: 9999,
                  overflow: "hidden",
                }}
              >
                <Avatar
                  uri={
                    isOwnStory
                      ? user?.profile_picture
                      : item.is_anonymous
                        ? undefined
                        : item.user?.profile_picture
                  }
                  name={
                    isOwnStory
                      ? user?.name || ""
                      : item.is_anonymous
                        ? item.user?.anonymous_id
                        : item.user?.name
                  }
                  anonymousId={
                    item.is_anonymous ? item.user?.anonymous_id : undefined
                  }
                  size={64}
                />
              </View>
            </LinearGradient>
            {/* Show + icon on own story even with active story */}
            {isOwnStory && userHasActiveStory && (
              <TouchableOpacity
                className="absolute bottom-0 right-0 bg-blue-600 rounded-full p-1 border-2 border-white"
                onPress={(e) => {
                  e.stopPropagation();
                  handleStoryPress(item, index, true);
                }}
              >
                <Plus size={12} color="white" />
              </TouchableOpacity>
            )}
          </View>
        ) : (
          // No active story - show + button
          <View className="relative">
            <Avatar
              uri={user?.profile_picture}
              name={user?.name || ""}
              size={64}
            />
            {/* Add Story Button */}
            <View className="absolute bottom-0 right-0 bg-blue-600 rounded-full p-1 border-2 border-white">
              <Plus size={12} color="white" />
            </View>
          </View>
        )}

        <Text
          className="text-xs text-white mt-2 max-w-[70px]"
          numberOfLines={1}
        >
          {isOwnStory
            ? "Your Story"
            : item.is_anonymous
              ? item.user?.anonymous_id
              : item.user?.username || item.user?.name}
        </Text>
      </TouchableOpacity>
    );
  };

  const renderPost = ({ item }: { item: PostWithUser }) => (
    <View className="bg-white/10 backdrop-blur-xl rounded-3xl mx-4 mb-6 overflow-hidden border  border-white/20 shadow-lg">
      {/* Post Header */}
      <View className="flex-row items-center px-4 py-3">
        <TouchableOpacity
          className="flex-row items-center flex-1"
          onPress={() => {
            if (!item.is_anonymous && item.user_id !== user?.id) {
              router.push(`/(app)/(community)/user/${item.user_id}`);
            }
          }}
          disabled={item.is_anonymous || item.user_id === user?.id}
        >
          <Avatar
            uri={item.is_anonymous ? undefined : item.user?.profile_picture}
            name={item.is_anonymous ? item.user?.anonymous_id : item.user?.name}
            anonymousId={
              item.is_anonymous ? item.user?.anonymous_id : undefined
            }
            size={40}
          />
          <View className="flex-1 ml-3">
            <Text className="text-sm font-semibold text-white">
              {item.is_anonymous
                ? item.user?.anonymous_id
                : item.user?.username || item.user?.name}
            </Text>
          </View>
        </TouchableOpacity>
        {/* Delete button - only for own posts */}
        {item.user_id === user?.id && (
          <TouchableOpacity
            className="p-2"
            onPress={() => handleDeletePost(item.id)}
          >
            <MoreVertical size={20} color="rgba(255,255,255,0.7)" />
          </TouchableOpacity>
        )}
      </View>

      {/* Post Image */}
      {item.media_urls && item.media_urls.length > 0 && (
        <Image
          source={{ uri: item.media_urls[0] }}
          className="w-full aspect-square"
          resizeMode="cover"
        />
      )}

      {/* Actions & Content */}
      <View className="px-4 py-3">
        {/* Action Buttons */}
        <View className="flex-row items-center mb-3">
          <TouchableOpacity
            className="mr-4 flex-row items-center"
            onPress={() => handleLike(item.id, item.liked_by_user || false)}
          >
            <Heart
              size={24}
              color={item.liked_by_user ? "#EF4444" : "white"}
              fill={item.liked_by_user ? "#EF4444" : "none"}
            />
            {item.likes_count > 0 && (
              <Text className="text-white text-sm font-semibold ml-1">
                {item.likes_count?.toLocaleString()}
              </Text>
            )}
          </TouchableOpacity>

          <TouchableOpacity
            className="mr-4 flex-row items-center"
            onPress={() => {
              setSelectedPost(item);
              fetchPostComments(item.id);
            }}
          >
            <MessageCircle size={24} color="white" />
            {item.comments_count > 0 && (
              <Text className="text-white text-sm font-semibold ml-1">
                {item.comments_count?.toLocaleString()}
              </Text>
            )}
          </TouchableOpacity>

          <TouchableOpacity className="mr-4 flex-row items-center">
            <Send size={24} color="white" />
            {item.shares_count > 0 && (
              <Text className="text-white text-sm font-semibold ml-1">
                {item.shares_count?.toLocaleString()}
              </Text>
            )}
          </TouchableOpacity>

          <TouchableOpacity
            className="ml-auto"
            onPress={() =>
              handleBookmark(item.id, item.bookmarked_by_user || false)
            }
          >
            <Bookmark
              size={24}
              color={item.bookmarked_by_user ? "#FBBF24" : "white"}
              fill={item.bookmarked_by_user ? "#FBBF24" : "none"}
            />
          </TouchableOpacity>
        </View>

        {/* Likes Count */}
        <Text className="text-white text-sm font-semibold mb-1">
          {item.likes_count?.toLocaleString() || 0} likes
        </Text>

        {/* Caption */}
        {item.content && (
          <Text className="text-white text-sm" style={{ lineHeight: 20 }}>
            <Text className="font-semibold">
              {item.is_anonymous
                ? item.user?.anonymous_id
                : item.user?.username || item.user?.name}{" "}
            </Text>
            {item.content}
          </Text>
        )}

        {/* Timestamp */}
        <Text className="text-white/70 text-xs mt-2">
          {formatDistanceToNow(new Date(item.created_at), {
            addSuffix: true,
          })}
        </Text>
      </View>
    </View>
  );

  if (loading) {
    return (
      <GradientBackground>
        <Loading />
      </GradientBackground>
    );
  }

  return (
    <GradientBackground>
      <FlatList
        data={posts}
        renderItem={renderPost}
        keyExtractor={(item) => item.id}
        contentContainerStyle={{ paddingBottom: 100, paddingTop: 110 }}
        ListHeaderComponent={
          <View>
            {/* Stories Section */}
            <View className="bg-white/10 backdrop-blur-xl rounded-3xl mx-4 mb-6 px-4 py-2 border border-white/20">
              <FlatList
                data={(() => {
                  const userStory = stories.find((s) => s.user_id === user?.id);
                  const otherStories = stories.filter(
                    (s) => s.user_id !== user?.id,
                  );

                  if (userStory) {
                    return [userStory, ...otherStories];
                  }

                  return [
                    {
                      id: "own",
                      user_id: user?.id || "",
                      user: user
                        ? {
                            name: user.name,
                            username: user.username,
                            anonymous_id: user.anonymous_id,
                            profile_picture: user.profile_picture,
                          }
                        : null,
                    } as StoryItem,
                    ...otherStories,
                  ];
                })()}
                renderItem={renderStory}
                keyExtractor={(item) => item.id}
                horizontal
                showsHorizontalScrollIndicator={false}
              />
            </View>
          </View>
        }
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            tintColor={COLORS.white}
          />
        }
        ListEmptyComponent={
          <View className="items-center justify-center py-20">
            <Text className="text-6xl mb-6">📝</Text>
            <Text className="text-xl font-bold text-white mb-2">
              No posts yet
            </Text>
            <Text
              className="text-base text-white text-center"
              style={{ opacity: 0.8 }}
            >
              Be the first to share something!
            </Text>
          </View>
        }
      />

      {/* Story Viewer Modal */}
      <Modal
        visible={selectedStory !== null}
        animationType="fade"
        onRequestClose={() => {
          if (showViewers) {
            setShowViewers(false);
          } else {
            setSelectedStory(null);
          }
        }}
        statusBarTranslucent
      >
        <Pressable
          style={{ flex: 1, backgroundColor: "black" }}
          onPress={() => {
            if (!showViewers) {
              setSelectedStory(null);
            }
          }}
        >
          {selectedStory && (
            <View
              style={{
                flex: 1,
                justifyContent: "center",
                alignItems: "center",
              }}
            >
              <ExpoImage
                source={{ uri: selectedStory.media_url }}
                style={{
                  width: "100%",
                  aspectRatio: 9 / 16,
                }}
                contentFit="cover"
                transition={200}
                onError={(error) => {
                  console.log("Image failed to load:", error);
                  console.log("Image URI:", selectedStory.media_url);
                }}
                onLoad={() => {
                  console.log(
                    "Image loaded successfully:",
                    selectedStory.media_url,
                  );
                }}
              />

              {/* Dark overlay when viewers list is open */}
              {showViewers && (
                <View
                  style={{
                    position: "absolute",
                    top: 0,
                    left: 0,
                    right: 0,
                    bottom: 0,
                    backgroundColor: "rgba(0, 0, 0, 0.7)",
                  }}
                />
              )}

              {/* Story Header */}
              {!showViewers && (
                <View className="absolute top-0 left-0 right-0 pt-14 px-4 pb-4 bg-gradient-to-b from-black/60 to-transparent">
                  <View className="flex-row items-center">
                    <TouchableOpacity
                      className="flex-row items-center flex-1"
                      onPress={() => {
                        if (
                          !selectedStory.is_anonymous &&
                          selectedStory.user_id !== user?.id
                        ) {
                          setSelectedStory(null);
                          router.push(
                            `/(app)/(community)/user/${selectedStory.user_id}`,
                          );
                        }
                      }}
                      disabled={
                        selectedStory.is_anonymous ||
                        selectedStory.user_id === user?.id
                      }
                    >
                      <Avatar
                        uri={
                          selectedStory.is_anonymous
                            ? undefined
                            : (selectedStory as any).user?.profile_picture
                        }
                        name={
                          selectedStory.is_anonymous
                            ? (selectedStory as any).user?.anonymous_id
                            : (selectedStory as any).user?.name
                        }
                        anonymousId={
                          selectedStory.is_anonymous
                            ? (selectedStory as any).user?.anonymous_id
                            : undefined
                        }
                        size={32}
                      />
                      <View className="ml-2 flex-1">
                        <Text className="text-white font-semibold text-sm">
                          {selectedStory.is_anonymous
                            ? (selectedStory as any).user?.anonymous_id
                            : (selectedStory as any).user?.name}
                        </Text>
                        <Text className="text-white/80 text-xs">
                          {formatDistanceToNow(
                            new Date(selectedStory.created_at),
                            {
                              addSuffix: true,
                            },
                          )}
                        </Text>
                      </View>
                    </TouchableOpacity>
                    <TouchableOpacity onPress={() => setSelectedStory(null)}>
                      <X size={24} color="white" />
                    </TouchableOpacity>
                  </View>
                </View>
              )}

              {/* View Count and Menu - Only for own stories */}
              {selectedStory.user_id === user?.id && !showViewers && (
                <View className="absolute bottom-8 left-0 right-0 px-6 flex-row items-center justify-between">
                  <TouchableOpacity
                    className="flex-1 mr-3"
                    onPress={() =>
                      storyViews.length > 0 && setShowViewers(true)
                    }
                    activeOpacity={storyViews.length > 0 ? 0.7 : 1}
                  >
                    <View className="bg-black/60 rounded-2xl px-4 py-3">
                      <View className="flex-row items-center justify-between">
                        <View className="flex-row items-center">
                          <Text className="text-white font-semibold mr-2">
                            👁️
                          </Text>
                          <Text className="text-white font-semibold">
                            {storyViews.length}{" "}
                            {storyViews.length === 1 ? "view" : "views"}
                          </Text>
                        </View>
                        {storyViews.length > 0 && (
                          <Text className="text-white/70 text-xs">
                            Tap to see who viewed
                          </Text>
                        )}
                      </View>
                    </View>
                  </TouchableOpacity>
                  <TouchableOpacity
                    className="bg-black/60 rounded-2xl p-3"
                    onPress={async () => {
                      Alert.alert(
                        "Delete Story",
                        "Are you sure you want to delete this story?",
                        [
                          { text: "Cancel", style: "cancel" },
                          {
                            text: "Delete",
                            style: "destructive",
                            onPress: async () => {
                              try {
                                await supabase
                                  .from("stories")
                                  .delete()
                                  .eq("id", selectedStory.id);
                                setSelectedStory(null);
                                fetchFeed();
                                Alert.alert("Success", "Story deleted");
                              } catch (error) {
                                Alert.alert("Error", "Failed to delete story");
                              }
                            },
                          },
                        ],
                      );
                    }}
                  >
                    <MoreVertical size={20} color="white" />
                  </TouchableOpacity>
                </View>
              )}

              {/* Viewers List - Appears when showViewers is true */}
              {showViewers && (
                <View
                  style={{
                    position: "absolute",
                    bottom: 0,
                    left: 0,
                    right: 0,
                    maxHeight: SCREEN_HEIGHT * 0.7,
                    backgroundColor: "white",
                    borderTopLeftRadius: 24,
                    borderTopRightRadius: 24,
                  }}
                >
                  {/* Header */}
                  <View className="px-6 py-4 border-b border-gray-200">
                    <View className="flex-row items-center justify-between">
                      <Text className="text-lg font-bold text-gray-900">
                        Viewers ({storyViews.length})
                      </Text>
                      <TouchableOpacity onPress={() => setShowViewers(false)}>
                        <X size={24} />
                      </TouchableOpacity>
                    </View>
                  </View>

                  {/* Viewers List */}
                  <FlatList
                    data={storyViews}
                    keyExtractor={(item) => item.id}
                    contentContainerStyle={{ paddingBottom: 20 }}
                    renderItem={({ item }) => (
                      <View className="px-6 py-3 flex-row items-center">
                        <Avatar
                          uri={item.user?.profile_picture}
                          name={item.user?.name || item.user?.anonymous_id}
                          anonymousId={item.user?.anonymous_id}
                          size={48}
                        />
                        <View className="ml-3 flex-1">
                          <Text className="text-base font-semibold text-gray-900">
                            {item.user?.name || item.user?.anonymous_id}
                          </Text>
                          <Text className="text-sm text-gray-500">
                            {formatDistanceToNow(new Date(item.viewed_at), {
                              addSuffix: true,
                            })}
                          </Text>
                        </View>
                      </View>
                    )}
                  />
                </View>
              )}
            </View>
          )}
        </Pressable>
      </Modal>

      {/* Comments Bottom Sheet Modal */}
      <Modal
        visible={selectedPost !== null}
        animationType="none"
        transparent
        onRequestClose={closeBottomSheet}
      >
        <KeyboardAvoidingView
          style={{ flex: 1 }}
          behavior={Platform.OS === "ios" ? "padding" : "height"}
          keyboardVerticalOffset={0}
        >
          <View style={{ flex: 1 }}>
            {/* Animated Overlay - Covers entire screen */}
            <Animated.View
              style={{
                position: "absolute",
                top: 0,
                left: 0,
                right: 0,
                bottom: 0,
                backgroundColor: "black",
                opacity: overlayOpacity.interpolate({
                  inputRange: [0, 1],
                  outputRange: [0, 0.5],
                }),
              }}
            >
              <Pressable style={{ flex: 1 }} onPress={closeBottomSheet} />
            </Animated.View>

            {/* Bottom Sheet */}
            <Animated.View
              style={{
                position: "absolute",
                bottom: 0,
                left: 0,
                right: 0,
                transform: [{ translateY: sheetPosition }],
                maxHeight: SCREEN_HEIGHT * 0.85,
                backgroundColor: "white",
                borderTopLeftRadius: 24,
                borderTopRightRadius: 24,
              }}
            >
              {/* Drag Handle Area - Only this part is draggable */}
              <View
                {...panResponder.panHandlers}
                className="items-center pt-3 pb-2"
              >
                <View className="w-12 h-1.5 bg-gray-400 rounded-full" />
              </View>

              {/* Header */}
              <View className="border-b border-gray-200 px-6 py-2">
                <Text className="text-lg font-bold text-gray-900 text-center">
                  Comments
                </Text>
              </View>

              {/* Comments List */}
              <FlatList
                data={postComments}
                keyExtractor={(item) => item.id}
                contentContainerStyle={{ paddingBottom: 20 }}
                renderItem={({ item }) => (
                  <View className="px-6 py-3 border-b border-gray-100">
                    <View className="flex-row">
                      <Avatar
                        uri={
                          item.is_anonymous
                            ? undefined
                            : item.user?.profile_picture
                        }
                        name={
                          item.is_anonymous
                            ? item.user?.anonymous_id
                            : item.user?.name
                        }
                        anonymousId={
                          item.is_anonymous
                            ? item.user?.anonymous_id
                            : undefined
                        }
                        size={32}
                      />
                      <View className="ml-3 flex-1">
                        <View className="flex-row items-center justify-between">
                          <TouchableOpacity
                            className="flex-row items-center flex-1"
                            onPress={() => {
                              if (
                                !item.is_anonymous &&
                                item.user_id !== user?.id
                              ) {
                                router.push(
                                  `/(app)/(community)/user/${item.user_id}`,
                                );
                              }
                            }}
                            disabled={
                              item.is_anonymous || item.user_id === user?.id
                            }
                          >
                            <Text className="text-sm font-semibold text-gray-900">
                              {item.is_anonymous
                                ? item.user?.anonymous_id
                                : item.user?.username || item.user?.name}
                            </Text>
                            {item.is_anonymous && item.user?.gender && (
                              <View
                                className={`ml-2 px-2 py-0.5 rounded-full ${
                                  item.user.gender === "male"
                                    ? "bg-blue-100"
                                    : "bg-pink-100"
                                }`}
                              >
                                <Text
                                  className={`text-xs font-semibold ${
                                    item.user.gender === "male"
                                      ? "text-blue-600"
                                      : "text-pink-600"
                                  }`}
                                >
                                  {item.user.gender === "male" ? "M" : "F"}
                                </Text>
                              </View>
                            )}
                          </TouchableOpacity>
                          {/* Delete button - only for own comments */}
                          {item.user_id === user?.id && (
                            <TouchableOpacity
                              onPress={() => handleDeleteComment(item.id)}
                              className="p-1"
                            >
                              <MoreVertical size={16} color="#9CA3AF" />
                            </TouchableOpacity>
                          )}
                        </View>
                        <Text className="text-sm text-gray-700 mt-1">
                          {item.content}
                        </Text>
                        <View className="flex-row items-center mt-1">
                          <Text className="text-xs text-gray-500">
                            {formatDistanceToNow(new Date(item.created_at), {
                              addSuffix: true,
                            })}
                          </Text>
                          <TouchableOpacity
                            onPress={() => setReplyingTo(item)}
                            className="ml-3"
                          >
                            <Text className="text-xs font-semibold text-gray-600">
                              Reply
                            </Text>
                          </TouchableOpacity>
                          {item.replies && item.replies.length > 0 && (
                            <Text className="text-xs text-gray-500 ml-3">
                              {item.replies.length}{" "}
                              {item.replies.length === 1 ? "reply" : "replies"}
                            </Text>
                          )}
                        </View>

                        {/* Replies */}
                        {item.replies && item.replies.length > 0 && (
                          <View className="mt-3 space-y-3">
                            {item.replies.map((reply: any) => (
                              <View key={reply.id} className="flex-row">
                                <Avatar
                                  uri={
                                    reply.is_anonymous
                                      ? undefined
                                      : reply.user?.profile_picture
                                  }
                                  name={
                                    reply.is_anonymous
                                      ? reply.user?.anonymous_id
                                      : reply.user?.name
                                  }
                                  anonymousId={
                                    reply.is_anonymous
                                      ? reply.user?.anonymous_id
                                      : undefined
                                  }
                                  size={28}
                                />
                                <View className="ml-2 flex-1">
                                  <View className="flex-row items-center justify-between">
                                    <View className="flex-row items-center flex-1">
                                      <Text className="text-sm font-semibold text-gray-900">
                                        {reply.is_anonymous
                                          ? reply.user?.anonymous_id
                                          : reply.user?.username ||
                                            reply.user?.name}
                                      </Text>
                                      {reply.is_anonymous &&
                                        reply.user?.gender && (
                                          <View
                                            className={`ml-2 px-1.5 py-0.5 rounded-full ${
                                              reply.user.gender === "male"
                                                ? "bg-blue-100"
                                                : "bg-pink-100"
                                            }`}
                                          >
                                            <Text
                                              className={`text-xs font-semibold ${
                                                reply.user.gender === "male"
                                                  ? "text-blue-600"
                                                  : "text-pink-600"
                                              }`}
                                            >
                                              {reply.user.gender === "male"
                                                ? "M"
                                                : "F"}
                                            </Text>
                                          </View>
                                        )}
                                    </View>
                                    {reply.user_id === user?.id && (
                                      <TouchableOpacity
                                        onPress={() =>
                                          handleDeleteComment(reply.id)
                                        }
                                        className="p-1"
                                      >
                                        <MoreVertical
                                          size={14}
                                          color="#9CA3AF"
                                        />
                                      </TouchableOpacity>
                                    )}
                                  </View>
                                  <Text className="text-sm text-gray-700 mt-0.5">
                                    {reply.content}
                                  </Text>
                                  <Text className="text-xs text-gray-500 mt-0.5">
                                    {formatDistanceToNow(
                                      new Date(reply.created_at),
                                      {
                                        addSuffix: true,
                                      },
                                    )}
                                  </Text>
                                </View>
                              </View>
                            ))}
                          </View>
                        )}
                      </View>
                    </View>
                  </View>
                )}
                ListEmptyComponent={
                  <View className="items-center justify-center py-20">
                    <Text className="text-gray-500 text-base">
                      No comments yet
                    </Text>
                    <Text className="text-gray-400 text-sm mt-1">
                      Be the first to comment!
                    </Text>
                  </View>
                }
              />

              {/* Comment Input */}
              <View className="bg-white border-t border-gray-200 px-4 py-4 mb-5">
                {/* Replying To Indicator */}
                {replyingTo && (
                  <View className="flex-row items-center justify-between mb-2 bg-gray-100 rounded-lg px-3 py-2">
                    <Text className="text-xs text-gray-600">
                      Replying to{" "}
                      <Text className="font-semibold">
                        {replyingTo.is_anonymous
                          ? replyingTo.user?.anonymous_id
                          : replyingTo.user?.username || replyingTo.user?.name}
                      </Text>
                    </Text>
                    <TouchableOpacity onPress={() => setReplyingTo(null)}>
                      <Text className="text-gray-500 text-lg">×</Text>
                    </TouchableOpacity>
                  </View>
                )}
                <View className="flex-row items-center">
                  <Avatar
                    uri={user?.profile_picture}
                    name={user?.name || ""}
                    size={32}
                  />
                  <TextInput
                    className="flex-1 ml-3 bg-gray-100 rounded-full px-4 py-2 text-sm"
                    placeholder="Add a comment..."
                    placeholderTextColor="#9CA3AF"
                    value={newComment}
                    onChangeText={setNewComment}
                    multiline
                    maxLength={500}
                  />
                  <TouchableOpacity
                    onPress={handleAddComment}
                    disabled={!newComment.trim() || submittingComment}
                    className="ml-2"
                  >
                    <Text
                      className={`text-sm font-semibold ${
                        newComment.trim() && !submittingComment
                          ? "text-blue-600"
                          : "text-gray-400"
                      }`}
                    >
                      {submittingComment ? "Posting..." : "Post"}
                    </Text>
                  </TouchableOpacity>
                </View>
              </View>
            </Animated.View>
          </View>
        </KeyboardAvoidingView>
      </Modal>
    </GradientBackground>
  );
}

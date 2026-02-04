import { Tabs } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { TouchableOpacity, View, Text } from "react-native";
import { useRouter } from "expo-router";
import { useAuthStore } from "../../../src/store/authStore";
import { COLORS, FONT_SIZES, SPACING } from "../../../src/constants/theme";
import { BlurView } from "expo-blur";
import { Avatar } from "../../../src/components/Avatar";
import {
  Bold,
  BoldIcon,
  ChevronLeft,
  MessageCircleDashed,
  MessageSquareQuote,
} from "lucide-react-native";

export default function CommunityLayout() {
  const router = useRouter();
  const { currentCommunity, user } = useAuthStore();

  return (
    <Tabs
      screenOptions={{
        tabBarActiveTintColor: COLORS.gray[100],
        tabBarInactiveTintColor: COLORS.gray[400],
        tabBarStyle: {
          position: "absolute",
          bottom: 15,
          left: 20,
          right: 20,
          backgroundColor: "transparent",
          borderTopWidth: 0,
          elevation: 0,
          paddingLeft: SPACING.sm,
          paddingRight: SPACING.sm,
          height: 70,
          borderRadius: 35,
          paddingBottom: 10,
          paddingTop: 10,
          overflow: "hidden",
          borderWidth: 1,
          borderColor: "rgba(255, 255, 255, 0.3)",
        },
        tabBarBackground: () => (
          <BlurView
            intensity={80}
            tint="light"
            className="absolute inset-0 bg-white/20"
            style={{ borderRadius: 35 }}
          />
        ),
        tabBarLabelStyle: {
          fontSize: 11,
          fontWeight: "600",
          marginTop: 4,
        },
      }}
    >
      <Tabs.Screen
        name="home"
        options={{
          title: "",
          tabBarIcon: ({ color, size }) => (
            <Ionicons name="home" size={size} color={color} />
          ),
          headerShown: true,
          headerTransparent: true,
          headerStyle: {
            height: 115,
          },
          headerBackground: () => (
            <View
              className="absolute top-14  left-3 right-3 h-14 rounded-full overflow-hidden"
              style={{
                borderWidth: 1,
                borderColor: "rgba(255, 255, 255, 0.3)",
              }}
            >
              <BlurView
                intensity={80}
                tint="light"
                className="absolute inset-0 bg-white/20"
              />
            </View>
          ),
          headerTitle: currentCommunity?.name.split(" ")[0] || "Feed",
          headerTitleStyle: {
            color: COLORS.gray[100],
            fontWeight: "700",
            marginBottom: 12,
          },
          headerLeft: () => (
            <TouchableOpacity
              onPress={() => router.push("/(app)/communities")}
              className="mx-4 mb-4"
            >
              <ChevronLeft size={28} color={COLORS.gray[100]} strokeWidth={3} />
            </TouchableOpacity>
          ),
          headerRight: () => (
            <TouchableOpacity
              onPress={() => router.push("/(app)/messages")}
              className="mx-6 mb-4"
            >
              <MessageCircleDashed
                size={24}
                color={COLORS.gray[100]}
                strokeWidth={3}
              />
            </TouchableOpacity>
          ),
        }}
      />
      <Tabs.Screen
        name="search"
        options={{
          title: "",
          tabBarIcon: ({ color, size }) => (
            <Ionicons name="search" size={size} color={color} />
          ),
          headerShown: false,
          headerTransparent: true,

          headerTitle: "Search",
          headerTitleStyle: {
            color: COLORS.gray[800],
            fontWeight: "700",
          },
        }}
      />
      <Tabs.Screen
        name="create"
        options={{
          title: "",
          tabBarIcon: ({ color, size }) => (
            <View
              className="w-12 h-12 rounded-full items-center justify-center shadow-lg"
              style={{ backgroundColor: COLORS.gray[800] }}
            >
              <Ionicons name="add" size={28} color={COLORS.white} />
            </View>
          ),
          headerShown: false,
        }}
      />
      <Tabs.Screen
        name="events"
        options={{
          title: "",
          tabBarIcon: ({ color, size }) => (
            <Ionicons name="calendar" size={size} color={color} />
          ),
          headerShown: true,
          headerTransparent: true,
          headerStyle: {
            height: 110,
          },
          headerBackground: () => (
            <View
              className="absolute top-16 left-4  right-4  h-14 rounded-full overflow-hidden"
              style={{
                borderWidth: 1,
                borderColor: "rgba(255, 255, 255, 0.3)",
              }}
            >
              <BlurView
                intensity={80}
                tint="light"
                className="absolute inset-0 bg-white/20"
              />
            </View>
          ),
          headerTitle: "Events",
          headerTitleStyle: {
            color: COLORS.gray[800],
            fontWeight: "700",
          },
          headerRight: () => (
            <TouchableOpacity
              onPress={() => router.push("/(app)/(community)/create-event")}
              className="mr-4"
            >
              <View className="bg-purple-600 px-4 mx-4 mt-1 py-2 rounded-full">
                <Text className="text-white font-semibold">Create</Text>
              </View>
            </TouchableOpacity>
          ),
        }}
      />
      <Tabs.Screen
        name="profile"
        options={{
          title: "",
          tabBarIcon: ({ color, size }) => (
            <Avatar
              uri={user?.profile_picture}
              name={user?.name || ""}
              size={28}
            />
          ),
          headerShown: false,
        }}
      />
      <Tabs.Screen
        name="create-event"
        options={{
          href: null, // Hide from tabs
          headerShown: false,
        }}
      />
      <Tabs.Screen
        name="create-story"
        options={{
          href: null, // Hide from tabs
          headerShown: false,
        }}
      />
      <Tabs.Screen
        name="user/[id]"
        options={{
          href: null, // Hide from tabs
          headerShown: false,
        }}
      />
      <Tabs.Screen
        name="followers/[id]"
        options={{
          href: null, // Hide from tabs
          headerShown: false,
        }}
      />
      <Tabs.Screen
        name="following/[id]"
        options={{
          href: null, // Hide from tabs
          headerShown: false,
        }}
      />
    </Tabs>
  );
}

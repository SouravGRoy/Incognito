import React from "react";
import { View, Text, Pressable, Dimensions } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { LinearGradient } from "expo-linear-gradient";
import { Image } from "expo-image";
import { Users } from "lucide-react-native";
import { router } from "expo-router";

// Change this constant at the top of your file
const { height } = Dimensions.get("window");
// 👇 INCREASE this value to make the black area start LOWER
const GRID_HEIGHT = height * 0.7; // Now covers 70% of screen height

function WelcomeScreen() {
  const insets = useSafeAreaInsets();

  const communityImages = [
    "https://plus.unsplash.com/premium_photo-1713296255442-e9338f42aad8?q=80&w=2822&auto=format&fit=crop&ixlib=rb-4.1.0&ixid=M3wxMjA3fDB8MHxwaG90by1wYWdlfHx8fGVufDB8fHx8fA%3D%3D",
    "https://images.unsplash.com/photo-1638644074459-9067407b72a3?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&w=1080",
    "https://images.unsplash.com/photo-1625246433906-6cfa33544b31?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&w=1080",
    "https://images.unsplash.com/photo-1630939687530-241d630735df?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&w=1080",
    "https://images.unsplash.com/photo-1727892349154-ac042a8565c7?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&w=1080",
    "https://images.unsplash.com/photo-1491438590914-bc09fcaaf77a?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&w=1080",
    "https://images.unsplash.com/photo-1682282299055-021d083aad8b?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&w=1080",
    "https://images.unsplash.com/photo-1484712401471-05c7215830eb?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&w=1080",
    "https://images.unsplash.com/photo-1528605248644-14dd04022da1?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&w=1080",
  ];

  return (
    <View className="flex-1 bg-black">
      {/* 1. BACKGROUND GRID SECTION */}
      <View
        className="absolute top-0 left-0 right-0 flex-row flex-wrap overflow-hidden "
        style={{ height: GRID_HEIGHT }}
      >
        {communityImages.map((image, index) => (
          <View
            key={index}
            style={{
              width: "33.33%",
              height: "36%",
              padding: 5,
            }}
          >
            <Image
              source={{ uri: image }}
              contentFit="cover"
              style={{ flex: 1, borderRadius: 3 }}
              transition={200}
            />
          </View>
        ))}

        {/* 2. GRADIENT FADE (Only at the bottom of the grid) */}
        {/* This creates the smooth transition into the black background */}
        <LinearGradient
          colors={["transparent", "#000000"]}
          locations={[0, 1]}
          style={{
            position: "absolute",
            left: 0,
            right: 0,
            bottom: 0,
            height: 150, // Height of the fade area
          }}
        />
      </View>

      {/* 3. CONTENT SECTION (Bottom half) */}
      <View
        className="flex-1 justify-end px-6"
        style={{ paddingBottom: insets.bottom + 20 }}
      >
        {/* Branding */}
        <View className="items-center mb-12">
          {/* Icon - Centered above text */}
          <View className="mb-4">
            <Users size={64} color="white" strokeWidth={2} />
          </View>

          {/* Title */}
          <Text className="text-white text-5xl font-extrabold tracking-tight text-center mb-2">
            Incognito
          </Text>

          {/* Tagline */}
          <Text className="text-gray-400 text-lg font-medium text-center">
            Your Community, Your Voice
          </Text>
        </View>

        {/* Buttons */}
        <View className="gap-y-4">
          <Pressable
            onPress={() => router.push("/(auth)/login")}
            className="w-full bg-white py-4 rounded-full active:opacity-90"
          >
            <Text className="text-black text-center text-lg font-bold">
              Get Started
            </Text>
          </Pressable>

          <Pressable
            onPress={() => router.push("/(app)/(community)/home")}
            className="w-full py-2 active:opacity-70"
          >
            <Text className="text-gray-400 text-center text-sm font-medium">
              Continue as a guest
            </Text>
          </Pressable>
        </View>
      </View>
    </View>
  );
}

export default WelcomeScreen;

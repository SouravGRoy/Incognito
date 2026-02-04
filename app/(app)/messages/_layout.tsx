import { Stack } from "expo-router";
import { COLORS } from "../../../src/constants/theme";

export default function MessagesLayout() {
  return (
    <Stack
      screenOptions={{
        headerStyle: {
          backgroundColor: COLORS.white,
        },
        headerTintColor: COLORS.gray[800],
        headerTitleStyle: {
          fontWeight: "700",
        },
      }}
    >
      <Stack.Screen
        name="index"
        options={{
          title: "Messages",
          headerShown: true,
        }}
      />
      <Stack.Screen
        name="community"
        options={{
          title: "Community Chat",
          headerShown: true,
        }}
      />
      <Stack.Screen
        name="[id]"
        options={{
          headerShown: false,
          title: "Private Chat",
          headerStyle: {
            backgroundColor: COLORS.purple[50],
          },
        }}
      />
      <Stack.Screen
        name="new"
        options={{
          title: "New Message",
          headerShown: true,
        }}
      />
    </Stack>
  );
}

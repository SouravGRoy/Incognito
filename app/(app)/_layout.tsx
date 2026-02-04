import { Stack } from "expo-router";
import { useEffect } from "react";
import { useRouter } from "expo-router";
import { useAuthStore } from "../../src/store/authStore";

export default function AppLayout() {
  const router = useRouter();
  const { session, user } = useAuthStore();

  useEffect(() => {
    if (!session) {
      router.replace("/(auth)/welcome");
    }
  }, [session]);

  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Screen name="communities" />
      <Stack.Screen name="(community)" />
      <Stack.Screen name="messages" />
    </Stack>
  );
}

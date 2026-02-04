import "../global.css";
import { Slot, useRouter, useSegments } from "expo-router";
import { useEffect } from "react";
import { useAuthStore } from "../src/store/authStore";
import { Loading } from "../src/components/Loading";
import { StatusBar } from "expo-status-bar";
import { Linking } from "react-native";
import { supabase } from "../src/lib/supabase";

export default function RootLayout() {
  const segments = useSegments();
  const router = useRouter();
  const { session, user, isLoading, fetchUser } = useAuthStore();

  // Handle deep links (email confirmation)
  useEffect(() => {
    const handleDeepLink = async (url: string) => {
      console.log("Deep link received:", url);

      // Ignore Expo dev server URLs
      if (url.includes("exp://") || url.includes(":8081")) {
        console.log("Ignoring dev server URL");
        return;
      }

      // Handle email confirmation
      if (url.includes("#access_token=") || url.includes("type=signup")) {
        // Extract token from URL
        const hashParams = url.split("#")[1];
        if (hashParams) {
          const params = new URLSearchParams(hashParams);
          const accessToken = params.get("access_token");
          const refreshToken = params.get("refresh_token");
          const type = params.get("type");

          if (accessToken && refreshToken) {
            try {
              // Set the session
              await supabase.auth.setSession({
                access_token: accessToken,
                refresh_token: refreshToken,
              });

              // Navigate to confirmation success page
              router.replace("/(auth)/confirmed");
            } catch (error) {
              console.error("Error setting session from deep link:", error);
              router.replace("/(auth)/login");
            }
          } else if (type === "signup") {
            // Email confirmation link clicked but no tokens (already confirmed)
            router.replace("/(auth)/confirmed");
          }
        }
      }
    };

    // Check initial URL
    Linking.getInitialURL()
      .then((url) => {
        if (url) handleDeepLink(url);
      })
      .catch((error) => {
        console.error("Error getting initial URL:", error);
      });

    // Listen for deep links
    const subscription = Linking.addEventListener("url", (event) => {
      handleDeepLink(event.url);
    });

    return () => subscription.remove();
  }, []);

  useEffect(() => {
    if (isLoading) return;

    const inAuthGroup = segments[0] === "(auth)";
    const inOnboarding = segments[0] === "onboarding";

    if (!session && !inAuthGroup) {
      router.replace("/(auth)/welcome");
    } else if (session && !user && !inOnboarding) {
      router.replace("/onboarding");
    } else if (session && user && (inAuthGroup || inOnboarding)) {
      router.replace("/(app)/communities");
    }
  }, [session, user, isLoading, segments]);

  if (isLoading) {
    return <Loading />;
  }

  return (
    <>
      <StatusBar style="dark" />
      <Slot />
    </>
  );
}

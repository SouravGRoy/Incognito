import React, { useEffect, useState } from "react";
import { View, Text, StyleSheet } from "react-native";
import { useRouter } from "expo-router";
import { GradientBackground } from "../../../src/components/GradientBackground";
import { GlassCard } from "../../../src/components/GlassCard";
import { Button } from "../../../src/components/Button";
import { SPACING, FONT_SIZES, COLORS } from "../../../src/constants/theme";
import { SafeAreaView } from "react-native-safe-area-context";
import { CheckCircle2, XCircle } from "lucide-react-native";
import { supabase } from "../../../src/lib/supabase";

export default function EmailConfirmedScreen() {
  const router = useRouter();
  const [verifying, setVerifying] = useState(true);
  const [verified, setVerified] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    checkVerificationStatus();
  }, []);

  const checkVerificationStatus = async () => {
    try {
      // Wait a moment for the session to be established
      await new Promise((resolve) => setTimeout(resolve, 1000));

      const {
        data: { session },
        error: sessionError,
      } = await supabase.auth.getSession();

      if (sessionError) throw sessionError;

      if (session?.user) {
        // Email is verified and user is authenticated
        setVerified(true);
        setError(null);

        // Auto-redirect to login after 3 seconds
        setTimeout(() => {
          // Sign out first to ensure clean login state
          supabase.auth.signOut();
          router.replace("/(auth)/login");
        }, 3000);
      } else {
        // No session found - user needs to login
        setVerified(true);
        setError(null);
      }
    } catch (err: any) {
      console.error("Verification check error:", err);
      setVerified(false);
      setError(err.message || "Verification failed");
    } finally {
      setVerifying(false);
    }
  };

  if (verifying) {
    return (
      <GradientBackground>
        <SafeAreaView style={styles.container}>
          <View style={styles.content}>
            <Text style={styles.title}>Verifying your email...</Text>
            <Text style={styles.subtitle}>Please wait a moment</Text>
          </View>
        </SafeAreaView>
      </GradientBackground>
    );
  }

  if (error || !verified) {
    return (
      <GradientBackground>
        <SafeAreaView style={styles.container}>
          <View style={styles.content}>
            <View className="mb-6">
              <XCircle size={80} color="#EF4444" strokeWidth={2} />
            </View>
            <Text style={styles.title}>Verification Failed</Text>
            <Text style={styles.subtitle}>
              {error ||
                "Unable to verify your email. The link may have expired."}
            </Text>

            <GlassCard style={styles.card}>
              <Button
                title="Go to Login"
                onPress={() => router.replace("/(auth)/login")}
                gradient
                style={styles.button}
              />

              <Button
                title="Try Signing Up Again"
                textStyle={{ color: "white" }}
                onPress={() => router.replace("/(auth)/signup")}
                variant="ghost"
              />
            </GlassCard>
          </View>
        </SafeAreaView>
      </GradientBackground>
    );
  }

  return (
    <GradientBackground>
      <SafeAreaView style={styles.container}>
        <View style={styles.content}>
          <View className="mb-6">
            <CheckCircle2 size={80} color="#10B981" strokeWidth={2} />
          </View>
          <Text style={styles.title}>Email Verified! 🎉</Text>
          <Text style={styles.subtitle}>
            Your account has been successfully verified.
          </Text>

          <GlassCard style={styles.card}>
            <View style={styles.successInfo}>
              <Text style={styles.infoText}>✓ Your email is confirmed</Text>
              <Text style={styles.infoText}>✓ Account is ready to use</Text>
              <Text style={styles.infoText}>✓ You can now login</Text>
            </View>

            <Text style={styles.redirectText}>
              Redirecting to login in a few seconds...
            </Text>

            <Button
              title="Continue to Login"
              onPress={() => {
                supabase.auth.signOut();
                router.replace("/(auth)/login");
              }}
              gradient
              style={styles.button}
            />
          </GlassCard>
        </View>
      </SafeAreaView>
    </GradientBackground>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  content: {
    flex: 1,
    padding: SPACING.xl,
    justifyContent: "center",
    alignItems: "center",
  },
  title: {
    fontSize: FONT_SIZES.xxl,
    fontWeight: "800",
    color: COLORS.white,
    marginBottom: SPACING.sm,
    textAlign: "center",
  },
  subtitle: {
    fontSize: FONT_SIZES.md,
    color: COLORS.white,
    opacity: 0.9,
    textAlign: "center",
    marginBottom: SPACING.xl,
  },
  card: {
    width: "100%",
    marginTop: SPACING.lg,
  },
  button: {
    marginTop: SPACING.md,
  },
  successInfo: {
    marginBottom: SPACING.lg,
  },
  infoText: {
    fontSize: FONT_SIZES.md,
    color: COLORS.white,
    marginBottom: SPACING.sm,
    opacity: 0.9,
  },
  redirectText: {
    fontSize: FONT_SIZES.sm,
    color: COLORS.white,
    opacity: 0.7,
    textAlign: "center",
    marginBottom: SPACING.md,
    fontStyle: "italic",
  },
});

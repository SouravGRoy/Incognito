import React, { useState } from "react";
import { View, Text, StyleSheet, ScrollView, Alert } from "react-native";
import { useRouter } from "expo-router";
import { GradientBackground } from "../../src/components/GradientBackground";
import { GlassCard } from "../../src/components/GlassCard";
import { Input } from "../../src/components/Input";
import { Button } from "../../src/components/Button";
import { supabase } from "../../src/lib/supabase";
import { SPACING, FONT_SIZES, COLORS } from "../../src/constants/theme";
import { SafeAreaView } from "react-native-safe-area-context";
import { HatGlasses, CheckCircle } from "lucide-react-native";

export default function SignupScreen() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [emailSent, setEmailSent] = useState(false);
  const [registeredEmail, setRegisteredEmail] = useState("");

  const handleSignup = async () => {
    if (!email || !password || !confirmPassword) {
      Alert.alert("Error", "Please fill in all fields");
      return;
    }

    if (password !== confirmPassword) {
      Alert.alert("Error", "Passwords do not match");
      return;
    }

    if (password.length < 6) {
      Alert.alert("Error", "Password must be at least 6 characters");
      return;
    }

    setLoading(true);
    try {
      const { data, error } = await supabase.auth.signUp({
        email: email.trim(),
        password,
        options: {
          emailRedirectTo: "campusverse://auth/confirmed",
        },
      });

      if (error) throw error;

      // Check if email confirmation is required
      if (data?.user && !data.session) {
        // Email confirmation required - show success state
        setRegisteredEmail(email.trim());
        setEmailSent(true);
        // Clear password fields for security
        setPassword("");
        setConfirmPassword("");
      } else {
        // Auto-logged in (email confirmation disabled)
        Alert.alert(
          "Success",
          "Account created! Please complete your profile.",
          [{ text: "OK", onPress: () => router.replace("/onboarding") }]
        );
      }
    } catch (error: any) {
      Alert.alert("Signup Failed", error.message);
    } finally {
      setLoading(false);
    }
  };

  const handleBackToLogin = () => {
    setEmailSent(false);
    setEmail("");
    setRegisteredEmail("");
    router.push("/(auth)/login");
  };

  // Show email confirmation success screen
  if (emailSent) {
    return (
      <GradientBackground>
        <SafeAreaView style={styles.container}>
          <ScrollView contentContainerStyle={styles.scrollContent}>
            <View style={styles.header}>
              <View className="mb-4">
                <CheckCircle size={64} color="#10B981" strokeWidth={2} />
              </View>
              <Text style={styles.title}>Check Your Email!</Text>
              <Text style={styles.subtitle}>
                We've sent a verification link to
              </Text>
              <Text
                style={[styles.subtitle, { fontWeight: "700", marginTop: 8 }]}
              >
                {registeredEmail}
              </Text>
            </View>

            <GlassCard style={styles.card}>
              <View style={styles.instructionsContainer}>
                <Text style={styles.instructionTitle}>Next Steps:</Text>

                <View style={styles.stepContainer}>
                  <Text style={styles.stepNumber}>1.</Text>
                  <Text style={styles.stepText}>
                    Check your email inbox (and spam folder)
                  </Text>
                </View>

                <View style={styles.stepContainer}>
                  <Text style={styles.stepNumber}>2.</Text>
                  <Text style={styles.stepText}>
                    Click the verification link in the email
                  </Text>
                </View>

                <View style={styles.stepContainer}>
                  <Text style={styles.stepNumber}>3.</Text>
                  <Text style={styles.stepText}>
                    Come back here and login with your credentials
                  </Text>
                </View>
              </View>

              <Button
                title="Go to Login"
                onPress={handleBackToLogin}
                gradient
                style={styles.button}
              />

              <Button
                title="Didn't receive the email? Try again"
                textStyle={{ color: "white", fontSize: 14 }}
                onPress={() => setEmailSent(false)}
                variant="ghost"
              />
            </GlassCard>
          </ScrollView>
        </SafeAreaView>
      </GradientBackground>
    );
  }

  // Show signup form
  return (
    <GradientBackground>
      <SafeAreaView style={styles.container}>
        <ScrollView contentContainerStyle={styles.scrollContent}>
          <View style={styles.header}>
            <View className="mb-4">
              <HatGlasses size={64} color="white" strokeWidth={2} />
            </View>
            <Text style={styles.title}>Join Incognito</Text>
            <Text style={styles.subtitle}>
              Create your account to get started
            </Text>
          </View>

          <GlassCard style={styles.card}>
            <Input
              value={email}
              onChangeText={setEmail}
              placeholder="Enter your email"
              keyboardType="email-address"
              autoCapitalize="none"
              editable={!loading}
            />

            <Input
              value={password}
              onChangeText={setPassword}
              placeholder="Create a password"
              secureTextEntry
              editable={!loading}
            />

            <Input
              value={confirmPassword}
              onChangeText={setConfirmPassword}
              placeholder="Confirm your password"
              secureTextEntry
              editable={!loading}
            />

            <Button
              title="Create Account"
              onPress={handleSignup}
              loading={loading}
              gradient
              style={styles.button}
            />
            <Button
              title="Already have an account? Login"
              textStyle={{ color: "white", textDecorationLine: "underline" }}
              onPress={() => router.push("/(auth)/login")}
              variant="ghost"
            />
          </GlassCard>
        </ScrollView>
      </SafeAreaView>
    </GradientBackground>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
    padding: SPACING.xl,
    justifyContent: "center",
  },
  header: {
    alignItems: "center",
    marginBottom: SPACING.xl,
  },
  emoji: {
    fontSize: 64,
    marginBottom: SPACING.md,
  },
  title: {
    fontSize: FONT_SIZES.xxl,
    fontWeight: "800",
    color: COLORS.white,
    marginBottom: SPACING.sm,
  },
  subtitle: {
    fontSize: FONT_SIZES.md,
    color: COLORS.white,
    opacity: 0.9,
    textAlign: "center",
  },
  card: {},
  button: {
    marginTop: SPACING.md,
    paddingHorizontal: 60,
  },
  instructionsContainer: {
    marginBottom: SPACING.lg,
  },
  instructionTitle: {
    fontSize: FONT_SIZES.lg,
    fontWeight: "700",
    color: COLORS.white,
    marginBottom: SPACING.md,
  },
  stepContainer: {
    flexDirection: "row",
    marginBottom: SPACING.md,
    alignItems: "flex-start",
  },
  stepNumber: {
    fontSize: FONT_SIZES.md,
    fontWeight: "700",
    color: COLORS.white,
    marginRight: SPACING.sm,
    width: 24,
  },
  stepText: {
    fontSize: FONT_SIZES.md,
    color: COLORS.white,
    flex: 1,
    lineHeight: 22,
  },
});

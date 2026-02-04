import React, { useState } from "react";
import { View, Text, ScrollView, Alert } from "react-native";
import { useRouter } from "expo-router";
import { GradientBackground } from "../../src/components/GradientBackground";
import { GlassCard } from "../../src/components/GlassCard";
import { Input } from "../../src/components/Input";
import { Button } from "../../src/components/Button";
import { supabase } from "../../src/lib/supabase";
import { SafeAreaView } from "react-native-safe-area-context";
import { HatGlasses } from "lucide-react-native";

export default function LoginScreen() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);

  const handleLogin = async () => {
    if (!email || !password) {
      Alert.alert("Error", "Please fill in all fields");
      return;
    }

    setLoading(true);
    try {
      const { data, error } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password,
      });

      if (error) throw error;

      // Navigation is handled by _layout.tsx
    } catch (error: any) {
      Alert.alert("Login Failed", error.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <GradientBackground>
      <SafeAreaView className="flex-1">
        <ScrollView contentContainerClassName="flex-grow px-6 justify-center">
          <View className="items-center mb-8">
            {/* <Text className="text-6xl mb-4">👋</Text> */}
            <View className="mb-4">
              <HatGlasses size={64} color="white" strokeWidth={2} />
            </View>
            <Text className="text-3xl font-extrabold text-white mb-2">
              Welcome Back!
            </Text>
            <Text className="text-base text-white opacity-90">
              Login to continue your journey
            </Text>
          </View>

          <GlassCard>
            <Input
              value={email}
              onChangeText={setEmail}
              placeholder="Enter your email"
              keyboardType="email-address"
              autoCapitalize="none"
            />

            <Input
              value={password}
              onChangeText={setPassword}
              placeholder="Enter your password"
              secureTextEntry
            />

            <Button
              title="Login"
              onPress={handleLogin}
              loading={loading}
              gradient
            />

            <Button
              textStyle={{ color: "white", textDecorationLine: "underline" }}
              title="Don't have an account? Sign Up"
              onPress={() => router.push("/(auth)/signup")}
              variant="ghost"
            />
          </GlassCard>
        </ScrollView>
      </SafeAreaView>
    </GradientBackground>
  );
}

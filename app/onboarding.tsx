import React, { useState, useEffect } from "react";
import {
  View,
  Text,
  ScrollView,
  Alert,
  Image,
  Pressable,
  TextInput,
} from "react-native";
import { useRouter } from "expo-router";
import * as ImagePicker from "expo-image-picker";
import RNPickerSelect from "react-native-picker-select";
import { ChevronDown } from "lucide-react-native";
import { LinearGradient } from "expo-linear-gradient";
import { supabase } from "../src/lib/supabase";
import { useAuthStore } from "../src/store/authStore";
import { City, College } from "../src/types";
import { SafeAreaView } from "react-native-safe-area-context";

export default function OnboardingScreen() {
  const router = useRouter();
  const { session, fetchUser } = useAuthStore();
  const [step, setStep] = useState(1);
  const [loading, setLoading] = useState(false);

  // Form data
  const [name, setName] = useState("");
  const [profilePicture, setProfilePicture] = useState<string | null>(null);
  const [age, setAge] = useState("");
  const [gender, setGender] = useState<"male" | "female" | "other">("male");
  const [cityId, setCityId] = useState("");
  const [primaryCollegeId, setPrimaryCollegeId] = useState("");
  const [secondaryCollegeId, setSecondaryCollegeId] = useState("");
  const [anonymousId, setAnonymousId] = useState("");
  const [bio, setBio] = useState("");

  // Data
  const [cities, setCities] = useState<City[]>([]);
  const [colleges, setColleges] = useState<College[]>([]);
  const [filteredColleges, setFilteredColleges] = useState<College[]>([]);

  useEffect(() => {
    fetchCities();
    fetchColleges();
  }, []);

  useEffect(() => {
    if (cityId) {
      const filtered = colleges.filter((c) => c.city_id === cityId);
      setFilteredColleges(filtered);
    } else {
      setFilteredColleges([]);
    }
  }, [cityId, colleges]);

  const fetchCities = async () => {
    const { data, error } = await supabase
      .from("cities")
      .select("*")
      .order("name");
    if (data) setCities(data);
  };

  const fetchColleges = async () => {
    const { data, error } = await supabase
      .from("colleges")
      .select("*")
      .order("name");
    if (data) setColleges(data);
  };

  const pickImage = async () => {
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.8,
    });

    if (!result.canceled) {
      setProfilePicture(result.assets[0].uri);
    }
  };

  const generateAnonymousId = async () => {
    try {
      const { data, error } = await supabase.rpc("generate_anonymous_id");
      if (error) throw error;
      setAnonymousId(data);
    } catch (error: any) {
      Alert.alert("Error", error.message);
    }
  };

  const handleNext = () => {
    if (step === 1) {
      if (!name || !age) {
        Alert.alert("Error", "Please fill in all fields");
        return;
      }
      if (!profilePicture) {
        Alert.alert(
          "Profile Picture Required",
          "Please upload a profile picture to continue to the next step"
        );
        return;
      }
      if (parseInt(age) < 13) {
        Alert.alert("Error", "You must be at least 13 years old");
        return;
      }
      setStep(2);
    } else if (step === 2) {
      if (!cityId || !primaryCollegeId) {
        Alert.alert("Error", "Please select city and college");
        return;
      }
      setStep(3);
    }
  };

  const handleComplete = async () => {
    if (!anonymousId) {
      Alert.alert(
        "Anonymous ID Required",
        "Please generate your anonymous ID before continuing. This is how you'll appear in anonymous posts and chats."
      );
      return;
    }

    setLoading(true);
    try {
      const ageNum = parseInt(age);
      const schoolMode = ageNum < 18;

      // Upload profile picture if exists
      let profilePictureUrl: string | null = null;
      if (profilePicture) {
        const ext = profilePicture.split(".").pop();
        const fileName = `${session?.user.id}.${ext}`;
        const formData = new FormData();
        formData.append("file", {
          uri: profilePicture,
          name: fileName,
          type: `image/${ext}`,
        } as any);

        const { error: uploadError } = await supabase.storage
          .from("profiles")
          .upload(fileName, formData, { upsert: true });

        if (uploadError) {
          console.error("Profile picture upload error:", uploadError);
          Alert.alert(
            "Upload Failed",
            "Failed to upload your profile picture. Please try again or choose a different image."
          );
          setLoading(false);
          return;
        }

        const { data: urlData } = supabase.storage
          .from("profiles")
          .getPublicUrl(fileName);

        profilePictureUrl = urlData.publicUrl;
      }

      // Insert user profile FIRST (before creating communities)
      const { error: userError } = await supabase.from("users").insert({
        id: session?.user.id,
        name,
        anonymous_id: anonymousId,
        profile_picture: profilePictureUrl,
        age: ageNum,
        gender,
        city_id: cityId,
        primary_college_id: primaryCollegeId,
        secondary_college_id: secondaryCollegeId || null,
        bio: bio || null,
        school_mode: schoolMode,
      });

      if (userError) throw userError;

      // Now create or get communities (after user exists)
      const selectedCollege = colleges.find((c) => c.id === primaryCollegeId);
      const selectedCity = cities.find((c) => c.id === cityId);

      // Check/create primary college community and join it
      const primaryCommunity = await getOrCreateCommunity(
        selectedCollege?.name + " – Unofficial Student Community",
        "college",
        primaryCollegeId,
        null
      );
      await joinCommunity(primaryCommunity.id);

      // Check/create city community and join it
      const cityCommunity = await getOrCreateCommunity(
        selectedCity?.name + " Hub",
        "city",
        null,
        cityId
      );
      await joinCommunity(cityCommunity.id);

      // Check/create secondary college community if selected and join it
      if (secondaryCollegeId) {
        const secondaryCollege = colleges.find(
          (c) => c.id === secondaryCollegeId
        );
        const secondaryCommunity = await getOrCreateCommunity(
          secondaryCollege?.name + " – Unofficial Student Community",
          "college",
          secondaryCollegeId,
          null
        );
        await joinCommunity(secondaryCommunity.id);
      }

      await fetchUser();

      Alert.alert("Success", "Profile created successfully!");
    } catch (error: any) {
      console.error("Onboarding error:", error);
      Alert.alert(
        "Setup Failed",
        "Unable to complete your profile setup. Please check your internet connection and try again."
      );
    } finally {
      setLoading(false);
    }
  };

  const getOrCreateCommunity = async (
    name: string,
    type: "college" | "city" | "school",
    collegeId: string | null,
    cityId: string | null
  ) => {
    // Check if community exists
    let query = supabase.from("communities").select("*").eq("type", type);

    if (collegeId) query = query.eq("college_id", collegeId);
    if (cityId) query = query.eq("city_id", cityId);

    const { data: existing } = await query.single();

    if (existing) return existing;

    // Create new community
    const { data: newCommunity, error } = await supabase
      .from("communities")
      .insert({
        name,
        type,
        college_id: collegeId,
        city_id: cityId,
        created_by: session?.user.id,
      })
      .select()
      .single();

    if (error) throw error;

    // Create anonymous group chat for the community
    await supabase.from("anonymous_group_chats").insert({
      community_id: newCommunity.id,
      name: `${name} - Anonymous Chat`,
    });

    return newCommunity;
  };

  const joinCommunity = async (communityId: string) => {
    // Add user to community_members table
    const { error } = await supabase.from("community_members").insert({
      user_id: session?.user.id,
      community_id: communityId,
    });

    if (error) {
      // Ignore duplicate key errors (user already a member)
      if (error.code !== "23505") {
        console.error("Error joining community:", error);
      }
      // Don't throw - continue even if join fails
    }

    // Increment member count only if not already a member
    if (!error || error.code === "23505") {
      // Only increment if this was a new insert (no error) or skip if already exists
      if (!error) {
        await supabase.rpc("increment_member_count", {
          community_id: communityId,
        });
      }
    }
  };

  return (
    <View className="flex-1">
      <LinearGradient
        colors={["#FFB3D9", "#C3B1E1", "#A8D8EA"]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={{ position: "absolute", left: 0, right: 0, top: 0, bottom: 0 }}
        pointerEvents="none"
      />
      <SafeAreaView className="flex-1">
        <ScrollView contentContainerClassName="p-6">
          {/* Progress bar */}
          <View className="h-1 bg-white/30 rounded-full mb-8">
            <View
              className="h-full bg-white rounded-full"
              style={{ width: `${(step / 3) * 100}%` }}
            />
          </View>

          {/* Title */}
          <Text className="text-4xl font-extrabold text-white mb-6 text-center">
            {step === 1 && "Tell us about yourself"}
            {step === 2 && "Where do you study?"}
            {step === 3 && "Almost there!"}
          </Text>

          {/* STEP 1 */}
          {step === 1 && (
            <View className="bg-white/20 backdrop-blur-xl rounded-3xl p-6 border border-white/30">
              <Pressable onPress={pickImage} className="self-center mb-6">
                {profilePicture ? (
                  <Image
                    source={{ uri: profilePicture }}
                    className="w-32 h-32 rounded-full"
                  />
                ) : (
                  <View className="w-32 h-32 rounded-full bg-gray-200 items-center justify-center">
                    <Text className="text-5xl">📷</Text>
                    <Text className="text-sm text-gray-600 mt-1">
                      Add Photo
                    </Text>
                  </View>
                )}
              </Pressable>

              <View className="mb-4">
                <Text className="text-sm font-semibold text-white mb-2">
                  Name
                </Text>
                <TextInput
                  value={name}
                  onChangeText={setName}
                  placeholder="Enter your name"
                  className="bg-white rounded-xl px-4 py-3 border-2 border-gray-200 text-base text-gray-800"
                  placeholderTextColor="#9CA3AF"
                />
              </View>

              <View className="mb-4">
                <Text className="text-sm font-semibold text-white mb-2">
                  Age
                </Text>
                <TextInput
                  value={age}
                  onChangeText={setAge}
                  placeholder="Enter your age"
                  keyboardType="number-pad"
                  className="bg-white rounded-xl px-4 py-3 border-2 border-gray-200 text-base text-gray-800"
                  placeholderTextColor="#9CA3AF"
                />
              </View>

              <Text className="text-sm font-semibold text-white mb-2">
                Gender
              </Text>
              <View className="flex-row gap-2 mb-6">
                {["male", "female", "other"].map((g) => (
                  <Pressable
                    key={g}
                    onPress={() => setGender(g as any)}
                    className={`flex-1 p-3 rounded-xl border-2 items-center ${
                      gender === g
                        ? "border-purple-400 bg-purple-400"
                        : "border-gray-300 bg-white"
                    }`}
                  >
                    <Text
                      className={`text-base font-semibold ${
                        gender === g ? "text-white" : "text-gray-700"
                      }`}
                    >
                      {g.charAt(0).toUpperCase() + g.slice(1)}
                    </Text>
                  </Pressable>
                ))}
              </View>

              <Pressable
                onPress={handleNext}
                className="bg-gradient-to-r from-purple-500 to-pink-500 py-4 border-white border-2 rounded-full items-center"
              >
                <Text className="text-white text-lg font-bold relative z-10">
                  Next
                </Text>
              </Pressable>
            </View>
          )}

          {/* STEP 2 */}
          {step === 2 && (
            <View
              style={{
                backgroundColor: "rgba(255, 255, 255, 0.2)",
                borderRadius: 24,
                padding: 24,
                borderWidth: 1,
                borderColor: "rgba(255, 255, 255, 0.3)",
              }}
            >
              {/* City */}
              <View className="mb-4">
                <Text className="text-sm font-semibold text-white mb-2">
                  Select City
                </Text>
                <View className="bg-white rounded-xl border-2 border-gray-200 relative">
                  <RNPickerSelect
                    value={cityId}
                    onValueChange={(value) => {
                      console.log("City selected:", value);
                      setCityId(value);
                    }}
                    items={cities.map((city) => ({
                      label: city.name,
                      value: city.id,
                    }))}
                    placeholder={{
                      label: "📍 Select a city",
                      value: "",
                      color: "#9CA3AF",
                    }}
                    useNativeAndroidPickerStyle={false}
                    Icon={() => (
                      <ChevronDown
                        size={20}
                        color="#9CA3AF"
                        style={{ marginRight: 12 }}
                      />
                    )}
                    style={{
                      inputIOS: {
                        fontSize: 16,
                        paddingVertical: 12,
                        paddingHorizontal: 16,
                        color: "#1F2937",
                        paddingRight: 40,
                      },
                      inputAndroid: {
                        fontSize: 16,
                        paddingVertical: 12,
                        paddingHorizontal: 16,
                        color: "#1F2937",
                        paddingRight: 40,
                      },
                      placeholder: {
                        color: "#9CA3AF",
                      },
                      iconContainer: {
                        position: "absolute",
                        top: 0,
                        right: 0,
                        height: "100%",
                        justifyContent: "center",
                        paddingRight: 12,
                      },
                    }}
                  />
                </View>
              </View>

              {/* Primary & Secondary only after city selected */}
              {cityId !== "" && (
                <>
                  {/* Primary college */}
                  <View className="mb-4">
                    <Text className="text-sm font-semibold text-white mb-2">
                      Primary College/School
                    </Text>
                    <View className="bg-white rounded-xl border-2 border-gray-200 relative">
                      <RNPickerSelect
                        value={primaryCollegeId}
                        onValueChange={(value) => {
                          console.log("College selected:", value);
                          setPrimaryCollegeId(value);
                        }}
                        items={filteredColleges.map((college) => ({
                          label: college.name,
                          value: college.id,
                        }))}
                        placeholder={{
                          label: "🎓 Select your institution",
                          value: "",
                          color: "#9CA3AF",
                        }}
                        useNativeAndroidPickerStyle={false}
                        Icon={() => (
                          <ChevronDown
                            size={20}
                            color="#9CA3AF"
                            style={{ marginRight: 12 }}
                          />
                        )}
                        style={{
                          inputIOS: {
                            fontSize: 16,
                            paddingVertical: 12,
                            paddingHorizontal: 16,
                            color: "#1F2937",
                            paddingRight: 40,
                          },
                          inputAndroid: {
                            fontSize: 16,
                            paddingVertical: 12,
                            paddingHorizontal: 16,
                            color: "#1F2937",
                            paddingRight: 40,
                          },
                          placeholder: {
                            color: "#9CA3AF",
                          },
                          iconContainer: {
                            position: "absolute",
                            top: 0,
                            right: 0,
                            height: "100%",
                            justifyContent: "center",
                            paddingRight: 12,
                          },
                        }}
                      />
                    </View>
                  </View>

                  {/* Secondary college */}
                  <View className="mb-4">
                    <Text className="text-sm font-semibold text-white mb-2">
                      Secondary College (Optional)
                    </Text>
                    <View className="bg-white rounded-xl border-2 border-gray-200 relative">
                      <RNPickerSelect
                        value={secondaryCollegeId}
                        onValueChange={(value) => {
                          console.log("Secondary college selected:", value);
                          setSecondaryCollegeId(value);
                        }}
                        items={filteredColleges
                          .filter((c) => c.id !== primaryCollegeId)
                          .map((college) => ({
                            label: college.name,
                            value: college.id,
                          }))}
                        placeholder={{
                          label: "🏫 None (Optional)",
                          value: "",
                          color: "#9CA3AF",
                        }}
                        useNativeAndroidPickerStyle={false}
                        Icon={() => (
                          <ChevronDown
                            size={20}
                            color="#9CA3AF"
                            style={{ marginRight: 12 }}
                          />
                        )}
                        style={{
                          inputIOS: {
                            fontSize: 16,
                            paddingVertical: 12,
                            paddingHorizontal: 16,
                            color: "#1F2937",
                            paddingRight: 40,
                          },
                          inputAndroid: {
                            fontSize: 16,
                            paddingVertical: 12,
                            paddingHorizontal: 16,
                            color: "#1F2937",
                            paddingRight: 40,
                          },
                          placeholder: {
                            color: "#9CA3AF",
                          },
                          iconContainer: {
                            position: "absolute",
                            top: 0,
                            right: 0,
                            height: "100%",
                            justifyContent: "center",
                            paddingRight: 12,
                          },
                        }}
                      />
                    </View>
                  </View>
                </>
              )}

              {/* Back / Next */}
              <View className="flex-row gap-3 mt-4">
                <Pressable
                  onPress={() => setStep(1)}
                  className="flex-1 bg-white/50 py-4 rounded-full items-center border-2 border-white"
                >
                  <Text className="text-gray-700 text-base font-bold">
                    Back
                  </Text>
                </Pressable>
                <Pressable
                  onPress={handleNext}
                  className="flex-1 py-4 rounded-full items-center overflow-hidden"
                >
                  <LinearGradient
                    colors={["#C3B1E1", "#FFB3D9"]}
                    start={{ x: 0, y: 0 }}
                    end={{ x: 1, y: 0 }}
                    className="absolute inset-0"
                  />
                  <Text className="text-white text-base font-bold relative z-10">
                    Next
                  </Text>
                </Pressable>
              </View>
            </View>
          )}

          {/* STEP 3 */}
          {step === 3 && (
            <View className="bg-white/20 backdrop-blur-xl rounded-3xl p-6 border border-white/30">
              <Text className="text-lg font-bold text-gray-800 mb-2">
                Generate Your Anonymous ID
              </Text>
              <Text className="text-sm text-gray-600 mb-6">
                This ID will be used when you post or chat anonymously
              </Text>

              {anonymousId ? (
                <View className="bg-purple-400 p-6 rounded-xl items-center mb-4">
                  <Text className="text-2xl font-extrabold text-white">
                    {anonymousId}
                  </Text>
                </View>
              ) : (
                <Pressable
                  onPress={generateAnonymousId}
                  className="bg-white py-4 rounded-full items-center mb-4 border-2 border-gray-200"
                >
                  <Text className="text-gray-800 text-base font-bold">
                    Generate Anonymous ID
                  </Text>
                </Pressable>
              )}

              {anonymousId && (
                <Pressable
                  onPress={generateAnonymousId}
                  className="py-2 items-center mb-4"
                >
                  <Text className="text-gray-700 text-sm font-semibold underline">
                    Regenerate
                  </Text>
                </Pressable>
              )}

              <View className="mb-4">
                <Text className="text-sm font-semibold text-gray-700 mb-2">
                  Bio (Optional)
                </Text>
                <TextInput
                  value={bio}
                  onChangeText={setBio}
                  placeholder="Tell us about yourself"
                  multiline
                  numberOfLines={3}
                  className="bg-white rounded-xl px-4 py-3 border-2 border-gray-200 text-base text-gray-800 min-h-[80px]"
                  placeholderTextColor="#9CA3AF"
                  textAlignVertical="top"
                />
              </View>

              <View className="flex-row gap-3 mt-4">
                <Pressable
                  onPress={() => setStep(2)}
                  className="flex-1 bg-white/50 py-4 rounded-full items-center border-2 border-white"
                >
                  <Text className="text-gray-700 text-base font-bold">
                    Back
                  </Text>
                </Pressable>
                <Pressable
                  onPress={handleComplete}
                  disabled={loading}
                  className="flex-1 py-4 rounded-full items-center overflow-hidden"
                >
                  <LinearGradient
                    colors={["#C3B1E1", "#FFB3D9"]}
                    start={{ x: 0, y: 0 }}
                    end={{ x: 1, y: 0 }}
                    className="absolute inset-0"
                  />
                  <Text className="text-white text-base font-bold relative z-10">
                    {loading ? "Creating..." : "Complete"}
                  </Text>
                </Pressable>
              </View>
            </View>
          )}
        </ScrollView>
      </SafeAreaView>
    </View>
  );
}

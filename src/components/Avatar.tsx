import React from "react";
import { View, Image, Text, StyleSheet, TouchableOpacity } from "react-native";
import { COLORS, BORDER_RADIUS, SPACING, FONT_SIZES } from "@/constants/theme";

interface AvatarProps {
  uri?: string;
  name?: string;
  size?: number;
  onPress?: () => void;
  badge?: "premium" | "anonymous";
  anonymousId?: string;
}

export const Avatar: React.FC<AvatarProps> = ({
  uri,
  name = "",
  size = 48,
  onPress,
  badge,
  anonymousId,
}) => {
  const initials = name
    .split(" ")
    .map((n) => n[0])
    .join("")
    .toUpperCase()
    .slice(0, 2);

  const colors = [
    COLORS.pastel.pink,
    COLORS.pastel.lavender,
    COLORS.pastel.blue,
    COLORS.pastel.peach,
    COLORS.pastel.mint,
  ];

  const colorIndex = (name.charCodeAt(0) || 0) % colors.length;
  const backgroundColor = colors[colorIndex];

  return (
    <>
      {onPress ? (
        <TouchableOpacity onPress={onPress} style={{ position: "relative" }}>
          <View
            style={[
              styles.avatar,
              {
                width: size,
                height: size,
                borderRadius: size / 2,
                backgroundColor: uri ? COLORS.gray[200] : backgroundColor,
              },
            ]}
          >
            {uri ? (
              <Image source={{ uri }} style={styles.image} />
            ) : (
              <Text style={[styles.initials, { fontSize: size * 0.4 }]}>
                {anonymousId || initials}
              </Text>
            )}
          </View>
          {badge === "premium" && (
            <View style={[styles.badge, { right: -2, bottom: -2 }]}>
              <Text style={styles.badgeText}>⭐</Text>
            </View>
          )}
        </TouchableOpacity>
      ) : (
        <View style={{ position: "relative" }}>
          <View
            style={[
              styles.avatar,
              {
                width: size,
                height: size,
                borderRadius: size / 2,
                backgroundColor: uri ? COLORS.gray[200] : backgroundColor,
              },
            ]}
          >
            {uri ? (
              <Image source={{ uri }} style={styles.image} />
            ) : (
              <Text style={[styles.initials, { fontSize: size * 0.4 }]}>
                {anonymousId || initials}
              </Text>
            )}
          </View>
          {badge === "premium" && (
            <View style={[styles.badge, { right: -2, bottom: -2 }]}>
              <Text style={styles.badgeText}>⭐</Text>
            </View>
          )}
        </View>
      )}
    </>
  );
};

const styles = StyleSheet.create({
  avatar: {
    alignItems: "center",
    justifyContent: "center",
    overflow: "hidden",
  },
  image: {
    width: "100%",
    height: "100%",
  },
  initials: {
    color: COLORS.white,
    fontWeight: "700",
  },
  badge: {
    position: "absolute",
    width: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: COLORS.white,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 2,
    borderColor: COLORS.white,
  },
  badgeText: {
    fontSize: 10,
  },
});

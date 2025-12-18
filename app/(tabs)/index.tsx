import { useRouter } from "expo-router";
import { useEffect, useState } from "react";
import { ActivityIndicator, Pressable, StyleSheet, View, ScrollView } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { ThemedText } from "@/components/themed-text";
import { ThemedView } from "@/components/themed-view";
import { IconSymbol } from "@/components/ui/icon-symbol";
import { useAuth } from "@/hooks/use-auth";
import { useThemeColor } from "@/hooks/use-theme-color";
import { trpc } from "@/lib/trpc";

export default function HomeScreen() {
  const { user, loading, isAuthenticated } = useAuth();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const tintColor = useThemeColor({}, "tint");
  const surfaceColor = useThemeColor({}, "surface");
  const borderColor = useThemeColor({}, "border");

  // Mock weather data (will be replaced with real API later)
  const [weather, setWeather] = useState({
    temperature: 18,
    condition: "晴れ",
    icon: "☀️",
  });

  // Get today's outfit (mock data for now)
  const todayOutfit = {
    tops: { id: 1, name: "白いシャツ", imageUrl: "https://via.placeholder.com/150" },
    bottoms: { id: 2, name: "黒いパンツ", imageUrl: "https://via.placeholder.com/150" },
    outerwear: { id: 3, name: "グレーのジャケット", imageUrl: "https://via.placeholder.com/150" },
    shoes: { id: 4, name: "茶色の革靴", imageUrl: "https://via.placeholder.com/150" },
  };

  if (loading) {
    return (
      <ThemedView style={styles.container}>
        <ActivityIndicator size="large" />
      </ThemedView>
    );
  }

  if (!isAuthenticated) {
    return (
      <ThemedView
        style={[
          styles.container,
          {
            paddingTop: Math.max(insets.top, 20),
            paddingBottom: Math.max(insets.bottom, 20),
            paddingLeft: Math.max(insets.left, 16),
            paddingRight: Math.max(insets.right, 16),
          },
        ]}
      >
        <View style={styles.centerContent}>
          <ThemedText type="title" style={styles.welcomeTitle}>
            MyWardrobe
          </ThemedText>
          <ThemedText style={styles.welcomeSubtitle}>
            あなたの服装を管理して、毎朝のコーディネートをサポートします
          </ThemedText>
          <Pressable
            style={[styles.loginButton, { backgroundColor: tintColor }]}
            onPress={() => router.push("/settings" as any)}
          >
            <ThemedText style={styles.loginButtonText}>ログインして始める</ThemedText>
          </Pressable>
        </View>
      </ThemedView>
    );
  }

  return (
    <ScrollView
      style={styles.scrollView}
      contentContainerStyle={[
        styles.scrollContent,
        {
          paddingTop: Math.max(insets.top, 20),
          paddingBottom: Math.max(insets.bottom, 20),
          paddingLeft: Math.max(insets.left, 16),
          paddingRight: Math.max(insets.right, 16),
        },
      ]}
    >
      {/* Header */}
      <View style={styles.header}>
        <ThemedText type="title">今日のコーディネート</ThemedText>
        <ThemedText style={styles.date}>{new Date().toLocaleDateString("ja-JP")}</ThemedText>
      </View>

      {/* Weather Card */}
      <View style={[styles.weatherCard, { backgroundColor: surfaceColor, borderColor }]}>
        <View style={styles.weatherContent}>
          <ThemedText style={styles.weatherIcon}>{weather.icon}</ThemedText>
          <View style={styles.weatherInfo}>
            <ThemedText type="subtitle">{weather.temperature}°C</ThemedText>
            <ThemedText>{weather.condition}</ThemedText>
          </View>
        </View>
      </View>

      {/* Outfit Recommendation */}
      <View style={styles.section}>
        <ThemedText type="subtitle" style={styles.sectionTitle}>
          おすすめコーディネート
        </ThemedText>
        <View style={[styles.outfitGrid, { backgroundColor: surfaceColor, borderColor }]}>
          <View style={styles.outfitRow}>
            <View style={[styles.outfitItem, { borderColor }]}>
              <View style={styles.outfitImagePlaceholder}>
                <IconSymbol name="tshirt.fill" size={48} color={tintColor} />
              </View>
              <ThemedText style={styles.outfitItemName}>トップス</ThemedText>
            </View>
            <View style={[styles.outfitItem, { borderColor }]}>
              <View style={styles.outfitImagePlaceholder}>
                <IconSymbol name="tshirt.fill" size={48} color={tintColor} />
              </View>
              <ThemedText style={styles.outfitItemName}>ボトムス</ThemedText>
            </View>
          </View>
          <View style={styles.outfitRow}>
            <View style={[styles.outfitItem, { borderColor }]}>
              <View style={styles.outfitImagePlaceholder}>
                <IconSymbol name="tshirt.fill" size={48} color={tintColor} />
              </View>
              <ThemedText style={styles.outfitItemName}>アウター</ThemedText>
            </View>
            <View style={[styles.outfitItem, { borderColor }]}>
              <View style={styles.outfitImagePlaceholder}>
                <IconSymbol name="tshirt.fill" size={48} color={tintColor} />
              </View>
              <ThemedText style={styles.outfitItemName}>靴</ThemedText>
            </View>
          </View>
        </View>
        <ThemedText style={styles.outfitNote}>
          ※ コーディネート提案機能は準備中です
        </ThemedText>
      </View>

      {/* Quick Actions */}
      <View style={styles.section}>
        <ThemedText type="subtitle" style={styles.sectionTitle}>
          クイックアクション
        </ThemedText>
        <View style={styles.actionButtons}>
          <Pressable
            style={[styles.actionButton, { backgroundColor: tintColor }]}
            onPress={() => router.push("/add-item" as any)}
          >
            <IconSymbol name="plus" size={24} color="#fff" />
            <ThemedText style={styles.actionButtonText}>新しい服を追加</ThemedText>
          </Pressable>
          <Pressable
            style={[styles.actionButton, { backgroundColor: surfaceColor, borderColor, borderWidth: 1 }]}
            onPress={() => router.push("/closet" as any)}
          >
            <IconSymbol name="tshirt.fill" size={24} color={tintColor} />
            <ThemedText style={[styles.actionButtonText, { color: tintColor }]}>
              クローゼットを見る
            </ThemedText>
          </Pressable>
        </View>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    gap: 24,
  },
  centerContent: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    gap: 16,
  },
  welcomeTitle: {
    marginBottom: 8,
  },
  welcomeSubtitle: {
    textAlign: "center",
    fontSize: 16,
    lineHeight: 22,
    marginBottom: 24,
  },
  loginButton: {
    paddingVertical: 14,
    paddingHorizontal: 32,
    borderRadius: 12,
    minHeight: 44,
    justifyContent: "center",
    alignItems: "center",
  },
  loginButtonText: {
    color: "#fff",
    fontSize: 16,
    lineHeight: 22,
    fontWeight: "600",
  },
  header: {
    gap: 4,
  },
  date: {
    fontSize: 14,
    lineHeight: 20,
    opacity: 0.6,
  },
  weatherCard: {
    padding: 20,
    borderRadius: 16,
    borderWidth: 1,
  },
  weatherContent: {
    flexDirection: "row",
    alignItems: "center",
    gap: 16,
  },
  weatherIcon: {
    fontSize: 48,
    lineHeight: 56,
  },
  weatherInfo: {
    gap: 4,
  },
  section: {
    gap: 12,
  },
  sectionTitle: {
    marginBottom: 4,
  },
  outfitGrid: {
    padding: 16,
    borderRadius: 16,
    borderWidth: 1,
    gap: 12,
  },
  outfitRow: {
    flexDirection: "row",
    gap: 12,
  },
  outfitItem: {
    flex: 1,
    borderRadius: 12,
    borderWidth: 1,
    padding: 12,
    alignItems: "center",
    gap: 8,
  },
  outfitImagePlaceholder: {
    width: 80,
    height: 80,
    borderRadius: 8,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: "rgba(0, 0, 0, 0.05)",
  },
  outfitItemName: {
    fontSize: 13,
    lineHeight: 18,
    textAlign: "center",
  },
  outfitNote: {
    fontSize: 13,
    lineHeight: 18,
    opacity: 0.6,
    textAlign: "center",
  },
  actionButtons: {
    gap: 12,
  },
  actionButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    paddingVertical: 14,
    paddingHorizontal: 24,
    borderRadius: 12,
    minHeight: 44,
  },
  actionButtonText: {
    fontSize: 16,
    lineHeight: 22,
    fontWeight: "600",
  },
});

import { useRouter, useLocalSearchParams } from "expo-router";
import { Image } from "expo-image";
import { useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { ThemedText } from "@/components/themed-text";
import { ThemedView } from "@/components/themed-view";
import { IconSymbol } from "@/components/ui/icon-symbol";
import { useAuth } from "@/hooks/use-auth";
import { useThemeColor } from "@/hooks/use-theme-color";
import { trpc } from "@/lib/trpc";

const CATEGORIES: Record<string, string> = {
  tops: "トップス",
  bottoms: "ボトムス",
  outerwear: "アウター",
  shoes: "靴",
  accessories: "小物",
};

export default function ItemDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { isAuthenticated } = useAuth();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const tintColor = useThemeColor({}, "tint");
  const surfaceColor = useThemeColor({}, "surface");
  const borderColor = useThemeColor({}, "border");
  const errorColor = useThemeColor({}, "error");

  const utils = trpc.useUtils();

  // Fetch item details
  const { data: item, isLoading } = trpc.clothingItems.getById.useQuery(
    { id: parseInt(id || "0") },
    { enabled: isAuthenticated && !!id }
  );

  const deleteMutation = trpc.clothingItems.delete.useMutation({
    onSuccess: () => {
      utils.clothingItems.list.invalidate();
      router.back();
    },
    onError: (error) => {
      Alert.alert("エラー", "服の削除に失敗しました");
      console.error(error);
    },
  });

  const handleDelete = () => {
    Alert.alert(
      "削除の確認",
      "この服を削除してもよろしいですか?",
      [
        { text: "キャンセル", style: "cancel" },
        {
          text: "削除",
          style: "destructive",
          onPress: () => {
            if (id) {
              deleteMutation.mutate({ id: parseInt(id) });
            }
          },
        },
      ]
    );
  };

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
          <ThemedText type="subtitle">ログインが必要です</ThemedText>
        </View>
      </ThemedView>
    );
  }

  if (isLoading) {
    return (
      <ThemedView style={styles.container}>
        <ActivityIndicator size="large" />
      </ThemedView>
    );
  }

  if (!item) {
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
          <ThemedText type="subtitle">服が見つかりません</ThemedText>
          <Pressable
            style={[styles.button, { backgroundColor: tintColor }]}
            onPress={() => router.back()}
          >
            <ThemedText style={styles.buttonText}>戻る</ThemedText>
          </Pressable>
        </View>
      </ThemedView>
    );
  }

  return (
    <ThemedView style={styles.container}>
      {/* Header */}
      <View
        style={[
          styles.header,
          {
            paddingTop: Math.max(insets.top, 12),
            paddingLeft: Math.max(insets.left, 16),
            paddingRight: Math.max(insets.right, 16),
            borderBottomColor: borderColor,
          },
        ]}
      >
        <Pressable onPress={() => router.back()} style={styles.headerButton}>
          <IconSymbol name="chevron.right" size={24} color={tintColor} style={{ transform: [{ rotate: "180deg" }] }} />
        </Pressable>
        <ThemedText type="defaultSemiBold" style={styles.headerTitle}>
          服の詳細
        </ThemedText>
        <View style={styles.headerButton} />
      </View>

      {/* Content */}
      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={[
          styles.scrollContent,
          {
            paddingLeft: Math.max(insets.left, 16),
            paddingRight: Math.max(insets.right, 16),
            paddingBottom: Math.max(insets.bottom, 20),
          },
        ]}
      >
        {/* Image */}
        <View style={[styles.imageContainer, { backgroundColor: surfaceColor, borderColor }]}>
          {item.imageUrl && !item.imageUrl.includes("placeholder") ? (
            <Image
              source={{ uri: item.imageUrl }}
              style={styles.itemImage}
              contentFit="cover"
            />
          ) : (
            <IconSymbol name="tshirt.fill" size={120} color={tintColor} />
          )}
        </View>

        {/* Basic Info */}
        <View style={styles.section}>
          <ThemedText type="title">
            {item.name || `${CATEGORIES[item.category]}`}
          </ThemedText>
          <View style={styles.infoRow}>
            <ThemedText style={styles.infoLabel}>カテゴリ</ThemedText>
            <ThemedText style={styles.infoValue}>{CATEGORIES[item.category]}</ThemedText>
          </View>
          <View style={styles.infoRow}>
            <ThemedText style={styles.infoLabel}>色</ThemedText>
            <View style={styles.colorInfo}>
              <View style={[styles.colorSwatch, { backgroundColor: item.color, borderColor }]} />
              <ThemedText style={styles.infoValue}>{item.color}</ThemedText>
            </View>
          </View>
          {item.brand && (
            <View style={styles.infoRow}>
              <ThemedText style={styles.infoLabel}>ブランド</ThemedText>
              <ThemedText style={styles.infoValue}>{item.brand}</ThemedText>
            </View>
          )}
        </View>

        {/* Wear Stats */}
        <View style={[styles.card, { backgroundColor: surfaceColor, borderColor }]}>
          <ThemedText type="subtitle" style={styles.cardTitle}>
            着用履歴
          </ThemedText>
          <View style={styles.statsRow}>
            <View style={styles.stat}>
              <ThemedText type="title" style={styles.statValue}>
                {item.wearCount}
              </ThemedText>
              <ThemedText style={styles.statLabel}>回着用</ThemedText>
            </View>
            <View style={styles.stat}>
              <ThemedText style={styles.statValue}>
                {item.lastWornDate
                  ? new Date(item.lastWornDate).toLocaleDateString("ja-JP")
                  : "未着用"}
              </ThemedText>
              <ThemedText style={styles.statLabel}>最終着用日</ThemedText>
            </View>
          </View>
        </View>

        {/* Action Buttons */}
        <View style={styles.actions}>
          <Pressable
            style={[styles.actionButton, { backgroundColor: tintColor }]}
            onPress={() => {
              router.push(`/edit-item?id=${id}` as any);
            }}
          >
            <IconSymbol name="pencil" size={20} color="#fff" />
            <ThemedText style={styles.actionButtonText}>編集</ThemedText>
          </Pressable>
          <Pressable
            style={[styles.actionButton, { backgroundColor: errorColor }]}
            onPress={handleDelete}
            disabled={deleteMutation.isPending}
          >
            {deleteMutation.isPending ? (
              <ActivityIndicator color="#fff" size="small" />
            ) : (
              <>
                <IconSymbol name="trash.fill" size={20} color="#fff" />
                <ThemedText style={styles.actionButtonText}>削除</ThemedText>
              </>
            )}
          </Pressable>
        </View>
      </ScrollView>
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  centerContent: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    gap: 16,
  },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingVertical: 12,
    borderBottomWidth: 1,
  },
  headerButton: {
    minWidth: 44,
    minHeight: 44,
    justifyContent: "center",
  },
  headerTitle: {
    fontSize: 17,
    lineHeight: 24,
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    gap: 24,
    paddingTop: 20,
  },
  imageContainer: {
    aspectRatio: 1,
    borderRadius: 16,
    borderWidth: 1,
    justifyContent: "center",
    alignItems: "center",
    overflow: "hidden",
  },
  itemImage: {
    width: "100%",
    height: "100%",
    borderRadius: 16,
  },
  section: {
    gap: 16,
  },
  infoRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  infoLabel: {
    fontSize: 16,
    lineHeight: 22,
    opacity: 0.6,
  },
  infoValue: {
    fontSize: 16,
    lineHeight: 22,
    fontWeight: "600",
  },
  colorInfo: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  colorSwatch: {
    width: 24,
    height: 24,
    borderRadius: 12,
    borderWidth: 1,
  },
  card: {
    padding: 20,
    borderRadius: 16,
    borderWidth: 1,
    gap: 16,
  },
  cardTitle: {
    marginBottom: 4,
  },
  statsRow: {
    flexDirection: "row",
    gap: 24,
  },
  stat: {
    flex: 1,
    gap: 8,
  },
  statValue: {
    fontSize: 20,
    lineHeight: 26,
    fontWeight: "600",
  },
  statLabel: {
    fontSize: 14,
    lineHeight: 20,
    opacity: 0.6,
  },
  actions: {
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
    color: "#fff",
    fontSize: 16,
    lineHeight: 22,
    fontWeight: "600",
  },
  button: {
    paddingVertical: 12,
    paddingHorizontal: 24,
    borderRadius: 10,
    minHeight: 44,
    justifyContent: "center",
    alignItems: "center",
  },
  buttonText: {
    color: "#fff",
    fontSize: 16,
    lineHeight: 22,
    fontWeight: "600",
  },
});

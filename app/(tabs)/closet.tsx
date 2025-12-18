import { useRouter } from "expo-router";
import { Image } from "expo-image";
import { useState } from "react";
import {
  ActivityIndicator,
  FlatList,
  Pressable,
  StyleSheet,
  View,
  TextInput,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { ThemedText } from "@/components/themed-text";
import { ThemedView } from "@/components/themed-view";
import { IconSymbol } from "@/components/ui/icon-symbol";
import { useAuth } from "@/hooks/use-auth";
import { useThemeColor } from "@/hooks/use-theme-color";
import { trpc } from "@/lib/trpc";

type Category = "all" | "tops" | "bottoms" | "outerwear" | "shoes" | "accessories";

const CATEGORIES: { value: Category; label: string }[] = [
  { value: "all", label: "すべて" },
  { value: "tops", label: "トップス" },
  { value: "bottoms", label: "ボトムス" },
  { value: "outerwear", label: "アウター" },
  { value: "shoes", label: "靴" },
  { value: "accessories", label: "小物" },
];

export default function ClosetScreen() {
  const { user, loading: authLoading, isAuthenticated } = useAuth();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const tintColor = useThemeColor({}, "tint");
  const surfaceColor = useThemeColor({}, "surface");
  const borderColor = useThemeColor({}, "border");
  const textColor = useThemeColor({}, "text");

  const [selectedCategory, setSelectedCategory] = useState<Category>("all");
  const [searchQuery, setSearchQuery] = useState("");

  // Fetch clothing items
  const { data: items, isLoading } = trpc.clothingItems.list.useQuery(undefined, {
    enabled: isAuthenticated,
  });

  if (authLoading || isLoading) {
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
          <ThemedText type="subtitle">ログインが必要です</ThemedText>
          <ThemedText style={styles.subtitle}>
            クローゼット機能を使用するにはログインしてください
          </ThemedText>
        </View>
      </ThemedView>
    );
  }

  // Filter items
  const filteredItems =
    items?.filter((item) => {
      const matchesCategory = selectedCategory === "all" || item.category === selectedCategory;
      const matchesSearch = item.name ? item.name.toLowerCase().includes(searchQuery.toLowerCase()) : searchQuery === "";
      return matchesCategory && matchesSearch;
    }) || [];

  return (
    <ThemedView style={styles.container}>
      <View
        style={[
          styles.header,
          {
            paddingTop: Math.max(insets.top, 20),
            paddingLeft: Math.max(insets.left, 16),
            paddingRight: Math.max(insets.right, 16),
          },
        ]}
      >
        <ThemedText type="title">クローゼット</ThemedText>

        {/* Search Bar */}
        <View style={[styles.searchBar, { backgroundColor: surfaceColor, borderColor }]}>
          <IconSymbol name="magnifyingglass" size={20} color={tintColor} />
          <TextInput
            style={[styles.searchInput, { color: textColor }]}
            placeholder="名前を検索..."
            placeholderTextColor={borderColor}
            value={searchQuery}
            onChangeText={setSearchQuery}
          />
        </View>

        {/* Category Filter */}
        <View style={styles.categoryContainer}>
          <FlatList
            horizontal
            showsHorizontalScrollIndicator={false}
            data={CATEGORIES}
            keyExtractor={(item) => item.value}
            renderItem={({ item }) => (
              <Pressable
                style={[
                  styles.categoryButton,
                  {
                    backgroundColor:
                      selectedCategory === item.value ? tintColor : surfaceColor,
                    borderColor,
                  },
                ]}
                onPress={() => setSelectedCategory(item.value)}
              >
                <ThemedText
                  style={[
                    styles.categoryButtonText,
                    {
                      color: selectedCategory === item.value ? "#fff" : textColor,
                    },
                  ]}
                >
                  {item.label}
                </ThemedText>
              </Pressable>
            )}
            contentContainerStyle={styles.categoryList}
          />
        </View>
      </View>

      {/* Items Grid */}
      {filteredItems.length === 0 ? (
        <View style={styles.emptyState}>
          <IconSymbol name="tshirt.fill" size={64} color={borderColor} />
          <ThemedText type="subtitle" style={styles.emptyTitle}>
            服がありません
          </ThemedText>
          <ThemedText style={styles.emptySubtitle}>
            {searchQuery
              ? "検索条件に一致する服が見つかりませんでした"
              : "新しい服を追加してクローゼットを作りましょう"}
          </ThemedText>
        </View>
      ) : (
        <FlatList
          data={filteredItems}
          keyExtractor={(item) => item.id.toString()}
          numColumns={2}
          columnWrapperStyle={styles.gridRow}
          contentContainerStyle={[
            styles.gridContent,
            {
              paddingLeft: Math.max(insets.left, 16),
              paddingRight: Math.max(insets.right, 16),
              paddingBottom: Math.max(insets.bottom, 20),
            },
          ]}
          renderItem={({ item }) => (
            <Pressable
              style={[styles.itemCard, { backgroundColor: surfaceColor, borderColor }]}
              onPress={() => {
                router.push(`/item-detail?id=${item.id}` as any);
              }}
            >
              <View style={styles.itemImagePlaceholder}>
                {item.imageUrl && !item.imageUrl.includes("placeholder") ? (
                  <Image
                    source={{ uri: item.imageUrl }}
                    style={styles.itemImage}
                    contentFit="cover"
                  />
                ) : (
                  <IconSymbol name="tshirt.fill" size={48} color={tintColor} />
                )}
              </View>
              <View style={styles.itemInfo}>
                {item.name ? (
                  <>
                    <ThemedText style={styles.itemName} numberOfLines={2}>
                      {item.name}
                    </ThemedText>
                    <ThemedText style={styles.itemCategory}>
                      {CATEGORIES.find((c) => c.value === item.category)?.label}
                    </ThemedText>
                  </>
                ) : (
                  <ThemedText style={styles.itemName} numberOfLines={2}>
                    {CATEGORIES.find((c) => c.value === item.category)?.label} ({item.color})
                  </ThemedText>
                )}
              </View>
            </Pressable>
          )}
        />
      )}

      {/* Floating Add Button */}
      <Pressable
        style={[
          styles.fab,
          {
            backgroundColor: tintColor,
            bottom: Math.max(insets.bottom, 20) + 60, // Above tab bar
            right: Math.max(insets.right, 16),
          },
        ]}
        onPress={() => {
          router.push("/add-item" as any);
        }}
      >
        <IconSymbol name="plus" size={28} color="#fff" />
      </Pressable>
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
    gap: 12,
  },
  subtitle: {
    fontSize: 14,
    lineHeight: 20,
    textAlign: "center",
    opacity: 0.6,
  },
  header: {
    paddingBottom: 16,
    gap: 12,
  },
  searchBar: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: 12,
    borderWidth: 1,
  },
  searchInput: {
    flex: 1,
    fontSize: 16,
    lineHeight: 22,
  },
  categoryContainer: {
    height: 44,
  },
  categoryList: {
    gap: 8,
  },
  categoryButton: {
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 20,
    borderWidth: 1,
    justifyContent: "center",
    alignItems: "center",
  },
  categoryButtonText: {
    fontSize: 14,
    lineHeight: 20,
    fontWeight: "600",
  },
  emptyState: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    gap: 12,
    paddingHorizontal: 32,
  },
  emptyTitle: {
    marginTop: 8,
  },
  emptySubtitle: {
    fontSize: 14,
    lineHeight: 20,
    textAlign: "center",
    opacity: 0.6,
  },
  gridContent: {
    gap: 12,
    paddingTop: 12,
  },
  gridRow: {
    gap: 12,
  },
  itemCard: {
    flex: 1,
    borderRadius: 12,
    borderWidth: 1,
    padding: 12,
    gap: 8,
  },
  itemImagePlaceholder: {
    width: "100%",
    aspectRatio: 1,
    borderRadius: 8,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: "rgba(0, 0, 0, 0.05)",
    overflow: "hidden",
  },
  itemImage: {
    width: "100%",
    height: "100%",
    borderRadius: 8,
  },
  itemInfo: {
    gap: 4,
  },
  itemName: {
    fontSize: 14,
    lineHeight: 20,
    fontWeight: "600",
  },
  itemCategory: {
    fontSize: 12,
    lineHeight: 16,
    opacity: 0.6,
  },
  fab: {
    position: "absolute",
    width: 56,
    height: 56,
    borderRadius: 28,
    justifyContent: "center",
    alignItems: "center",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 8,
  },
});

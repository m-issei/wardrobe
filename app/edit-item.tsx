import { useRouter, useLocalSearchParams } from "expo-router";
import { Image } from "expo-image";
import * as ImagePicker from "expo-image-picker";
import { useState, useEffect } from "react";
import {
  ActivityIndicator,
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  TextInput,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { ThemedText } from "@/components/themed-text";
import { ThemedView } from "@/components/themed-view";
import { IconSymbol } from "@/components/ui/icon-symbol";
import { Colors } from "@/constants/theme";
import { useAuth } from "@/hooks/use-auth";
import { useColorScheme } from "@/hooks/use-color-scheme";
import { useThemeColor } from "@/hooks/use-theme-color";
import { trpc } from "@/lib/trpc";

type Category = "tops" | "bottoms" | "outerwear" | "shoes" | "accessories";

const CATEGORIES: { label: string; value: Category }[] = [
  { label: "トップス", value: "tops" },
  { label: "ボトムス", value: "bottoms" },
  { label: "アウター", value: "outerwear" },
  { label: "シューズ", value: "shoes" },
  { label: "アクセサリー", value: "accessories" },
];

const COLORS = [
  "#000000", "#FFFFFF", "#FF0000", "#00FF00", "#0000FF",
  "#FFFF00", "#FF00FF", "#00FFFF", "#FFA500", "#800080",
  "#FFC0CB", "#A52A2A", "#808080", "#FFD700", "#4B0082",
];

export default function EditItemScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const { isAuthenticated } = useAuth();
  const colorScheme = useColorScheme();
  const insets = useSafeAreaInsets();

  const textColor = useThemeColor({}, "text");
  const tintColor = useThemeColor({}, "tint");
  const borderColor = useThemeColor({}, "icon");
  const surfaceColor = colorScheme === "dark" ? "#2a2a2a" : "#f5f5f5";

  const [name, setName] = useState("");
  const [category, setCategory] = useState<Category>("tops");
  const [color, setColor] = useState("#000000");
  const [brand, setBrand] = useState("");
  const [imageUri, setImageUri] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isUpdating, setIsUpdating] = useState(false);

  const uploadImageMutation = trpc.uploadImage.useMutation();
  const utils = trpc.useUtils();

  // Get the item to edit
  const { data: item } = trpc.clothingItems.getById.useQuery(
    { id: parseInt(id || "0") },
    { enabled: !!id && isAuthenticated }
  );

  const updateMutation = trpc.clothingItems.update.useMutation({
    onSuccess: () => {
      utils.clothingItems.list.invalidate();
      utils.clothingItems.getById.invalidate();
      Alert.alert("成功", "服の情報を更新しました");
      router.back();
    },
    onError: (error) => {
      Alert.alert("エラー", error.message || "更新に失敗しました");
    },
  });

  // Initialize form with item data
  useEffect(() => {
    if (item) {
      setName(item.name || "");
      setCategory(item.category);
      setColor(item.color);
      setBrand(item.brand || "");
      setImageUri(item.imageUrl);
      setIsLoading(false);
    }
  }, [item]);

  const pickImage = async () => {
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.8,
    });

    if (!result.canceled) {
      setImageUri(result.assets[0].uri);
    }
  };

  const handleSave = async () => {
    if (!imageUri) {
      Alert.alert("入力エラー", "写真を選択してください");
      return;
    }

    try {
      setIsUpdating(true);

      // Check if image has changed (new image from device vs existing S3 URL)
      let imageUrl = imageUri;
      
      if (imageUri && !imageUri.startsWith("http")) {
        try {
          // Read image as base64
          const response = await fetch(imageUri);
          const blob = await response.blob();
          const reader = new FileReader();
          
          const base64Data = await new Promise<string>((resolve, reject) => {
            reader.onloadend = () => resolve(reader.result as string);
            reader.onerror = reject;
            reader.readAsDataURL(blob);
          });

          // Upload to S3
          const uploadResult = await uploadImageMutation.mutateAsync({
            imageData: base64Data,
            mimeType: blob.type || "image/jpeg",
            fileName: `clothing-${Date.now()}.jpg`,
          });
          
          imageUrl = uploadResult.url;
        } catch (uploadError) {
          console.error("Image upload error:", uploadError);
          Alert.alert("エラー", "画像のアップロードに失敗しました");
          setIsUpdating(false);
          return;
        }
      }

      await updateMutation.mutateAsync({
        id: parseInt(id || "0"),
        name: name.trim() || undefined,
        category,
        color,
        imageUrl,
        brand: brand.trim() || undefined,
      });
    } catch (error) {
      console.error("Save error:", error);
    } finally {
      setIsUpdating(false);
    }
  };

  if (!isAuthenticated) {
    return (
      <ThemedView style={styles.container}>
        <ThemedText>ログインしてください</ThemedText>
      </ThemedView>
    );
  }

  if (isLoading) {
    return (
      <ThemedView style={[styles.container, styles.centerContent]}>
        <ActivityIndicator />
      </ThemedView>
    );
  }

  return (
    <ThemedView style={styles.container}>
      <ScrollView
        contentContainerStyle={[
          styles.scrollContent,
          {
            paddingTop: Math.max(insets.top, 20),
            paddingBottom: Math.max(insets.bottom, 20),
            paddingLeft: Math.max(insets.left, 20),
            paddingRight: Math.max(insets.right, 20),
          },
        ]}
      >
        {/* Image */}
        <View style={[styles.imagePicker, { backgroundColor: surfaceColor, borderColor }]}>
          {imageUri ? (
            <Pressable onPress={pickImage} style={styles.imagePreviewContainer}>
              <Image
                source={{ uri: imageUri }}
                style={styles.imagePreview}
                contentFit="cover"
              />
              <View style={styles.imageOverlay}>
                <ThemedText style={styles.imageOverlayText}>タップして変更</ThemedText>
              </View>
            </Pressable>
          ) : (
            <View style={styles.imagePickerButtons}>
              <Pressable
                style={[styles.imageButton, { borderColor }]}
                onPress={pickImage}
              >
                <IconSymbol name="paperplane.fill" size={24} color={tintColor} />
                <ThemedText style={styles.imageButtonText}>写真を選択</ThemedText>
              </Pressable>
            </View>
          )}
        </View>

        {/* Name */}
        <View style={styles.section}>
          <ThemedText type="defaultSemiBold" style={styles.label}>
            名前 (任意)
          </ThemedText>
          <TextInput
            style={[styles.input, { backgroundColor: surfaceColor, borderColor, color: textColor }]}
            placeholder="例: 白いシャツ"
            placeholderTextColor={borderColor}
            value={name}
            onChangeText={setName}
          />
          <ThemedText style={styles.helperText}>
            名前を入力しない場合は、カテゴリと色で識別されます
          </ThemedText>
        </View>

        {/* Category */}
        <View style={styles.section}>
          <ThemedText type="defaultSemiBold" style={styles.label}>
            カテゴリ *
          </ThemedText>
          <View style={styles.categoryGrid}>
            {CATEGORIES.map((cat) => (
              <Pressable
                key={cat.value}
                style={[
                  styles.categoryOption,
                  {
                    backgroundColor: category === cat.value ? tintColor : surfaceColor,
                    borderColor,
                  },
                ]}
                onPress={() => setCategory(cat.value)}
              >
                <ThemedText
                  style={[
                    styles.categoryOptionText,
                    { color: category === cat.value ? "#fff" : textColor },
                  ]}
                >
                  {cat.label}
                </ThemedText>
              </Pressable>
            ))}
          </View>
        </View>

        {/* Color */}
        <View style={styles.section}>
          <ThemedText type="defaultSemiBold" style={styles.label}>
            色 *
          </ThemedText>
          <View style={styles.colorGrid}>
            {COLORS.map((col) => (
              <Pressable
                key={col}
                style={[
                  styles.colorOption,
                  {
                    backgroundColor: col,
                    borderWidth: color === col ? 3 : 1,
                    borderColor: color === col ? tintColor : borderColor,
                  },
                ]}
                onPress={() => setColor(col)}
              />
            ))}
          </View>
        </View>

        {/* Brand */}
        <View style={styles.section}>
          <ThemedText type="defaultSemiBold" style={styles.label}>
            ブランド (任意)
          </ThemedText>
          <TextInput
            style={[styles.input, { backgroundColor: surfaceColor, borderColor, color: textColor }]}
            placeholder="例: UNIQLO"
            placeholderTextColor={borderColor}
            value={brand}
            onChangeText={setBrand}
          />
        </View>

        {/* Save Button */}
        <Pressable
          style={[styles.saveButton, { backgroundColor: tintColor }]}
          onPress={handleSave}
          disabled={isUpdating}
        >
          {isUpdating ? (
            <ActivityIndicator color="#fff" />
          ) : (
            <ThemedText style={styles.saveButtonText}>更新する</ThemedText>
          )}
        </Pressable>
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
    gap: 8,
  },
  scrollContent: {
    gap: 24,
  },
  imagePicker: {
    aspectRatio: 1,
    borderRadius: 16,
    borderWidth: 2,
    borderStyle: "dashed",
    justifyContent: "center",
    alignItems: "center",
    overflow: "hidden",
  },
  imagePickerButtons: {
    gap: 12,
  },
  imageButton: {
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 8,
    borderWidth: 1,
    alignItems: "center",
    gap: 8,
  },
  imageButtonText: {
    fontSize: 14,
    lineHeight: 20,
  },
  imagePreviewContainer: {
    width: "100%",
    height: "100%",
    position: "relative",
  },
  imagePreview: {
    width: "100%",
    height: "100%",
    borderRadius: 12,
  },
  imageOverlay: {
    position: "absolute",
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: "rgba(0, 0, 0, 0.5)",
    padding: 12,
    borderBottomLeftRadius: 12,
    borderBottomRightRadius: 12,
  },
  imageOverlayText: {
    color: "#fff",
    fontSize: 14,
    lineHeight: 20,
    textAlign: "center",
  },
  section: {
    gap: 8,
  },
  label: {
    fontSize: 15,
    lineHeight: 22,
  },
  helperText: {
    fontSize: 12,
    lineHeight: 18,
    opacity: 0.6,
    marginTop: 4,
  },
  input: {
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: 10,
    borderWidth: 1,
    fontSize: 16,
    lineHeight: 24,
  },
  categoryGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
  },
  categoryOption: {
    flex: 1,
    minWidth: "45%",
    paddingVertical: 12,
    paddingHorizontal: 12,
    borderRadius: 8,
    borderWidth: 1,
    alignItems: "center",
  },
  categoryOptionText: {
    fontSize: 14,
    lineHeight: 20,
    fontWeight: "500",
  },
  colorGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 12,
  },
  colorOption: {
    width: "22%",
    aspectRatio: 1,
    borderRadius: 8,
  },
  saveButton: {
    paddingVertical: 16,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
    minHeight: 48,
  },
  saveButtonText: {
    color: "#fff",
    fontSize: 16,
    lineHeight: 24,
    fontWeight: "600",
  },
});

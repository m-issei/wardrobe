import { useRouter } from "expo-router";
import { Image } from "expo-image";
import * as ImagePicker from "expo-image-picker";
import { useState } from "react";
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
import { useAuth } from "@/hooks/use-auth";
import { useThemeColor } from "@/hooks/use-theme-color";
import { trpc } from "@/lib/trpc";

type Category = "tops" | "bottoms" | "outerwear" | "shoes" | "accessories";

const CATEGORIES: { value: Category; label: string }[] = [
  { value: "tops", label: "トップス" },
  { value: "bottoms", label: "ボトムス" },
  { value: "outerwear", label: "アウター" },
  { value: "shoes", label: "靴" },
  { value: "accessories", label: "小物" },
];

const COLORS = [
  { value: "#000000", label: "黒" },
  { value: "#FFFFFF", label: "白" },
  { value: "#808080", label: "グレー" },
  { value: "#0000FF", label: "青" },
  { value: "#FF0000", label: "赤" },
  { value: "#00FF00", label: "緑" },
  { value: "#FFFF00", label: "黄" },
  { value: "#FFA500", label: "オレンジ" },
  { value: "#FFC0CB", label: "ピンク" },
  { value: "#800080", label: "紫" },
  { value: "#A52A2A", label: "茶" },
  { value: "#F5F5DC", label: "ベージュ" },
];

export default function AddItemScreen() {
  const { isAuthenticated } = useAuth();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const tintColor = useThemeColor({}, "tint");
  const surfaceColor = useThemeColor({}, "surface");
  const borderColor = useThemeColor({}, "border");
  const textColor = useThemeColor({}, "text");

  const [name, setName] = useState("");
  const [category, setCategory] = useState<Category>("tops");
  const [color, setColor] = useState("#000000");
  const [brand, setBrand] = useState("");
  const [imageUri, setImageUri] = useState<string | null>(null);
  const [isUploading, setIsUploading] = useState(false);

  const uploadImageMutation = trpc.uploadImage.useMutation();

  const utils = trpc.useUtils();
  const createMutation = trpc.clothingItems.create.useMutation({
    onSuccess: () => {
      utils.clothingItems.list.invalidate();
      router.back();
    },
    onError: (error) => {
      Alert.alert("エラー", "服の追加に失敗しました");
      console.error(error);
    },
  });

  const pickImage = async () => {
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== "granted") {
      Alert.alert("権限が必要です", "写真ライブラリへのアクセス権限が必要です");
      return;
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ["images"],
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.8,
    });

    if (!result.canceled && result.assets[0]) {
      setImageUri(result.assets[0].uri);
    }
  };

  const takePhoto = async () => {
    const { status } = await ImagePicker.requestCameraPermissionsAsync();
    if (status !== "granted") {
      Alert.alert("権限が必要です", "カメラへのアクセス権限が必要です");
      return;
    }

    const result = await ImagePicker.launchCameraAsync({
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.8,
    });

    if (!result.canceled && result.assets[0]) {
      setImageUri(result.assets[0].uri);
    }
  };

  const handleSave = async () => {
    if (!imageUri) {
      Alert.alert("入力エラー", "写真を選択してください");
      return;
    }

    try {
      setIsUploading(true);

      // Convert image to base64 and upload to S3
      let imageUrl = "https://via.placeholder.com/300";
      
      if (imageUri) {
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
          setIsUploading(false);
          return;
        }
      }

      await createMutation.mutateAsync({
        name: name.trim(),
        category,
        color,
        imageUrl,
        brand: brand.trim() || undefined,
      });
    } catch (error) {
      console.error("Save error:", error);
    } finally {
      setIsUploading(false);
    }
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
          <ThemedText style={styles.headerButtonText}>キャンセル</ThemedText>
        </Pressable>
        <ThemedText type="defaultSemiBold" style={styles.headerTitle}>
          新しい服を追加
        </ThemedText>
        <Pressable
          onPress={handleSave}
          disabled={isUploading || createMutation.isPending}
          style={styles.headerButton}
        >
          {isUploading || createMutation.isPending ? (
            <ActivityIndicator size="small" color={tintColor} />
          ) : (
            <ThemedText style={[styles.headerButtonText, { color: tintColor }]}>保存</ThemedText>
          )}
        </Pressable>
      </View>

      {/* Form */}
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
        {/* Image Picker */}
        <View style={styles.section}>
          <ThemedText type="defaultSemiBold" style={styles.label}>
            写真 *
          </ThemedText>
          <View style={[styles.imagePicker, { backgroundColor: surfaceColor, borderColor }]}>
            {imageUri ? (
              <Pressable onPress={pickImage} style={styles.imagePreviewContainer}>
                <Image source={{ uri: imageUri }} style={styles.imagePreview} />
                <View style={styles.imageOverlay}>
                  <ThemedText style={styles.imageOverlayText}>タップして変更</ThemedText>
                </View>
              </Pressable>
            ) : (
              <View style={styles.imagePickerButtons}>
                <Pressable
                  style={[styles.imageButton, { borderColor }]}
                  onPress={takePhoto}
                >
                  <IconSymbol name="camera.fill" size={32} color={tintColor} />
                  <ThemedText style={styles.imageButtonText}>カメラ</ThemedText>
                </Pressable>
                <Pressable
                  style={[styles.imageButton, { borderColor }]}
                  onPress={pickImage}
                >
                  <IconSymbol name="plus" size={32} color={tintColor} />
                  <ThemedText style={styles.imageButtonText}>ギャラリー</ThemedText>
                </Pressable>
              </View>
            )}
          </View>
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
            {COLORS.map((c) => (
              <Pressable
                key={c.value}
                style={[
                  styles.colorOption,
                  {
                    backgroundColor: c.value,
                    borderColor: color === c.value ? tintColor : borderColor,
                    borderWidth: color === c.value ? 3 : 1,
                  },
                ]}
                onPress={() => setColor(c.value)}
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
  },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingVertical: 12,
    borderBottomWidth: 1,
  },
  headerButton: {
    minWidth: 60,
    minHeight: 44,
    justifyContent: "center",
  },
  headerButtonText: {
    fontSize: 16,
    lineHeight: 22,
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
    lineHeight: 22,
  },
  imagePicker: {
    height: 200,
    borderRadius: 12,
    borderWidth: 1,
    justifyContent: "center",
    alignItems: "center",
    overflow: "hidden",
  },
  imagePickerButtons: {
    flexDirection: "row",
    gap: 16,
  },
  imageButton: {
    alignItems: "center",
    gap: 8,
    padding: 16,
    borderRadius: 12,
    borderWidth: 1,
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
  categoryGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
  },
  categoryOption: {
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 10,
    borderWidth: 1,
  },
  categoryOptionText: {
    fontSize: 14,
    lineHeight: 20,
    fontWeight: "600",
  },
  colorGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 12,
  },
  colorOption: {
    width: 48,
    height: 48,
    borderRadius: 24,
  },
});

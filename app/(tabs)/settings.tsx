import { Image } from "expo-image";
import { useRouter, Link } from "expo-router";
import * as WebBrowser from "expo-web-browser";
import { useState } from "react";
import { ActivityIndicator, Platform, Pressable, StyleSheet, View, ScrollView } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { ThemedText } from "@/components/themed-text";
import { ThemedView } from "@/components/themed-view";
import { IconSymbol } from "@/components/ui/icon-symbol";
import { getLoginUrl } from "@/constants/oauth";
import { useAuth } from "@/hooks/use-auth";
import { useThemeColor } from "@/hooks/use-theme-color";

export default function SettingsScreen() {
  const { user, loading, isAuthenticated, logout } = useAuth();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const tintColor = useThemeColor({}, "tint");
  const surfaceColor = useThemeColor({}, "surface");
  const borderColor = useThemeColor({}, "border");
  const errorColor = useThemeColor({}, "error");

  const [isLoggingIn, setIsLoggingIn] = useState(false);

  const handleLogin = async () => {
    try {
      setIsLoggingIn(true);
      const loginUrl = getLoginUrl();

      if (Platform.OS === "web") {
        window.location.href = loginUrl;
        return;
      }

      const result = await WebBrowser.openAuthSessionAsync(loginUrl, undefined, {
        preferEphemeralSession: false,
        showInRecents: true,
      });

      if (result.type === "success" && result.url) {
        try {
          let url: URL;
          if (result.url.startsWith("exp://") || result.url.startsWith("exps://")) {
            const urlStr = result.url.replace(/^exp(s)?:\/\//, "http://");
            url = new URL(urlStr);
          } else {
            url = new URL(result.url);
          }

          const code = url.searchParams.get("code");
          const state = url.searchParams.get("state");
          const error = url.searchParams.get("error");

          if (error) {
            console.error("[Auth] OAuth error in callback:", error);
            return;
          }

          if (code && state) {
            router.push({
              pathname: "/oauth/callback" as any,
              params: { code, state },
            });
          }
        } catch (err) {
          console.error("[Auth] Failed to parse callback URL:", err);
          const codeMatch = result.url.match(/[?&]code=([^&]+)/);
          const stateMatch = result.url.match(/[?&]state=([^&]+)/);

          if (codeMatch && stateMatch) {
            const code = decodeURIComponent(codeMatch[1]);
            const state = decodeURIComponent(stateMatch[1]);
            router.push({
              pathname: "/oauth/callback" as any,
              params: { code, state },
            });
          }
        }
      }
    } catch (error) {
      console.error("[Auth] Login error:", error);
    } finally {
      setIsLoggingIn(false);
    }
  };

  const handleLogout = async () => {
    try {
      await logout();
    } catch (error) {
      console.error("[Auth] Logout error:", error);
    }
  };

  if (loading) {
    return (
      <ThemedView style={styles.container}>
        <ActivityIndicator size="large" />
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
      <ThemedText type="title" style={styles.title}>
        設定
      </ThemedText>

      {/* User Info Section */}
      <View style={styles.section}>
        <ThemedText type="subtitle" style={styles.sectionTitle}>
          アカウント
        </ThemedText>
        {isAuthenticated && user ? (
          <View style={[styles.card, { backgroundColor: surfaceColor, borderColor }]}>
            <View style={styles.userInfo}>
              <View style={styles.userAvatar}>
                <ThemedText style={styles.userAvatarText}>
                  {user.name?.charAt(0) || user.email?.charAt(0) || "U"}
                </ThemedText>
              </View>
              <View style={styles.userDetails}>
                <ThemedText type="defaultSemiBold">{user.name || "ユーザー"}</ThemedText>
                {user.email && <ThemedText style={styles.userEmail}>{user.email}</ThemedText>}
              </View>
            </View>
            <Pressable
              style={[styles.logoutButton, { backgroundColor: errorColor }]}
              onPress={handleLogout}
            >
              <ThemedText style={styles.logoutButtonText}>ログアウト</ThemedText>
            </Pressable>
          </View>
        ) : (
          <View style={[styles.card, { backgroundColor: surfaceColor, borderColor }]}>
            <ThemedText style={styles.cardText}>
              ログインすると、デバイス間でデータを同期できます
            </ThemedText>
            <Pressable
              style={[styles.loginButton, { backgroundColor: tintColor }]}
              onPress={handleLogin}
              disabled={isLoggingIn}
            >
              {isLoggingIn ? (
                <ActivityIndicator color="#fff" />
              ) : (
                <ThemedText style={styles.loginButtonText}>ログイン</ThemedText>
              )}
            </Pressable>
          </View>
        )}
      </View>

      {/* Notifications Section */}
      <View style={styles.section}>
        <ThemedText type="subtitle" style={styles.sectionTitle}>
          通知
        </ThemedText>
        <View style={[styles.card, { backgroundColor: surfaceColor, borderColor }]}>
          <ThemedText style={styles.cardText}>
            毎朝のコーディネート提案通知は準備中です
          </ThemedText>
        </View>
      </View>

      {/* App Info Section */}
      <View style={styles.section}>
        <ThemedText type="subtitle" style={styles.sectionTitle}>
          アプリ情報
        </ThemedText>
        <View style={[styles.card, { backgroundColor: surfaceColor, borderColor }]}>
          <View style={styles.infoRow}>
            <ThemedText>バージョン</ThemedText>
            <ThemedText style={styles.infoValue}>1.0.0</ThemedText>
          </View>
        </View>
      </View>

      {/* Links Section */}
      <View style={styles.section}>
        <View style={[styles.card, { backgroundColor: surfaceColor, borderColor }]}>
          <Pressable style={styles.linkRow}>
            <ThemedText>利用規約</ThemedText>
            <IconSymbol name="chevron.right" size={20} color={borderColor} />
          </Pressable>
          <View style={[styles.divider, { backgroundColor: borderColor }]} />
          <Pressable style={styles.linkRow}>
            <ThemedText>プライバシーポリシー</ThemedText>
            <IconSymbol name="chevron.right" size={20} color={borderColor} />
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
  title: {
    marginBottom: 8,
  },
  section: {
    gap: 12,
  },
  sectionTitle: {
    marginBottom: 4,
  },
  card: {
    padding: 16,
    borderRadius: 12,
    borderWidth: 1,
    gap: 16,
  },
  cardText: {
    fontSize: 14,
    lineHeight: 20,
    opacity: 0.8,
  },
  userInfo: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  userAvatar: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: "rgba(0, 0, 0, 0.1)",
    justifyContent: "center",
    alignItems: "center",
  },
  userAvatarText: {
    fontSize: 24,
    lineHeight: 32,
    fontWeight: "600",
  },
  userDetails: {
    flex: 1,
    gap: 4,
  },
  userEmail: {
    fontSize: 14,
    lineHeight: 20,
    opacity: 0.6,
  },
  loginButton: {
    paddingVertical: 12,
    paddingHorizontal: 24,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
    minHeight: 44,
  },
  loginButtonText: {
    color: "#fff",
    fontSize: 16,
    lineHeight: 22,
    fontWeight: "600",
  },
  logoutButton: {
    paddingVertical: 12,
    paddingHorizontal: 24,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
    minHeight: 44,
  },
  logoutButtonText: {
    color: "#fff",
    fontSize: 16,
    lineHeight: 22,
    fontWeight: "600",
  },
  infoRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  infoValue: {
    opacity: 0.6,
  },
  linkRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingVertical: 4,
  },
  divider: {
    height: 1,
    marginVertical: 4,
  },
});

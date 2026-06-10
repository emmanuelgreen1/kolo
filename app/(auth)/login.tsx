import React, { useState } from "react";
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  Alert,
  KeyboardAvoidingView,
  Platform,
  ActivityIndicator,
} from "react-native";
import { useRouter } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { supabase } from "../../lib/supabase";

export default function Login() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  const handleLogin = async () => {
    if (!email || !password) {
      Alert.alert("Missing fields", "Please enter your email and password.");
      return;
    }
    setLoading(true);
    try {
      const { error } = await supabase.auth.signInWithPassword({ email, password });
      if (error) throw error;
      router.replace("/(app)/home");
    } catch (e: any) {
      Alert.alert("Login failed", e.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === "ios" ? "padding" : undefined}
    >
      <StatusBar style="light" />

      <View style={styles.inner}>
        {/* Logo area */}
        <View style={styles.logoArea}>
          <View style={styles.logoCircle}>
            <Text style={styles.logoK}>K</Text>
          </View>
          <Text style={styles.logoText}>KOLO</Text>
        </View>

        <Text style={styles.heading}>Welcome{"\n"}back 👋</Text>
        <Text style={styles.sub}>Sign in to your savings circle</Text>

        {/* Inputs */}
        <View style={styles.form}>
          <View style={styles.fieldGroup}>
            <Text style={styles.label}>Email Address</Text>
            <TextInput
              style={styles.input}
              placeholder="ada@example.com"
              placeholderTextColor="#4b5563"
              value={email}
              onChangeText={setEmail}
              keyboardType="email-address"
              autoCapitalize="none"
            />
          </View>

          <View style={styles.fieldGroup}>
            <Text style={styles.label}>Password</Text>
            <View style={styles.passwordRow}>
              <TextInput
                style={[styles.input, { flex: 1, borderWidth: 0 }]}
                placeholder="Enter your password"
                placeholderTextColor="#4b5563"
                value={password}
                onChangeText={setPassword}
                secureTextEntry={!showPassword}
                autoCapitalize="none"
              />
              <TouchableOpacity
                onPress={() => setShowPassword(!showPassword)}
                style={styles.eyeBtn}
              >
                <Text style={styles.eyeText}>{showPassword ? "🙈" : "👁"}</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>

        <TouchableOpacity style={styles.forgotBtn}>
          <Text style={styles.forgotText}>Forgot password?</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.cta}
          onPress={handleLogin}
          disabled={loading}
        >
          {loading ? (
            <ActivityIndicator color="#fff" />
          ) : (
            <Text style={styles.ctaText}>Sign In</Text>
          )}
        </TouchableOpacity>

        {/* Divider */}
        <View style={styles.divider}>
          <View style={styles.dividerLine} />
          <Text style={styles.dividerText}>or</Text>
          <View style={styles.dividerLine} />
        </View>

        <TouchableOpacity
          style={styles.signupBtn}
          onPress={() => router.push("/(auth)/signup")}
        >
          <Text style={styles.signupText}>
            New to Kolo?{" "}
            <Text style={styles.signupBold}>Create Account</Text>
          </Text>
        </TouchableOpacity>
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#0a0a1a" },
  inner: { flex: 1, paddingHorizontal: 24, paddingTop: 72, paddingBottom: 48 },
  logoArea: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    marginBottom: 48,
  },
  logoCircle: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: "#7c3aed",
    alignItems: "center",
    justifyContent: "center",
  },
  logoK: { color: "#fff", fontSize: 22, fontWeight: "800" },
  logoText: {
    color: "#fff",
    fontSize: 20,
    fontWeight: "800",
    letterSpacing: 5,
  },
  heading: {
    color: "#fff",
    fontSize: 38,
    fontWeight: "800",
    lineHeight: 48,
    letterSpacing: -0.5,
    marginBottom: 8,
  },
  sub: { color: "#9ca3af", fontSize: 16, marginBottom: 36 },
  form: { gap: 20, marginBottom: 8 },
  fieldGroup: { gap: 8 },
  label: { color: "#d1d5db", fontSize: 13, fontWeight: "600", letterSpacing: 0.5 },
  input: {
    backgroundColor: "#12122a",
    borderWidth: 1,
    borderColor: "#1f2937",
    borderRadius: 14,
    paddingHorizontal: 18,
    paddingVertical: 16,
    color: "#fff",
    fontSize: 16,
  },
  passwordRow: {
    flexDirection: "row",
    backgroundColor: "#12122a",
    borderWidth: 1,
    borderColor: "#1f2937",
    borderRadius: 14,
    alignItems: "center",
    paddingRight: 12,
  },
  eyeBtn: { padding: 8 },
  eyeText: { fontSize: 18 },
  forgotBtn: { alignSelf: "flex-end", marginBottom: 28, marginTop: 8 },
  forgotText: { color: "#7c3aed", fontSize: 13, fontWeight: "600" },
  cta: {
    backgroundColor: "#7c3aed",
    paddingVertical: 18,
    borderRadius: 16,
    alignItems: "center",
    shadowColor: "#7c3aed",
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.4,
    shadowRadius: 16,
    elevation: 8,
  },
  ctaText: { color: "#fff", fontSize: 17, fontWeight: "700" },
  divider: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    marginVertical: 28,
  },
  dividerLine: { flex: 1, height: 1, backgroundColor: "#1f2937" },
  dividerText: { color: "#6b7280", fontSize: 13 },
  signupBtn: { alignItems: "center" },
  signupText: { color: "#9ca3af", fontSize: 14 },
  signupBold: { color: "#7c3aed", fontWeight: "700" },
});

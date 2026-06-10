import React, { useState } from "react";
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  Alert,
  KeyboardAvoidingView,
  Platform,
  ActivityIndicator,
} from "react-native";
import { useRouter } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { supabase } from "../../lib/supabase";

export default function Signup() {
  const router = useRouter();
  const [fullName, setFullName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  const handleSignup = async () => {
    if (!fullName || !email || !password) {
      Alert.alert("Missing fields", "Please fill in all required fields.");
      return;
    }

    setLoading(true);
    try {
      const { data, error } = await supabase.auth.signUp({
        email,
        password,
        options: {
          data: {
            full_name: fullName,
            phone_number: phone,
          },
        },
      });

      if (error) throw error;

      if (data.user) {
        await supabase.from("users").upsert({
          id: data.user.id,
          full_name: fullName,
          phone_number: phone,
          email,
        });
        router.replace("/(app)/home");
      }
    } catch (e: any) {
      Alert.alert("Sign up failed", e.message);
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
      <ScrollView
        contentContainerStyle={styles.scroll}
        keyboardShouldPersistTaps="handled"
      >
        {/* Back + Logo */}
        <View style={styles.topRow}>
          <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
            <Text style={styles.backText}>←</Text>
          </TouchableOpacity>
          <View style={styles.logoMini}>
            <Text style={styles.logoK}>K</Text>
          </View>
        </View>

        <Text style={styles.heading}>Create your{"\n"}account</Text>
        <Text style={styles.sub}>
          Join thousands of Nigerians saving smarter
        </Text>

        {/* Form */}
        <View style={styles.form}>
          <Field
            label="Full Name"
            placeholder="Ada Okonkwo"
            value={fullName}
            onChangeText={setFullName}
          />
          <Field
            label="Phone Number"
            placeholder="+234 801 234 5678"
            value={phone}
            onChangeText={setPhone}
            keyboardType="phone-pad"
          />
          <Field
            label="Email Address"
            placeholder="ada@example.com"
            value={email}
            onChangeText={setEmail}
            keyboardType="email-address"
            autoCapitalize="none"
          />

          {/* Password field */}
          <View style={styles.fieldGroup}>
            <Text style={styles.label}>Password</Text>
            <View style={styles.passwordRow}>
              <TextInput
                style={[styles.input, { flex: 1 }]}
                placeholder="At least 8 characters"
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

        {/* Terms */}
        <Text style={styles.terms}>
          By signing up you agree to our{" "}
          <Text style={styles.termsLink}>Terms of Service</Text> and{" "}
          <Text style={styles.termsLink}>Privacy Policy</Text>
        </Text>

        {/* CTA */}
        <TouchableOpacity
          style={styles.cta}
          onPress={handleSignup}
          disabled={loading}
        >
          {loading ? (
            <ActivityIndicator color="#fff" />
          ) : (
            <Text style={styles.ctaText}>Create Account</Text>
          )}
        </TouchableOpacity>

        <TouchableOpacity
          onPress={() => router.push("/(auth)/login")}
          style={styles.loginLink}
        >
          <Text style={styles.loginLinkText}>
            Already have an account?{" "}
            <Text style={styles.loginLinkBold}>Log In</Text>
          </Text>
        </TouchableOpacity>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

function Field({
  label,
  ...props
}: {
  label: string;
  placeholder: string;
  value: string;
  onChangeText: (t: string) => void;
  keyboardType?: any;
  autoCapitalize?: any;
}) {
  return (
    <View style={styles.fieldGroup}>
      <Text style={styles.label}>{label}</Text>
      <TextInput
        style={styles.input}
        placeholderTextColor="#4b5563"
        {...props}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#0a0a1a" },
  scroll: { paddingHorizontal: 24, paddingBottom: 48 },
  topRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingTop: 60,
    marginBottom: 32,
    justifyContent: "space-between",
  },
  backBtn: { padding: 8 },
  backText: { color: "#fff", fontSize: 24 },
  logoMini: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: "#7c3aed",
    alignItems: "center",
    justifyContent: "center",
  },
  logoK: { color: "#fff", fontSize: 20, fontWeight: "800" },
  heading: {
    color: "#fff",
    fontSize: 36,
    fontWeight: "800",
    lineHeight: 44,
    letterSpacing: -0.5,
    marginBottom: 8,
  },
  sub: { color: "#9ca3af", fontSize: 16, marginBottom: 36 },
  form: { gap: 20, marginBottom: 24 },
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
  terms: { color: "#6b7280", fontSize: 13, textAlign: "center", marginBottom: 24, lineHeight: 20 },
  termsLink: { color: "#7c3aed" },
  cta: {
    backgroundColor: "#7c3aed",
    paddingVertical: 18,
    borderRadius: 16,
    alignItems: "center",
    marginBottom: 16,
    shadowColor: "#7c3aed",
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.4,
    shadowRadius: 16,
    elevation: 8,
  },
  ctaText: { color: "#fff", fontSize: 17, fontWeight: "700" },
  loginLink: { alignItems: "center", paddingVertical: 8 },
  loginLinkText: { color: "#9ca3af", fontSize: 14 },
  loginLinkBold: { color: "#7c3aed", fontWeight: "700" },
});

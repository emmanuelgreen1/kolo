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
import { useAuth } from "../../contexts/AuthContext";

const FREQUENCIES = [
  { key: "daily", label: "Daily" },
  { key: "weekly", label: "Weekly" },
  { key: "biweekly", label: "Bi-weekly" },
  { key: "monthly", label: "Monthly" },
];

function generateInviteCode() {
  return Math.random().toString(36).substring(2, 8).toUpperCase();
}

export default function CreateCircle() {
  const router = useRouter();
  const { user } = useAuth();
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [amount, setAmount] = useState("");
  const [frequency, setFrequency] = useState("monthly");
  const [maxMembers, setMaxMembers] = useState("5");
  const [loading, setLoading] = useState(false);

  const handleCreate = async () => {
    if (!name || !amount) {
      Alert.alert("Missing info", "Please fill in the circle name and contribution amount.");
      return;
    }
    if (!user) return;

    setLoading(true);
    try {
      const inviteCode = generateInviteCode();
      const { data: circle, error } = await supabase
        .from("circles")
        .insert({
          name,
          description: description || null,
          contribution_amount: parseFloat(amount),
          frequency,
          max_members: parseInt(maxMembers),
          created_by: user.id,
          invite_code: inviteCode,
          is_active: true,
        })
        .select()
        .single();

      if (error) throw error;

      // Add creator as first member
      await supabase.from("members").insert({
        circle_id: circle.id,
        user_id: user.id,
        position: 1,
        has_collected: false,
      });

      Alert.alert(
        "Circle Created! 🎉",
        `Your circle "${name}" is live!\nInvite code: ${inviteCode}`,
        [{ text: "View Circle", onPress: () => router.replace(`/(app)/circle/${circle.id}`) }]
      );
    } catch (e: any) {
      Alert.alert("Error", e.message);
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
        {/* Header */}
        <View style={styles.topRow}>
          <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
            <Text style={styles.backText}>←</Text>
          </TouchableOpacity>
        </View>

        <Text style={styles.heading}>New Savings{"\n"}Circle</Text>
        <Text style={styles.sub}>Set up the rules for your group</Text>

        {/* Form */}
        <View style={styles.form}>
          {/* Circle name */}
          <View style={styles.fieldGroup}>
            <Text style={styles.label}>Circle Name</Text>
            <TextInput
              style={styles.input}
              placeholder="Family Savings, Office Ajo..."
              placeholderTextColor="#4b5563"
              value={name}
              onChangeText={setName}
            />
          </View>

          {/* Description */}
          <View style={styles.fieldGroup}>
            <Text style={styles.label}>Description <Text style={styles.optional}>(optional)</Text></Text>
            <TextInput
              style={[styles.input, styles.textarea]}
              placeholder="What is this circle for?"
              placeholderTextColor="#4b5563"
              value={description}
              onChangeText={setDescription}
              multiline
              numberOfLines={3}
            />
          </View>

          {/* Amount */}
          <View style={styles.fieldGroup}>
            <Text style={styles.label}>Contribution Amount (₦)</Text>
            <View style={styles.amountRow}>
              <Text style={styles.nairaSign}>₦</Text>
              <TextInput
                style={[styles.input, { flex: 1, borderWidth: 0 }]}
                placeholder="10,000"
                placeholderTextColor="#4b5563"
                value={amount}
                onChangeText={(t) => setAmount(t.replace(/[^0-9.]/g, ""))}
                keyboardType="numeric"
              />
            </View>
          </View>

          {/* Frequency */}
          <View style={styles.fieldGroup}>
            <Text style={styles.label}>Payment Frequency</Text>
            <View style={styles.freqRow}>
              {FREQUENCIES.map((f) => (
                <TouchableOpacity
                  key={f.key}
                  style={[
                    styles.freqChip,
                    frequency === f.key && styles.freqChipActive,
                  ]}
                  onPress={() => setFrequency(f.key)}
                >
                  <Text
                    style={[
                      styles.freqChipText,
                      frequency === f.key && styles.freqChipTextActive,
                    ]}
                  >
                    {f.label}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>

          {/* Max members */}
          <View style={styles.fieldGroup}>
            <Text style={styles.label}>Max Members</Text>
            <View style={styles.stepRow}>
              <TouchableOpacity
                style={styles.stepBtn}
                onPress={() =>
                  setMaxMembers((prev) =>
                    String(Math.max(2, parseInt(prev) - 1))
                  )
                }
              >
                <Text style={styles.stepBtnText}>−</Text>
              </TouchableOpacity>
              <Text style={styles.stepValue}>{maxMembers}</Text>
              <TouchableOpacity
                style={styles.stepBtn}
                onPress={() =>
                  setMaxMembers((prev) =>
                    String(Math.min(50, parseInt(prev) + 1))
                  )
                }
              >
                <Text style={styles.stepBtnText}>+</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>

        {/* Preview card */}
        <View style={styles.previewCard}>
          <Text style={styles.previewTitle}>Circle Summary</Text>
          <View style={styles.previewRow}>
            <Text style={styles.previewKey}>Total Pot</Text>
            <Text style={styles.previewValue}>
              ₦{((parseFloat(amount) || 0) * parseInt(maxMembers)).toLocaleString()}
            </Text>
          </View>
          <View style={styles.previewRow}>
            <Text style={styles.previewKey}>Each member pays</Text>
            <Text style={styles.previewValue}>
              ₦{(parseFloat(amount) || 0).toLocaleString()} / {frequency}
            </Text>
          </View>
          <View style={styles.previewRow}>
            <Text style={styles.previewKey}>Each member receives</Text>
            <Text style={[styles.previewValue, { color: "#f59e0b" }]}>
              ₦{((parseFloat(amount) || 0) * parseInt(maxMembers)).toLocaleString()}
            </Text>
          </View>
        </View>

        {/* CTA */}
        <TouchableOpacity
          style={styles.cta}
          onPress={handleCreate}
          disabled={loading}
        >
          {loading ? (
            <ActivityIndicator color="#fff" />
          ) : (
            <Text style={styles.ctaText}>Create Circle 🚀</Text>
          )}
        </TouchableOpacity>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#0a0a1a" },
  scroll: { paddingHorizontal: 24, paddingBottom: 48 },
  topRow: {
    paddingTop: 60,
    marginBottom: 24,
  },
  backBtn: { padding: 8, alignSelf: "flex-start" },
  backText: { color: "#fff", fontSize: 24 },
  heading: {
    color: "#fff",
    fontSize: 36,
    fontWeight: "800",
    lineHeight: 44,
    letterSpacing: -0.5,
    marginBottom: 8,
  },
  sub: { color: "#9ca3af", fontSize: 16, marginBottom: 32 },
  form: { gap: 22, marginBottom: 24 },
  fieldGroup: { gap: 8 },
  label: { color: "#d1d5db", fontSize: 13, fontWeight: "600", letterSpacing: 0.5 },
  optional: { color: "#6b7280", fontWeight: "400" },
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
  textarea: { textAlignVertical: "top", height: 88, paddingTop: 14 },
  amountRow: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#12122a",
    borderWidth: 1,
    borderColor: "#1f2937",
    borderRadius: 14,
    paddingLeft: 18,
  },
  nairaSign: { color: "#7c3aed", fontSize: 22, fontWeight: "700" },
  freqRow: { flexDirection: "row", gap: 10, flexWrap: "wrap" },
  freqChip: {
    paddingVertical: 10,
    paddingHorizontal: 18,
    borderRadius: 12,
    backgroundColor: "#12122a",
    borderWidth: 1,
    borderColor: "#1f2937",
  },
  freqChipActive: { backgroundColor: "#7c3aed22", borderColor: "#7c3aed" },
  freqChipText: { color: "#9ca3af", fontSize: 14, fontWeight: "600" },
  freqChipTextActive: { color: "#7c3aed" },
  stepRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 20,
    backgroundColor: "#12122a",
    borderWidth: 1,
    borderColor: "#1f2937",
    borderRadius: 14,
    paddingVertical: 12,
    paddingHorizontal: 20,
    alignSelf: "flex-start",
  },
  stepBtn: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: "#1f2937",
    alignItems: "center",
    justifyContent: "center",
  },
  stepBtnText: { color: "#fff", fontSize: 20, fontWeight: "300" },
  stepValue: { color: "#fff", fontSize: 22, fontWeight: "700", minWidth: 32, textAlign: "center" },
  previewCard: {
    backgroundColor: "#12122a",
    borderRadius: 18,
    padding: 20,
    borderWidth: 1,
    borderColor: "#7c3aed33",
    gap: 12,
    marginBottom: 28,
  },
  previewTitle: {
    color: "#7c3aed",
    fontSize: 12,
    fontWeight: "700",
    letterSpacing: 1,
    textTransform: "uppercase",
    marginBottom: 4,
  },
  previewRow: { flexDirection: "row", justifyContent: "space-between" },
  previewKey: { color: "#9ca3af", fontSize: 14 },
  previewValue: { color: "#fff", fontSize: 14, fontWeight: "600" },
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
});

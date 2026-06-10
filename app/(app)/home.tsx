import React, { useEffect, useState, useCallback } from "react";
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  RefreshControl,
  ActivityIndicator,
} from "react-native";
import { useRouter } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { supabase } from "../../lib/supabase";
import { useAuth } from "../../contexts/AuthContext";

type Circle = {
  id: string;
  name: string;
  description: string | null;
  contribution_amount: number;
  frequency: string;
  max_members: number;
  is_active: boolean;
  invite_code: string;
  memberCount?: number;
};

const FREQUENCY_LABEL: Record<string, string> = {
  daily: "Daily",
  weekly: "Weekly",
  biweekly: "Bi-weekly",
  monthly: "Monthly",
};

const CIRCLE_COLORS = [
  "#7c3aed",
  "#0891b2",
  "#059669",
  "#dc2626",
  "#d97706",
];

export default function Home() {
  const router = useRouter();
  const { user, signOut } = useAuth();
  const [circles, setCircles] = useState<Circle[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [profile, setProfile] = useState<{ full_name: string } | null>(null);

  const fetchData = useCallback(async () => {
    if (!user) return;

    // Fetch user profile
    const { data: profileData } = await supabase
      .from("users")
      .select("full_name")
      .eq("id", user.id)
      .single();
    if (profileData) setProfile(profileData);

    // Fetch circles the user is a member of
    const { data: memberData } = await supabase
      .from("members")
      .select("circle_id")
      .eq("user_id", user.id);

    if (memberData && memberData.length > 0) {
      const circleIds = memberData.map((m) => m.circle_id);
      const { data: circleData } = await supabase
        .from("circles")
        .select("*")
        .in("id", circleIds);

      if (circleData) {
        // Get member counts
        const circlesWithCounts = await Promise.all(
          circleData.map(async (circle) => {
            const { count } = await supabase
              .from("members")
              .select("*", { count: "exact", head: true })
              .eq("circle_id", circle.id);
            return { ...circle, memberCount: count ?? 0 };
          })
        );
        setCircles(circlesWithCounts);
      }
    } else {
      setCircles([]);
    }
    setLoading(false);
    setRefreshing(false);
  }, [user]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const onRefresh = () => {
    setRefreshing(true);
    fetchData();
  };

  const firstName = profile?.full_name?.split(" ")[0] ?? "there";
  const totalSaving = circles.reduce(
    (sum, c) => sum + c.contribution_amount,
    0
  );

  return (
    <View style={styles.container}>
      <StatusBar style="light" />
      <ScrollView
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            tintColor="#7c3aed"
          />
        }
      >
        {/* Header */}
        <View style={styles.header}>
          <View>
            <Text style={styles.greeting}>Good day,</Text>
            <Text style={styles.name}>{firstName} 👋</Text>
          </View>
          <TouchableOpacity onPress={signOut} style={styles.avatarBtn}>
            <View style={styles.avatar}>
              <Text style={styles.avatarText}>
                {firstName.charAt(0).toUpperCase()}
              </Text>
            </View>
          </TouchableOpacity>
        </View>

        {/* Balance card */}
        <View style={styles.balanceCard}>
          <View style={styles.balanceCardGlow} />
          <Text style={styles.balanceLabel}>Total Monthly Commitment</Text>
          <Text style={styles.balanceAmount}>
            ₦{totalSaving.toLocaleString()}
          </Text>
          <View style={styles.balanceMeta}>
            <View style={styles.statPill}>
              <Text style={styles.statValue}>{circles.length}</Text>
              <Text style={styles.statLabel}>Active Circles</Text>
            </View>
            <View style={styles.statDivider} />
            <View style={styles.statPill}>
              <Text style={styles.statValue}>
                {circles.filter((c) => c.is_active).length}
              </Text>
              <Text style={styles.statLabel}>Running</Text>
            </View>
          </View>
        </View>

        {/* Circles section */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>My Circles</Text>
            <TouchableOpacity
              onPress={() => router.push("/(app)/create-circle")}
              style={styles.addBtn}
            >
              <Text style={styles.addBtnText}>+ New</Text>
            </TouchableOpacity>
          </View>

          {loading ? (
            <ActivityIndicator color="#7c3aed" style={{ marginTop: 40 }} />
          ) : circles.length === 0 ? (
            <EmptyState onPress={() => router.push("/(app)/create-circle")} />
          ) : (
            circles.map((circle, i) => (
              <CircleCard
                key={circle.id}
                circle={circle}
                color={CIRCLE_COLORS[i % CIRCLE_COLORS.length]}
                onPress={() => router.push(`/(app)/circle/${circle.id}`)}
              />
            ))
          )}
        </View>
      </ScrollView>

      {/* FAB */}
      <TouchableOpacity
        style={styles.fab}
        onPress={() => router.push("/(app)/create-circle")}
      >
        <Text style={styles.fabText}>+</Text>
      </TouchableOpacity>
    </View>
  );
}

function CircleCard({
  circle,
  color,
  onPress,
}: {
  circle: Circle;
  color: string;
  onPress: () => void;
}) {
  return (
    <TouchableOpacity style={styles.circleCard} onPress={onPress}>
      <View style={[styles.circleIcon, { backgroundColor: color + "22" }]}>
        <Text style={[styles.circleIconText, { color }]}>
          {circle.name.charAt(0).toUpperCase()}
        </Text>
      </View>
      <View style={styles.circleInfo}>
        <Text style={styles.circleName}>{circle.name}</Text>
        <Text style={styles.circleSub}>
          {FREQUENCY_LABEL[circle.frequency] ?? circle.frequency} ·{" "}
          {circle.memberCount}/{circle.max_members} members
        </Text>
      </View>
      <View style={styles.circleRight}>
        <Text style={[styles.circleAmount, { color }]}>
          ₦{circle.contribution_amount.toLocaleString()}
        </Text>
        <View style={[styles.statusDot, { backgroundColor: circle.is_active ? "#10b981" : "#6b7280" }]} />
      </View>
    </TouchableOpacity>
  );
}

function EmptyState({ onPress }: { onPress: () => void }) {
  return (
    <View style={styles.emptyState}>
      <Text style={styles.emptyEmoji}>🏦</Text>
      <Text style={styles.emptyTitle}>No circles yet</Text>
      <Text style={styles.emptySub}>
        Start your first savings circle or ask a friend to invite you
      </Text>
      <TouchableOpacity style={styles.emptyBtn} onPress={onPress}>
        <Text style={styles.emptyBtnText}>Create a Circle</Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#0a0a1a" },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingTop: 60,
    paddingHorizontal: 24,
    paddingBottom: 24,
  },
  greeting: { color: "#9ca3af", fontSize: 14 },
  name: { color: "#fff", fontSize: 26, fontWeight: "800", letterSpacing: -0.3 },
  avatarBtn: {},
  avatar: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: "#7c3aed",
    alignItems: "center",
    justifyContent: "center",
  },
  avatarText: { color: "#fff", fontSize: 18, fontWeight: "700" },
  balanceCard: {
    marginHorizontal: 24,
    borderRadius: 24,
    backgroundColor: "#12122a",
    padding: 28,
    marginBottom: 32,
    borderWidth: 1,
    borderColor: "#7c3aed33",
    overflow: "hidden",
  },
  balanceCardGlow: {
    position: "absolute",
    top: -40,
    right: -40,
    width: 160,
    height: 160,
    borderRadius: 80,
    backgroundColor: "#7c3aed",
    opacity: 0.08,
  },
  balanceLabel: { color: "#9ca3af", fontSize: 13, marginBottom: 8 },
  balanceAmount: {
    color: "#fff",
    fontSize: 40,
    fontWeight: "800",
    letterSpacing: -1,
    marginBottom: 24,
  },
  balanceMeta: { flexDirection: "row", alignItems: "center", gap: 24 },
  statPill: { gap: 2 },
  statValue: { color: "#fff", fontSize: 20, fontWeight: "700" },
  statLabel: { color: "#9ca3af", fontSize: 12 },
  statDivider: { width: 1, height: 36, backgroundColor: "#1f2937" },
  section: { paddingHorizontal: 24, paddingBottom: 100 },
  sectionHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 16,
  },
  sectionTitle: { color: "#fff", fontSize: 20, fontWeight: "700" },
  addBtn: {
    backgroundColor: "#7c3aed22",
    paddingVertical: 8,
    paddingHorizontal: 14,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: "#7c3aed55",
  },
  addBtnText: { color: "#7c3aed", fontSize: 14, fontWeight: "600" },
  circleCard: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#12122a",
    borderRadius: 18,
    padding: 16,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: "#1f2937",
    gap: 14,
  },
  circleIcon: {
    width: 48,
    height: 48,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
  },
  circleIconText: { fontSize: 22, fontWeight: "800" },
  circleInfo: { flex: 1 },
  circleName: { color: "#fff", fontSize: 16, fontWeight: "700", marginBottom: 4 },
  circleSub: { color: "#9ca3af", fontSize: 13 },
  circleRight: { alignItems: "flex-end", gap: 6 },
  circleAmount: { fontSize: 16, fontWeight: "700" },
  statusDot: { width: 8, height: 8, borderRadius: 4 },
  emptyState: { alignItems: "center", paddingTop: 64, paddingBottom: 32 },
  emptyEmoji: { fontSize: 64, marginBottom: 16 },
  emptyTitle: { color: "#fff", fontSize: 22, fontWeight: "700", marginBottom: 8 },
  emptySub: {
    color: "#9ca3af",
    fontSize: 15,
    textAlign: "center",
    lineHeight: 22,
    marginBottom: 28,
    paddingHorizontal: 16,
  },
  emptyBtn: {
    backgroundColor: "#7c3aed",
    paddingVertical: 14,
    paddingHorizontal: 28,
    borderRadius: 14,
  },
  emptyBtnText: { color: "#fff", fontSize: 15, fontWeight: "700" },
  fab: {
    position: "absolute",
    bottom: 32,
    right: 24,
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: "#7c3aed",
    alignItems: "center",
    justifyContent: "center",
    shadowColor: "#7c3aed",
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.5,
    shadowRadius: 16,
    elevation: 10,
  },
  fabText: { color: "#fff", fontSize: 32, fontWeight: "300", lineHeight: 36 },
});

import React, { useEffect, useState, useCallback } from "react";
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  RefreshControl,
  ActivityIndicator,
  Alert,
  Share,
} from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { supabase } from "../../../lib/supabase";
import { useAuth } from "../../../contexts/AuthContext";

type Circle = {
  id: string;
  name: string;
  description: string | null;
  contribution_amount: number;
  frequency: string;
  max_members: number;
  created_by: string;
  invite_code: string;
  is_active: boolean;
};

type Member = {
  id: string;
  user_id: string;
  position: number;
  has_collected: boolean;
  full_name: string;
  email: string;
};

type Contribution = {
  id: string;
  user_id: string;
  amount: number;
  period_label: string;
  status: string;
  paid_at: string | null;
};

const FREQ_LABEL: Record<string, string> = {
  daily: "Daily",
  weekly: "Weekly",
  biweekly: "Bi-weekly",
  monthly: "Monthly",
};

export default function CircleDetail() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const { user } = useAuth();
  const [circle, setCircle] = useState<Circle | null>(null);
  const [members, setMembers] = useState<Member[]>([]);
  const [contributions, setContributions] = useState<Contribution[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const fetchData = useCallback(async () => {
    if (!id) return;

    const [circleRes, membersRes, contribRes] = await Promise.all([
      supabase.from("circles").select("*").eq("id", id).single(),
      supabase
        .from("members")
        .select("id, user_id, position, has_collected")
        .eq("circle_id", id)
        .order("position"),
      supabase
        .from("contributions")
        .select("*")
        .eq("circle_id", id)
        .order("created_at", { ascending: false }),
    ]);

    if (circleRes.data) setCircle(circleRes.data);
    if (contribRes.data) setContributions(contribRes.data);

    if (membersRes.data && membersRes.data.length > 0) {
      const userIds = membersRes.data.map((m) => m.user_id);
      const { data: usersData } = await supabase
        .from("users")
        .select("id, full_name, email")
        .in("id", userIds);

      const enriched = membersRes.data.map((m) => {
        const u = usersData?.find((u) => u.id === m.user_id);
        return {
          ...m,
          full_name: u?.full_name ?? "Unknown",
          email: u?.email ?? "",
        };
      });
      setMembers(enriched);
    }

    setLoading(false);
    setRefreshing(false);
  }, [id]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const handleShare = async () => {
    if (!circle) return;
    await Share.share({
      message: `Join my Kolo savings circle "${circle.name}"!\nInvite code: ${circle.invite_code}`,
    });
  };

  const handleMarkPaid = async (memberId: string, memberUserId: string) => {
    if (!circle || !user) return;
    if (circle.created_by !== user.id) {
      Alert.alert("Permission denied", "Only the circle creator can mark payments.");
      return;
    }

    const currentPeriod = new Date().toLocaleString("en-NG", {
      month: "long",
      year: "numeric",
    });

    const { error } = await supabase.from("contributions").upsert(
      {
        circle_id: circle.id,
        user_id: memberUserId,
        amount: circle.contribution_amount,
        period_label: currentPeriod,
        status: "paid",
        paid_at: new Date().toISOString(),
      },
      { onConflict: "circle_id,user_id,period_label" }
    );

    if (!error) {
      fetchData();
    }
  };

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#7c3aed" />
      </View>
    );
  }

  if (!circle) {
    return (
      <View style={styles.loadingContainer}>
        <Text style={{ color: "#fff" }}>Circle not found</Text>
      </View>
    );
  }

  const currentPeriod = new Date().toLocaleString("en-NG", {
    month: "long",
    year: "numeric",
  });

  const getPaidStatus = (userId: string) => {
    return contributions.some(
      (c) => c.user_id === userId && c.period_label === currentPeriod && c.status === "paid"
    );
  };

  const paidCount = members.filter((m) => getPaidStatus(m.user_id)).length;
  const totalPot = circle.contribution_amount * members.length;

  return (
    <View style={styles.container}>
      <StatusBar style="light" />
      <ScrollView
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => { setRefreshing(true); fetchData(); }}
            tintColor="#7c3aed"
          />
        }
      >
        {/* Header */}
        <View style={styles.header}>
          <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
            <Text style={styles.backText}>←</Text>
          </TouchableOpacity>
          <TouchableOpacity onPress={handleShare} style={styles.shareBtn}>
            <Text style={styles.shareText}>Share ↗</Text>
          </TouchableOpacity>
        </View>

        {/* Hero */}
        <View style={styles.hero}>
          <View style={styles.heroIcon}>
            <Text style={styles.heroIconText}>
              {circle.name.charAt(0).toUpperCase()}
            </Text>
          </View>
          <Text style={styles.heroName}>{circle.name}</Text>
          {circle.description ? (
            <Text style={styles.heroDesc}>{circle.description}</Text>
          ) : null}

          <View style={styles.pillRow}>
            <View style={styles.pill}>
              <Text style={styles.pillText}>
                {FREQ_LABEL[circle.frequency] ?? circle.frequency}
              </Text>
            </View>
            <View style={styles.pill}>
              <Text style={styles.pillText}>
                {members.length}/{circle.max_members} members
              </Text>
            </View>
            <View style={[styles.pill, circle.is_active && styles.pillActive]}>
              <Text
                style={[
                  styles.pillText,
                  circle.is_active && styles.pillTextActive,
                ]}
              >
                {circle.is_active ? "● Active" : "Inactive"}
              </Text>
            </View>
          </View>
        </View>

        {/* Stats */}
        <View style={styles.statsRow}>
          <StatCard
            label="Contribution"
            value={`₦${circle.contribution_amount.toLocaleString()}`}
            sub={`per ${circle.frequency}`}
            color="#7c3aed"
          />
          <StatCard
            label="Total Pot"
            value={`₦${totalPot.toLocaleString()}`}
            sub="per cycle"
            color="#f59e0b"
          />
          <StatCard
            label="Paid"
            value={`${paidCount}/${members.length}`}
            sub={currentPeriod}
            color="#10b981"
          />
        </View>

        {/* Invite code */}
        <View style={styles.inviteCard}>
          <View style={styles.inviteLeft}>
            <Text style={styles.inviteLabel}>Invite Code</Text>
            <Text style={styles.inviteCode}>{circle.invite_code}</Text>
          </View>
          <TouchableOpacity onPress={handleShare} style={styles.inviteCopyBtn}>
            <Text style={styles.inviteCopyText}>Share</Text>
          </TouchableOpacity>
        </View>

        {/* Members */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Members · {currentPeriod}</Text>

          {members.map((member, i) => {
            const paid = getPaidStatus(member.user_id);
            const isCreator = circle.created_by === user?.id;
            const isCurrentUser = member.user_id === user?.id;

            return (
              <View key={member.id} style={styles.memberCard}>
                <View style={styles.memberLeft}>
                  <View
                    style={[
                      styles.memberAvatar,
                      { backgroundColor: paid ? "#10b98122" : "#12122a" },
                    ]}
                  >
                    <Text
                      style={[
                        styles.memberAvatarText,
                        { color: paid ? "#10b981" : "#9ca3af" },
                      ]}
                    >
                      {member.full_name.charAt(0).toUpperCase()}
                    </Text>
                  </View>
                  <View>
                    <Text style={styles.memberName}>
                      {member.full_name}
                      {isCurrentUser ? " (you)" : ""}
                      {circle.created_by === member.user_id ? " 👑" : ""}
                    </Text>
                    <Text style={styles.memberSub}>
                      Position #{member.position}
                      {member.has_collected ? " · Collected ✓" : ""}
                    </Text>
                  </View>
                </View>

                <View style={styles.memberRight}>
                  {paid ? (
                    <View style={styles.paidBadge}>
                      <Text style={styles.paidBadgeText}>Paid ✓</Text>
                    </View>
                  ) : isCreator && !isCurrentUser ? (
                    <TouchableOpacity
                      style={styles.markPaidBtn}
                      onPress={() => handleMarkPaid(member.id, member.user_id)}
                    >
                      <Text style={styles.markPaidText}>Mark Paid</Text>
                    </TouchableOpacity>
                  ) : (
                    <View style={styles.pendingBadge}>
                      <Text style={styles.pendingBadgeText}>Pending</Text>
                    </View>
                  )}
                </View>
              </View>
            );
          })}
        </View>

        {/* Recent contributions */}
        {contributions.length > 0 && (
          <View style={[styles.section, { paddingBottom: 48 }]}>
            <Text style={styles.sectionTitle}>Recent Payments</Text>
            {contributions.slice(0, 5).map((c) => {
              const member = members.find((m) => m.user_id === c.user_id);
              return (
                <View key={c.id} style={styles.txRow}>
                  <View style={styles.txLeft}>
                    <Text style={styles.txName}>
                      {member?.full_name ?? "Unknown"}
                    </Text>
                    <Text style={styles.txPeriod}>{c.period_label}</Text>
                  </View>
                  <View style={styles.txRight}>
                    <Text style={styles.txAmount}>
                      ₦{c.amount.toLocaleString()}
                    </Text>
                    <View
                      style={[
                        styles.txStatus,
                        c.status === "paid" && styles.txStatusPaid,
                      ]}
                    >
                      <Text
                        style={[
                          styles.txStatusText,
                          c.status === "paid" && styles.txStatusTextPaid,
                        ]}
                      >
                        {c.status}
                      </Text>
                    </View>
                  </View>
                </View>
              );
            })}
          </View>
        )}
      </ScrollView>
    </View>
  );
}

function StatCard({
  label,
  value,
  sub,
  color,
}: {
  label: string;
  value: string;
  sub: string;
  color: string;
}) {
  return (
    <View style={[styles.statCard, { borderColor: color + "33" }]}>
      <Text style={[styles.statValue, { color }]}>{value}</Text>
      <Text style={styles.statLabel}>{label}</Text>
      <Text style={styles.statSub}>{sub}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#0a0a1a" },
  loadingContainer: {
    flex: 1,
    backgroundColor: "#0a0a1a",
    alignItems: "center",
    justifyContent: "center",
  },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingTop: 60,
    paddingHorizontal: 24,
    paddingBottom: 8,
  },
  backBtn: { padding: 8 },
  backText: { color: "#fff", fontSize: 24 },
  shareBtn: {
    backgroundColor: "#7c3aed22",
    paddingVertical: 8,
    paddingHorizontal: 14,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: "#7c3aed55",
  },
  shareText: { color: "#7c3aed", fontSize: 14, fontWeight: "600" },
  hero: { alignItems: "center", paddingVertical: 28, paddingHorizontal: 24 },
  heroIcon: {
    width: 80,
    height: 80,
    borderRadius: 24,
    backgroundColor: "#7c3aed",
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 16,
    shadowColor: "#7c3aed",
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.4,
    shadowRadius: 16,
    elevation: 8,
  },
  heroIconText: { color: "#fff", fontSize: 36, fontWeight: "800" },
  heroName: {
    color: "#fff",
    fontSize: 26,
    fontWeight: "800",
    textAlign: "center",
    marginBottom: 8,
  },
  heroDesc: {
    color: "#9ca3af",
    fontSize: 15,
    textAlign: "center",
    marginBottom: 16,
  },
  pillRow: { flexDirection: "row", gap: 8, flexWrap: "wrap", justifyContent: "center" },
  pill: {
    backgroundColor: "#12122a",
    borderRadius: 20,
    paddingVertical: 6,
    paddingHorizontal: 12,
    borderWidth: 1,
    borderColor: "#1f2937",
  },
  pillActive: { borderColor: "#10b98155", backgroundColor: "#10b98111" },
  pillText: { color: "#9ca3af", fontSize: 12, fontWeight: "600" },
  pillTextActive: { color: "#10b981" },
  statsRow: {
    flexDirection: "row",
    paddingHorizontal: 24,
    gap: 10,
    marginBottom: 20,
  },
  statCard: {
    flex: 1,
    backgroundColor: "#12122a",
    borderRadius: 16,
    padding: 14,
    borderWidth: 1,
  },
  statValue: { fontSize: 18, fontWeight: "800", marginBottom: 4 },
  statLabel: { color: "#d1d5db", fontSize: 11, fontWeight: "600" },
  statSub: { color: "#6b7280", fontSize: 10, marginTop: 2 },
  inviteCard: {
    marginHorizontal: 24,
    backgroundColor: "#12122a",
    borderRadius: 16,
    padding: 18,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    borderWidth: 1,
    borderColor: "#f59e0b33",
    marginBottom: 28,
  },
  inviteLeft: {},
  inviteLabel: { color: "#f59e0b", fontSize: 11, fontWeight: "700", letterSpacing: 1 },
  inviteCode: { color: "#fff", fontSize: 26, fontWeight: "800", letterSpacing: 4, marginTop: 4 },
  inviteCopyBtn: {
    backgroundColor: "#f59e0b22",
    paddingVertical: 10,
    paddingHorizontal: 18,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "#f59e0b55",
  },
  inviteCopyText: { color: "#f59e0b", fontSize: 14, fontWeight: "600" },
  section: { paddingHorizontal: 24, gap: 10 },
  sectionTitle: {
    color: "#fff",
    fontSize: 18,
    fontWeight: "700",
    marginBottom: 6,
  },
  memberCard: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#12122a",
    borderRadius: 16,
    padding: 14,
    borderWidth: 1,
    borderColor: "#1f2937",
    justifyContent: "space-between",
  },
  memberLeft: { flexDirection: "row", alignItems: "center", gap: 12, flex: 1 },
  memberAvatar: {
    width: 42,
    height: 42,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
  },
  memberAvatarText: { fontSize: 18, fontWeight: "700" },
  memberName: { color: "#fff", fontSize: 15, fontWeight: "600" },
  memberSub: { color: "#6b7280", fontSize: 12, marginTop: 2 },
  memberRight: {},
  paidBadge: {
    backgroundColor: "#10b98122",
    paddingVertical: 6,
    paddingHorizontal: 12,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: "#10b98144",
  },
  paidBadgeText: { color: "#10b981", fontSize: 12, fontWeight: "700" },
  pendingBadge: {
    backgroundColor: "#1f2937",
    paddingVertical: 6,
    paddingHorizontal: 12,
    borderRadius: 8,
  },
  pendingBadgeText: { color: "#6b7280", fontSize: 12, fontWeight: "600" },
  markPaidBtn: {
    backgroundColor: "#7c3aed22",
    paddingVertical: 6,
    paddingHorizontal: 12,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: "#7c3aed55",
  },
  markPaidText: { color: "#7c3aed", fontSize: 12, fontWeight: "700" },
  txRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: "#12122a",
  },
  txLeft: {},
  txName: { color: "#fff", fontSize: 14, fontWeight: "600" },
  txPeriod: { color: "#6b7280", fontSize: 12, marginTop: 2 },
  txRight: { alignItems: "flex-end", gap: 4 },
  txAmount: { color: "#fff", fontSize: 15, fontWeight: "700" },
  txStatus: {
    backgroundColor: "#1f2937",
    paddingVertical: 3,
    paddingHorizontal: 8,
    borderRadius: 6,
  },
  txStatusPaid: { backgroundColor: "#10b98122" },
  txStatusText: { color: "#6b7280", fontSize: 11, fontWeight: "600" },
  txStatusTextPaid: { color: "#10b981" },
});

import React, { useCallback, useEffect, useState } from "react";
import { View, Text, ScrollView, TouchableOpacity } from "react-native";
import { Card, ActivityIndicator, Button } from "react-native-paper";
import { MaterialCommunityIcons as Icon } from "@expo/vector-icons";
import Toast from "react-native-toast-message";
import { apiRequest } from "../config/apiClient";

const COLORS = {
  background: "#f6f9f5",
  surface: "#ffffff",
  text: "#2f3a33",
  muted: "#6b756f",
  primary: "#4f8f80",
};

const METRICS = [
  ["profiles", "Users", "account-group"],
  ["services", "Services", "briefcase-outline"],
  ["bookings", "Bookings", "calendar-check-outline"],
  ["messages", "Messages visible to you", "message-text-outline"],
  ["payments", "Payments", "cash-multiple"],
];

export default function AdminSummaryScreen({ navigation }) {
  const [summary, setSummary] = useState(null);
  const [loading, setLoading] = useState(true);

  const loadSummary = useCallback(async () => {
    setLoading(true);
    try {
      const response = await apiRequest("/api/admin/summary");
      setSummary(response?.data || {});
    } catch (error) {
      Toast.show({
        type: "error",
        text1: "Could not load overview",
        text2: error.message,
      });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadSummary();
  }, [loadSummary]);

  return (
    <View style={{ flex: 1, backgroundColor: COLORS.background }}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} accessibilityLabel="Go back">
          <Icon name="arrow-left" size={24} color={COLORS.text} />
        </TouchableOpacity>
        <View style={{ flex: 1 }}>
          <Text style={styles.title}>Admin Overview</Text>
          <Text style={styles.subtitle}>Live counts from the FlexiTask API</Text>
        </View>
        <TouchableOpacity onPress={loadSummary} accessibilityLabel="Refresh overview">
          <Icon name="refresh" size={24} color={COLORS.primary} />
        </TouchableOpacity>
      </View>

      <ScrollView contentContainerStyle={styles.content}>
        {loading && !summary ? (
          <ActivityIndicator color={COLORS.primary} style={{ marginTop: 32 }} />
        ) : (
          <View style={styles.grid}>
            {METRICS.map(([key, label, icon]) => (
              <Card key={key} style={styles.metricCard}>
                <Card.Content>
                  <Icon name={icon} size={26} color={COLORS.primary} />
                  <Text style={styles.metricValue}>{summary?.[key] ?? 0}</Text>
                  <Text style={styles.metricLabel}>{label}</Text>
                </Card.Content>
              </Card>
            ))}
          </View>
        )}

        <Card style={styles.infoCard}>
          <Card.Content>
            <Text style={styles.infoTitle}>Administration tools</Text>
            <Text style={styles.infoText}>
              Review accounts, moderate service listings and inspect platform statistics.
            </Text>
            <View style={styles.actions}>
              <Button mode="contained" buttonColor={COLORS.primary} onPress={() => navigation.navigate("AdminUsers")}>
                Manage users
              </Button>
              <Button mode="outlined" textColor={COLORS.primary} onPress={() => navigation.navigate("AdminServices")}>
                Manage services
              </Button>
            </View>
          </Card.Content>
        </Card>
      </ScrollView>
    </View>
  );
}

const styles = {
  header: {
    backgroundColor: COLORS.surface,
    padding: 20,
    paddingTop: 50,
    flexDirection: "row",
    alignItems: "center",
    gap: 16,
  },
  title: { color: COLORS.text, fontSize: 20, fontWeight: "700" },
  subtitle: { color: COLORS.muted, marginTop: 4 },
  content: { padding: 16, gap: 16 },
  grid: { flexDirection: "row", flexWrap: "wrap", gap: 12 },
  metricCard: { width: "47%", backgroundColor: COLORS.surface },
  metricValue: { color: COLORS.text, fontSize: 28, fontWeight: "700", marginTop: 12 },
  metricLabel: { color: COLORS.muted, marginTop: 2 },
  infoCard: { backgroundColor: COLORS.surface },
  infoTitle: { color: COLORS.text, fontSize: 17, fontWeight: "700" },
  infoText: { color: COLORS.muted, lineHeight: 20, marginTop: 6 },
  actions: { gap: 10, marginTop: 16 },
};

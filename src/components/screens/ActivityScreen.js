import React, { useMemo, useState } from "react";
import { View, Text, ScrollView, TouchableOpacity } from "react-native";
import { Card, Chip } from "react-native-paper";
import { MaterialCommunityIcons as Icon } from "@expo/vector-icons";
import { useAuth } from "../store/AuthContext";
import { useAppData } from "../store/AppDataContext";
import { formatCurrency, formatDate } from "../utils/formatters";

const FILTERS = ["All", "Bookings", "Messages", "Payments"];

export default function ActivityScreen({ navigation }) {
  const { user } = useAuth();
  const { bookings, messages, payments } = useAppData();
  const [filter, setFilter] = useState("All");

  const activity = useMemo(() => {
    const items = [
      ...bookings.filter((item) => item.consumerId === user?.id || item.providerId === user?.id).map((item) => ({
        id: `booking-${item.id}`,
        type: "Bookings",
        icon: item.status === "completed" ? "check-circle-outline" : "calendar-clock",
        title: `${item.serviceName} booking ${item.status}`,
        detail: `${formatDate(item.date)} at ${item.time} · ${formatCurrency(item.price)}`,
        date: item.createdAt || item.date,
        bookingId: item.id,
      })),
      ...messages.filter((item) => item.senderId === user?.id || item.receiverId === user?.id).map((item) => ({
        id: `message-${item.id}`,
        type: "Messages",
        icon: item.read ? "message-outline" : "message-badge-outline",
        title: item.senderId === user?.id ? `Message sent to ${item.receiverName}` : `New message from ${item.senderName}`,
        detail: item.content,
        date: item.timestamp,
        bookingId: item.bookingId,
      })),
      ...payments.filter((item) => item.consumerId === user?.id || item.providerId === user?.id).map((item) => ({
        id: `payment-${item.id}`,
        type: "Payments",
        icon: item.paymentStatus === "paid" ? "cash-check" : "cash-clock",
        title: `${item.serviceName} payment ${item.paymentStatus}`,
        detail: `${formatCurrency(item.price)}${item.transactionReference ? ` · ${item.transactionReference}` : ""}`,
        date: item.paidAt,
        bookingId: item.bookingId,
      })),
    ];
    return items.filter((item) => filter === "All" || item.type === filter).sort((a, b) => new Date(b.date || 0) - new Date(a.date || 0));
  }, [bookings, filter, messages, payments, user?.id]);

  return <View style={styles.container}>
    <View style={styles.header}>
      <TouchableOpacity onPress={() => navigation.goBack()} accessibilityLabel="Go back"><Icon name="arrow-left" size={24} color="#2f3a33" /></TouchableOpacity>
      <View style={{ flex: 1 }}><Text style={styles.title}>Activity</Text><Text style={styles.subtitle}>Your latest FlexiTask updates</Text></View>
    </View>
    <ScrollView contentContainerStyle={styles.content}>
      <View style={styles.filters}>{FILTERS.map((item) => <Chip key={item} selected={filter === item} onPress={() => setFilter(item)}>{item}</Chip>)}</View>
      {activity.length ? activity.map((item) => <TouchableOpacity key={item.id} onPress={() => item.bookingId && navigation.navigate("BookingDetails", { bookingId: item.bookingId })}>
        <Card style={styles.card}><Card.Content style={styles.row}>
          <View style={styles.icon}><Icon name={item.icon} size={22} color="#4f8f80" /></View>
          <View style={{ flex: 1 }}><Text style={styles.itemTitle}>{item.title}</Text><Text style={styles.detail}>{item.detail}</Text></View>
          {item.bookingId ? <Icon name="chevron-right" size={20} color="#9aa39d" /> : null}
        </Card.Content></Card>
      </TouchableOpacity>) : <View style={styles.empty}><Icon name="bell-off-outline" size={44} color="#7fbfb0" /><Text style={styles.emptyTitle}>Nothing new yet</Text><Text style={styles.detail}>Your bookings, messages and payments will appear here.</Text></View>}
    </ScrollView>
  </View>;
}

const styles = {
  container: { flex: 1, backgroundColor: "#f6f9f5" },
  header: { backgroundColor: "#fff", padding: 20, paddingTop: 50, flexDirection: "row", alignItems: "center", gap: 16 },
  title: { color: "#2f3a33", fontSize: 20, fontWeight: "700" },
  subtitle: { color: "#6b756f", marginTop: 4 },
  content: { padding: 16, gap: 10 },
  filters: { flexDirection: "row", flexWrap: "wrap", gap: 8, marginBottom: 6 },
  card: { backgroundColor: "#fff", marginBottom: 10 },
  row: { flexDirection: "row", alignItems: "center", gap: 12 },
  icon: { width: 40, height: 40, borderRadius: 20, backgroundColor: "#e9f3ef", alignItems: "center", justifyContent: "center" },
  itemTitle: { color: "#2f3a33", fontWeight: "700" },
  detail: { color: "#6b756f", lineHeight: 20, marginTop: 3 },
  empty: { alignItems: "center", padding: 40 },
  emptyTitle: { color: "#2f3a33", fontSize: 19, fontWeight: "700", marginTop: 12 },
};

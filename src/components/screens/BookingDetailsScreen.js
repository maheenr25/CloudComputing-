import React from "react";
import { View, Text, ScrollView, TouchableOpacity } from "react-native";
import { Button, Card, Chip } from "react-native-paper";
import { MaterialCommunityIcons as Icon } from "@expo/vector-icons";
import Toast from "react-native-toast-message";
import { useAuth } from "../store/AuthContext";
import { useAppData } from "../store/AppDataContext";
import { formatCurrency, formatDate } from "../utils/formatters";

export default function BookingDetailsScreen({ route, navigation }) {
  const { user } = useAuth();
  const { bookings, updateBooking } = useAppData();
  const booking = bookings.find((item) => item.id === route?.params?.bookingId);

  if (!booking) return <View style={styles.container}><Header navigation={navigation} /><View style={styles.empty}><Icon name="calendar-remove-outline" size={48} color="#7fbfb0" /><Text style={styles.emptyTitle}>Booking unavailable</Text><Text style={styles.muted}>This booking is no longer available.</Text></View></View>;

  const isConsumer = user?.id === booking.consumerId;
  const isProvider = user?.id === booking.providerId;
  const canCancel = isConsumer && (booking.status === "pending" || (booking.status === "accepted" && booking.paymentStatus !== "paid"));
  const cancelBooking = async () => {
    const result = await updateBooking(booking.id, { status: "cancelled" });
    Toast.show(result.success ? { type: "success", text1: "Booking cancelled" } : { type: "error", text1: "Cancellation failed", text2: result.error });
    if (result.success) navigation.goBack();
  };

  return <View style={styles.container}>
    <Header navigation={navigation} />
    <ScrollView contentContainerStyle={styles.content}>
      <Card style={styles.card}><Card.Content><View style={styles.titleRow}><Text style={styles.title}>{booking.serviceName}</Text><Chip compact>{booking.status}</Chip></View><Text style={styles.price}>{formatCurrency(booking.price)}</Text></Card.Content></Card>
      <Card style={styles.card}><Card.Content>
        <Text style={styles.sectionTitle}>Appointment</Text>
        <Detail icon="calendar" label="Date" value={formatDate(booking.date)} />
        <Detail icon="clock-outline" label="Time" value={`${booking.time}${booking.endTime ? ` – ${booking.endTime}` : ""}`} />
        <Detail icon="account-outline" label={isProvider ? "Customer" : "Provider"} value={isProvider ? booking.consumerName : booking.providerName} />
        <Detail icon="cash-check" label="Payment" value={booking.paymentStatus === "paid" ? "Paid" : "Not paid"} />
      </Card.Content></Card>
      <View style={styles.actions}>
        <Button mode="outlined" textColor="#4f8f80" onPress={() => navigation.navigate("Messaging", { receiverId: isProvider ? booking.consumerId : booking.providerId, bookingId: booking.id })}>Message {isProvider ? "customer" : "provider"}</Button>
        {isConsumer && booking.status === "accepted" && booking.paymentStatus !== "paid" ? <Button mode="contained" buttonColor="#7fbfb0" onPress={() => navigation.navigate("Payment", { booking })}>Pay full amount</Button> : null}
        {canCancel ? <Button onPress={cancelBooking}>Cancel booking</Button> : null}
      </View>
    </ScrollView>
  </View>;
}

function Header({ navigation }) { return <View style={styles.header}><TouchableOpacity onPress={() => navigation.goBack()} accessibilityLabel="Go back"><Icon name="arrow-left" size={24} color="#2f3a33" /></TouchableOpacity><Text style={styles.headerTitle}>Booking details</Text></View>; }
function Detail({ icon, label, value }) { return <View style={styles.detailRow}><Icon name={icon} size={20} color="#4f8f80" /><View><Text style={styles.detailLabel}>{label}</Text><Text style={styles.detailValue}>{value || "Not provided"}</Text></View></View>; }

const styles = {
  container: { flex: 1, backgroundColor: "#f6f9f5" },
  header: { backgroundColor: "#fff", padding: 20, paddingTop: 50, flexDirection: "row", alignItems: "center", gap: 16 },
  headerTitle: { color: "#2f3a33", fontSize: 20, fontWeight: "700" },
  content: { padding: 16, gap: 16 },
  card: { backgroundColor: "#fff" },
  titleRow: { flexDirection: "row", alignItems: "flex-start", justifyContent: "space-between", gap: 12 },
  title: { flex: 1, color: "#2f3a33", fontSize: 24, fontWeight: "700" },
  price: { color: "#4f8f80", fontSize: 22, fontWeight: "700", marginTop: 16 },
  sectionTitle: { color: "#2f3a33", fontSize: 17, fontWeight: "700", marginBottom: 4 },
  detailRow: { flexDirection: "row", alignItems: "center", gap: 12, marginTop: 16 },
  detailLabel: { color: "#6b756f", fontSize: 12 },
  detailValue: { color: "#2f3a33", fontSize: 16, marginTop: 2 },
  actions: { gap: 10 },
  empty: { flex: 1, alignItems: "center", justifyContent: "center", padding: 24 },
  emptyTitle: { color: "#2f3a33", fontSize: 20, fontWeight: "700", marginTop: 12 },
  muted: { color: "#6b756f", marginTop: 5, textAlign: "center" },
};

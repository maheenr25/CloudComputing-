import React, { useMemo, useState } from "react";
import { View, Text, ScrollView, TouchableOpacity } from "react-native";
import { Button, Card, Chip } from "react-native-paper";
import { MaterialCommunityIcons as Icon } from "@expo/vector-icons";
import Toast from "react-native-toast-message";
import { useAuth } from "../store/AuthContext";
import { useAppData } from "../store/AppDataContext";
import { formatCurrency, formatDate } from "../utils/formatters";
import { styles } from "../styles/ProviderRequestsScreen.styles";

const STATUSES = ["All", "pending", "accepted", "completed", "rejected"];

export default function ProviderRequestsScreen({ navigation }) {
  const { user } = useAuth();
  const { bookings, updateBooking } = useAppData();
  const [selectedStatus, setSelectedStatus] = useState("All");
  const myBookings = useMemo(
    () =>
      bookings
        .filter((booking) => booking.providerId === user?.id)
        .filter(
          (booking) =>
            selectedStatus === "All" || booking.status === selectedStatus,
        )
        .sort(
          (a, b) =>
            new Date(`${b.date} ${b.time}`).getTime() -
            new Date(`${a.date} ${a.time}`).getTime(),
        ),
    [bookings, selectedStatus, user?.id],
  );

  const changeStatus = async (booking, status) => {
    const result = await updateBooking(booking.id, {
      status,
      ...(status === "completed" ? { completedAt: new Date().toISOString() } : {}),
    });
    if (!result.success) {
      Toast.show({
        type: "error",
        text1: "Booking update failed",
        text2: result.error,
      });
      return;
    }
    Toast.show({ type: "success", text1: `Booking ${status}` });
  };

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()}>
          <Icon name="arrow-left" size={24} color="#2f3a33" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Booking Requests</Text>
        <View style={{ width: 24 }} />
      </View>
      <ScrollView style={styles.content}>
        <Text style={styles.filterLabel}>Filter by status</Text>
        <View style={styles.filterContainer}>
          {STATUSES.map((status) => (
            <Chip
              key={status}
              selected={selectedStatus === status}
              onPress={() => setSelectedStatus(status)}
              style={styles.filterButton}
            >
              {status}
            </Chip>
          ))}
        </View>
        {myBookings.length ? (
          myBookings.map((booking) => (
            <Card key={booking.id} style={styles.card}>
              <Card.Content>
                <View style={styles.cardHeader}>
                  <View style={styles.cardInfo}>
                    <Text style={styles.cardTitle}>{booking.serviceName}</Text>
                    <Text style={styles.cardSub}>
                      {booking.consumerName} · {formatDate(booking.date)} at {booking.time}
                      {booking.endTime ? `–${booking.endTime}` : ""}
                    </Text>
                  </View>
                  <Chip compact style={styles.statusChip}>
                    {booking.status}
                  </Chip>
                </View>
                <View style={styles.cardFooter}>
                  <Text style={styles.cardPrice}>{formatCurrency(booking.price)}</Text>
                  <View style={styles.cardActions}>
                    <Button
                      compact
                      style={styles.actionButton}
                      onPress={() =>
                        navigation.navigate("Messaging", {
                          receiverId: booking.consumerId,
                          bookingId: booking.id,
                        })
                      }
                    >
                      Message
                    </Button>
                    {booking.status === "pending" && (
                      <>
                        <Button
                          compact
                          style={styles.actionButton}
                          onPress={() => changeStatus(booking, "rejected")}
                        >
                          Decline
                        </Button>
                        <Button
                          compact
                          mode="contained"
                          buttonColor="#7fbfb0"
                          onPress={() => changeStatus(booking, "accepted")}
                        >
                          Accept
                        </Button>
                      </>
                    )}
                    {booking.status === "accepted" && booking.paymentStatus === "paid" && (
                      <Button
                        compact
                        mode="contained"
                        buttonColor="#7fbfb0"
                        onPress={() => changeStatus(booking, "completed")}
                      >
                        Mark complete
                      </Button>
                    )}
                  </View>
                </View>
                <View style={styles.cardFooter}>
                  <Text style={styles.cardSub}>Payment</Text>
                  <Text style={styles.cardSub}>
                    {booking.paymentStatus === "paid" ? "Paid" : "Not paid"}
                  </Text>
                </View>
              </Card.Content>
            </Card>
          ))
        ) : (
          <View style={styles.emptyState}>
            <Text style={styles.emptyText}>No bookings for this status.</Text>
          </View>
        )}
      </ScrollView>
    </View>
  );
}

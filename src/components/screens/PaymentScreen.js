import React, { useState } from "react";
import { View, Text, ScrollView, TouchableOpacity } from "react-native";
import { Button, Card, Chip } from "react-native-paper";
import { MaterialCommunityIcons as Icon } from "@expo/vector-icons";
import Toast from "react-native-toast-message";
import { useAuth } from "../store/AuthContext";
import { useAppData } from "../store/AppDataContext";
import { formatCurrency, formatDate } from "../utils/formatters";
import { styles } from "../styles/PaymentScreen.styles";

export default function PaymentScreen({ route, navigation }) {
  const { user } = useAuth();
  const { bookings, payments, createPayment, createMessage } =
    useAppData();
  const booking = route?.params?.booking || null;
  const [processing, setProcessing] = useState(false);
  const [paymentSuccess, setPaymentSuccess] = useState(false);
  const [transactionId, setTransactionId] = useState("");

  const visibleBookings = bookings.filter((item) => {
    if (user?.role === "admin") return true;
    if (user?.role === "provider") return item.providerId === user.id;
    return item.consumerId === user?.id;
  });

  const handlePayment = async () => {
    if (!booking?.id) {
      Toast.show({ type: "error", text1: "No booking selected" });
      return;
    }
    if (user?.role !== "consumer" || booking.consumerId !== user.id) {
      Toast.show({
        type: "error",
        text1: "Payment unavailable",
        text2: "Only the consumer who booked this service can record payment.",
      });
      return;
    }
    if (booking.status !== "accepted" || booking.paymentStatus === "paid") {
      Toast.show({
        type: "info",
        text1: booking.paymentStatus === "paid" ? "Already paid" : "Payment unavailable",
        text2: booking.paymentStatus === "paid"
          ? "This booking has already been paid in full."
          : "Only accepted bookings can be paid.",
      });
      return;
    }
    setProcessing(true);
    try {
      const result = await createPayment({
        bookingId: booking.id,
      });
      if (!result.success) throw new Error(result.error);

      if (booking.providerId) {
        await createMessage({
          senderId: booking.consumerId,
          receiverId: booking.providerId,
          bookingId: booking.id,
          content: `Full payment for ${booking.serviceName} has been simulated.`,
        });
      }

      setTransactionId(result.payment?.transaction_reference || "");
      setPaymentSuccess(true);
      Toast.show({
        type: "success",
        text1: "Payment simulated",
        text2: "Full payment recorded. No real payment was processed.",
      });
    } catch (error) {
      console.error("Simulated payment error:", error);
      Toast.show({
        type: "error",
        text1: "Payment could not be recorded",
        text2: error.message,
      });
    } finally {
      setProcessing(false);
    }
  };

  if (paymentSuccess) {
    return (
      <View style={styles.container}>
        <View style={styles.successContainer}>
          <View style={styles.successIcon}>
            <Icon name="check-circle" size={64} color="#7fbfb0" />
          </View>
          <Text style={styles.successTitle}>Payment Recorded</Text>
          <Text style={styles.successText}>
            This is a simulated full payment for the coursework app. No card
            details or real payment service were used.
          </Text>
          <Card style={styles.receiptCard}>
            <Card.Content>
              <Text style={styles.receiptTitle}>Payment Receipt</Text>
              <View style={styles.receiptRow}>
                <Text style={styles.receiptLabel}>Reference</Text>
                <Text style={styles.receiptValue}>{transactionId}</Text>
              </View>
              <View style={styles.receiptRow}>
                <Text style={styles.receiptLabel}>Service</Text>
                <Text style={styles.receiptValue}>{booking.serviceName}</Text>
              </View>
              <View style={[styles.receiptRow, styles.receiptTotal]}>
                <Text style={styles.receiptTotalLabel}>Full amount</Text>
                <Text style={styles.receiptTotalValue}>
                  {formatCurrency(booking.price)}
                </Text>
              </View>
            </Card.Content>
          </Card>
          <Button
            mode="contained"
            buttonColor="#7fbfb0"
            onPress={() => navigation.goBack()}
            style={styles.doneButton}
          >
            Done
          </Button>
        </View>
      </View>
    );
  }

  if (!booking) {
    return (
      <View style={styles.container}>
        <View style={styles.header}>
          <TouchableOpacity onPress={() => navigation.goBack()}>
            <Icon name="arrow-left" size={24} color="#2f3a33" />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Payments</Text>
          <View style={{ width: 24 }} />
        </View>
        <ScrollView style={styles.content}>
          <Text style={styles.sectionTitle}>Payment History</Text>
          {visibleBookings.length ? (
            visibleBookings.map((item) => {
              const payment = payments.find((row) => row.bookingId === item.id);
              return (
                <Card key={item.id} style={styles.overviewCard}>
                  <Card.Content>
                    <View style={styles.overviewHeader}>
                      <View>
                        <Text style={styles.overviewTitle}>{item.serviceName}</Text>
                        <Text style={styles.overviewSub}>
                          {item.providerName} · {item.consumerName}
                        </Text>
                        <Text style={styles.overviewSub}>
                          {formatDate(item.date)} at {item.time}
                          {item.endTime ? `–${item.endTime}` : ""}
                        </Text>
                      </View>
                      <Chip mode="flat" style={styles.statusChip}>
                        {payment?.paymentStatus === "paid" ? "Paid" : "Unpaid"}
                      </Chip>
                    </View>
                    <View style={styles.overviewRow}>
                      <Text style={styles.overviewLabel}>Full amount</Text>
                      <Text style={styles.overviewValue}>
                        {formatCurrency(item.price)}
                      </Text>
                    </View>
                    {payment?.transactionReference ? (
                      <View style={styles.overviewRow}>
                        <Text style={styles.overviewLabel}>Reference</Text>
                        <Text style={styles.overviewValue}>
                          {payment.transactionReference}
                        </Text>
                      </View>
                    ) : null}
                  </Card.Content>
                </Card>
              );
            })
          ) : (
            <Text style={styles.emptyText}>No payments yet.</Text>
          )}
        </ScrollView>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()}>
          <Icon name="arrow-left" size={24} color="#2f3a33" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Simulated Payment</Text>
        <View style={{ width: 24 }} />
      </View>
      <ScrollView style={styles.content}>
        <Card style={styles.bookingCard}>
          <Card.Content>
            <Text style={styles.bookingTitle}>{booking.serviceName}</Text>
            <Text style={styles.bookingProvider}>
              Provider: {booking.providerName}
            </Text>
            <Text style={styles.detailText}>
              {formatDate(booking.date)} at {booking.time}
              {booking.endTime ? `–${booking.endTime}` : ""}
            </Text>
          </Card.Content>
        </Card>
        <Card style={styles.breakdownCard}>
          <Card.Content>
            <Text style={styles.cardTitle}>Full Payment</Text>
            <View style={[styles.breakdownRow, styles.totalRow]}>
              <Text style={styles.totalLabel}>Total due</Text>
              <Text style={styles.totalValue}>
                {formatCurrency(booking.price)}
              </Text>
            </View>
            <View style={styles.infoBox}>
              <Text style={styles.infoText}>
                Coursework simulation only. This records the full amount as
                paid in the app; it does not charge a card or transfer money.
              </Text>
            </View>
          </Card.Content>
        </Card>
        <Button
          mode="contained"
          buttonColor="#7fbfb0"
          onPress={handlePayment}
          loading={processing}
          disabled={processing || booking.status !== "accepted" || booking.paymentStatus === "paid"}
          style={styles.payButton}
          contentStyle={styles.payButtonContent}
        >
          {processing ? "Recording payment..." : "Confirm simulated full payment"}
        </Button>
      </ScrollView>
    </View>
  );
}

import React from "react";
import { View, Text, ScrollView, TouchableOpacity } from "react-native";
import { Card } from "react-native-paper";
import { MaterialCommunityIcons as Icon } from "@expo/vector-icons";
import { useAppData } from "../store/AppDataContext";

const page = { flex: 1, backgroundColor: "#f6f9f5" };
const header = {
  backgroundColor: "#fff",
  padding: 20,
  paddingTop: 50,
  flexDirection: "row",
  alignItems: "center",
  gap: 16,
};
const title = { fontSize: 20, fontWeight: "700", color: "#2f3a33" };

export default function AdminStatisticsScreen({ navigation }) {
  const { users, services, bookings, payments } = useAppData();
  const stats = [
    ["Total users", users.length],
    ["Consumers", users.filter((person) => person.role === "consumer").length],
    ["Providers", users.filter((person) => person.role === "provider").length],
    ["Services", services.length],
    ["Bookings", bookings.length],
    ["Completed bookings", bookings.filter((booking) => booking.status === "completed").length],
    ["Simulated payments", payments.filter((payment) => payment.simulated).length],
  ];
  return (
    <View style={page}>
      <View style={header}>
        <TouchableOpacity onPress={() => navigation.goBack()}>
          <Icon name="arrow-left" size={24} color="#2f3a33" />
        </TouchableOpacity>
        <Text style={title}>System Statistics</Text>
      </View>
      <ScrollView contentContainerStyle={{ padding: 16 }}>
        {stats.map(([label, value]) => (
          <Card key={label} style={{ marginBottom: 12, backgroundColor: "#fff" }}>
            <Card.Content style={{ flexDirection: "row", justifyContent: "space-between" }}>
              <Text style={{ color: "#2f3a33" }}>{label}</Text>
              <Text style={{ color: "#4f8f80", fontWeight: "700" }}>{value}</Text>
            </Card.Content>
          </Card>
        ))}
      </ScrollView>
    </View>
  );
}

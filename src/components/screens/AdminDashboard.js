import React from "react";
import { View, Text, ScrollView, TouchableOpacity } from "react-native";
import { Card } from "react-native-paper";
import { MaterialCommunityIcons as Icon } from "@expo/vector-icons";
import { useAuth } from "../store/AuthContext";
import { useAppData } from "../store/AppDataContext";
import { styles } from "../styles/AdminDashboard.styles";

const ACTIONS = [
  { title: "Admin Overview", route: "AdminSummary", icon: "view-dashboard-outline", color: "#4f8f80" },
  { title: "Manage Users", route: "AdminUsers", icon: "account-group", color: "#7fbfb0" },
  { title: "Manage Services", route: "AdminServices", icon: "briefcase", color: "#f3b6c2" },
  { title: "System Statistics", route: "AdminStatistics", icon: "chart-box", color: "#8fc8a9" },
];

export default function AdminDashboard({ navigation }) {
  const { user, logout } = useAuth();
  const { bookings, dataError, loading } = useAppData();

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <View>
          <Text style={styles.headerTitle}>Admin Dashboard</Text>
          <Text style={styles.headerSubtitle}>{user?.name}</Text>
          <TouchableOpacity
            style={styles.profileLink}
            onPress={() => navigation.navigate("Profile")}
          >
            <Icon name="account-circle" size={18} color="#4f8f80" />
            <Text style={styles.profileLinkText}>Profile</Text>
          </TouchableOpacity>
        </View>
        <TouchableOpacity onPress={logout}>
          <Icon name="logout" size={24} color="#2f3a33" />
        </TouchableOpacity>
        <TouchableOpacity onPress={() => navigation.navigate("Activity")} accessibilityLabel="Open activity">
          <Icon name="bell-outline" size={24} color="#4f8f80" />
        </TouchableOpacity>
      </View>
      <ScrollView style={styles.content}>
        {loading && <Text>Loading administration data...</Text>}
        {!!dataError && <Text>Could not load data: {dataError}</Text>}
        <Text style={styles.sectionTitle}>Administration</Text>
        <View style={styles.actionsGrid}>
          {ACTIONS.map((action) => (
            <TouchableOpacity
              key={action.route}
              style={styles.actionCard}
              onPress={() => navigation.navigate(action.route)}
            >
              <Icon name={action.icon} size={32} color={action.color} />
              <Text style={styles.actionText}>{action.title}</Text>
            </TouchableOpacity>
          ))}
        </View>
        <Text style={styles.sectionTitle}>Recent Bookings</Text>
        {bookings.slice(0, 5).map((booking) => (
          <Card key={booking.id} style={styles.bookingCard}>
            <Card.Content>
              <View style={styles.bookingHeader}>
                <View style={styles.bookingInfo}>
                  <Text style={styles.bookingTitle}>{booking.serviceName}</Text>
                  <Text style={styles.bookingDetails}>
                    {booking.providerName} → {booking.consumerName}
                  </Text>
                </View>
                <Text style={styles.statusText}>{booking.status}</Text>
              </View>
            </Card.Content>
          </Card>
        ))}
      </ScrollView>
    </View>
  );
}

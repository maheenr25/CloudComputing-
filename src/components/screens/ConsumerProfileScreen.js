import React from "react";
import { View, Text, TouchableOpacity, ScrollView } from "react-native";
import { Card } from "react-native-paper";
import { MaterialCommunityIcons as Icon } from "@expo/vector-icons";
import { useAuth } from "../store/AuthContext";
import { useAppData } from "../store/AppDataContext";
import { styles } from "../styles/ConsumerProfileScreen.styles";

export default function ConsumerProfileScreen({ route, navigation }) {
  const { user } = useAuth();
  const { users } = useAppData();
  const consumerId = route?.params?.consumerId;
  const preview = route?.params?.consumerPreview || null;
  const consumer =
    users.find((person) => person.id === consumerId) || preview || null;

  const handleBack = () => {
    if (navigation.canGoBack()) return navigation.goBack();
    navigation.navigate(user?.role === "provider" ? "ProviderDashboard" : "Login");
  };

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={handleBack}>
          <Icon name="arrow-left" size={24} color="#2f3a33" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Customer Profile</Text>
        <View style={{ width: 24 }} />
      </View>
      <ScrollView style={styles.content}>
        <Card style={styles.profileCard}>
          <Card.Content>
            <View style={styles.profileHeader}>
              <View style={styles.avatar}>
                <Icon name="account" size={36} color="#4f8f80" />
              </View>
              <View style={styles.profileInfo}>
                <Text style={styles.name}>{consumer?.name || "Customer"}</Text>
                <Text style={styles.role}>Consumer</Text>
              </View>
            </View>
            <View style={styles.detailRow}>
              <Text style={styles.detailLabel}>Postcode</Text>
              <Text style={styles.detailValue}>{consumer?.postcode || "-"}</Text>
            </View>
          </Card.Content>
        </Card>
      </ScrollView>
    </View>
  );
}

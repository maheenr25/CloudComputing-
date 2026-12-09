import React from "react";
import { View, Text, TouchableOpacity } from "react-native";
import { Card } from "react-native-paper";
import { MaterialCommunityIcons as Icon } from "@expo/vector-icons";
import { useAuth } from "../store/AuthContext";
import { styles } from "../styles/AdminProfileScreen.styles";

export default function AdminProfileScreen({ navigation }) {
  const { user } = useAuth();

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity
          style={styles.backButton}
          hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
          onPress={() => navigation.goBack()}
        >
          <Icon name="arrow-left" size={24} color="#2f3a33" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Admin Profile</Text>
        <View style={{ width: 24 }} />
      </View>

      <View style={styles.content}>
        <Card style={styles.profileCard}>
          <Card.Content>
            <View style={styles.profileHeader}>
              <View style={styles.avatar}>
                <Icon name="account" size={36} color="#4f8f80" />
              </View>
              <View>
                <Text style={styles.name}>{user?.name || "Admin"}</Text>
                <Text style={styles.role}>Administrator</Text>
              </View>
            </View>

            <View style={styles.detailRow}>
              <Text style={styles.detailLabel}>Email</Text>
              <Text style={styles.detailValue}>{user?.email || "-"}</Text>
            </View>
          </Card.Content>
        </Card>
      </View>
    </View>
  );
}

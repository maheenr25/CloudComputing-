import React from "react";
import { View, Text, ScrollView, TouchableOpacity } from "react-native";
import { Card } from "react-native-paper";
import { MaterialCommunityIcons as Icon } from "@expo/vector-icons";
import { useAuth } from "../store/AuthContext";
import { useAppData } from "../store/AppDataContext";
import { formatCurrency } from "../utils/formatters";
import { styles } from "../styles/ProviderProfileScreen.styles";

export default function ProviderProfileScreen({ route, navigation }) {
  const { user } = useAuth();
  const { users, services } = useAppData();
  const providerId = route?.params?.providerId;
  const preview = route?.params?.providerPreview || null;
  const provider =
    users.find((person) => person.id === providerId) || preview || null;
  const providerServices = provider
    ? services.filter((service) => service.providerId === provider.id)
    : [];

  const handleBack = () => {
    if (navigation.canGoBack()) return navigation.goBack();
    navigation.navigate(user?.role === "consumer" ? "ConsumerDashboard" : "Login");
  };

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={handleBack}>
          <Icon name="arrow-left" size={24} color="#2f3a33" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Provider Profile</Text>
        <View style={{ width: 24 }} />
      </View>
      <ScrollView style={styles.content}>
        <View style={styles.profileHeaderRow}>
          <View style={styles.avatar}>
            <Icon name="account" size={40} color="#7fbfb0" />
          </View>
          <View style={styles.profileInfo}>
            <Text style={styles.providerName}>{provider?.name || "Provider"}</Text>
            <Text style={styles.profileMeta}>Provider</Text>
          </View>
        </View>
        <Card style={styles.profileCard}>
          <Card.Content>
            <View style={styles.detailRow}>
              <Text style={styles.detailLabel}>Postcode</Text>
              <Text style={styles.detailValue}>{provider?.postcode || "-"}</Text>
            </View>
          </Card.Content>
        </Card>
        <Text style={styles.sectionTitle}>Services</Text>
        {providerServices.length ? (
          providerServices.map((service) => (
            <Card key={service.id} style={styles.serviceCard}>
              <Card.Content>
                <View style={styles.serviceHeader}>
                  <Text style={styles.serviceName}>{service.name}</Text>
                  <Text style={styles.servicePrice}>
                    {formatCurrency(service.price)}
                  </Text>
                </View>
                <Text style={styles.serviceMeta}>
                  {service.category} · {service.duration} min
                </Text>
                <Text style={styles.serviceDescription}>
                  {service.description}
                </Text>
              </Card.Content>
            </Card>
          ))
        ) : (
          <Card style={styles.emptyCard}>
            <Card.Content>
              <Text style={styles.emptyText}>No services listed.</Text>
            </Card.Content>
          </Card>
        )}
      </ScrollView>
    </View>
  );
}

import React from "react";
import { View, Text, ScrollView, TouchableOpacity } from "react-native";
import { Button, Card, Chip } from "react-native-paper";
import { MaterialCommunityIcons as Icon } from "@expo/vector-icons";
import { useAppData } from "../store/AppDataContext";
import { formatCurrency } from "../utils/formatters";
import { formatAvailabilityForDisplay } from "../utils/availability";

export default function ServiceDetailsScreen({ route, navigation }) {
  const { services } = useAppData();
  const service = services.find((item) => item.id === route?.params?.serviceId);

  if (!service) {
    return <View style={styles.container}><Header navigation={navigation} title="Service details" /><View style={styles.empty}><Icon name="briefcase-remove-outline" size={48} color="#7fbfb0" /><Text style={styles.emptyTitle}>Service unavailable</Text><Text style={styles.muted}>This service may have been archived or removed.</Text></View></View>;
  }

  return <View style={styles.container}>
    <Header navigation={navigation} title="Service details" />
    <ScrollView contentContainerStyle={styles.content}>
      <Card style={styles.card}><Card.Content>
        <View style={styles.titleRow}><Text style={styles.title}>{service.name}</Text><Chip compact>{service.category || "Service"}</Chip></View>
        <Text style={styles.price}>{formatCurrency(service.price)}</Text>
        <Text style={styles.muted}>Provided by {service.providerName}</Text>
        {service.providerPostcode ? <Text style={styles.muted}>{service.providerPostcode}</Text> : null}
      </Card.Content></Card>
      <Card style={styles.card}><Card.Content>
        <Text style={styles.sectionTitle}>About this service</Text>
        <Text style={styles.body}>{service.description || "No description has been added yet."}</Text>
        <Detail icon="clock-outline" value={service.duration ? `${service.duration} minutes` : "Duration arranged with provider"} />
        <Detail icon="calendar-clock" value={service.availability ? formatAvailabilityForDisplay(service.availability) : "Availability arranged with provider"} />
      </Card.Content></Card>
      <Button mode="contained" buttonColor="#7fbfb0" onPress={() => navigation.navigate("ConsumerDashboard", { serviceId: service.id })}>Request this service</Button>
    </ScrollView>
  </View>;
}

function Header({ navigation, title }) {
  return <View style={styles.header}><TouchableOpacity onPress={() => navigation.goBack()} accessibilityLabel="Go back"><Icon name="arrow-left" size={24} color="#2f3a33" /></TouchableOpacity><Text style={styles.headerTitle}>{title}</Text></View>;
}

function Detail({ icon, value }) {
  return <View style={styles.detailRow}><Icon name={icon} size={20} color="#4f8f80" /><Text style={styles.body}>{value}</Text></View>;
}

const styles = {
  container: { flex: 1, backgroundColor: "#f6f9f5" },
  header: { backgroundColor: "#fff", padding: 20, paddingTop: 50, flexDirection: "row", alignItems: "center", gap: 16 },
  headerTitle: { color: "#2f3a33", fontSize: 20, fontWeight: "700" },
  content: { padding: 16, gap: 16 },
  card: { backgroundColor: "#fff" },
  titleRow: { flexDirection: "row", alignItems: "flex-start", justifyContent: "space-between", gap: 12 },
  title: { flex: 1, color: "#2f3a33", fontSize: 24, fontWeight: "700" },
  price: { color: "#4f8f80", fontSize: 22, fontWeight: "700", marginTop: 16 },
  sectionTitle: { color: "#2f3a33", fontSize: 17, fontWeight: "700", marginBottom: 8 },
  body: { color: "#3e4942", lineHeight: 22, flex: 1 },
  muted: { color: "#6b756f", marginTop: 5 },
  detailRow: { flexDirection: "row", alignItems: "flex-start", gap: 10, marginTop: 14 },
  empty: { flex: 1, alignItems: "center", justifyContent: "center", padding: 24 },
  emptyTitle: { color: "#2f3a33", fontSize: 20, fontWeight: "700", marginTop: 12 },
};

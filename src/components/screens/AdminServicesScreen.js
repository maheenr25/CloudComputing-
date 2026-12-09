import React from "react";
import { View, Text, ScrollView, TouchableOpacity } from "react-native";
import { Button, Card, Chip } from "react-native-paper";
import { MaterialCommunityIcons as Icon } from "@expo/vector-icons";
import Toast from "react-native-toast-message";
import { useAppData } from "../store/AppDataContext";
import { formatCurrency } from "../utils/formatters";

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

export default function AdminServicesScreen({ navigation }) {
  const { allServices, updateService } = useAppData();
  const setActive = async (service, isActive) => {
    const result = await updateService(service.id, { isActive });
    Toast.show(
      result.success
        ? { type: "success", text1: isActive ? "Service restored" : "Service archived" }
        : { type: "error", text1: "Could not update service", text2: result.error },
    );
  };
  return (
    <View style={page}>
      <View style={header}>
        <TouchableOpacity onPress={() => navigation.goBack()}>
          <Icon name="arrow-left" size={24} color="#2f3a33" />
        </TouchableOpacity>
        <Text style={title}>Manage Services</Text>
      </View>
      <ScrollView contentContainerStyle={{ padding: 16 }}>
        {allServices.length ? allServices.map((service) => (
          <Card key={service.id} style={{ marginBottom: 12, backgroundColor: "#fff" }}>
            <Card.Content>
              <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
                <Text style={{ color: "#2f3a33", fontSize: 16, fontWeight: "600", flex: 1 }}>{service.name}</Text>
                <Chip compact>{service.isActive ? "Active" : "Archived"}</Chip>
              </View>
              <Text style={{ color: "#6b756f", marginTop: 6 }}>
                {service.category} · {service.providerName}
              </Text>
              <Text style={{ color: "#6b756f", marginTop: 4 }}>
                {formatCurrency(service.price)} · {service.duration} min
              </Text>
              <Button
                compact
                onPress={() => setActive(service, !service.isActive)}
                style={{ alignSelf: "flex-end", marginTop: 6 }}
              >
                {service.isActive ? "Archive" : "Restore"}
              </Button>
            </Card.Content>
          </Card>
        )) : (
          <Text style={{ color: "#6b756f" }}>No services are available.</Text>
        )}
      </ScrollView>
    </View>
  );
}

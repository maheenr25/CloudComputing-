import React from "react";
import { View, Text, ScrollView, TouchableOpacity } from "react-native";
import { Card, Chip } from "react-native-paper";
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
const content = { padding: 16 };

export default function AdminUsersScreen({ navigation }) {
  const { users, loading, dataError } = useAppData();
  return (
    <View style={page}>
      <View style={header}>
        <TouchableOpacity onPress={() => navigation.goBack()}>
          <Icon name="arrow-left" size={24} color="#2f3a33" />
        </TouchableOpacity>
        <Text style={title}>Manage Users</Text>
      </View>
      <ScrollView contentContainerStyle={content}>
        {users.length ? users.map((person) => (
          <Card key={person.id} style={{ marginBottom: 12, backgroundColor: "#fff" }}>
            <Card.Content style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
              <View style={{ flex: 1 }}>
                <Text style={{ color: "#2f3a33", fontSize: 16, fontWeight: "600" }}>{person.name}</Text>
                <Text style={{ color: "#6b756f", marginTop: 4 }}>{person.email}</Text>
                {!!person.postcode && <Text style={{ color: "#6b756f", marginTop: 2 }}>{person.postcode}</Text>}
              </View>
              <Chip compact>{person.role}</Chip>
            </Card.Content>
          </Card>
        )) : (
          <Text style={{ color: "#6b756f" }}>
            {dataError || (loading ? "Loading users…" : "No users are available.")}
          </Text>
        )}
      </ScrollView>
    </View>
  );
}

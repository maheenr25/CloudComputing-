import React, { useMemo, useState } from "react";
import { View, Text, ScrollView, TouchableOpacity, TextInput } from "react-native";
import { Button, Card, Chip } from "react-native-paper";
import { MaterialCommunityIcons as Icon } from "@expo/vector-icons";
import Toast from "react-native-toast-message";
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
  const { users, loading, dataError, updateProfileRecord } = useAppData();
  const [query, setQuery] = useState("");
  const visibleUsers = useMemo(() => {
    const normalized = query.trim().toLowerCase();
    if (!normalized) return users;
    return users.filter((person) =>
      [person.name, person.email, person.role, person.postcode]
        .filter(Boolean)
        .some((value) => String(value).toLowerCase().includes(normalized)),
    );
  }, [query, users]);

  const changeRole = async (person) => {
    const roles = ["consumer", "provider", "admin"];
    const nextRole = roles[(roles.indexOf(person.role) + 1) % roles.length];
    const result = await updateProfileRecord(person.id, { role: nextRole });
    Toast.show(
      result.success
        ? { type: "success", text1: "Role updated", text2: `${person.name} is now a ${nextRole}.` }
        : { type: "error", text1: "Could not update role", text2: result.error },
    );
  };
  return (
    <View style={page}>
      <View style={header}>
        <TouchableOpacity onPress={() => navigation.goBack()}>
          <Icon name="arrow-left" size={24} color="#2f3a33" />
        </TouchableOpacity>
        <Text style={title}>Manage Users</Text>
      </View>
      <ScrollView contentContainerStyle={content}>
        <TextInput
          value={query}
          onChangeText={setQuery}
          placeholder="Search by name, email or role"
          placeholderTextColor="#8a948e"
          style={{ backgroundColor: "#fff", borderColor: "#dbe3db", borderRadius: 10, borderWidth: 1, padding: 12, marginBottom: 16 }}
        />
        {visibleUsers.length ? visibleUsers.map((person) => (
          <Card key={person.id} style={{ marginBottom: 12, backgroundColor: "#fff" }}>
            <Card.Content style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
              <View style={{ flex: 1 }}>
                <Text style={{ color: "#2f3a33", fontSize: 16, fontWeight: "600" }}>{person.name}</Text>
                <Text style={{ color: "#6b756f", marginTop: 4 }}>{person.email}</Text>
                {!!person.postcode && <Text style={{ color: "#6b756f", marginTop: 2 }}>{person.postcode}</Text>}
              </View>
              <View style={{ alignItems: "flex-end", gap: 8 }}>
                <Chip compact>{person.role}</Chip>
                <Button compact onPress={() => changeRole(person)}>Cycle role</Button>
              </View>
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

import React, { useState } from "react";
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  TextInput,
  KeyboardAvoidingView,
  Platform,
} from "react-native";
import { Button, Card } from "react-native-paper";
import { MaterialCommunityIcons as Icon } from "@expo/vector-icons";
import Toast from "react-native-toast-message";
import { useAuth } from "../store/AuthContext";
import { styles } from "../styles/ManageProfileScreen.styles";

export default function ManageProfileScreen({ navigation }) {
  const { user, updateProfile } = useAuth();
  const [name, setName] = useState(user?.name || "");
  const [postcode, setPostcode] = useState(user?.postcode || "");

  const handleSave = async () => {
    if (!name.trim() || !postcode.trim()) {
      Toast.show({
        type: "error",
        text1: "Missing details",
        text2: "Name and postcode are required.",
      });
      return;
    }
    const result = await updateProfile({ name: name.trim(), postcode: postcode.trim() });
    if (!result.success) {
      Toast.show({
        type: "error",
        text1: "Update failed",
        text2: result.error || "Please try again.",
      });
      return;
    }
    Toast.show({ type: "success", text1: "Profile updated" });
    navigation.goBack();
  };

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity
          style={styles.backButton}
          onPress={() => navigation.goBack()}
        >
          <Icon name="arrow-left" size={24} color="#2f3a33" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Manage Profile</Text>
        <View style={{ width: 24 }} />
      </View>
      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : "height"}
        style={styles.flexGrow}
      >
        <ScrollView
          style={styles.content}
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled"
        >
          <Card style={styles.card}>
            <Card.Content>
              <Text style={styles.fieldLabel}>Full Name</Text>
              <TextInput
                style={styles.input}
                value={name}
                onChangeText={setName}
                placeholder="Full name"
                autoCapitalize="words"
              />
              <Text style={styles.fieldLabel}>Email</Text>
              <TextInput
                style={[styles.input, styles.inputDisabled]}
                value={user?.email || ""}
                editable={false}
              />
              <Text style={styles.fieldLabel}>Postcode</Text>
              <TextInput
                style={styles.input}
                value={postcode}
                onChangeText={setPostcode}
                placeholder="Postcode"
                autoCapitalize="characters"
              />
              <Button
                mode="contained"
                buttonColor="#7fbfb0"
                style={styles.saveButton}
                onPress={handleSave}
              >
                Save Profile
              </Button>
            </Card.Content>
          </Card>
        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
}

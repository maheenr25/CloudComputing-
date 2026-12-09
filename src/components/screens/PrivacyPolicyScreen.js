import React from "react";
import { View, Text, TouchableOpacity } from "react-native";
import { useAuth } from "../store/AuthContext";
import { styles } from "../styles/PolicyScreen.styles";

export default function PrivacyPolicyScreen({ navigation }) {
  const { user } = useAuth();
  const returnToApp = () => {
    const screen =
      user?.role === "admin"
        ? "AdminDashboard"
        : user?.role === "provider"
        ? "ProviderDashboard"
        : user?.role === "consumer"
        ? "ConsumerDashboard"
        : "Login";

    navigation.reset({ index: 0, routes: [{ name: screen }] });
  };

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={returnToApp}>
          <Text style={styles.backText}>Back</Text>
        </TouchableOpacity>
        <Text style={styles.title}>Privacy Policy</Text>
      </View>
      <View style={styles.content}>
        <Text style={styles.bodyText}>
          FlexiTask uses your name, email address, account type and postcode to
          provide account access, display profiles and help you find nearby
          services. Booking and message details are used to operate the service
          booking features.
          {"\n\n"}
          Account, booking, service, message and simulated payment records are
          stored in the project's configured Supabase instance. Do not enter
          card numbers, bank details, identity documents or other sensitive
          information; the application does not need or process them.
          {"\n\n"}
          The payment feature is a coursework simulation and does not send
          payment information to a payment processor. Only configure this app
          with public Supabase URL and anon-key environment variables. Contact
          the project administrator to request account data changes or removal.
        </Text>
      </View>
    </View>
  );
}

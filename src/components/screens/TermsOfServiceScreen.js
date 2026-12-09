import React from "react";
import { View, Text, TouchableOpacity } from "react-native";
import { useAuth } from "../store/AuthContext";
import { styles } from "../styles/PolicyScreen.styles";

export default function TermsOfServiceScreen({ navigation }) {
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
        <Text style={styles.title}>Terms of Service</Text>
      </View>
      <View style={styles.content}>
        <Text style={styles.bodyText}>
          FlexiTask helps consumers find and request services from independent
          providers. Users are responsible for providing accurate account,
          postcode, service and booking information and for communicating
          respectfully through the app.
          {"\n\n"}
          Booking requests are subject to provider acceptance. The payment
          workflow in this coursework application is simulated: it records a
          full payment status for demonstration only and does not charge a card,
          hold funds or transfer money to a provider.
          {"\n\n"}
          Keep your sign-in credentials private. Do not use the app to post
          unlawful, abusive or misleading content. Features and availability
          may change as the application is developed.
        </Text>
      </View>
    </View>
  );
}

import "react-native-gesture-handler";
import React from "react";
import { LogBox } from "react-native";
import { NavigationContainer } from "@react-navigation/native";
import { createStackNavigator } from "@react-navigation/stack";
import { Provider as PaperProvider } from "react-native-paper";
import Toast from "react-native-toast-message";
import { AuthProvider, useAuth } from "./src/components/store/AuthContext";
import { AppDataProvider } from "./src/components/store/AppDataContext";
import LoginScreen from "./src/components/screens/LoginScreen";
import AdminDashboard from "./src/components/screens/AdminDashboard";
import ProviderDashboard from "./src/components/screens/ProviderDashboard";
import ConsumerDashboard from "./src/components/screens/ConsumerDashboard";
import MessagingScreen from "./src/components/screens/MessagingScreen";
import PaymentScreen from "./src/components/screens/PaymentScreen";
import ProviderProfileScreen from "./src/components/screens/ProviderProfileScreen";
import ProviderRequestsScreen from "./src/components/screens/ProviderRequestsScreen";
import AdminUsersScreen from "./src/components/screens/AdminUsersScreen";
import AdminServicesScreen from "./src/components/screens/AdminServicesScreen";
import AdminStatisticsScreen from "./src/components/screens/AdminStatisticsScreen";
import AdminSummaryScreen from "./src/components/screens/AdminSummaryScreen";
import AdminProfileScreen from "./src/components/screens/AdminProfileScreen";
import ManageProfileScreen from "./src/components/screens/ManageProfileScreen";
import ProfileScreen from "./src/components/screens/ProfileScreen";
import ConsumerProfileScreen from "./src/components/screens/ConsumerProfileScreen";
import ServiceDetailsScreen from "./src/components/screens/ServiceDetailsScreen";
import BookingDetailsScreen from "./src/components/screens/BookingDetailsScreen";
import ActivityScreen from "./src/components/screens/ActivityScreen";
import TermsOfServiceScreen from "./src/components/screens/TermsOfServiceScreen";
import PrivacyPolicyScreen from "./src/components/screens/PrivacyPolicyScreen";
import { flexiTaskTheme } from "./src/components/styles/theme";

LogBox.ignoreLogs([
  "InteractionManager",
  "Non-serializable values were found in the navigation state",
]);

const Stack = createStackNavigator();

function AppNavigator() {
  const { user, loading } = useAuth();

  if (loading) {
    return null;
  }

  const initialRouteName = !user
    ? "Login"
    : user.role === "admin"
    ? "AdminDashboard"
    : user.role === "provider"
    ? "ProviderDashboard"
    : "ConsumerDashboard";

  return (
    <Stack.Navigator
      initialRouteName={initialRouteName}
      screenOptions={{ headerShown: false, headerMode: "float" }}
    >
      <Stack.Screen
        name="TermsOfService"
        component={TermsOfServiceScreen}
      />
      <Stack.Screen
        name="PrivacyPolicy"
        component={PrivacyPolicyScreen}
      />
      {!user ? (
        <Stack.Screen name="Login" component={LoginScreen} />
      ) : (
        <>
          {user.role === "admin" && (
            <Stack.Screen name="AdminDashboard" component={AdminDashboard} />
          )}
          {user.role === "provider" && (
            <Stack.Screen
              name="ProviderDashboard"
              component={ProviderDashboard}
            />
          )}
          {user.role === "consumer" && (
            <Stack.Screen
              name="ConsumerDashboard"
              component={ConsumerDashboard}
            />
          )}
          <Stack.Screen name="ServiceDetails" component={ServiceDetailsScreen} />
          <Stack.Screen name="BookingDetails" component={BookingDetailsScreen} />
          <Stack.Screen name="Activity" component={ActivityScreen} />
          <Stack.Screen name="Messaging" component={MessagingScreen} />
          <Stack.Screen name="Payment" component={PaymentScreen} />
          <Stack.Screen
            name="ProviderRequests"
            component={ProviderRequestsScreen}
          />
          {user.role === "admin" && (
            <>
              <Stack.Screen name="AdminUsers" component={AdminUsersScreen} />
              <Stack.Screen
                name="AdminServices"
                component={AdminServicesScreen}
              />
              <Stack.Screen
                name="AdminStatistics"
                component={AdminStatisticsScreen}
              />
              <Stack.Screen name="AdminSummary" component={AdminSummaryScreen} />
            </>
          )}
          <Stack.Screen name="AdminProfile" component={AdminProfileScreen} />
          <Stack.Screen name="ManageProfile" component={ManageProfileScreen} />
          <Stack.Screen name="Profile" component={ProfileScreen} />
          <Stack.Screen
            name="ConsumerProfile"
            component={ConsumerProfileScreen}
          />
          <Stack.Screen
            name="ProviderProfile"
            component={ProviderProfileScreen}
          />
        </>
      )}
    </Stack.Navigator>
  );
}

export default function App() {
  return (
    <PaperProvider theme={flexiTaskTheme}>
      <AuthProvider>
        <AppDataProvider>
          <NavigationContainer>
            <AppNavigator />
          </NavigationContainer>
          <Toast />
        </AppDataProvider>
      </AuthProvider>
    </PaperProvider>
  );
}

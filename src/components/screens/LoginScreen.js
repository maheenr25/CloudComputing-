import React, { useState } from "react";
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  ActivityIndicator,
} from "react-native";
import Toast from "react-native-toast-message";
import { useAuth } from "../store/AuthContext";
import { styles } from "../styles/LoginScreen.styles";

const ROLES = ["consumer", "provider"];

export default function LoginScreen() {
  const { login, signup } = useAuth();
  const [mode, setMode] = useState("login");
  const [role, setRole] = useState("consumer");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [postcode, setPostcode] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async () => {
    if (!email.trim() || !password) {
      Toast.show({
        type: "error",
        text1: "Validation Error",
        text2: "Please enter your email and password.",
      });
      return;
    }

    if (mode === "signup") {
      if (!name.trim() || !postcode.trim()) {
        Toast.show({
          type: "error",
          text1: "Validation Error",
          text2: "Please enter your full name and postcode.",
        });
        return;
      }
      if (password !== confirmPassword) {
        Toast.show({
          type: "error",
          text1: "Password mismatch",
          text2: "Passwords do not match.",
        });
        return;
      }
      if (!ROLES.includes(role)) {
        Toast.show({
          type: "error",
          text1: "Invalid role",
          text2: "Choose consumer or provider.",
        });
        return;
      }
    }

    setLoading(true);
    try {
      const result =
        mode === "login"
          ? await login(email, password)
          : await signup(name, email, password, postcode, role);
      if (!result.success) throw new Error(result.error);

      if (mode === "login") {
        Toast.show({
          type: "success",
          text1: "Login Successful",
          text2: "Welcome back!",
        });
      } else {
        Toast.show({
          type: "success",
          text1: "Account Created",
          text2: result.requiresEmailConfirmation
            ? "Check your inbox to confirm your email before login."
            : "Your account is ready.",
        });
        setMode("login");
        setConfirmPassword("");
      }
    } catch (error) {
      Toast.show({
        type: "error",
        text1: mode === "login" ? "Login Failed" : "Signup Failed",
        text2: error.message,
      });
    } finally {
      setLoading(false);
    }
  };

  const renderInput = (label, value, onChangeText, options = {}) => (
    <View>
      <Text style={styles.label}>{label}</Text>
      <TextInput
        style={styles.input}
        value={value}
        onChangeText={onChangeText}
        placeholder={options.placeholder || label}
        autoCapitalize={options.autoCapitalize || "none"}
        keyboardType={options.keyboardType || "default"}
        secureTextEntry={Boolean(options.secureTextEntry)}
      />
    </View>
  );

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === "ios" ? "padding" : "height"}
      style={styles.container}
    >
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        keyboardShouldPersistTaps="handled"
      >
        <View style={styles.header}>
          <Text style={styles.title}>FlexiTask</Text>
          <Text style={styles.subtitle}>Service Booking Platform</Text>
        </View>

        <View style={styles.card}>
          <View style={styles.cardContent}>
            <View style={styles.toggleRow}>
              {["login", "signup"].map((item) => (
                <TouchableOpacity
                  key={item}
                  style={[
                    styles.toggleButton,
                    mode === item && styles.toggleButtonActive,
                  ]}
                  onPress={() => setMode(item)}
                >
                  <Text
                    style={[
                      styles.toggleText,
                      mode === item && styles.toggleTextActive,
                    ]}
                  >
                    {item === "login" ? "Login" : "Sign Up"}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>

            {mode === "signup" &&
              renderInput("Full Name", name, setName, {
                placeholder: "Enter your full name",
                autoCapitalize: "words",
              })}
            {renderInput("Email", email, setEmail, {
              placeholder: "Enter your email",
              keyboardType: "email-address",
            })}
            {renderInput("Password", password, setPassword, {
              placeholder: "Enter your password",
              secureTextEntry: true,
            })}
            {mode === "signup" && (
              <>
                {renderInput(
                  "Confirm Password",
                  confirmPassword,
                  setConfirmPassword,
                  { secureTextEntry: true },
                )}
                {renderInput("Postcode", postcode, setPostcode, {
                  placeholder: "Enter postcode",
                  autoCapitalize: "characters",
                })}
              </>
            )}

            {mode === "signup" && (
              <>
                <Text style={styles.label}>Account Type</Text>
                <View style={[styles.toggleRow, styles.roleButtons]}>
                  {ROLES.map((item) => (
                    <TouchableOpacity
                      key={item}
                      style={[
                        styles.toggleButton,
                        role === item && styles.toggleButtonActive,
                      ]}
                      onPress={() => setRole(item)}
                    >
                      <Text
                        style={[
                          styles.toggleText,
                          role === item && styles.toggleTextActive,
                        ]}
                      >
                        {item === "consumer" ? "Consumer" : "Provider"}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </View>
              </>
            )}

            <TouchableOpacity
              onPress={handleSubmit}
              disabled={loading}
              style={[
                styles.submitButton,
                loading && styles.submitButtonDisabled,
              ]}
            >
              {loading ? (
                <ActivityIndicator color="#fff" />
              ) : (
                <Text style={styles.submitButtonText}>
                  {mode === "login" ? "Login" : "Sign Up"}
                </Text>
              )}
            </TouchableOpacity>
          </View>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

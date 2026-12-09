import React, { useState } from "react";
import { View, Text, ScrollView, TouchableOpacity, TextInput } from "react-native";
import { Button, Card, Checkbox, Chip } from "react-native-paper";
import { MaterialCommunityIcons as Icon } from "@expo/vector-icons";
import Toast from "react-native-toast-message";
import { useAuth } from "../store/AuthContext";
import { useAppData } from "../store/AppDataContext";
import { formatCurrency, formatDate } from "../utils/formatters";
import { TimeWheelPicker } from "../components/DateTimePickers";
import {
  formatAvailability,
  formatAvailabilityForDisplay,
  parseAvailability,
  timeToMinutes,
  WEEKDAYS,
} from "../utils/availability";
import { styles } from "../styles/ProviderDashboard.styles";

const EMPTY_SERVICE = {
  name: "",
  category: "",
  description: "",
  price: "",
  duration: "",
  availabilityDays: [],
  availabilityStart: "09:00",
  availabilityEnd: "17:00",
  legacyAvailability: "",
};

export default function ProviderDashboard({ navigation }) {
  const { user, logout } = useAuth();
  const {
    bookings,
    services,
    allServices,
    updateBooking,
    createService,
    updateService,
    deleteService,
    dataError,
    loading,
  } = useAppData();
  const [formVisible, setFormVisible] = useState(false);
  const [serviceForm, setServiceForm] = useState(EMPTY_SERVICE);
  const [editingServiceId, setEditingServiceId] = useState(null);
  const myBookings = bookings.filter((item) => item.providerId === user?.id);
  const myServices = allServices.filter((item) => item.providerId === user?.id);
  const pendingCount = myBookings.filter((item) => item.status === "pending").length;
  const completedCount = myBookings.filter((item) => item.status === "completed").length;
  const simulatedEarnings = myBookings
    .filter((item) => item.status === "completed")
    .reduce((total, item) => total + Number(item.price || 0), 0);

  const saveService = async () => {
    const price = Number(serviceForm.price);
    const duration = Number(serviceForm.duration);
    const startMinutes = timeToMinutes(serviceForm.availabilityStart);
    const endMinutes = timeToMinutes(serviceForm.availabilityEnd);
    if (
      !serviceForm.name.trim() ||
      !serviceForm.category.trim() ||
      !serviceForm.description.trim() ||
      !Number.isFinite(price) ||
      price < 0 ||
      !Number.isInteger(duration) ||
      duration < 1 ||
      serviceForm.availabilityDays.length === 0 ||
      startMinutes === null ||
      endMinutes === null ||
      endMinutes <= startMinutes
    ) {
      Toast.show({
        type: "error",
        text1: "Check service details",
        text2:
          "Enter all details, choose at least one weekday, and set a valid 24-hour time range.",
      });
      return;
    }

    const serviceInput = {
      ...serviceForm,
      availability: formatAvailability(
        serviceForm.availabilityDays,
        serviceForm.availabilityStart,
        serviceForm.availabilityEnd,
      ),
      price,
      duration,
    };
    const result = editingServiceId
      ? await updateService(editingServiceId, serviceInput)
      : await createService({
          ...serviceInput,
          providerId: user.id,
        });
    if (!result.success) {
      Toast.show({ type: "error", text1: "Could not save service", text2: result.error });
      return;
    }
    setFormVisible(false);
    setServiceForm(EMPTY_SERVICE);
    setEditingServiceId(null);
    Toast.show({ type: "success", text1: "Service saved" });
  };

  const editService = (service) => {
    const availability = parseAvailability(service.availability);
    setEditingServiceId(service.id);
    setServiceForm({
      name: service.name,
      category: service.category,
      description: service.description,
      price: String(service.price),
      duration: String(service.duration),
      availabilityDays: availability?.days || [],
      availabilityStart: availability?.startTime || "09:00",
      availabilityEnd: availability?.endTime || "17:00",
      legacyAvailability: availability ? "" : service.availability,
    });
    setFormVisible(true);
  };

  const toggleAvailabilityDay = (day) => {
    setServiceForm((current) => ({
      ...current,
      availabilityDays: current.availabilityDays.includes(day)
        ? current.availabilityDays.filter((selected) => selected !== day)
        : [...current.availabilityDays, day],
    }));
  };

  const setBookingStatus = async (booking, status) => {
    const result = await updateBooking(booking.id, {
      status,
      ...(status === "completed" ? { completedAt: new Date().toISOString() } : {}),
    });
    if (!result.success) {
      Toast.show({ type: "error", text1: "Booking update failed", text2: result.error });
      return;
    }
    Toast.show({ type: "success", text1: `Booking ${status}` });
  };

  const renderField = (label, key, options = {}) => (
    <View key={key}>
      <Text style={styles.formLabel}>{label}</Text>
      <TextInput
        style={styles.input}
        value={serviceForm[key]}
        onChangeText={(value) =>
          setServiceForm((current) => ({ ...current, [key]: value }))
        }
        placeholder={label}
        keyboardType={options.keyboardType || "default"}
        multiline={Boolean(options.multiline)}
      />
    </View>
  );

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <View>
          <Text style={styles.headerTitle}>Provider Dashboard</Text>
          <Text style={styles.headerSubtitle}>Welcome, {user?.name}</Text>
          <TouchableOpacity
            style={styles.profileLink}
            onPress={() => navigation.navigate("Profile")}
          >
            <Icon name="account-circle" size={18} color="#4f8f80" />
            <Text style={styles.profileLinkText}>Profile</Text>
          </TouchableOpacity>
        </View>
        <TouchableOpacity onPress={logout}>
          <Icon name="logout" size={24} color="#2f3a33" />
        </TouchableOpacity>
        <TouchableOpacity onPress={() => navigation.navigate("Activity")} accessibilityLabel="Open activity">
          <Icon name="bell-outline" size={24} color="#4f8f80" />
        </TouchableOpacity>
      </View>
      <ScrollView style={styles.content} keyboardShouldPersistTaps="handled">
        {loading && <Text style={styles.emptyText}>Loading your FlexiTask data...</Text>}
        {!!dataError && <Text style={styles.emptyText}>Could not load data: {dataError}</Text>}
        <View style={styles.statsGrid}>
          {[
            ["Bookings", myBookings.length],
            ["Pending requests", pendingCount],
            ["Completed", completedCount],
            ["Services", myServices.length],
            ["Simulated earnings", formatCurrency(simulatedEarnings)],
          ].map(([label, value]) => (
            <View key={label} style={styles.statCard}>
              <Text style={styles.statValue}>{value}</Text>
              <Text style={styles.statLabel}>{label}</Text>
            </View>
          ))}
        </View>
        <View style={styles.quickActionsRow}>
          <TouchableOpacity
            style={[styles.quickActionCard, styles.quickActionCardPrimary]}
            onPress={() => navigation.navigate("ProviderRequests")}
          >
            <Icon name="calendar-check" size={24} color="#4f8f80" />
            <Text style={[styles.quickActionText, styles.quickActionTextPrimary]}>
              View requests
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.quickActionCard, styles.quickActionCardSecondary]}
            onPress={() => {
              setEditingServiceId(null);
              setServiceForm(EMPTY_SERVICE);
              setFormVisible((value) => !value);
            }}
          >
            <Icon name="plus-circle" size={24} color="#9a6b3f" />
            <Text style={[styles.quickActionText, styles.quickActionTextSecondary]}>
              Add service
            </Text>
          </TouchableOpacity>
        </View>

        {formVisible && (
          <Card style={styles.formCard}>
            <Card.Content>
              <Text style={styles.formTitle}>
                {editingServiceId ? "Edit Service" : "Add a Service"}
              </Text>
              {renderField("Service name", "name")}
              {renderField("Category", "category")}
              {renderField("Description", "description", { multiline: true })}
              {renderField("Price", "price", { keyboardType: "decimal-pad" })}
              {renderField("Duration (minutes)", "duration", {
                keyboardType: "number-pad",
              })}
              <Text style={styles.formLabel}>Available weekdays</Text>
              <View style={styles.availabilityDaysGrid}>
                {WEEKDAYS.map(({ key, label }) => {
                  const checked = serviceForm.availabilityDays.includes(key);
                  return (
                    <View key={key} style={styles.availabilityDay}>
                      <Checkbox
                        status={checked ? "checked" : "unchecked"}
                        onPress={() => toggleAvailabilityDay(key)}
                      />
                      <TouchableOpacity
                        accessibilityRole="checkbox"
                        accessibilityState={{ checked }}
                        onPress={() => toggleAvailabilityDay(key)}
                      >
                        <Text style={styles.availabilityDayLabel}>{label}</Text>
                      </TouchableOpacity>
                    </View>
                  );
                })}
              </View>
              {!!serviceForm.legacyAvailability && (
                <Text style={styles.legacyAvailabilityText}>
                  Previous availability: {serviceForm.legacyAvailability}
                </Text>
              )}
              <Text style={styles.formLabel}>Available hours (24-hour clock)</Text>
              <View style={styles.availabilityTimeRow}>
                <TimeWheelPicker
                  label="Start"
                  value={serviceForm.availabilityStart}
                  onChange={(value) =>
                    setServiceForm((current) => ({
                      ...current,
                      availabilityStart: value,
                    }))
                  }
                  defaultValue="09:00"
                />
                <TimeWheelPicker
                  label="End"
                  value={serviceForm.availabilityEnd}
                  onChange={(value) =>
                    setServiceForm((current) => ({
                      ...current,
                      availabilityEnd: value,
                    }))
                  }
                  defaultValue="17:00"
                />
              </View>
              <Button mode="contained" buttonColor="#7fbfb0" onPress={saveService}>
                Save service
              </Button>
              <Button
                onPress={() => {
                  setFormVisible(false);
                  setEditingServiceId(null);
                  setServiceForm(EMPTY_SERVICE);
                }}
              >
                Cancel
              </Button>
            </Card.Content>
          </Card>
        )}

        <Text style={styles.sectionTitle}>My Services</Text>
        {myServices.length ? (
          myServices.map((service) => (
            <Card key={service.id} style={styles.bookingCard}>
              <Card.Content>
                <View style={styles.bookingHeader}>
                  <View>
                    <Text style={styles.bookingTitle}>{service.name}</Text>
                    <Text style={styles.bookingDetails}>{service.category}</Text>
                    {!!service.availability && (
                      <Text style={styles.bookingDetails}>
                        {formatAvailabilityForDisplay(service.availability)}
                      </Text>
                    )}
                  </View>
                  <Chip compact>{service.isActive ? "Active" : "Archived"}</Chip>
                </View>
                <Text style={styles.bookingDate}>
                  {formatCurrency(service.price)} · {service.duration} min
                </Text>
                <View style={styles.bookingActions}>
                  <Button compact onPress={() => editService(service)}>Edit</Button>
                  {service.isActive ? (
                    <Button
                      compact
                      onPress={async () => {
                        const result = await deleteService(service.id);
                        if (!result.success) {
                          Toast.show({
                            type: "error",
                            text1: "Could not archive service",
                            text2: result.error,
                          });
                        }
                      }}
                    >
                      Archive
                    </Button>
                  ) : (
                    <Button
                      compact
                      onPress={() => updateService(service.id, { isActive: true })}
                    >
                      Restore
                    </Button>
                  )}
                </View>
              </Card.Content>
            </Card>
          ))
        ) : (
          <Text style={styles.emptyText}>No services listed yet.</Text>
        )}

        <Text style={styles.sectionTitle}>Recent Bookings</Text>
        {myBookings.slice(0, 8).map((booking) => (
          <Card key={booking.id} style={styles.bookingCard}>
            <Card.Content>
              <View style={styles.bookingHeader}>
                <View>
                  <TouchableOpacity onPress={() => navigation.navigate("BookingDetails", { bookingId: booking.id })}>
                    <Text style={styles.bookingTitle}>{booking.serviceName}</Text>
                  </TouchableOpacity>
                  <Text style={styles.bookingDetails}>
                    {booking.consumerName} · {formatDate(booking.date)} at {booking.time}
                    {booking.endTime ? `–${booking.endTime}` : ""}
                  </Text>
                </View>
                <Chip compact>{booking.status}</Chip>
              </View>
              <Text style={styles.bookingPrice}>{formatCurrency(booking.price)}</Text>
              <View style={styles.bookingActions}>
                <Button
                  compact
                  onPress={() =>
                    navigation.navigate("Messaging", {
                      receiverId: booking.consumerId,
                      bookingId: booking.id,
                    })
                  }
                >
                  Message
                </Button>
                {booking.status === "pending" && (
                  <Button
                    compact
                    mode="contained"
                    buttonColor="#7fbfb0"
                    onPress={() => setBookingStatus(booking, "accepted")}
                  >
                    Accept
                  </Button>
                )}
                {booking.status === "accepted" && booking.paymentStatus === "paid" && (
                  <Button
                    compact
                    mode="contained"
                    buttonColor="#7fbfb0"
                    onPress={() => setBookingStatus(booking, "completed")}
                  >
                    Mark complete
                  </Button>
                )}
              </View>
            </Card.Content>
          </Card>
        ))}
        {!myBookings.length && (
          <Text style={styles.emptyText}>No bookings yet.</Text>
        )}
      </ScrollView>
    </View>
  );
}

import React, { useEffect, useMemo, useState } from "react";
import { View, Text, ScrollView, TouchableOpacity } from "react-native";
import { Button, Card, Chip, Searchbar, TextInput } from "react-native-paper";
import { MaterialCommunityIcons as Icon } from "@expo/vector-icons";
import Toast from "react-native-toast-message";
import { useAuth } from "../store/AuthContext";
import { useAppData } from "../store/AppDataContext";
import { apiRequest } from "../config/apiClient";
import { formatCurrency, formatDate } from "../utils/formatters";
import { CalendarDatePicker, TimeWheelPicker } from "../components/DateTimePickers";
import {
  WEEKDAYS,
  formatAvailabilityForDisplay,
  getWeekdayKey,
  parseAvailability,
  parseDisplayDate,
  timeToMinutes,
} from "../utils/availability";
import { styles } from "../styles/ConsumerDashboard.styles";

const TIME_FILTERS = [
  { key: "morning", label: "Morning", start: 6 * 60, end: 12 * 60 },
  { key: "afternoon", label: "Afternoon", start: 12 * 60, end: 17 * 60 },
  { key: "evening", label: "Evening", start: 17 * 60, end: 24 * 60 },
];

export default function ConsumerDashboard({ navigation, route }) {
  const { user, logout } = useAuth();
  const { users, services, bookings, createBooking, updateBooking, dataError, loading } =
    useAppData();
  const [activeTab, setActiveTab] = useState("explore");
  const [searchQuery, setSearchQuery] = useState("");
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [dayFilter, setDayFilter] = useState("");
  const [timeFilter, setTimeFilter] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("");
  const [nearbyPostcode, setNearbyPostcode] = useState(user?.postcode || "");
  const [nearbyServices, setNearbyServices] = useState([]);
  const [nearbyLoading, setNearbyLoading] = useState(false);
  const [nearbyError, setNearbyError] = useState("");
  const [bookingService, setBookingService] = useState(null);
  const [bookingDate, setBookingDate] = useState("");
  const [bookingStartTime, setBookingStartTime] = useState("");
  const [bookingEndTime, setBookingEndTime] = useState("");
  const myBookings = bookings.filter((item) => item.consumerId === user?.id);

  useEffect(() => {
    const service = services.find((item) => item.id === route?.params?.serviceId);
    if (!service) return;
    setActiveTab("explore");
    setBookingService(service);
    navigation.setParams({ serviceId: undefined });
  }, [navigation, route?.params?.serviceId, services]);

  const categories = useMemo(
    () => [...new Set(services.map((service) => service.category).filter(Boolean))].sort(),
    [services],
  );

  const filteredServices = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    const selectedTime = TIME_FILTERS.find((item) => item.key === timeFilter);
    return services.filter((service) => {
      const matchesSearch =
        !query ||
        [service.name, service.category, service.providerName, service.description]
          .some((value) => String(value || "").toLowerCase().includes(query));
      const matchesCategory = !categoryFilter || service.category === categoryFilter;
      const availability = parseAvailability(service.availability);
      const matchesDay = !dayFilter || availability?.days.includes(dayFilter);
      const matchesTime =
        !selectedTime ||
        (availability &&
          timeToMinutes(availability.startTime) < selectedTime.end &&
          timeToMinutes(availability.endTime) > selectedTime.start);
      return matchesSearch && matchesCategory && matchesDay && matchesTime;
    });
  }, [categoryFilter, dayFilter, searchQuery, services, timeFilter]);

  const activeFilterCount = [dayFilter, timeFilter, categoryFilter].filter(Boolean).length;

  const clearFilters = () => {
    setDayFilter("");
    setTimeFilter("");
    setCategoryFilter("");
  };

  const searchNearbyServices = async (postcodeValue = nearbyPostcode) => {
    const postcode = String(postcodeValue || "").trim();
    if (!postcode) {
      setNearbyServices([]);
      setNearbyError("Enter your postcode to find nearby services.");
      return;
    }
    setNearbyLoading(true);
    setNearbyError("");
    try {
      const response = await apiRequest(
        `/api/location/nearby?postcode=${encodeURIComponent(postcode)}&radius_km=10`,
      );
      setNearbyServices(response.data || []);
    } catch (error) {
      setNearbyServices([]);
      setNearbyError(error.message);
    } finally {
      setNearbyLoading(false);
    }
  };

  useEffect(() => {
    if (!user?.postcode) return;
    setNearbyPostcode(user.postcode);
    searchNearbyServices(user.postcode);
  }, [user?.postcode]);

  const confirmBooking = async () => {
    const startMinutes = timeToMinutes(bookingStartTime);
    const endMinutes = timeToMinutes(bookingEndTime);
    const selectedDate = parseDisplayDate(bookingDate);
    if (
      !bookingService ||
      !selectedDate ||
      startMinutes === null ||
      endMinutes === null ||
      endMinutes <= startMinutes
    ) {
      Toast.show({
        type: "error",
        text1: "Check booking details",
        text2: "Choose a valid date and a start/end time in 24-hour format.",
      });
      return;
    }

    const availability = parseAvailability(bookingService.availability);
    if (availability) {
      const availableStart = timeToMinutes(availability.startTime);
      const availableEnd = timeToMinutes(availability.endTime);
      if (
        !availability.days.includes(getWeekdayKey(selectedDate)) ||
        startMinutes < availableStart ||
        endMinutes > availableEnd
      ) {
        Toast.show({
          type: "error",
          text1: "Outside provider availability",
          text2: `${availability.days.join(", ")} · ${availability.startTime}–${availability.endTime}`,
        });
        return;
      }
    }

    const result = await createBooking({
      serviceId: bookingService.id,
      providerId: bookingService.providerId,
      consumerId: user.id,
      date: bookingDate,
      startTime: bookingStartTime,
      endTime: bookingEndTime,
      price: bookingService.price,
    });
    if (!result.success) {
      Toast.show({ type: "error", text1: "Booking failed", text2: result.error });
      return;
    }
    setBookingService(null);
    setBookingDate("");
    setBookingStartTime("");
    setBookingEndTime("");
    setActiveTab("bookings");
    Toast.show({
      type: "success",
      text1: "Booking request sent",
      text2: "Your provider will respond to your request.",
    });
  };

  const openProviderProfile = (providerId) => {
    const providerPreview = users.find((profile) => profile.id === providerId);
    navigation.navigate("ProviderProfile", { providerId, providerPreview });
  };

  const renderService = (service) => (
    <Card key={service.id} style={styles.serviceCard}>
      <Card.Content>
        <View style={styles.serviceHeader}>
          <TouchableOpacity onPress={() => navigation.navigate("ServiceDetails", { serviceId: service.id })}>
            <Text style={styles.serviceName}>{service.name}</Text>
          </TouchableOpacity>
          <Chip compact>{service.category}</Chip>
        </View>
        <TouchableOpacity
          style={styles.providerProfileLink}
          onPress={() => openProviderProfile(service.providerId)}
        >
          <Icon name="account-circle-outline" size={18} color="#4f8f80" />
          <Text style={styles.providerProfileLinkText}>{service.providerName}</Text>
        </TouchableOpacity>
        {!!service.description && (
          <Text style={styles.serviceDescription}>{service.description}</Text>
        )}
        <View style={styles.serviceStats}>
          <View style={styles.statItem}>
            <Icon name="map-marker-outline" size={16} color="#6b756f" />
            <Text style={styles.statText}>
              {service.providerPostcode || "Postcode not listed"}
            </Text>
          </View>
          {!!service.availability && (
            <View style={styles.statItem}>
              <Icon name="calendar-clock" size={16} color="#6b756f" />
              <Text style={styles.statText}>
                {formatAvailabilityForDisplay(service.availability)}
              </Text>
            </View>
          )}
        </View>
        <View style={styles.serviceFooter}>
          <Text style={styles.price}>{formatCurrency(service.price)}</Text>
          <Button
            mode="contained"
            buttonColor="#7fbfb0"
            onPress={() => {
              setBookingDate("");
              setBookingStartTime("");
              setBookingEndTime("");
              setBookingService(service);
            }}
          >
            Request booking
          </Button>
        </View>
      </Card.Content>
    </Card>
  );

  const renderNearbyService = (service) => (
    <TouchableOpacity
      key={service.id}
      style={styles.nearbyResultCard}
      onPress={() => navigation.navigate("ServiceDetails", { serviceId: service.id })}
    >
      <View style={styles.nearbyResultInfo}>
        <Text style={styles.nearbyResultName}>{service.name}</Text>
        <Text style={styles.nearbyResultMeta}>
          {service.category || "Service"} · {service.provider_postcode || "Provider postcode available"}
        </Text>
      </View>
      <Text style={styles.nearbyDistance}>{Number(service.distance_km).toFixed(2)} km</Text>
    </TouchableOpacity>
  );

  const renderBooking = (booking) => (
    <Card key={booking.id} style={styles.bookingCard}>
      <Card.Content>
        <View style={styles.bookingHeader}>
          <View style={styles.bookingInfo}>
            <TouchableOpacity onPress={() => navigation.navigate("BookingDetails", { bookingId: booking.id })}>
              <Text style={styles.bookingTitle}>{booking.serviceName}</Text>
            </TouchableOpacity>
            <Text style={styles.bookingProvider}>
              Provider: {booking.providerName}
            </Text>
            <Text style={styles.detailText}>
              {formatDate(booking.date)} · {booking.time}
              {booking.endTime ? `–${booking.endTime}` : ""}
            </Text>
          </View>
          <Chip compact>{booking.status}</Chip>
        </View>
        <View style={styles.bookingFooter}>
          <Text style={styles.bookingPrice}>{formatCurrency(booking.price)}</Text>
          <View style={styles.bookingActions}>
            <Button
              compact
              onPress={() =>
                navigation.navigate("Messaging", {
                  receiverId: booking.providerId,
                  bookingId: booking.id,
                })
              }
            >
              Message
            </Button>
            {booking.paymentStatus !== "paid" && booking.status === "accepted" && (
              <Button
                compact
                mode="contained"
                buttonColor="#7fbfb0"
                onPress={() => navigation.navigate("Payment", { booking })}
              >
                Pay full amount
              </Button>
            )}
            {(booking.status === "pending" ||
              (booking.status === "accepted" && booking.paymentStatus !== "paid")) && (
              <Button
                compact
                onPress={async () => {
                  const result = await updateBooking(booking.id, { status: "cancelled" });
                  if (!result.success) {
                    Toast.show({
                      type: "error",
                      text1: "Cancellation failed",
                      text2: result.error,
                    });
                    return;
                  }
                  Toast.show({ type: "success", text1: "Booking cancelled" });
                }}
              >
                Cancel booking
              </Button>
            )}
          </View>
        </View>
        <View style={styles.paymentStatus}>
          <Text style={styles.paymentLabel}>Payment</Text>
          <Text style={styles.paymentLabel}>
            {booking.paymentStatus === "paid" ? "Paid" : "Not paid"}
          </Text>
        </View>
      </Card.Content>
    </Card>
  );

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <View>
          <Text style={styles.headerTitle}>Consumer Dashboard</Text>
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
      <View style={styles.tabs}>
        {["explore", "bookings"].map((tab) => (
          <TouchableOpacity
            key={tab}
            style={[styles.tab, activeTab === tab && styles.activeTab]}
            onPress={() => setActiveTab(tab)}
          >
            <Text style={[styles.tabText, activeTab === tab && styles.activeTabText]}>
              {tab === "explore" ? "Explore Services" : "My Bookings"}
            </Text>
          </TouchableOpacity>
        ))}
      </View>
      <ScrollView style={styles.content} keyboardShouldPersistTaps="handled">
        {loading && <Text style={styles.emptyText}>Loading your FlexiTask data...</Text>}
        {!!dataError && <Text style={styles.emptyText}>Could not load data: {dataError}</Text>}
        {activeTab === "explore" ? (
          <>
            <View style={styles.searchFilterRow}>
              <Searchbar
                placeholder="Search services..."
                value={searchQuery}
                onChangeText={setSearchQuery}
                style={styles.searchBar}
              />
              <Chip
                selected={filtersOpen}
                onPress={() => setFiltersOpen((value) => !value)}
                icon="filter-variant"
              >
                Filters{activeFilterCount ? ` (${activeFilterCount})` : ""}
              </Chip>
            </View>
            <Text style={styles.filterPanelLabel}>
              {activeFilterCount
                ? `${filteredServices.length} service${filteredServices.length === 1 ? "" : "s"} match your filters`
                : "Browse all available services"}
            </Text>
            {filtersOpen && (
              <Card style={styles.filterPanelCard}>
                <Card.Content>
                  <Text style={styles.filterPanelLabel}>Day available</Text>
                  <View style={styles.filterChipRow}>
                    <Chip compact selected={!dayFilter} onPress={() => setDayFilter("")} style={styles.filterChip}>
                      Any day
                    </Chip>
                    {WEEKDAYS.map(({ key, label }) => (
                      <Chip
                        key={key}
                        compact
                        selected={dayFilter === key}
                        onPress={() => setDayFilter(dayFilter === key ? "" : key)}
                        style={styles.filterChip}
                      >
                        {label}
                      </Chip>
                    ))}
                  </View>
                  <Text style={styles.filterPanelLabel}>Time available</Text>
                  <View style={styles.filterChipRow}>
                    <Chip compact selected={!timeFilter} onPress={() => setTimeFilter("")} style={styles.filterChip}>
                      Any time
                    </Chip>
                    {TIME_FILTERS.map((item) => (
                      <Chip
                        key={item.key}
                        compact
                        selected={timeFilter === item.key}
                        onPress={() => setTimeFilter(timeFilter === item.key ? "" : item.key)}
                        style={styles.filterChip}
                      >
                        {item.label}
                      </Chip>
                    ))}
                  </View>
                  <Text style={styles.filterPanelLabel}>Service category</Text>
                  <View style={styles.filterChipRow}>
                    <Chip compact selected={!categoryFilter} onPress={() => setCategoryFilter("")} style={styles.filterChip}>
                      All categories
                    </Chip>
                    {categories.map((category) => (
                      <Chip
                        key={category}
                        compact
                        selected={categoryFilter === category}
                        onPress={() => setCategoryFilter(categoryFilter === category ? "" : category)}
                        style={styles.filterChip}
                      >
                        {category}
                      </Chip>
                    ))}
                  </View>
                  <View style={styles.filterActionsRow}>
                    <Button compact onPress={clearFilters}>Clear filters</Button>
                  </View>
                </Card.Content>
              </Card>
            )}
            <Card style={styles.nearbySectionCard}>
              <Card.Content>
                <Text style={styles.nearbyTitle}>Nearby services</Text>
                <Text style={styles.nearbyHint}>
                  Find active services within 10 km of a UK postcode.
                </Text>
                <View style={styles.nearbyInputRow}>
                  <TextInput
                    label="Postcode"
                    value={nearbyPostcode}
                    onChangeText={setNearbyPostcode}
                    autoCapitalize="characters"
                    mode="outlined"
                    style={styles.nearbyInput}
                  />
                  <Button
                    mode="contained"
                    buttonColor="#7fbfb0"
                    onPress={() => searchNearbyServices()}
                    loading={nearbyLoading}
                    disabled={nearbyLoading}
                  >
                    Find nearby
                  </Button>
                </View>
                {!!nearbyError && <Text style={styles.emptyText}>{nearbyError}</Text>}
                {!nearbyLoading && !nearbyError && nearbyServices.length === 0 && (
                  <Text style={styles.nearbyHint}>No nearby services found yet.</Text>
                )}
                {!!nearbyServices.length && (
                  <View>
                    <Text style={styles.filterPanelLabel}>
                      {nearbyServices.length} nearby service{nearbyServices.length === 1 ? "" : "s"}
                    </Text>
                    {nearbyServices.map(renderNearbyService)}
                  </View>
                )}
              </Card.Content>
            </Card>
            {bookingService && (
              <Card style={styles.bookingPickerCard}>
                <Card.Content>
                  <Text style={styles.bookingTitle}>
                    Request {bookingService.name}
                  </Text>
                  <Text style={styles.bookingPickerService}>
                    Select a date and time range. Times use the 24-hour clock.
                  </Text>
                  <CalendarDatePicker
                    label="Booking date"
                    value={bookingDate}
                    onChange={setBookingDate}
                  />
                  <View style={styles.bookingPickerTimeRow}>
                    <TimeWheelPicker
                      label="Start time"
                      value={bookingStartTime}
                      onChange={setBookingStartTime}
                      defaultValue="09:00"
                    />
                    <TimeWheelPicker
                      label="End time"
                      value={bookingEndTime}
                      onChange={setBookingEndTime}
                      defaultValue="10:00"
                    />
                  </View>
                  <View style={styles.bookingPickerActions}>
                    <Button
                      onPress={() => {
                        setBookingService(null);
                        setBookingDate("");
                        setBookingStartTime("");
                        setBookingEndTime("");
                      }}
                    >
                      Cancel
                    </Button>
                    <Button mode="contained" buttonColor="#7fbfb0" onPress={confirmBooking}>
                      Send request
                    </Button>
                  </View>
                </Card.Content>
              </Card>
            )}
            {filteredServices.length ? (
              filteredServices.map(renderService)
            ) : (
              <Text style={styles.emptyText}>
                No services match your search and filters.
              </Text>
            )}
          </>
        ) : myBookings.length ? (
          myBookings.map(renderBooking)
        ) : (
          <Text style={styles.emptyText}>No bookings yet.</Text>
        )}
      </ScrollView>
    </View>
  );
}

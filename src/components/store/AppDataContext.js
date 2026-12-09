import React, {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import { supabase } from "../config/supabaseClient";
import { apiRequest } from "../config/apiClient";
import { useAuth } from "./AuthContext";

const AppDataContext = createContext(null);
const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const mapProfile = (row) => ({
  id: row.id,
  name: row.name || "",
  email: row.email || "",
  role: row.role || "consumer",
  postcode: row.postcode || "",
});

const mapService = (row, profilesById) => {
  const provider = profilesById.get(row.provider_id);
  return {
    id: row.id,
    name: row.name || "",
    category: row.category || "",
    description: row.description || "",
    price: Number(row.price || 0),
    duration: Number(row.duration_minutes || 0),
    durationMinutes: Number(row.duration_minutes || 0),
    availability: row.availability_text || "",
    availabilityText: row.availability_text || "",
    providerId: row.provider_id,
    providerName: provider?.name || "Unknown provider",
    providerPostcode: provider?.postcode || "",
    createdAt: row.created_at || "",
    isActive: Boolean(row.is_active),
  };
};

const mapBooking = (row, profilesById, servicesById, paymentsByBookingId) => {
  const service = servicesById.get(row.service_id);
  const provider = profilesById.get(row.provider_id);
  const consumer = profilesById.get(row.consumer_id);
  const payment = paymentsByBookingId.get(row.id);
  return {
    id: row.id,
    serviceId: row.service_id,
    serviceName: service?.name || "Unknown service",
    providerId: row.provider_id,
    providerName: provider?.name || "Unknown provider",
    consumerId: row.consumer_id,
    consumerName: consumer?.name || "Unknown customer",
    date: row.booking_date || "",
    time: String(row.booking_time || "").slice(0, 5),
    endTime: String(row.booking_end_time || "").slice(0, 5),
    status: row.status || "pending",
    price: Number(row.price || 0),
    paymentStatus: payment?.status || "pending",
    completedAt: row.completed_at || "",
    createdAt: row.created_at || "",
  };
};

const mapMessage = (row, profilesById) => ({
  id: row.id,
  senderId: row.sender_id,
  receiverId: row.receiver_id,
  senderName: profilesById.get(row.sender_id)?.name || "Unknown",
  receiverName: profilesById.get(row.receiver_id)?.name || "Unknown",
  content: row.content || "",
  timestamp: row.created_at || "",
  read: Boolean(row.read_at),
  bookingId: row.booking_id || null,
});

const mapPayment = (row, profilesById, bookingsById) => {
  const booking = bookingsById.get(row.booking_id);
  return {
    id: row.id,
    bookingId: row.booking_id,
    serviceName: booking?.serviceName || "Unknown service",
    providerId: row.payee_id,
    providerName: profilesById.get(row.payee_id)?.name || "Unknown provider",
    consumerId: row.payer_id,
    consumerName: profilesById.get(row.payer_id)?.name || "Unknown customer",
    price: Number(row.amount || 0),
    paymentStatus: row.status || "pending",
    transactionReference: row.transaction_reference || "",
    simulated: Boolean(row.simulated),
    paidAt: row.paid_at || "",
  };
};

const toDate = (value) => {
  const raw = String(value || "").trim();
  if (/^\d{4}-\d{2}-\d{2}$/.test(raw)) return raw;
  const match = /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/.exec(raw);
  if (!match) return null;
  const [, dayText, monthText, yearText] = match;
  const date = new Date(Date.UTC(+yearText, +monthText - 1, +dayText));
  if (
    date.getUTCFullYear() !== +yearText ||
    date.getUTCMonth() !== +monthText - 1 ||
    date.getUTCDate() !== +dayText
  ) {
    return null;
  }
  return `${yearText}-${monthText.padStart(2, "0")}-${dayText.padStart(2, "0")}`;
};

const toTime = (value) => {
  const raw = String(value || "").trim();
  const twentyFourHour = /^([01]?\d|2[0-3]):([0-5]\d)(?::[0-5]\d)?$/.exec(
    raw,
  );
  if (twentyFourHour) {
    return `${twentyFourHour[1].padStart(2, "0")}:${twentyFourHour[2]}:00`;
  }
  const twelveHour = /^(\d{1,2}):([0-5]\d)\s*(AM|PM)$/i.exec(raw);
  if (!twelveHour) return null;
  let hour = Number(twelveHour[1]);
  if (twelveHour[3].toUpperCase() === "PM" && hour < 12) hour += 12;
  if (twelveHour[3].toUpperCase() === "AM" && hour === 12) hour = 0;
  return `${String(hour).padStart(2, "0")}:${twelveHour[2]}:00`;
};

export const AppDataProvider = ({ children }) => {
  const { user } = useAuth();
  const [profiles, setProfiles] = useState([]);
  const [services, setServices] = useState([]);
  const [bookings, setBookings] = useState([]);
  const [messages, setMessages] = useState([]);
  const [messageError, setMessageError] = useState(null);
  const [dataError, setDataError] = useState(null);
  const [payments, setPayments] = useState([]);
  const [loading, setLoading] = useState(true);

  const refreshData = async () => {
    if (!user?.id) {
      setProfiles([]);
      setServices([]);
      setBookings([]);
      setMessages([]);
      setMessageError(null);
      setDataError(null);
      setPayments([]);
      setLoading(false);
      return;
    }

    setLoading(true);
    setDataError(null);
    try {
      const profilesRequest =
        user.role === "admin"
          ? apiRequest("/api/admin/users")
          : supabase.from("profile_directory").select("id, name, role, postcode");
      const [initialProfilesRes, servicesResponse, bookingsResponse, paymentsResponse] =
        await Promise.all([
          profilesRequest,
          apiRequest("/api/services"),
          apiRequest("/api/bookings"),
          apiRequest("/api/payments"),
        ]);
      let profilesRes =
        user.role === "admin"
          ? { data: initialProfilesRes?.data || [], error: null }
          : initialProfilesRes;
      if (
        user.role !== "admin" &&
        profilesRes.error &&
        (profilesRes.error.code === "PGRST205" ||
          profilesRes.error.message?.includes(
            "Could not find the table 'public.profile_directory'",
          ))
      ) {
        profilesRes = await supabase
          .from("profiles")
          .select("id, name, email, role, postcode");
      }
      if (profilesRes.error) throw new Error(profilesRes.error.message);

      const nextProfiles = (profilesRes.data || []).map((row) =>
        mapProfile({
          ...row,
          email: row.email || (row.id === user.id ? user.email : ""),
        }),
      );
      const profilesById = new Map(
        nextProfiles.map((profile) => [profile.id, profile]),
      );
      const serviceRows = servicesResponse.data || [];
      const servicesById = new Map(
        serviceRows.map((row) => [row.id, mapService(row, profilesById)]),
      );
      const paymentRows = paymentsResponse.data || [];
      const paymentsByBookingId = new Map();
      for (const payment of paymentRows) {
        const current = paymentsByBookingId.get(payment.booking_id);
        if (!current || payment.status === "paid") {
          paymentsByBookingId.set(payment.booking_id, payment);
        }
      }
      const bookingRows = bookingsResponse.data || [];
      const bookingViews = bookingRows.map((row) =>
        mapBooking(row, profilesById, servicesById, paymentsByBookingId),
      );
      const bookingsById = new Map(
        bookingViews.map((booking) => [booking.id, booking]),
      );

      setProfiles(nextProfiles);
      setServices(serviceRows.map((row) => mapService(row, profilesById)));
      setBookings(bookingViews);
      setPayments(
        paymentRows.map((row) => mapPayment(row, profilesById, bookingsById)),
      );

      try {
        const messagesRes = await apiRequest("/api/messages");
        setMessages(
          (messagesRes?.data || []).map((row) => mapMessage(row, profilesById)),
        );
        setMessageError(null);
      } catch (error) {
        console.error("Failed to load messages from the REST API:", error);
        setMessages([]);
        setMessageError(error.message);
      }
    } catch (error) {
      console.error("Failed to load FlexiTask data:", error);
      setDataError(error.message);
      setProfiles([]);
      setServices([]);
      setBookings([]);
      setMessages([]);
      setMessageError(null);
      setPayments([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    refreshData();
  }, [user?.id, user?.role]);

  useEffect(() => {
    if (!user?.id || !UUID_REGEX.test(user.id)) return undefined;
    const channel = supabase
      .channel(`app-data-${user.id}`)
      .on("postgres_changes", { event: "*", schema: "public" }, refreshData)
      .subscribe();
    return () => {
      supabase.removeChannel(channel);
    };
  }, [user?.id, user?.role]);

  const users = useMemo(() => profiles, [profiles]);
  const allServices = useMemo(() => services, [services]);

  const updateBooking = async (bookingId, updates) => {
    try {
      if (!updates.status) throw new Error("A booking status is required.");
      await apiRequest(`/api/bookings/${bookingId}`, {
        method: "PATCH",
        body: { status: updates.status },
      });
      await refreshData();
      return { success: true };
    } catch (error) {
      console.error("Update booking error:", error);
      return { success: false, error: error.message };
    }
  };

  const createBooking = async (input) => {
    try {
      const bookingDate = toDate(input.date);
      const bookingTime = toTime(input.startTime || input.time);
      const bookingEndTime = toTime(input.endTime);
      if (
        !bookingDate ||
        !bookingTime ||
        !bookingEndTime ||
        bookingEndTime <= bookingTime
      ) {
        throw new Error(
          "Enter a valid booking date and start/end time, with the end later than the start.",
        );
      }
      await apiRequest("/api/bookings", {
        method: "POST",
        body: {
          service_id: input.serviceId,
          booking_date: bookingDate,
          booking_time: bookingTime,
          booking_end_time: bookingEndTime,
        },
      });
      await refreshData();
      return { success: true };
    } catch (error) {
      console.error("Create booking error:", error);
      return { success: false, error: error.message };
    }
  };

  const createMessage = async (input) => {
    try {
      await apiRequest("/api/messages", {
        method: "POST",
        body: {
          receiver_id: input.receiverId,
          booking_id: input.bookingId || null,
          content: String(input.content || "").trim(),
        },
      });
      await refreshData();
      return { success: true };
    } catch (error) {
      console.error("Create message error:", error);
      return { success: false, error: error.message };
    }
  };

  const createService = async (input) => {
    try {
      await apiRequest("/api/services", {
        method: "POST",
        body: {
          name: input.name,
          category: input.category,
          description: input.description,
          price: Number(input.price),
          duration_minutes: Number(input.durationMinutes || input.duration),
          availability_text: input.availability || input.availabilityText || "",
        },
      });
      await refreshData();
      return { success: true };
    } catch (error) {
      console.error("Create service error:", error);
      return { success: false, error: error.message };
    }
  };

  const updateService = async (serviceId, updates) => {
    try {
      const payload = {};
      if (updates.name !== undefined) payload.name = updates.name;
      if (updates.category !== undefined) payload.category = updates.category;
      if (updates.description !== undefined) payload.description = updates.description;
      if (updates.price !== undefined) payload.price = Number(updates.price);
      if (updates.duration !== undefined || updates.durationMinutes !== undefined) {
        payload.duration_minutes = Number(
          updates.durationMinutes ?? updates.duration,
        );
      }
      if (updates.availability !== undefined) {
        payload.availability_text = updates.availability;
      }
      if (updates.isActive !== undefined) payload.is_active = updates.isActive;
      await apiRequest(`/api/services/${serviceId}`, {
        method: "PATCH",
        body: payload,
      });
      await refreshData();
      return { success: true };
    } catch (error) {
      console.error("Update service error:", error);
      return { success: false, error: error.message };
    }
  };

  const deleteService = async (serviceId) => {
    try {
      await apiRequest(`/api/services/${serviceId}`, { method: "DELETE" });
      await refreshData();
      return { success: true };
    } catch (error) {
      console.error("Delete service error:", error);
      return { success: false, error: error.message };
    }
  };

  const createPayment = async (input) => {
    try {
      if (!input?.bookingId) throw new Error("A booking is required.");
      const response = await apiRequest("/api/payments/simulate", {
        method: "POST",
        body: { booking_id: input.bookingId, outcome: "paid" },
      });
      await refreshData();
      return { success: true, payment: response.data };
    } catch (error) {
      console.error("Create simulated payment error:", error);
      return { success: false, error: error.message };
    }
  };

  const updateProfileRecord = async (profileId, updates) => {
    try {
      const payload = {};
      if (updates.name !== undefined) payload.name = updates.name;
      if (updates.postcode !== undefined) payload.postcode = updates.postcode;
      if (updates.role !== undefined) payload.role = updates.role;
      if (!Object.keys(payload).length) return { success: true };
      await apiRequest(`/api/users/${profileId}`, {
        method: "PATCH",
        body: payload,
      });
      await refreshData();
      return { success: true };
    } catch (error) {
      console.error("Update profile record error:", error);
      return { success: false, error: error.message };
    }
  };

  return (
    <AppDataContext.Provider
      value={{
        users,
        profiles,
        messageError,
        dataError,
        services: services.filter((service) => service.isActive),
        allServices,
        bookings,
        messages,
        payments,
        loading,
        refreshData,
        createBooking,
        updateBooking,
        createMessage,
        createService,
        updateService,
        deleteService,
        createPayment,
        updateProfileRecord,
      }}
    >
      {children}
    </AppDataContext.Provider>
  );
};

export const useAppData = () => {
  const context = useContext(AppDataContext);
  if (!context) {
    throw new Error("useAppData must be used within an AppDataProvider");
  }
  return context;
};

const express = require("express");
const { authenticate, requireRole } = require("../middleware/auth.middleware");
const { asyncRoute, isUuid, isValidTimeRange } = require("./route.utils");

const router = express.Router();
const transitions = {
  consumer: { pending: new Set(["cancelled"]), accepted: new Set(["cancelled"]) },
  provider: { pending: new Set(["accepted", "rejected"]), accepted: new Set(["completed"]) },
  admin: new Set(["pending", "accepted", "rejected", "completed", "cancelled"]),
};
router.use(authenticate);

function isBookingDate(value) {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  return !value.startsWith("0000") && new Date(value).toJSON()?.slice(0, 10) === value;
}

router.get("/", asyncRoute(async (req, res) => {
  let query = req.supabase.from("bookings").select("*").order("created_at", { ascending: false });
  if (req.user.role === "consumer") query = query.eq("consumer_id", req.user.id);
  if (req.user.role === "provider") query = query.eq("provider_id", req.user.id);
  if (req.user.role === "admin") {
    if (req.query.consumer_id) query = query.eq("consumer_id", req.query.consumer_id);
    if (req.query.provider_id) query = query.eq("provider_id", req.query.provider_id);
  }
  const { data, error } = await query;
  if (error) throw error;
  res.json({ data });
}));

router.get("/:id", asyncRoute(async (req, res) => {
  if (!isUuid(req.params.id)) return res.status(400).json({ error: "Invalid booking id" });
  const { data, error } = await req.supabase.from("bookings").select("*").eq("id", req.params.id).maybeSingle();
  if (error) throw error;
  if (!data) return res.status(404).json({ error: "Booking not found" });
  res.json({ data });
}));

router.post("/", requireRole("consumer"), asyncRoute(async (req, res) => {
  const {
    service_id: serviceId,
    booking_date: bookingDate,
    booking_time: bookingTime,
    booking_end_time: bookingEndTime,
  } = req.body || {};
  if (!isUuid(serviceId) || !bookingDate || !bookingTime || !bookingEndTime) {
    return res.status(400).json({
      error: "service_id, booking_date, booking_time and booking_end_time are required",
    });
  }
  if (!isBookingDate(bookingDate)) {
    return res.status(400).json({ error: "booking_date must be a valid date in YYYY-MM-DD format" });
  }
  if (!isValidTimeRange(bookingTime, bookingEndTime)) {
    return res.status(400).json({
      error: "booking_end_time must be later than booking_time in 24-hour format",
    });
  }
  const { data: service, error: serviceError } = await req.supabase.from("services")
    .select("id,provider_id,price,is_active").eq("id", serviceId).maybeSingle();
  if (serviceError) throw serviceError;
  if (!service || !service.is_active) return res.status(404).json({ error: "Active service not found" });

  const { data, error } = await req.supabase.from("bookings").insert({
    service_id: service.id,
    provider_id: service.provider_id,
    consumer_id: req.user.id,
    booking_date: bookingDate,
    booking_time: bookingTime,
    booking_end_time: bookingEndTime,
    price: service.price,
    status: "pending",
  }).select("*").single();
  if (error) throw error;
  res.status(201).json({ data });
}));

router.patch("/:id", asyncRoute(async (req, res) => {
  if (!isUuid(req.params.id)) return res.status(400).json({ error: "Invalid booking id" });
  const { status } = req.body || {};
  const { data: current, error: currentError } = await req.supabase.from("bookings")
    .select("id,status").eq("id", req.params.id).maybeSingle();
  if (currentError) throw currentError;
  if (!current) return res.status(404).json({ error: "Booking not found" });
  const allowed = req.user.role === "admin"
    ? transitions.admin
    : transitions[req.user.role]?.[current.status];
  if (!allowed?.has(status)) return res.status(409).json({ error: "Invalid booking status transition" });
  let query = req.supabase.from("bookings").update({ status }).eq("id", req.params.id);
  if (req.user.role === "consumer") query = query.eq("consumer_id", req.user.id);
  if (req.user.role === "provider") query = query.eq("provider_id", req.user.id);
  const { data, error } = await query.select("*").maybeSingle();
  if (error) throw error;
  if (!data) return res.status(404).json({ error: "Booking not found" });
  res.json({ data });
}));

router.delete("/:id", requireRole("consumer", "admin"), asyncRoute(async (req, res) => {
  if (!isUuid(req.params.id)) return res.status(400).json({ error: "Invalid booking id" });
  let lookup = req.supabase.from("bookings").select("id,status").eq("id", req.params.id);
  if (req.user.role === "consumer") lookup = lookup.eq("consumer_id", req.user.id);
  const { data: current, error: lookupError } = await lookup.maybeSingle();
  if (lookupError) throw lookupError;
  if (!current) return res.status(404).json({ error: "Booking not found" });
  if (!["pending", "accepted"].includes(current.status)) {
    return res.status(409).json({ error: "Only pending or accepted bookings can be cancelled" });
  }

  let query = req.supabase.from("bookings").update({ status: "cancelled" }).eq("id", req.params.id);
  if (req.user.role === "consumer") query = query.eq("consumer_id", req.user.id);
  const { data, error } = await query.select("*").maybeSingle();
  if (error) throw error;
  if (!data) return res.status(404).json({ error: "Booking not found" });
  res.json({ data });
}));

module.exports = router;

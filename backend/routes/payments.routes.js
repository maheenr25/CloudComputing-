const express = require("express");
const { authenticate, requireRole } = require("../middleware/auth.middleware");
const { asyncRoute, isUuid } = require("./route.utils");

const router = express.Router();
router.use(authenticate);

router.get("/", asyncRoute(async (req, res) => {
  let query = req.supabase.from("payments").select("*").order("created_at", { ascending: false });
  if (req.user.role === "consumer") query = query.eq("payer_id", req.user.id);
  if (req.user.role === "provider") query = query.eq("payee_id", req.user.id);
  const { data, error } = await query;
  if (error) throw error;
  res.json({ data });
}));

router.get("/:id", asyncRoute(async (req, res) => {
  if (!isUuid(req.params.id)) return res.status(400).json({ error: "Invalid payment id" });
  const { data, error } = await req.supabase.from("payments").select("*").eq("id", req.params.id).maybeSingle();
  if (error) throw error;
  if (!data) return res.status(404).json({ error: "Payment not found" });
  res.json({ data });
}));

router.post("/simulate", requireRole("consumer"), asyncRoute(async (req, res) => {
  const { booking_id: bookingId, outcome = "paid" } = req.body || {};
  if (!isUuid(bookingId)) return res.status(400).json({ error: "booking_id is required" });
  if (!["paid", "failed"].includes(outcome)) {
    return res.status(400).json({ error: "outcome must be paid or failed" });
  }
  const { data, error } = await req.supabase.rpc("record_simulated_payment", {
    p_booking_id: bookingId,
    p_outcome: outcome,
  });
  if (error) throw error;
  res.status(201).json({ data });
}));

router.patch("/:id", requireRole("admin"), asyncRoute(async (req, res) => {
  if (!isUuid(req.params.id)) return res.status(400).json({ error: "Invalid payment id" });
  return res.status(405).json({ error: "Payment records are immutable; create a simulation instead" });
}));

router.delete("/:id", requireRole("admin"), asyncRoute(async (req, res) => {
  if (!isUuid(req.params.id)) return res.status(400).json({ error: "Invalid payment id" });
  return res.status(405).json({ error: "Payment records are immutable" });
}));

module.exports = router;

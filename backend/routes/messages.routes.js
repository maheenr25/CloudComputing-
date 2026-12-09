const express = require("express");
const { authenticate } = require("../middleware/auth.middleware");
const { asyncRoute, isUuid } = require("./route.utils");

const router = express.Router();
router.use(authenticate);

router.get("/", asyncRoute(async (req, res) => {
  let query = req.supabase.from("messages").select("*").or(`sender_id.eq.${req.user.id},receiver_id.eq.${req.user.id}`)
    .order("created_at", { ascending: true });
  if (req.query.booking_id) {
    if (!isUuid(req.query.booking_id)) return res.status(400).json({ error: "Invalid booking id" });
    query = query.eq("booking_id", req.query.booking_id);
  }
  const { data, error } = await query;
  if (error) throw error;
  res.json({ data });
}));

router.post("/", asyncRoute(async (req, res) => {
  const { receiver_id: receiverId, booking_id: bookingId, content } = req.body || {};
  if (!isUuid(receiverId) || !isUuid(bookingId) || typeof content !== "string" || !content.trim()) {
    return res.status(400).json({
      error: "receiver_id, booking_id and a non-empty content string are required",
    });
  }
  if (receiverId === req.user.id) return res.status(400).json({ error: "Cannot send a message to yourself" });
  if (content.trim().length > 2000) {
    return res.status(400).json({ error: "Messages cannot exceed 2000 characters" });
  }

  const { data, error } = await req.supabase.from("messages").insert({
    sender_id: req.user.id,
    receiver_id: receiverId,
    booking_id: bookingId,
    content: content.trim(),
  }).select("*").single();
  if (error) throw error;
  res.status(201).json({ data });
}));

router.patch("/:id/read", asyncRoute(async (req, res) => {
  if (!isUuid(req.params.id)) return res.status(400).json({ error: "Invalid message id" });
  const { data, error } = await req.supabase.from("messages")
    .update({ read_at: new Date().toISOString() })
    .eq("id", req.params.id).eq("receiver_id", req.user.id)
    .select("*").maybeSingle();
  if (error) throw error;
  if (!data) return res.status(404).json({ error: "Message not found" });
  res.json({ data });
}));

router.delete("/:id", asyncRoute(async (req, res) => {
  if (!isUuid(req.params.id)) return res.status(400).json({ error: "Invalid message id" });
  let query = req.supabase.from("messages").delete().eq("id", req.params.id);
  if (req.user.role !== "admin") query = query.eq("sender_id", req.user.id);
  const { data, error } = await query.select("id").maybeSingle();
  if (error) throw error;
  if (!data) return res.status(404).json({ error: "Message not found" });
  res.status(204).end();
}));

module.exports = router;

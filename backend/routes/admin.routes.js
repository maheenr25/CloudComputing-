const express = require("express");
const { authenticate, requireRole } = require("../middleware/auth.middleware");
const { asyncRoute, pick, isUuid } = require("./route.utils");

const router = express.Router();
router.use(authenticate, requireRole("admin"));

router.get("/summary", asyncRoute(async (req, res) => {
  const tables = ["profiles", "services", "bookings", "messages", "payments"];
  const counts = await Promise.all(tables.map(async (table) => {
    const { count, error } = await req.supabase.from(table).select("*", { count: "exact", head: true });
    if (error) throw error;
    return [table, count || 0];
  }));
  res.json({ data: Object.fromEntries(counts) });
}));

router.get("/users", asyncRoute(async (req, res) => {
  // Some deployed databases predate profiles.created_at and only expose updated_at.
  // Keep the admin directory compatible with both schema versions.
  const { data, error } = await req.supabase.from("profiles").select("*").order("updated_at", { ascending: false });
  if (error) throw error;
  res.json({ data });
}));

router.get("/users/:id", asyncRoute(async (req, res) => {
  if (!isUuid(req.params.id)) return res.status(400).json({ error: "Invalid user id" });
  const { data, error } = await req.supabase.from("profiles").select("*").eq("id", req.params.id).maybeSingle();
  if (error) throw error;
  if (!data) return res.status(404).json({ error: "User not found" });
  res.json({ data });
}));

router.patch("/users/:id", asyncRoute(async (req, res) => {
  if (!isUuid(req.params.id)) return res.status(400).json({ error: "Invalid user id" });
  const allowedFields =
    req.user.id === req.params.id
      ? ["name", "postcode"]
      : ["name", "postcode", "role"];
  if (req.user.id === req.params.id && req.body?.role !== undefined) {
    return res.status(403).json({ error: "Administrators cannot change their own role" });
  }
  const input = pick(req.body || {}, allowedFields);
  if (!Object.keys(input).length) return res.status(400).json({ error: "No editable profile fields supplied" });
  if (input.role !== undefined && !["admin", "provider", "consumer"].includes(input.role)) {
    return res.status(400).json({ error: "Invalid role" });
  }
  const { data, error } = await req.supabase.from("profiles").update(input)
    .eq("id", req.params.id).select("*").maybeSingle();
  if (error) throw error;
  if (!data) return res.status(404).json({ error: "User not found" });
  res.json({ data });
}));

router.delete("/users/:id", asyncRoute(async (req, res) => {
  if (!isUuid(req.params.id)) return res.status(400).json({ error: "Invalid user id" });
  return res.status(405).json({ error: "Delete users through Supabase Auth Admin; this API has no privileged key" });
}));

module.exports = router;

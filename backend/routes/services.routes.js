const express = require("express");
const { authenticate, requireRole } = require("../middleware/auth.middleware");
const { asyncRoute, pick, isUuid } = require("./route.utils");

const router = express.Router();
const fields = ["name", "category", "description", "price", "duration_minutes", "availability_text", "is_active"];

router.use(authenticate);

async function ensureServiceCategory(supabase, category) {
  const name = typeof category === "string" ? category.trim() : "";
  if (!name || name.length > 100) {
    const error = new Error("category must contain between 1 and 100 characters");
    error.status = 400;
    error.publicMessage = error.message;
    throw error;
  }
  const { data: existing, error: lookupError } = await supabase
    .from("service_categories")
    .select("name")
    .eq("name", name)
    .maybeSingle();
  if (lookupError) throw lookupError;
  if (existing) return name;

  const { error: insertError } = await supabase
    .from("service_categories")
    .insert({ name });
  if (!insertError) return name;
  if (insertError.code !== "23505") throw insertError;

  const { data: concurrentInsert, error: confirmError } = await supabase
    .from("service_categories")
    .select("name")
    .eq("name", name)
    .maybeSingle();
  if (confirmError) throw confirmError;
  if (!concurrentInsert) throw insertError;
  return name;
}

router.get("/", asyncRoute(async (req, res) => {
  let query = req.supabase.from("services").select("*").order("created_at", { ascending: false });
  if (req.query.category) query = query.eq("category", req.query.category);
  if (req.query.provider_id && req.user.role === "admin") query = query.eq("provider_id", req.query.provider_id);
  if (req.user.role === "provider") query = query.eq("provider_id", req.user.id);
  else if (req.user.role !== "admin") query = query.eq("is_active", true);
  const { data, error } = await query;
  if (error) throw error;
  res.json({ data });
}));

router.get("/:id", asyncRoute(async (req, res) => {
  if (!isUuid(req.params.id)) return res.status(400).json({ error: "Invalid service id" });
  const { data, error } = await req.supabase.from("services").select("*").eq("id", req.params.id).maybeSingle();
  if (error) throw error;
  if (!data) return res.status(404).json({ error: "Service not found" });
  res.json({ data });
}));

router.post("/", requireRole("provider"), asyncRoute(async (req, res) => {
  const input = pick(req.body || {}, fields);
  if (!input.name || !input.category || !input.description || input.price === undefined || input.duration_minutes === undefined) {
    return res.status(400).json({ error: "name, category, description, price and duration_minutes are required" });
  }
  input.category = await ensureServiceCategory(req.supabase, input.category);
  const { data, error } = await req.supabase.from("services")
    .insert({ ...input, provider_id: req.user.id })
    .select("*").single();
  if (error) throw error;
  res.status(201).json({ data });
}));

async function updateService(req, res) {
  if (!isUuid(req.params.id)) return res.status(400).json({ error: "Invalid service id" });
  const input = pick(req.body || {}, fields);
  if (!Object.keys(input).length) return res.status(400).json({ error: "No editable service fields supplied" });
  if (input.category !== undefined) {
    input.category = await ensureServiceCategory(req.supabase, input.category);
  }
  let query = req.supabase.from("services").update(input).eq("id", req.params.id);
  if (req.user.role !== "admin") query = query.eq("provider_id", req.user.id);
  const { data, error } = await query.select("*").maybeSingle();
  if (error) throw error;
  if (!data) return res.status(404).json({ error: "Service not found" });
  res.json({ data });
}

router.patch("/:id", requireRole("provider", "admin"), asyncRoute(updateService));
router.put("/:id", requireRole("provider", "admin"), asyncRoute(updateService));

router.delete("/:id", requireRole("provider", "admin"), asyncRoute(async (req, res) => {
  if (!isUuid(req.params.id)) return res.status(400).json({ error: "Invalid service id" });
  let query = req.supabase.from("services").update({ is_active: false }).eq("id", req.params.id);
  if (req.user.role !== "admin") query = query.eq("provider_id", req.user.id);
  const { data, error } = await query.select("id").maybeSingle();
  if (error) throw error;
  if (!data) return res.status(404).json({ error: "Service not found" });
  res.status(204).end();
}));

module.exports = router;

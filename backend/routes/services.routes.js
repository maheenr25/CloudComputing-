const express = require("express");
const { authenticate, requireRole } = require("../middleware/auth.middleware");
const { asyncRoute, pick, isUuid } = require("./route.utils");

const router = express.Router();
const fields = [
  "name",
  "category",
  "description",
  "price",
  "duration_minutes",
  "availability_text",
  "is_active",
];
const requiredFields = [
  "name",
  "category",
  "description",
  "price",
  "duration_minutes",
];

router.use(authenticate);

function validateListing(input, creating = false) {
  if (creating && requiredFields.some((field) => input[field] === undefined)) {
    return "name, category, description, price and duration_minutes are required";
  }
  for (const field of ["name", "description"]) {
    if (
      input[field] !== undefined &&
      (typeof input[field] !== "string" || !input[field].trim())
    ) {
      return `${field} must be a non-empty string`;
    }
  }
  if (
    input.price !== undefined &&
    (!Number.isFinite(input.price) ||
      input.price < 0 ||
      input.price > 99999999.99)
  ) {
    return "price must be a number from 0 to 99999999.99";
  }
  if (
    input.duration_minutes !== undefined &&
    (!Number.isInteger(input.duration_minutes) ||
      input.duration_minutes < 1 ||
      input.duration_minutes > 2147483647)
  ) {
    return "duration_minutes must be a whole number from 1 to 2147483647";
  }
  if (
    input.availability_text != null &&
    typeof input.availability_text !== "string"
  ) {
    return "availability_text must be a string or null";
  }
  if (input.is_active !== undefined && typeof input.is_active !== "boolean") {
    return "is_active must be a boolean";
  }
  return null;
}

async function ensureServiceCategory(supabase, category) {
  const name = typeof category === "string" ? category.trim() : "";
  if (!name || name.length > 100) {
    const error = new Error(
      "category must contain between 1 and 100 characters",
    );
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

router.get(
  "/",
  asyncRoute(async (req, res) => {
    let query = req.supabase
      .from("services")
      .select("*")
      .order("created_at", { ascending: false });
    if (req.query.category) query = query.eq("category", req.query.category);
    if (req.query.provider_id && req.user.role === "admin")
      query = query.eq("provider_id", req.query.provider_id);
    if (req.user.role === "provider")
      query = query.eq("provider_id", req.user.id);
    else if (req.user.role !== "admin") query = query.eq("is_active", true);
    const { data, error } = await query;
    if (error) throw error;
    res.json({ data });
  }),
);

router.get(
  "/:id",
  asyncRoute(async (req, res) => {
    if (!isUuid(req.params.id))
      return res.status(400).json({ error: "Invalid service id" });
    const { data, error } = await req.supabase
      .from("services")
      .select("*")
      .eq("id", req.params.id)
      .maybeSingle();
    if (error) throw error;
    if (!data) return res.status(404).json({ error: "Service not found" });
    res.json({ data });
  }),
);

router.post(
  "/",
  requireRole("provider"),
  asyncRoute(async (req, res) => {
    const input = pick(req.body || {}, fields);
    const validationError = validateListing(input, true);
    if (validationError)
      return res.status(400).json({ error: validationError });
    input.category = await ensureServiceCategory(req.supabase, input.category);
    const { data, error } = await req.supabase
      .from("services")
      .insert({ ...input, provider_id: req.user.id })
      .select("*")
      .single();
    if (error) throw error;
    res.status(201).json({ data });
  }),
);

async function updateService(req, res) {
  if (!isUuid(req.params.id))
    return res.status(400).json({ error: "Invalid service id" });
  const input = pick(req.body || {}, fields);
  if (!Object.keys(input).length)
    return res
      .status(400)
      .json({ error: "No editable service fields supplied" });
  const validationError = validateListing(input);
  if (validationError) return res.status(400).json({ error: validationError });
  if (input.category !== undefined) {
    // Check ownership before creating a category for the listing.
    let listing = req.supabase
      .from("services")
      .select("id")
      .eq("id", req.params.id);
    if (req.user.role !== "admin")
      listing = listing.eq("provider_id", req.user.id);
    const { data, error } = await listing.maybeSingle();
    if (error) throw error;
    if (!data) return res.status(404).json({ error: "Service not found" });
    input.category = await ensureServiceCategory(req.supabase, input.category);
  }
  let query = req.supabase
    .from("services")
    .update(input)
    .eq("id", req.params.id);
  if (req.user.role !== "admin") query = query.eq("provider_id", req.user.id);
  const { data, error } = await query.select("*").maybeSingle();
  if (error) throw error;
  if (!data) return res.status(404).json({ error: "Service not found" });
  res.json({ data });
}

router.patch(
  "/:id",
  requireRole("provider", "admin"),
  asyncRoute(updateService),
);
router.put("/:id", requireRole("provider", "admin"), asyncRoute(updateService));

router.delete(
  "/:id",
  requireRole("provider", "admin"),
  asyncRoute(async (req, res) => {
    if (!isUuid(req.params.id))
      return res.status(400).json({ error: "Invalid service id" });
    let query = req.supabase
      .from("services")
      .update({ is_active: false })
      .eq("id", req.params.id);
    if (req.user.role !== "admin") query = query.eq("provider_id", req.user.id);
    const { data, error } = await query.select("id").maybeSingle();
    if (error) throw error;
    if (!data) return res.status(404).json({ error: "Service not found" });
    res.status(204).end();
  }),
);

module.exports = router;

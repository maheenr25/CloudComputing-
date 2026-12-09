const express = require("express");
const { authenticate } = require("../middleware/auth.middleware");
const { asyncRoute, pick, isUuid } = require("./route.utils");

const router = express.Router();
router.use(authenticate);

router.get("/", asyncRoute(async (req, res) => {
  if (req.user.role === "admin") {
    const { data, error } = await req.supabase.from("profiles").select("*").order("updated_at", { ascending: false });
    if (error) throw error;
    return res.json({ data });
  }
  const { data, error } = await req.supabase.from("profiles").select("*").eq("id", req.user.id).maybeSingle();
  if (error) throw error;
  if (!data) return res.status(404).json({ error: "User profile not found" });
  return res.json({ data });
}));

router.get("/:id", asyncRoute(async (req, res) => {
  if (!isUuid(req.params.id)) return res.status(400).json({ error: "Invalid user id" });
  if (req.user.id !== req.params.id && req.user.role !== "admin") {
    return res.status(403).json({ error: "You may only access your own profile" });
  }
  const { data, error } = await req.supabase.from("profiles").select("*").eq("id", req.params.id).maybeSingle();
  if (error) throw error;
  if (!data) return res.status(404).json({ error: "User profile not found" });
  res.json({ data });
}));

async function updateProfile(req, res) {
  if (!isUuid(req.params.id)) return res.status(400).json({ error: "Invalid user id" });
  if (req.user.id !== req.params.id && req.user.role !== "admin") {
    return res.status(403).json({ error: "You may only update your own profile" });
  }
  const profileFields = ["name", "postcode"];
  if (req.user.role === "admin" && req.user.id !== req.params.id) {
    profileFields.push("role");
  }
  const input = pick(req.body || {}, profileFields);
  if (input.role !== undefined && !["admin", "provider", "consumer"].includes(input.role)) {
    return res.status(400).json({ error: "Invalid role" });
  }
  if (!Object.keys(input).length) return res.status(400).json({ error: "No editable profile fields supplied" });
  const { data, error } = await req.supabase.from("profiles").update(input)
    .eq("id", req.params.id).select("*").maybeSingle();
  if (error) throw error;
  if (!data) return res.status(404).json({ error: "User profile not found" });
  res.json({ data });
}

router.patch("/:id", asyncRoute(updateProfile));
router.put("/:id", asyncRoute(updateProfile));
router.post("/", asyncRoute(async (req, res) => {
  return res.status(405).json({ error: "Create users through Supabase Auth; passwords are never accepted by this API" });
}));
router.delete("/:id", asyncRoute(async (req, res) => {
  if (!isUuid(req.params.id)) return res.status(400).json({ error: "Invalid user id" });
  return res.status(405).json({ error: "Delete users through Supabase Auth Admin; this API has no privileged key" });
}));

module.exports = router;

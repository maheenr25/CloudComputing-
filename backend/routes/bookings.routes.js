const { Router } = require("express");
const { authenticate } = require("../middleware/auth.middleware");
const { httpError, isUuid, queryData } = require("./route.utils");

const router = Router();

router.use(authenticate);

function isTimestamp(value) {
  if (typeof value !== "string"
      || !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d{1,3})?(Z|[+-]\d{2}:\d{2})$/.test(value)
      || !Number.isFinite(Date.parse(value))) {
    return false;
  }

  const date = value.slice(0, 10);
  return !date.startsWith("0000") && new Date(date).toISOString().slice(0, 10) === date;
}

router.get("/", async (req, res) => {
  const data = await queryData(req.supabase.from("bookings").select().order("created_at", { ascending: false }));
  res.json({ data });
});

router.get("/:id", async (req, res) => {
  if (!isUuid(req.params.id)) throw httpError(400, "Invalid booking id");
  const data = await queryData(req.supabase.from("bookings").select().eq("id", req.params.id).maybeSingle());
  if (!data) throw httpError(404, "Booking not found");
  res.json({ data });
});

router.post("/", async (req, res) => {
  const { service_id: serviceId, scheduled_for: scheduledFor = null } = req.body || {};
  if (!isUuid(serviceId)) throw httpError(400, "service_id must be a UUID");
  if (scheduledFor !== null && !isTimestamp(scheduledFor)) {
    throw httpError(400, "scheduled_for must be an ISO 8601 timestamp with a timezone or null");
  }

  const service = await queryData(req.supabase.from("services")
    .select("id").eq("id", serviceId).eq("active", true).maybeSingle());
  if (!service) throw httpError(404, "Active service not found");

  const data = await queryData(req.supabase.from("bookings")
    .insert({ service_id: service.id, consumer_id: req.user.id, scheduled_for: scheduledFor })
    .select().single());
  res.location(`/api/bookings/${data.id}`).status(201).json({ data });
});

module.exports = router;

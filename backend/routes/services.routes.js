const { Router } = require("express");
const { authenticate } = require("../middleware/auth.middleware");
const { httpError, isUuid, queryData } = require("./route.utils");

const router = Router();
const fields = ["title", "description", "price", "active"];

router.use(authenticate);

router.param("id", (_req, _res, next, id) => {
  next(isUuid(id) ? undefined : httpError(400, "Invalid service id"));
});

function serviceInput(body = {}, creating = false) {
  const input = Object.fromEntries(
    fields.filter((field) => Object.hasOwn(body, field)).map((field) => [field, body[field]]),
  );

  if (creating || Object.hasOwn(input, "title")) {
    if (typeof input.title !== "string" || !input.title.trim()) {
      throw httpError(400, "title must be a non-empty string");
    }
    input.title = input.title.trim();
  }

  if (creating || Object.hasOwn(input, "price")) {
    if (typeof input.price !== "number" || !/^\d{1,8}(\.\d{1,2})?$/.test(String(input.price))) {
      throw httpError(400, "price must be between 0 and 99999999.99 with at most two decimal places");
    }
  }

  if (Object.hasOwn(input, "description")
      && input.description !== null && typeof input.description !== "string") {
    throw httpError(400, "description must be a string or null");
  }
  if (Object.hasOwn(input, "active") && typeof input.active !== "boolean") {
    throw httpError(400, "active must be a boolean");
  }
  if (!Object.keys(input).length) throw httpError(400, "No editable service fields supplied");

  return input;
}

router.get("/", async (req, res) => {
  const data = await queryData(req.supabase.from("services").select().order("created_at", { ascending: false }));
  res.json({ data });
});

router.get("/:id", async (req, res) => {
  const data = await queryData(req.supabase.from("services").select().eq("id", req.params.id).maybeSingle());
  if (!data) throw httpError(404, "Service not found");
  res.json({ data });
});

router.post("/", async (req, res) => {
  const input = serviceInput(req.body, true);
  const data = await queryData(req.supabase.from("services")
    .insert({ ...input, provider_id: req.user.id }).select().single());
  res.location(`/api/services/${data.id}`).status(201).json({ data });
});

async function updateOwnedService(req, input) {
  const data = await queryData(req.supabase.from("services").update(input)
    .eq("id", req.params.id).eq("provider_id", req.user.id).select().maybeSingle());
  if (!data) throw httpError(404, "Service not found");
  return data;
}

router.patch("/:id", async (req, res) => {
  const data = await updateOwnedService(req, serviceInput(req.body));
  res.json({ data });
});

router.delete("/:id", async (req, res) => {
  await updateOwnedService(req, { active: false });
  res.status(204).end();
});

module.exports = router;

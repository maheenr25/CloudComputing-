const express = require("express");
const { authenticate, requireRole } = require("../middleware/auth.middleware");
const { asyncRoute, haversineKm, isValidRadiusKm } = require("./route.utils");

const router = express.Router();
const UK_POSTCODE = /^(GIR\s?0AA|[A-Z]{1,2}\d[A-Z\d]?\s?\d[A-Z]{2})$/i;

async function postcodesRequest(url, options, treatNotFoundAs404 = false) {
  let response;
  try {
    response = await fetch(url, {
      ...options,
      headers: { Accept: "application/json", ...options?.headers },
      signal: AbortSignal.timeout(5000),
    });
  } catch {
    const error = new Error("The postcode lookup service is unavailable");
    error.status = 502;
    error.publicMessage = error.message;
    throw error;
  }
  if (!response.ok) {
    const error = new Error(response.status === 404 ? "Postcode not found" : "The postcode lookup service failed");
    error.status = treatNotFoundAs404 && response.status === 404 ? 404 : 502;
    error.publicMessage = error.message;
    throw error;
  }
  try {
    return await response.json();
  } catch {
    const error = new Error("The postcode lookup service returned an invalid response");
    error.status = 502;
    error.publicMessage = error.message;
    throw error;
  }
}

function postcodeKey(value) {
  return String(value || "").replace(/\s+/g, "").toUpperCase();
}

router.get(
  "/nearby",
  authenticate,
  requireRole("consumer"),
  asyncRoute(async (req, res) => {
    const postcode = String(req.query.postcode || "").trim().toUpperCase();
    const radiusKm = req.query.radius_km === undefined ? 10 : Number(req.query.radius_km);
    if (!UK_POSTCODE.test(postcode)) {
      return res.status(400).json({ error: "A valid UK postcode is required" });
    }
    if (!isValidRadiusKm(radiusKm)) {
      return res.status(400).json({ error: "radius_km must be greater than 0 and no more than 100" });
    }

    const [servicesResult, originResult] = await Promise.all([
      req.supabase.from("services")
        .select("id,provider_id,name,category,description,price,duration_minutes,availability_text,is_active,created_at")
        .eq("is_active", true),
      postcodesRequest(
        `https://api.postcodes.io/postcodes/${encodeURIComponent(postcode)}`,
        undefined,
        true,
      ),
    ]);
    if (servicesResult.error) throw servicesResult.error;
    if (originResult.status !== 200 || !originResult.result) {
      return res.status(404).json({ error: "Postcode not found" });
    }

    const providerIds = [...new Set((servicesResult.data || []).map((service) => service.provider_id))];
    if (!providerIds.length) return res.json({ data: [], radius_km: radiusKm });
    const { data: providers, error: providersError } = await req.supabase
      .from("profile_directory")
      .select("id,postcode")
      .in("id", providerIds);
    if (providersError) throw providersError;

    const providerPostcodes = [...new Set(
      (providers || [])
        .map((provider) => String(provider.postcode || "").trim().toUpperCase())
        .filter((value) => UK_POSTCODE.test(value)),
    )];
    const coordinatesByPostcode = new Map([
      [postcodeKey(postcode), {
        latitude: originResult.result.latitude,
        longitude: originResult.result.longitude,
      }],
    ]);

    for (let offset = 0; offset < providerPostcodes.length; offset += 100) {
      const batch = providerPostcodes.slice(offset, offset + 100);
      if (!batch.length) continue;
      const bulkResult = await postcodesRequest("https://api.postcodes.io/postcodes", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ postcodes: batch }),
      });
      for (const entry of bulkResult.result || []) {
        if (!entry.result) continue;
        coordinatesByPostcode.set(postcodeKey(entry.query), {
          latitude: entry.result.latitude,
          longitude: entry.result.longitude,
        });
      }
    }

    const providerPostcodeById = new Map(
      (providers || []).map((provider) => [provider.id, provider.postcode]),
    );
    const origin = {
      latitude: originResult.result.latitude,
      longitude: originResult.result.longitude,
    };
    const data = (servicesResult.data || [])
      .map((service) => {
        const providerPostcode = providerPostcodeById.get(service.provider_id);
        const coordinates = coordinatesByPostcode.get(postcodeKey(providerPostcode));
        if (!coordinates) return null;
        const distanceKm = haversineKm(origin, coordinates);
        return distanceKm <= radiusKm ? { ...service, distance_km: Number(distanceKm.toFixed(2)) } : null;
      })
      .filter(Boolean)
      .sort((left, right) => left.distance_km - right.distance_km);

    res.json({ data, radius_km: radiusKm });
  }),
);

router.get("/postcode/:postcode", asyncRoute(async (req, res) => {
  const postcode = String(req.params.postcode || "").trim().toUpperCase();
  if (!UK_POSTCODE.test(postcode)) return res.status(400).json({ error: "A valid UK postcode is required" });

  const result = await postcodesRequest(
    `https://api.postcodes.io/postcodes/${encodeURIComponent(postcode)}`,
    undefined,
    true,
  );
  if (result.status !== 200 || !result.result) return res.status(404).json({ error: "Postcode not found" });
  res.json({ data: result.result });
}));

module.exports = router;

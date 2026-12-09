const { after, test } = require("node:test");
const assert = require("node:assert/strict");
const request = require("supertest");
const app = require("../app");
const {
  haversineKm,
  isValidRadiusKm,
  isValidTimeRange,
} = require("../routes/route.utils");

const server = app.listen(0);
const api = request(server);

after((done) => server.close(done));

test("health endpoint reports that the API is ready", async () => {
  const response = await api.get("/health");
  assert.equal(response.status, 200);
  assert.equal(response.body.status, "ok");
  assert.equal(typeof response.body.instance, "string");
  assert.ok(response.headers["x-content-type-options"]);
});

test("coursework health and instance endpoints identify the running API", async () => {
  const [health, instance] = await Promise.all([
    api.get("/api/health"),
    api.get("/api/instance"),
  ]);
  assert.equal(health.status, 200);
  assert.equal(health.body.status, "ok");
  assert.equal(instance.status, 200);
  assert.equal(typeof instance.body.instance, "string");
  assert.equal(health.body.instance, instance.body.instance);
});

test("protected API endpoints reject requests without a Supabase bearer token", async () => {
  for (const path of ["/api/auth/me", "/api/messages"]) {
    const response = await api.get(path);
    assert.equal(response.status, 401);
    assert.match(response.body.error, /bearer token/i);
  }
});

test("postcode route validates input before calling the external API", async () => {
  const response = await api.get("/api/location/postcode/not-a-postcode");
  assert.equal(response.status, 400);
  assert.match(response.body.error, /UK postcode/i);
});

test("postcode route returns coordinates from Postcodes.io", async () => {
  const originalFetch = global.fetch;
  let requestedUrl;
  global.fetch = async (url) => {
    requestedUrl = String(url);
    return {
      ok: true,
      status: 200,
      json: async () => ({
        status: 200,
        result: { postcode: "SW1A 1AA", latitude: 51.5014, longitude: -0.1419 },
      }),
    };
  };
  try {
    const response = await api.get("/api/location/postcode/sw1a%201aa");
    assert.equal(response.status, 200);
    assert.equal(response.body.data.postcode, "SW1A 1AA");
    assert.equal(response.body.data.latitude, 51.5014);
    assert.match(requestedUrl, /api\.postcodes\.io\/postcodes\/SW1A%201AA/);
  } finally {
    global.fetch = originalFetch;
  }
});

test("postcode route maps an upstream not-found response to 404", async () => {
  const originalFetch = global.fetch;
  global.fetch = async () => ({
    ok: false,
    status: 404,
    json: async () => ({}),
  });
  try {
    const response = await api.get("/api/location/postcode/ZZ99%209ZZ");
    assert.equal(response.status, 404);
    assert.match(response.body.error, /postcode not found/i);
  } finally {
    global.fetch = originalFetch;
  }
});

test("booking time range requires valid 24-hour times with end after start", () => {
  assert.equal(isValidTimeRange("09:00", "10:30"), true);
  assert.equal(isValidTimeRange("23:00:00", "23:59:00"), true);
  assert.equal(isValidTimeRange("10:30", "10:30"), false);
  assert.equal(isValidTimeRange("11:00", "10:00"), false);
  assert.equal(isValidTimeRange("24:00", "25:00"), false);
});

test("Haversine distance returns the expected geographic separation", () => {
  const london = { latitude: 51.5072, longitude: -0.1276 };
  const paris = { latitude: 48.8566, longitude: 2.3522 };
  assert.ok(Math.abs(haversineKm(london, paris) - 343.6) < 1);
  assert.equal(haversineKm(london, london), 0);
});

test("nearby search radius is positive and capped at 100 km", () => {
  assert.equal(isValidRadiusKm(10), true);
  assert.equal(isValidRadiusKm(100), true);
  assert.equal(isValidRadiusKm(0), false);
  assert.equal(isValidRadiusKm(100.1), false);
  assert.equal(isValidRadiusKm(Number.NaN), false);
});

test("postcode route reports upstream failures as 502", async () => {
  const originalFetch = global.fetch;
  global.fetch = async () => {
    throw new Error("upstream unavailable");
  };
  try {
    const response = await api.get("/api/location/postcode/SW1A%201AA");
    assert.equal(response.status, 502);
    assert.match(response.body.error, /lookup service is unavailable/i);
  } finally {
    global.fetch = originalFetch;
  }
});

test("unknown routes return a JSON 404", async () => {
  const response = await api.get("/not-a-route");
  assert.equal(response.status, 404);
  assert.deepEqual(response.body, { error: "Route not found" });
});

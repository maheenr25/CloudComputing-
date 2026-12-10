const assert = require("node:assert/strict");
const { once } = require("node:events");
const { createServer } = require("node:http");
const { after, before, beforeEach, test } = require("node:test");
const app = require("../app");

const providerId = "376de8c0-8539-4e35-b6e1-60979b41f96c";
const consumerId = "4bfec968-0c1b-4299-b2a9-ddff7e6468c0";
const serviceId = "08704d65-f037-4c59-87d9-08ad3f78cb83";
const bookingId = "854f7470-29be-4bfa-a988-e60718f0e7d0";
const missingId = "c94f7cc9-da3c-4e12-8331-b506605686ff";
const failureId = "3900ee50-abe2-47d9-bca0-219ffcb88900";
const providerToken = "provider-access-token";
const consumerToken = "consumer-access-token";
const anonKey = "test-project-public-key";
const profiles = {
  [providerToken]: { id: providerId, role: "provider" },
  [consumerToken]: { id: consumerId, role: "consumer" },
};
const serviceInput = {
  name: "Tutoring",
  category: "Other",
  description: "Maths tuition",
  price: 20,
  duration_minutes: 30,
};
const bookingInput = {
  service_id: serviceId,
  booking_date: "2027-01-15",
  booking_time: "13:00",
  booking_end_time: "13:30",
};
const bookingFields = {
  ...bookingInput,
  provider_id: providerId,
  consumer_id: consumerId,
  price: 20,
  status: "pending",
};
const booking = { id: bookingId, ...bookingFields };
const databaseRequests = [];
let service;
let api;
let supabase;

function send(res, status, body) {
  res.writeHead(status, { "Content-Type": "application/json" });
  res.end(JSON.stringify(body));
}

async function listen(server) {
  server.listen(0, "127.0.0.1");
  await once(server, "listening");
  return `http://127.0.0.1:${server.address().port}`;
}

before(async () => {
  supabase = createServer(async (req, res) => {
    const url = new URL(req.url, "http://localhost");
    const token = /^Bearer (.+)$/.exec(req.headers.authorization || "")?.[1];
    const profile = profiles[token];
    if (!profile || req.headers.apikey !== anonKey) {
      return send(res, 401, { message: "Bad credentials" });
    }
    if (url.pathname === "/auth/v1/user") return send(res, 200, { id: profile.id });

    const chunks = [];
    for await (const chunk of req) chunks.push(chunk);
    const body = chunks.length ? JSON.parse(Buffer.concat(chunks).toString()) : undefined;
    const query = Object.fromEntries(url.searchParams);
    if (url.pathname === "/rest/v1/profiles") {
      return send(res, 200, query.id === `eq.${profile.id}` ? [profile] : []);
    }
    databaseRequests.push({ method: req.method, path: url.pathname, query, body, token });

    if (url.pathname === "/rest/v1/service_categories") {
      return send(res, 200, [{ name: serviceInput.category }]);
    }
    if (url.pathname === "/rest/v1/services") {
      if (query.id === `eq.${failureId}`) {
        return send(res, 500, { code: "XX000", message: "Mock database failure detail" });
      }
      if (req.method === "POST") {
        service = { id: serviceId, is_active: true, ...body };
        return send(res, 201, service);
      }
      const matches = service
        && (!query.id || query.id === `eq.${service.id}`)
        && (!query.provider_id || query.provider_id === `eq.${service.provider_id}`)
        && (service.is_active || profile.id === service.provider_id);
      if (req.method === "PATCH" && matches) service = { ...service, ...body };
      return send(res, 200, matches ? [service] : []);
    }
    if (url.pathname === "/rest/v1/bookings") {
      if (req.method === "POST") return send(res, 201, { ...booking, ...body });
      return send(res, 200, [booking]);
    }
    return send(res, 404, { message: "Unexpected path" });
  });
  process.env.SUPABASE_URL = await listen(supabase);
  process.env.SUPABASE_ANON_KEY = anonKey;
  api = app.listen(0, "127.0.0.1");
  await once(api, "listening");
});

beforeEach(() => {
  service = { id: serviceId, is_active: true, ...serviceInput, provider_id: providerId };
  databaseRequests.length = 0;
});

after(async () => {
  await Promise.all([api, supabase].map((server) => new Promise((resolve) => {
    server.close(resolve);
    server.closeAllConnections?.();
  })));
});

function request(path, { method = "GET", body, accessToken = providerToken } = {}) {
  const headers = {};
  if (accessToken) headers.Authorization = `Bearer ${accessToken}`;
  if (body) headers["Content-Type"] = "application/json";
  return fetch(`http://127.0.0.1:${api.address().port}/api/${path}`, {
    method, headers, body: JSON.stringify(body),
  });
}

test("both resources require a verified Supabase token", async () => {
  assert.equal((await request("services", { accessToken: null })).status, 401);
  assert.equal((await request("bookings", { accessToken: "invalid" })).status, 401);
  assert.equal(databaseRequests.length, 0);
});

test("service HTTP CRUD uses the current schema and deactivates listings", async () => {
  service = null;
  let response = await request("services", {
    method: "POST", body: { ...serviceInput, provider_id: consumerId },
  });
  assert.equal(response.status, 201);
  assert.equal((await response.json()).data.id, serviceId);
  assert.deepEqual(databaseRequests.at(-1).body, { ...serviceInput, provider_id: providerId });

  response = await request("services");
  assert.equal(response.status, 200);
  assert.deepEqual(await response.json(), { data: [service] });

  response = await request(`services/${serviceId}`);
  assert.equal(response.status, 200);
  assert.deepEqual(await response.json(), { data: service });
  assert.equal((await request("services/not-a-uuid")).status, 400);
  assert.equal((await request(`services/${missingId}`)).status, 404);

  response = await request(`services/${serviceId}`, { method: "PATCH", body: { price: 25 } });
  assert.equal(response.status, 200);
  assert.deepEqual(databaseRequests.at(-1).body, { price: 25 });
  assert.equal(databaseRequests.at(-1).query.provider_id, `eq.${providerId}`);
  response = await request(`services/${serviceId}`);
  assert.equal(response.status, 200);
  assert.equal((await response.json()).data.price, 25);

  response = await request(`services/${serviceId}`, { method: "DELETE" });
  assert.equal(response.status, 204);
  assert.equal(databaseRequests.at(-1).method, "PATCH");
  assert.deepEqual(databaseRequests.at(-1).body, { is_active: false });
  assert.equal((await request(`services/${serviceId}`, { accessToken: consumerToken })).status, 404);
  response = await request(`services/${serviceId}`);
  assert.equal(response.status, 200);
  assert.equal((await response.json()).data.is_active, false);
});

test("service API returns a generic 500 on an unexpected database failure", async (t) => {
  const logError = t.mock.method(console, "error", () => {});
  const response = await request(`services/${failureId}`);
  assert.equal(response.status, 500);
  assert.deepEqual(await response.json(), { error: "An unexpected server error occurred" });
  assert.equal(logError.mock.callCount(), 1);
});

test("booking creation derives price, participants, and initial status from trusted data", async () => {
  let response = await request("bookings", {
    method: "POST",
    accessToken: consumerToken,
    body: { ...bookingInput, consumer_id: providerId, provider_id: consumerId, price: 1, status: "accepted" },
  });
  assert.equal(response.status, 201);
  assert.deepEqual((await response.json()).data, booking);
  const [lookup, insert] = databaseRequests;
  assert.equal(lookup.query.id, `eq.${serviceId}`);
  assert.match(lookup.query.select, /is_active/);
  assert.equal(insert.path, "/rest/v1/bookings");
  assert.equal(insert.token, consumerToken);
  assert.deepEqual(insert.body, bookingFields);

  service.is_active = false;
  response = await request("bookings", { method: "POST", accessToken: consumerToken, body: bookingInput });
  assert.equal(response.status, 404);
  assert.equal(databaseRequests.at(-1).method, "GET");
  assert.equal(databaseRequests.at(-1).path, "/rest/v1/services");

  response = await request("bookings", {
    method: "POST",
    accessToken: consumerToken,
    body: { ...bookingInput, booking_date: "2027-02-30" },
  });
  assert.equal(response.status, 400);
});

test("booking reads use the caller's token to query the bookings table", async () => {
  let response = await request("bookings", { accessToken: consumerToken });
  assert.equal(response.status, 200);
  assert.deepEqual(await response.json(), { data: [booking] });
  assert.equal(databaseRequests.at(-1).path, "/rest/v1/bookings");
  assert.equal(databaseRequests.at(-1).token, consumerToken);
  assert.equal(databaseRequests.at(-1).query.consumer_id, `eq.${consumerId}`);

  response = await request(`bookings/${bookingId}`, { accessToken: consumerToken });
  assert.equal(response.status, 200);
  assert.deepEqual(await response.json(), { data: booking });
  assert.equal(databaseRequests.at(-1).query.id, `eq.${bookingId}`);
});

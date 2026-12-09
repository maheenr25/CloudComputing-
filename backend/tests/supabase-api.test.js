const assert = require("node:assert/strict");
const { once } = require("node:events");
const { createServer } = require("node:http");
const { after, before, test } = require("node:test");
const app = require("../app");

const userId = "376de8c0-8539-4e35-b6e1-60979b41f96c";
const otherId = "4bfec968-0c1b-4299-b2a9-ddff7e6468c0";
const serviceId = "08704d65-f037-4c59-87d9-08ad3f78cb83";
const bookingId = "854f7470-29be-4bfa-a988-e60718f0e7d0";
const token = "test-access-token";
const anonKey = "test-project-public-key";

const service = { id: serviceId, provider_id: userId, title: "Tutoring", price: 20, active: true };
const booking = { id: bookingId, service_id: serviceId, consumer_id: userId, status: "pending" };
const databaseRequests = [];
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
    if (req.headers.authorization !== `Bearer ${token}` || req.headers.apikey !== anonKey) {
      return send(res, 401, { message: "Bad credentials" });
    }
    if (url.pathname === "/auth/v1/user") return send(res, 200, { id: userId });

    const chunks = [];
    for await (const chunk of req) chunks.push(chunk);
    const body = chunks.length ? JSON.parse(Buffer.concat(chunks).toString()) : undefined;
    const query = Object.fromEntries(url.searchParams);
    databaseRequests.push({ method: req.method, path: url.pathname, query, body });

    if (url.pathname === "/rest/v1/services") {
      if (req.method === "POST") return send(res, 201, { ...service, ...body });
      if (req.method === "PATCH") return send(res, 200, { ...service, ...body });
      if (query.id && query.id !== `eq.${serviceId}`) return send(res, 200, []);
      return send(res, 200, [service]);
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

after(async () => {
  await Promise.all([api, supabase].map((server) => new Promise((resolve) => {
    server.close(resolve);
    server.closeAllConnections?.();
  })));
});

function request(path, { method = "GET", body, accessToken = token } = {}) {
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

test("services use Maheen's columns and tie writes to the token owner", async () => {
  let response = await request("services");
  assert.equal(response.status, 200);
  assert.deepEqual(await response.json(), { data: [service] });

  response = await request(`services/${serviceId}`);
  assert.deepEqual(await response.json(), { data: service });
  assert.equal((await request("services/not-a-uuid")).status, 400);

  response = await request("services", {
    method: "POST", body: { title: " Tutoring ", price: 20, provider_id: otherId },
  });
  assert.equal(response.status, 201);
  assert.equal(response.headers.get("location"), `/api/services/${serviceId}`);
  assert.deepEqual(databaseRequests.at(-1).body, { title: "Tutoring", price: 20, provider_id: userId });

  response = await request(`services/${serviceId}`, { method: "PATCH", body: { price: 25 } });
  assert.equal(response.status, 200);
  assert.deepEqual(databaseRequests.at(-1).body, { price: 25 });
  assert.equal(databaseRequests.at(-1).query.provider_id, `eq.${userId}`);

  response = await request(`services/${serviceId}`, { method: "DELETE" });
  assert.equal(response.status, 204);
  assert.equal(databaseRequests.at(-1).method, "PATCH");
  assert.deepEqual(databaseRequests.at(-1).body, { active: false });
});

test("booking creation requires an active service and leaves the status to the database", async () => {
  const start = databaseRequests.length;
  const scheduledFor = "2027-01-15T13:00:00Z";
  let response = await request("bookings", {
    method: "POST",
    body: { service_id: serviceId, scheduled_for: scheduledFor, consumer_id: otherId, status: "accepted" },
  });
  assert.equal(response.status, 201);
  assert.equal((await response.json()).data.status, "pending");
  const [lookup, insert] = databaseRequests.slice(start);
  assert.equal(lookup.query.active, "eq.true");
  assert.equal(insert.path, "/rest/v1/bookings");
  assert.deepEqual(insert.body, { service_id: serviceId, consumer_id: userId, scheduled_for: scheduledFor });

  response = await request("bookings", { method: "POST", body: { service_id: otherId } });
  assert.equal(response.status, 404);
  assert.equal(databaseRequests.at(-1).method, "GET");
  assert.equal(databaseRequests.at(-1).path, "/rest/v1/services");

  response = await request("bookings", {
    method: "POST", body: { service_id: serviceId, scheduled_for: "2027-02-30T13:00:00Z" },
  });
  assert.equal(response.status, 400);
});

test("booking reads use the caller's token to query the bookings table", async () => {
  let response = await request("bookings");
  assert.equal(response.status, 200);
  assert.deepEqual(await response.json(), { data: [booking] });
  assert.equal(databaseRequests.at(-1).path, "/rest/v1/bookings");

  response = await request(`bookings/${bookingId}`);
  assert.equal(response.status, 200);
  assert.deepEqual(await response.json(), { data: booking });
  assert.equal(databaseRequests.at(-1).query.id, `eq.${bookingId}`);
});

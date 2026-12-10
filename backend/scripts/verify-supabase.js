require("dotenv").config();

const assert = require("node:assert/strict");
const { randomUUID } = require("node:crypto");
const { once } = require("node:events");
const { createClient } = require("@supabase/supabase-js");

const clientOptions = {
  auth: { autoRefreshToken: false, detectSessionInUrl: false, persistSession: false },
};

function checked(result, operation) {
  if (result.error) {
    const { code, status, name } = result.error;
    throw new Error(`${operation} failed (${code || status || name || "Supabase error"})`);
  }
  return result.data;
}

async function run() {
  if (!process.argv.includes("--disposable-project")) {
    throw new Error("Pass --disposable-project only when targeting a Supabase project for test data.");
  }
  const { supabaseUrl } = require("../config/runtime").validateRuntimeEnvironment();
  const { SUPABASE_ANON_KEY: publicKey, SUPABASE_SERVICE_ROLE_KEY: adminKey } = process.env;
  if (!adminKey || adminKey === "your-service-role-key" || adminKey === publicKey) {
    throw new Error("Set SUPABASE_SERVICE_ROLE_KEY for temporary account setup and cleanup.");
  }

  const fixtureClient = createClient(supabaseUrl, adminKey, clientOptions);
  const fixtureUsers = [];
  const runId = randomUUID();
  const password = `${randomUUID()}aA0!`;
  const app = require("../app");
  let server;

  async function createUser(role) {
    const email = `flexitask-smoke-${role}-${runId}@example.com`;
    const { user } = checked(await fixtureClient.auth.admin.createUser({
      email,
      password,
      email_confirm: true,
      user_metadata: {
        name: `FlexiTask smoke ${role}`,
        role: role === "admin" ? "consumer" : role,
        postcode: "SW1A 1AA",
      },
    }), `Create ${role} fixture`);
    fixtureUsers.push({ id: user.id, email });
    if (role === "admin") {
      checked(await fixtureClient.from("profiles").update({ role: "admin" })
        .eq("id", user.id).select("role").single(), "Set admin fixture role");
    }
    const loginClient = createClient(supabaseUrl, publicKey, clientOptions);
    const { session } = checked(await loginClient.auth.signInWithPassword({ email, password }), `Sign in ${role}`);
    return { id: user.id, token: session.access_token, role };
  }

  async function request(path, { as, method = "GET", body, status = 200 } = {}) {
    const headers = { Accept: "application/json" };
    if (as) headers.Authorization = `Bearer ${as.token}`;
    if (body !== undefined) headers["Content-Type"] = "application/json";
    const response = await fetch(`http://127.0.0.1:${server.address().port}${path}`, {
      method,
      headers,
      body: body === undefined ? undefined : JSON.stringify(body),
      signal: AbortSignal.timeout(15000),
    });
    assert.equal(response.status, status, `${method} ${path} expected ${status}, got ${response.status}`);
    const result = response.status === 204 ? null : await response.json();
    if (status >= 400) assert.equal(typeof result.error, "string");
    console.log(`${method} ${path} -> ${status}`);
    return result;
  }

  async function verifyStoredService(id, { price, active }) {
    // Read the temporary row independently of the Express response.
    const row = checked(await fixtureClient.from("services").select("id,price,is_active")
      .eq("id", id).single(), "Verify stored service");
    assert.equal(row.price, price);
    assert.equal(row.is_active, active);
    console.log(`Hosted service ${row.id} | price=${row.price} | active=${row.is_active}`);
  }

  try {
    server = app.listen(0, "127.0.0.1");
    await once(server, "listening");

    for (const path of ["/health", "/api/health"]) assert.equal((await request(path)).status, "ok");
    assert.ok((await request("/api/instance")).instance);
    await request("/api/auth/me", { status: 401 });

    const provider = await createUser("provider");
    const consumer = await createUser("consumer");
    const admin = await createUser("admin");
    for (const as of [provider, consumer, admin]) {
      const { data } = await request("/api/auth/me", { as });
      assert.equal(data.id, as.id);
      assert.equal(data.role, as.role);
    }

    const profilePath = `/api/users/${consumer.id}`;
    assert.equal((await request("/api/users", { as: consumer })).data.id, consumer.id);
    assert.equal((await request(profilePath, { as: consumer })).data.id, consumer.id);
    assert.equal((await request(profilePath, {
      as: consumer, method: "PATCH", body: { name: "Smoke consumer" },
    })).data.name, "Smoke consumer");
    assert.equal((await request(profilePath, {
      as: consumer, method: "PUT", body: { postcode: "SW1A 1AA" },
    })).data.postcode, "SW1A 1AA");
    await request(profilePath, { as: provider, status: 403 });
    await request("/api/users", { as: consumer, method: "POST", status: 405 });
    await request(profilePath, { as: consumer, method: "DELETE", status: 405 });

    const adminUserPath = `/api/admin/users/${consumer.id}`;
    await request("/api/admin/summary", { as: consumer, status: 403 });
    const { data: summary } = await request("/api/admin/summary", { as: admin });
    assert.ok(summary.profiles >= fixtureUsers.length);
    assert.ok((await request("/api/admin/users", { as: admin })).data.some(({ id }) => id === consumer.id));
    assert.equal((await request(adminUserPath, { as: admin })).data.id, consumer.id);
    assert.equal((await request(adminUserPath, {
      as: admin, method: "PATCH", body: { name: "Smoke consumer edited" },
    })).data.name, "Smoke consumer edited");
    await request(adminUserPath, { as: admin, method: "DELETE", status: 405 });

    const { data: service } = await request("/api/services", {
      as: provider, method: "POST", status: 201, body: {
        name: `API smoke service ${runId}`,
        category: "Other",
        description: "Temporary API verification listing",
        price: 12.5,
        duration_minutes: 30,
      },
    });
    assert.equal(service.provider_id, provider.id);
    await verifyStoredService(service.id, { price: 12.5, active: true });
    const servicePath = `/api/services/${service.id}`;
    assert.ok((await request("/api/services", { as: consumer })).data.some(({ id }) => id === service.id));
    assert.equal((await request(servicePath, { as: consumer })).data.id, service.id);
    assert.equal((await request(servicePath, {
      as: provider, method: "PATCH", body: { price: 15 },
    })).data.price, 15);
    assert.equal((await request(servicePath, { as: consumer })).data.price, 15);
    await verifyStoredService(service.id, { price: 15, active: true });
    await request(servicePath, { as: provider, method: "PUT", body: { description: "Updated test listing" } });
    const postcode = await request("/api/location/postcode/SW1A%201AA");
    assert.equal(postcode.data.postcode, "SW1A 1AA");
    const nearby = await request("/api/location/nearby?postcode=SW1A%201AA&radius_km=10", { as: consumer });
    assert.ok(nearby.data.some(({ id, distance_km: distance }) => id === service.id && distance === 0));

    const bookingInput = {
      service_id: service.id,
      booking_date: new Date(Date.now() + 86400000).toISOString().slice(0, 10),
      booking_time: "09:00",
      booking_end_time: "09:30",
    };
    async function book() {
      const { data: booking } = await request("/api/bookings", {
        as: consumer, method: "POST", status: 201, body: bookingInput,
      });
      assert.equal(booking.status, "pending");
      assert.equal(booking.price, 15);
      return `/api/bookings/${booking.id}`;
    }
    const cancelledPath = await book();
    assert.equal((await request(cancelledPath, { as: consumer, method: "DELETE" })).data.status, "cancelled");

    const bookingPath = await book();
    const bookingId = bookingPath.split("/").pop();
    assert.ok((await request("/api/bookings", { as: provider })).data.some(({ id }) => id === bookingId));
    assert.equal((await request(bookingPath, { as: consumer })).data.id, bookingId);
    assert.equal((await request(bookingPath, {
      as: provider, method: "PATCH", body: { status: "accepted" },
    })).data.status, "accepted");

    const { data: message } = await request("/api/messages", {
      as: consumer, method: "POST", status: 201,
      body: { receiver_id: provider.id, booking_id: bookingId, content: "Temporary test message" },
    });
    assert.equal(message.sender_id, consumer.id);
    const messagePath = `/api/messages/${message.id}`;
    assert.ok((await request(`/api/messages?booking_id=${bookingId}`, {
      as: provider,
    })).data.some(({ id }) => id === message.id));
    assert.ok((await request(`${messagePath}/read`, { as: provider, method: "PATCH" })).data.read_at);
    await request(messagePath, { as: consumer, method: "DELETE", status: 204 });

    const paymentInput = { booking_id: bookingId };
    const { data: payment } = await request("/api/payments/simulate", {
      as: consumer, method: "POST", status: 201, body: paymentInput,
    });
    assert.equal(payment.status, "paid");
    assert.equal(payment.simulated, true);
    assert.equal(payment.amount, 15);
    await request("/api/payments/simulate", { as: consumer, method: "POST", status: 409, body: paymentInput });
    const paymentPath = `/api/payments/${payment.id}`;
    assert.ok((await request("/api/payments", { as: provider })).data.some(({ id }) => id === payment.id));
    assert.equal((await request(paymentPath, { as: consumer })).data.id, payment.id);
    await request(paymentPath, { as: admin, method: "PATCH", status: 405 });
    await request(paymentPath, { as: admin, method: "DELETE", status: 405 });
    const completed = await request(bookingPath, {
      as: provider, method: "PATCH", body: { status: "completed" },
    });
    assert.equal(completed.data.status, "completed");
    assert.ok(completed.data.completed_at);
    await request(servicePath, { as: provider, method: "DELETE", status: 204 });
    await request(servicePath, { as: consumer, status: 404 });
    await verifyStoredService(service.id, { price: 15, active: false });
  } finally {
    server?.close();
    const failures = [];
    for (const { id, email } of fixtureUsers.reverse()) {
      try {
        checked(await fixtureClient.auth.admin.deleteUser(id), "Remove fixture account");
      } catch {
        failures.push(email);
      }
    }
    if (failures.length) {
      console.error(`Cleanup failed for: ${failures.join(", ")}`);
      process.exitCode = 1;
    }
  }
  if (!process.exitCode) console.log("Live Supabase verification passed and fixture accounts were removed.");
}

run().catch((error) => {
  console.error(`Live Supabase verification failed: ${error.message}`);
  process.exitCode = 1;
});

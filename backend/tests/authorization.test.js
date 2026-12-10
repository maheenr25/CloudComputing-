const { after, beforeEach, test } = require("node:test");
const assert = require("node:assert/strict");
const request = require("supertest");

const ids = {
  consumer: "11111111-1111-4111-8111-111111111111",
  provider: "22222222-2222-4222-8222-222222222222",
  otherProvider: "33333333-3333-4333-8333-333333333333",
  admin: "44444444-4444-4444-8444-444444444444",
  service: "55555555-5555-4555-8555-555555555555",
  booking: "66666666-6666-4666-8666-666666666666",
};

const identities = {
  "consumer-token": { id: ids.consumer, email: "consumer@example.test" },
  "provider-token": { id: ids.provider, email: "provider@example.test" },
  "other-provider-token": {
    id: ids.otherProvider,
    email: "other-provider@example.test",
  },
  "admin-token": { id: ids.admin, email: "admin@example.test" },
  "orphan-token": { id: "77777777-7777-4777-8777-777777777777", email: "orphan@example.test" },
};

const roles = {
  [ids.consumer]: "consumer",
  [ids.provider]: "provider",
  [ids.otherProvider]: "provider",
  [ids.admin]: "admin",
};

let state;

function resetState() {
  state = {
    profiles: Object.entries(roles).map(([id, role]) => ({ id, role })),
    services: [
      {
        id: ids.service,
        provider_id: ids.provider,
        name: "Original service",
        category: "Other",
        description: "Test service",
        price: 42.5,
        duration_minutes: 60,
        is_active: true,
      },
    ],
    service_categories: [{ name: "Other" }],
    profile_directory: [
      { id: ids.provider, postcode: "SW1A 1AA" },
      { id: ids.otherProvider, postcode: "WC2N 5DU" },
    ],
    bookings: [
      {
        id: ids.booking,
        service_id: ids.service,
        provider_id: ids.provider,
        consumer_id: ids.consumer,
        booking_date: "2026-12-10",
        booking_time: "09:00:00",
        booking_end_time: "10:00:00",
        price: 42.5,
        status: "pending",
      },
    ],
    messages: [],
    payments: [],
    rpcCalls: [],
    updates: [],
  };
}

class FakeQuery {
  constructor(table) {
    this.table = table;
    this.filters = [];
    this.operation = "select";
  }

  select() {
    return this;
  }

  eq(column, value) {
    this.filters.push((row) => row[column] === value);
    return this;
  }

  in(column, values) {
    this.filters.push((row) => values.includes(row[column]));
    return this;
  }

  order() {
    return this;
  }

  insert(value) {
    this.operation = "insert";
    this.value = value;
    return this;
  }

  update(value) {
    this.operation = "update";
    this.value = value;
    state.updates.push({ table: this.table, values: { ...value } });
    return this;
  }

  delete() {
    this.operation = "delete";
    return this;
  }

  maybeSingle() {
    return Promise.resolve(this.execute(true));
  }

  single() {
    return Promise.resolve(this.execute(true));
  }

  then(resolve, reject) {
    return Promise.resolve(this.execute(false)).then(resolve, reject);
  }

  execute(single) {
    const rows = state[this.table];
    if (!rows) return { data: null, error: new Error(`Unknown table: ${this.table}`) };

    if (this.operation === "insert") {
      const input = Array.isArray(this.value) ? this.value : [this.value];
      const inserted = input.map((row, index) => ({
        id: row.id || `77777777-7777-4777-8777-${String(index + 1).padStart(12, "0")}`,
        created_at: new Date().toISOString(),
        ...row,
      }));
      rows.push(...inserted);
      return { data: single ? inserted[0] : inserted, error: null };
    }

    const matches = rows.filter((row) => this.filters.every((filter) => filter(row)));
    if (this.operation === "select") {
      return { data: single ? matches[0] || null : matches, error: null };
    }
    if (this.operation === "update") {
      for (const row of matches) Object.assign(row, this.value);
      return { data: single ? matches[0] || null : matches, error: null };
    }
    if (this.operation === "delete") {
      const matchedRows = new Set(matches);
      state[this.table] = rows.filter((row) => !matchedRows.has(row));
      return { data: single ? matches[0] || null : matches, error: null };
    }
    return { data: null, error: new Error(`Unknown operation: ${this.operation}`) };
  }
}

function createTestSupabaseClient(token) {
  return {
    auth: {
      getUser: async (receivedToken) => {
        if (receivedToken === "auth-outage-token") {
          return { data: { user: null }, error: { name: "AuthRetryableFetchError", status: 0 } };
        }
        const user = receivedToken === token ? identities[token] : null;
        return {
          data: { user: user || null },
          error: user ? null : new Error("Invalid token"),
        };
      },
    },
    from: (table) => new FakeQuery(table),
    rpc: async (name, args) => {
      state.rpcCalls.push({ name, args });
      return { data: null, error: null };
    },
  };
}

require("../config/supabase").createSupabaseClient = createTestSupabaseClient;
const app = require("../app");
const server = app.listen(0);
const api = request(server);

beforeEach(resetState);
after((done) => server.close(done));

function withToken(token) {
  return { Authorization: `Bearer ${token}` };
}

test("authentication rejects missing and malformed bearer credentials", async () => {
  const missing = await api.get("/api/auth/me");
  assert.equal(missing.status, 401);
  assert.match(missing.body.error, /bearer token/i);

  const malformed = await api.get("/api/auth/me").set({ Authorization: "Basic abc123" });
  assert.equal(malformed.status, 401);
  assert.match(malformed.body.error, /bearer token/i);
});

test("authentication rejects invalid tokens and profiles without a valid role", async () => {
  const invalid = await api.get("/api/auth/me").set(withToken("invalid-token"));
  assert.equal(invalid.status, 401);
  assert.match(invalid.body.error, /invalid|expired/i);

  const orphan = await api.get("/api/auth/me").set(withToken("orphan-token"));
  assert.equal(orphan.status, 403);
  assert.match(orphan.body.error, /profile/i);
});

test("authenticated users receive their verified identity and role", async () => {
  const response = await api.get("/api/auth/me").set(withToken("admin-token"));
  assert.equal(response.status, 200);
  assert.deepEqual(response.body, {
    data: { id: ids.admin, email: "admin@example.test", role: "admin" },
  });
});

test("an upstream auth outage is reported as unavailable instead of invalid credentials", async () => {
  const response = await api.get("/api/auth/me").set(withToken("auth-outage-token"));
  assert.equal(response.status, 503);
  assert.match(response.body.error, /authentication is unavailable/i);
});

test("the API never accepts passwords for profile creation", async () => {
  const response = await api
    .post("/api/users")
    .set(withToken("consumer-token"))
    .send({
      email: "new-user@example.test",
      password: "ExamplePassword123!",
      name: "New User",
      role: "consumer",
    });

  assert.equal(response.status, 405);
  assert.match(response.body.error, /Supabase Auth/i);
  assert.match(response.body.error, /passwords are never accepted/i);
});

test("consumers cannot create provider listings", async () => {
  const response = await api
    .post("/api/services")
    .set(withToken("consumer-token"))
    .send({
      name: "Forbidden service",
      category: "Other",
      description: "Not allowed",
      price: 10,
      duration_minutes: 30,
    });

  assert.equal(response.status, 403);
  assert.equal(state.services.length, 1);
});

test("only providers can create services and only consumers can create bookings", async () => {
  const providerService = await api
    .post("/api/services")
    .set(withToken("provider-token"))
    .send({
      name: "Provider service",
      category: "Other",
      description: "Allowed",
      price: 10,
      duration_minutes: 30,
    });
  assert.equal(providerService.status, 201);

  for (const token of ["consumer-token", "admin-token"]) {
    const response = await api
      .post("/api/services")
      .set(withToken(token))
      .send({
        name: "Restricted service",
        category: "Other",
        description: "Not allowed",
        price: 10,
        duration_minutes: 30,
      });
    assert.equal(response.status, 403);
  }

  for (const token of ["provider-token", "admin-token"]) {
    const response = await api
      .post("/api/bookings")
      .set(withToken(token))
      .send({
        service_id: ids.service,
        booking_date: "2026-12-10",
        booking_time: "09:00",
        booking_end_time: "10:00",
      });
    assert.equal(response.status, 403);
  }
});

test("booking creation takes provider, consumer, price and status from trusted data", async () => {
  const response = await api
    .post("/api/bookings")
    .set(withToken("consumer-token"))
    .send({
      service_id: ids.service,
      booking_date: "2026-12-10",
      booking_time: "09:00",
      booking_end_time: "10:00",
      provider_id: ids.otherProvider,
      consumer_id: ids.otherProvider,
      price: 0.01,
      status: "completed",
    });

  assert.equal(response.status, 201);
  assert.equal(response.body.data.provider_id, ids.provider);
  assert.equal(response.body.data.consumer_id, ids.consumer);
  assert.equal(response.body.data.price, 42.5);
  assert.equal(response.body.data.status, "pending");
});

test("booking creation rejects nonexistent dates before inserting", async () => {
  const response = await api
    .post("/api/bookings")
    .set(withToken("consumer-token"))
    .send({
      service_id: ids.service,
      booking_date: "2026-02-30",
      booking_time: "09:00",
      booking_end_time: "10:00",
    });

  assert.equal(response.status, 400);
  assert.match(response.body.error, /valid date/i);
  assert.equal(state.bookings.length, 1);
});

test("profile update routes reject null and empty roles for other users", async () => {
  for (const path of [`/api/admin/users/${ids.consumer}`, `/api/users/${ids.consumer}`]) {
    for (const role of [null, ""]) {
      const response = await api.patch(path).set(withToken("admin-token")).send({ role });
      assert.equal(response.status, 400);
      assert.equal(response.body.error, "Invalid role");
    }
  }
  assert.equal(state.updates.length, 0);
});

test("providers cannot edit another provider's service or booking", async () => {
  const serviceResponse = await api
    .patch(`/api/services/${ids.service}`)
    .set(withToken("other-provider-token"))
    .send({ name: "Changed by another provider" });
  assert.equal(serviceResponse.status, 404);
  assert.equal(state.services[0].name, "Original service");

  const bookingResponse = await api
    .patch(`/api/bookings/${ids.booking}`)
    .set(withToken("other-provider-token"))
    .send({ status: "accepted" });
  assert.equal(bookingResponse.status, 404);
  assert.equal(state.bookings[0].status, "pending");
});

test("a rejected listing cannot create a service category", async () => {
  const response = await api.post("/api/services").set(withToken("provider-token")).send({
    name: "Invalid service",
    category: "Unused category",
    description: "Test service",
    price: -1,
    duration_minutes: 30,
  });

  assert.equal(response.status, 400);
  assert.deepEqual(state.service_categories, [{ name: "Other" }]);
});

test("editing another provider's listing cannot create a service category", async () => {
  const response = await api.patch(`/api/services/${ids.service}`)
    .set(withToken("other-provider-token")).send({ category: "Unused category" });

  assert.equal(response.status, 404);
  assert.deepEqual(state.service_categories, [{ name: "Other" }]);
});

test("booking completion updates only status and leaves completed_at to the database trigger", async () => {
  state.bookings[0].status = "accepted";
  const response = await api
    .patch(`/api/bookings/${ids.booking}`)
    .set(withToken("provider-token"))
    .send({ status: "completed", completed_at: "2000-01-01T00:00:00.000Z" });

  assert.equal(response.status, 200);
  assert.deepEqual(state.updates.at(-1), {
    table: "bookings",
    values: { status: "completed" },
  });
});

test("message sender identity comes from the authenticated token", async () => {
  const response = await api
    .post("/api/messages")
    .set(withToken("consumer-token"))
    .send({
      sender_id: ids.otherProvider,
      receiver_id: ids.provider,
      booking_id: ids.booking,
      content: "Hello",
    });

  assert.equal(response.status, 201);
  assert.equal(response.body.data.sender_id, ids.consumer);
  assert.equal(state.messages[0].sender_id, ids.consumer);
});

test("admin routes and payment simulation enforce roles", async () => {
  const adminResponse = await api
    .get("/api/admin/summary")
    .set(withToken("provider-token"));
  assert.equal(adminResponse.status, 403);

  const consumerAdminResponse = await api
    .get("/api/admin/summary")
    .set(withToken("consumer-token"));
  assert.equal(consumerAdminResponse.status, 403);

  const adminSummaryResponse = await api
    .get("/api/admin/summary")
    .set(withToken("admin-token"));
  assert.equal(adminSummaryResponse.status, 200);

  const paymentResponse = await api
    .post("/api/payments/simulate")
    .set(withToken("provider-token"))
    .send({ booking_id: ids.booking });
  assert.equal(paymentResponse.status, 403);
  assert.equal(state.rpcCalls.length, 0);
});

test("profile reads are limited to the caller unless the caller is an admin", async () => {
  const ownProfile = await api
    .get(`/api/users/${ids.consumer}`)
    .set(withToken("consumer-token"));
  assert.equal(ownProfile.status, 200);
  assert.equal(ownProfile.body.data.id, ids.consumer);

  const crossProfile = await api
    .get(`/api/users/${ids.provider}`)
    .set(withToken("consumer-token"));
  assert.equal(crossProfile.status, 403);

  const adminProfile = await api
    .get(`/api/users/${ids.provider}`)
    .set(withToken("admin-token"));
  assert.equal(adminProfile.status, 200);
  assert.equal(adminProfile.body.data.id, ids.provider);
});

test("users cannot promote their own profile through the profile API", async () => {
  const response = await api
    .patch(`/api/users/${ids.consumer}`)
    .set(withToken("consumer-token"))
    .send({ role: "admin" });

  assert.equal(response.status, 400);
  assert.equal(state.profiles.find((profile) => profile.id === ids.consumer).role, "consumer");
});

test("nearby search combines active database services with postcode coordinates", async () => {
  const secondServiceId = "88888888-8888-4888-8888-888888888888";
  state.services.push({
    id: secondServiceId,
    provider_id: ids.otherProvider,
    name: "Farther service",
    category: "Other",
    description: "Test service",
    price: 20,
    duration_minutes: 30,
    is_active: true,
  });
  const originalFetch = global.fetch;
  global.fetch = async (_url, options = {}) => {
    if (options.method === "POST") {
      return {
        ok: true,
        status: 200,
        json: async () => ({
          status: 200,
          result: [
            {
              query: "SW1A 1AA",
              result: { latitude: 51.5014, longitude: -0.1419 },
            },
            {
              query: "WC2N 5DU",
              result: { latitude: 51.5074, longitude: -0.1278 },
            },
          ],
        }),
      };
    }
    return {
      ok: true,
      status: 200,
      json: async () => ({
        status: 200,
        result: { latitude: 51.5014, longitude: -0.1419 },
      }),
    };
  };
  try {
    const response = await api
      .get("/api/location/nearby?postcode=SW1A%201AA&radius_km=5")
      .set(withToken("consumer-token"));
    assert.equal(response.status, 200);
    assert.deepEqual(
      response.body.data.map((service) => service.name),
      ["Original service", "Farther service"],
    );
    assert.equal(response.body.data[0].distance_km, 0);
    assert.ok(response.body.data[1].distance_km > 0);
  } finally {
    global.fetch = originalFetch;
  }
});

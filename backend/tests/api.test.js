const assert = require("node:assert/strict");
const { once } = require("node:events");
const { after, before, test } = require("node:test");
const app = require("../app");

let server;
let baseUrl;

before(async () => {
  server = app.listen(0, "127.0.0.1");
  await once(server, "listening");
  baseUrl = `http://127.0.0.1:${server.address().port}`;
});

after(() => {
  return new Promise((resolve, reject) => {
    server.close((error) => error ? reject(error) : resolve());
    server.closeIdleConnections?.();
  });
});

for (const path of ["/health", "/api/health"]) {
  test(`GET ${path} reports the running instance`, async () => {
    const response = await fetch(baseUrl + path);

    assert.equal(response.status, 200);
    assert.deepEqual(await response.json(), {
      status: "ok",
      instance: process.env.HOSTNAME || `${process.pid}-local`,
    });
  });
}

test("unknown routes return a JSON 404", async () => {
  const response = await fetch(baseUrl + "/api/unknown");

  assert.equal(response.status, 404);
  assert.deepEqual(await response.json(), { error: "Route not found" });
});

test("malformed JSON returns a JSON 400", async () => {
  const response = await fetch(baseUrl + "/api/unknown", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: "{",
  });

  assert.equal(response.status, 400);
  assert.deepEqual(await response.json(), { error: "Invalid JSON" });
});

test("oversized JSON returns a JSON 413", async () => {
  const response = await fetch(baseUrl + "/api/unknown", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify("a".repeat(100 * 1024)),
  });

  assert.equal(response.status, 413);
  assert.deepEqual(await response.json(), { error: "Request body too large" });
});

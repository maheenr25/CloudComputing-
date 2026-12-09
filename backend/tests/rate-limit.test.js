const { after, test } = require("node:test");
const assert = require("node:assert/strict");
const request = require("supertest");

process.env.RATE_LIMIT_MAX = "1";
const app = require("../app");
const server = app.listen(0);
const api = request(server);

after((done) => server.close(done));

test("health endpoints bypass API rate limits while application routes remain limited", async () => {
  for (let index = 0; index < 3; index += 1) {
    assert.equal((await api.get("/health")).status, 200);
    assert.equal((await api.get("/api/health")).status, 200);
  }

  assert.equal((await api.get("/api/instance")).status, 200);
  assert.equal((await api.get("/api/instance")).status, 429);
});

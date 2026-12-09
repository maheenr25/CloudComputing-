import http from "k6/http";
import { Counter } from "k6/metrics";
import { check, sleep } from "k6";

const baseUrl = (__ENV.BASE_URL || "https://localhost").replace(/\/+$/, "");
const instanceResponses = new Counter("api_instance_responses");

if (!/^https?:\/\/(localhost|127\.0\.0\.1|flexitask-api)(:\d+)?$/i.test(baseUrl)) {
  throw new Error("BASE_URL must point to localhost or the in-cluster flexitask-api service.");
}

export const options = {
  insecureSkipTLSVerify: true,
  stages: [
    { duration: "10s", target: 1 },
    { duration: "20s", target: 2 },
    { duration: "5s", target: 0 },
  ],
  thresholds: {
    http_req_failed: ["rate<0.05"],
    http_req_duration: ["p(95)<1000"],
  },
};

export default function () {
  const health = http.get(`${baseUrl}/api/health`);
  const instance = health.json("instance");
  if (typeof instance === "string") {
    instanceResponses.add(1, { instance });
  }
  check(health, {
    "health endpoint returns 200": (response) => response.status === 200,
    "health endpoint reports readiness": (response) =>
      response.json("status") === "ok",
    "health response identifies a replica": (response) =>
      typeof response.json("instance") === "string",
  });
  sleep(1);
}

const http = require("node:http");
const https = require("node:https");

const args = new Map(
  process.argv.slice(2).map((argument) => {
    const [key, ...value] = argument.replace(/^--/, "").split("=");
    return [key, value.join("=")];
  }),
);
const target = new URL(
  args.get("url") || process.env.LOAD_TEST_URL || "https://localhost/health",
);
const durationSeconds = Number(args.get("duration") || 10);
const concurrency = Number(args.get("concurrency") || 5);
const maxRequests = Number(args.get("requests") || 100);
const loopbackHosts = new Set(["localhost", "127.0.0.1", "::1", "[::1]"]);

if (!["http:", "https:"].includes(target.protocol)) {
  throw new Error("The load-test URL must use HTTP or HTTPS.");
}
if (!loopbackHosts.has(target.hostname)) {
  throw new Error("Load tests are restricted to localhost targets.");
}
if (target.username || target.password) {
  throw new Error("Credentials are not allowed in the load-test URL.");
}
if (!Number.isInteger(durationSeconds) || durationSeconds < 1 || durationSeconds > 60) {
  throw new Error("Duration must be between 1 and 60 seconds.");
}
if (!Number.isInteger(concurrency) || concurrency < 1 || concurrency > 25) {
  throw new Error("Concurrency must be between 1 and 25 workers.");
}
if (!Number.isInteger(maxRequests) || maxRequests < 1 || maxRequests > 120) {
  throw new Error("Request count must be between 1 and 120.");
}

const transport = target.protocol === "https:" ? https : http;
const agent =
  target.protocol === "https:"
    ? new https.Agent({ keepAlive: true, rejectUnauthorized: false })
    : new http.Agent({ keepAlive: true });
const latencies = [];
let successfulRequests = 0;
let failedRequests = 0;
let startedRequests = 0;
const deadline = Date.now() + durationSeconds * 1000;

function requestOnce() {
  const startedAt = process.hrtime.bigint();
  return new Promise((resolve) => {
    const request = transport.request(
      target,
      { method: "GET", agent },
      (response) => {
        response.resume();
        response.on("end", () => {
          const latency =
            Number(process.hrtime.bigint() - startedAt) / 1_000_000;
          latencies.push(latency);
          if (response.statusCode >= 200 && response.statusCode < 300) {
            successfulRequests += 1;
          } else {
            failedRequests += 1;
          }
          resolve();
        });
      },
    );

    request.setTimeout(5000, () => request.destroy(new Error("Request timed out")));
    request.on("error", () => {
      latencies.push(Number(process.hrtime.bigint() - startedAt) / 1_000_000);
      failedRequests += 1;
      resolve();
    });
    request.end();
  });
}

async function worker() {
  while (Date.now() < deadline && startedRequests < maxRequests) {
    startedRequests += 1;
    await requestOnce();
  }
}

function percentile(sortedLatencies, fraction) {
  return sortedLatencies[
    Math.min(
      sortedLatencies.length - 1,
      Math.ceil(sortedLatencies.length * fraction) - 1,
    )
  ];
}

async function main() {
  console.log(
    `GET ${target.origin}${target.pathname} for up to ${durationSeconds}s, ${maxRequests} requests, ${concurrency} workers`,
  );
  await Promise.all(Array.from({ length: concurrency }, worker));
  agent.destroy();

  const sortedLatencies = latencies.sort((a, b) => a - b);
  const totalRequests = successfulRequests + failedRequests;
  const elapsedSeconds = Math.max(
    (Date.now() - (deadline - durationSeconds * 1000)) / 1000,
    0.001,
  );
  console.log(`Requests: ${totalRequests}`);
  console.log(`Successful: ${successfulRequests}`);
  console.log(`Failed: ${failedRequests}`);
  console.log(`Throughput: ${(totalRequests / elapsedSeconds).toFixed(2)} req/s`);
  if (sortedLatencies.length) {
    console.log(`Latency p50: ${percentile(sortedLatencies, 0.5).toFixed(2)} ms`);
    console.log(`Latency p95: ${percentile(sortedLatencies, 0.95).toFixed(2)} ms`);
    console.log(`Latency max: ${sortedLatencies.at(-1).toFixed(2)} ms`);
  }
  if (failedRequests > 0) process.exitCode = 1;
}

main().catch((error) => {
  agent.destroy();
  console.error(error.message);
  process.exitCode = 1;
});

require("dotenv").config();

const baseUrl = String(process.env.DEPLOYMENT_URL || "").replace(/\/+$/, "");
const accessToken = String(process.env.DEPLOYMENT_ACCESS_TOKEN || "").trim();

if (!baseUrl) {
  console.error("DEPLOYMENT_URL is required, for example https://api.example.com");
  process.exit(1);
}

async function check(path, options = {}) {
  const response = await fetch(`${baseUrl}${path}`, options);
  let body = null;
  try {
    body = await response.json();
  } catch {
    // The status assertion below still gives a useful failure for non-JSON output.
  }
  return { response, body };
}

async function main() {
  for (const path of ["/health", "/api/health", "/api/instance"]) {
    const { response, body } = await check(path);
    if (!response.ok) throw new Error(`${path} returned HTTP ${response.status}`);
    if (path !== "/api/instance" && body?.status !== "ok") {
      throw new Error(`${path} did not report status=ok`);
    }
  }

  const auth = await check("/api/auth/me", {
    headers: accessToken ? { Authorization: `Bearer ${accessToken}` } : undefined,
  });
  if (accessToken) {
    if (!auth.response.ok || !auth.body?.data?.id || !auth.body?.data?.role) {
      throw new Error(`/api/auth/me did not authenticate the supplied token (HTTP ${auth.response.status})`);
    }
    console.log(`Authenticated deployment user ${auth.body.data.id} (${auth.body.data.role})`);
  } else if (auth.response.status !== 401) {
    throw new Error(`/api/auth/me should reject unauthenticated requests (HTTP ${auth.response.status})`);
  }

  console.log(`Deployment verification passed for ${baseUrl}`);
}

main().catch((error) => {
  console.error(`Deployment verification failed: ${error.message}`);
  process.exitCode = 1;
});

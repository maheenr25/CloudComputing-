function required(name) {
  const value = String(process.env[name] || "").trim();
  if (!value) throw new Error(`${name} is required.`);
  return value;
}

function validateRuntimeEnvironment() {
  const portText = String(process.env.PORT || "3001").trim();
  const port = Number(portText);
  if (!Number.isInteger(port) || port < 1 || port > 65535) {
    throw new Error("PORT must be an integer between 1 and 65535.");
  }

  const supabaseUrl = required("SUPABASE_URL");
  try {
    const parsed = new URL(supabaseUrl);
    if (!/^https?:$/.test(parsed.protocol)) throw new Error("unsupported protocol");
  } catch {
    throw new Error("SUPABASE_URL must be a valid HTTP(S) URL.");
  }
  required("SUPABASE_ANON_KEY");

  if (process.env.NODE_ENV === "production") {
    required("CORS_ORIGIN");
  }

  return { port, supabaseUrl };
}

module.exports = { validateRuntimeEnvironment };

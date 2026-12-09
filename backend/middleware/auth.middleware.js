const { createSupabaseClient } = require("../config/supabase");

async function authenticate(req, res, next) {
  const match = /^Bearer\s+(\S+)$/i.exec(req.get("Authorization") || "");
  if (!match) {
    return res.status(401).json({ error: "A Supabase bearer token is required" });
  }

  if (!process.env.SUPABASE_URL || !process.env.SUPABASE_ANON_KEY) {
    return res.status(503).json({ error: "Supabase is not configured" });
  }

  const token = match[1];
  const supabase = createSupabaseClient(token);
  const { data, error } = await supabase.auth.getUser(token);

  if (error?.name === "AuthRetryableFetchError" || error?.status >= 500) {
    return res.status(503).json({ error: "Supabase authentication is unavailable" });
  }

  if (error || !data?.user) {
    return res.status(401).json({ error: "Invalid or expired bearer token" });
  }

  req.supabase = supabase;
  req.user = data.user;
  return next();
}

module.exports = { authenticate };

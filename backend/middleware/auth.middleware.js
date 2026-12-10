const { createSupabaseClient } = require("../config/supabase");

async function authenticate(req, res, next) {
  // Every protected API request must carry a Supabase access token.
  const authorization = req.get("authorization") || "";
  const match = /^Bearer\s+(\S+)$/i.exec(authorization);

  if (!match) {
    return res.status(401).json({ error: "A Supabase bearer token is required" });
  }

  try {
    // Supabase validates the JWT and returns the authenticated account.
    const supabase = createSupabaseClient(match[1]);
    const { data: authData, error: authError } = await supabase.auth.getUser(match[1]);
    if (authError?.name === "AuthRetryableFetchError" || authError?.status >= 500) {
      return res.status(503).json({ error: "Supabase authentication is unavailable" });
    }
    if (authError || !authData?.user) {
      return res.status(401).json({ error: "Invalid or expired bearer token" });
    }

    // The role is read from the database profile, not trusted from the client.
    const { data: profile, error: profileError } = await supabase
      .from("profiles")
      .select("id,role")
      .eq("id", authData.user.id)
      .maybeSingle();

    if (profileError) throw profileError;
    if (!profile || !["admin", "provider", "consumer"].includes(profile.role)) {
      return res.status(403).json({ error: "A valid user profile is required" });
    }

    req.supabase = supabase;
    req.user = { id: authData.user.id, email: authData.user.email, role: profile.role };
    return next();
  } catch (error) {
    return next(error);
  }
}

function requireRole(...roles) {
  // Route handlers use this guard for least-privilege role enforcement.
  return (req, res, next) => {
    if (!roles.includes(req.user?.role)) {
      return res.status(403).json({ error: "You do not have permission to perform this action" });
    }
    return next();
  };
}

module.exports = { authenticate, requireRole };

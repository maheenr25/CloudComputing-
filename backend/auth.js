async function verifyAccessToken(token) {
  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_ANON_KEY;
  if (!url || !key) throw new Error("Supabase server configuration is missing.");

  const response = await fetch(`${url.replace(/\/$/, "")}/auth/v1/user`, {
    headers: { apikey: key, Authorization: `Bearer ${token}` },
  });
  const user = response.ok ? await response.json() : null;
  if (!user?.id) {
    const verificationError = new Error("Invalid or expired access token.");
    verificationError.status = 401;
    throw verificationError;
  }

  // A service-role key lets the API read the canonical role from profiles.
  // Without it, only server-managed app_metadata is considered authoritative.
  if (process.env.SUPABASE_SERVICE_ROLE_KEY) {
    const profileResponse = await fetch(
      `${url.replace(/\/$/, "")}/rest/v1/profiles?id=eq.${encodeURIComponent(user.id)}&select=role`,
      {
        headers: {
          apikey: process.env.SUPABASE_SERVICE_ROLE_KEY,
          Authorization: `Bearer ${process.env.SUPABASE_SERVICE_ROLE_KEY}`,
        },
      },
    );
    const profiles = profileResponse.ok ? await profileResponse.json() : [];
    user.role = profiles[0]?.role || null;
  }
  return user;
}

function extractBearerToken(header) {
  if (typeof header !== "string") return null;
  const match = header.match(/^Bearer\s+(.+)$/i);
  return match?.[1] || null;
}

function requireAuth(options = {}) {
  const verify = options.verify || verifyAccessToken;
  const allowedRoles = options.roles || null;

  return async (req, res, next) => {
    const token = extractBearerToken(req.get("authorization"));
    if (!token) return res.status(401).json({ error: "Bearer token required." });

    try {
      const authUser = await verify(token);
      const role = authUser.role || authUser.app_metadata?.role;
      if (allowedRoles && !allowedRoles.includes(role)) {
        return res.status(403).json({ error: "Insufficient role permissions." });
      }
      req.auth = { token, user: authUser, role };
      return next();
    } catch (error) {
      return res.status(error.status === 403 ? 403 : 401).json({
        error: error.status === 403 ? error.message : "Invalid or expired access token.",
      });
    }
  };
}

module.exports = { extractBearerToken, requireAuth, verifyAccessToken };

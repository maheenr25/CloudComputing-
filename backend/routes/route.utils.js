function isUuid(value) {
  return typeof value === "string"
    && /^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/i.test(value);
}

function httpError(status, message) {
  return Object.assign(new Error(message), { status, publicMessage: message });
}

async function queryData(query) {
  const { data, error, status } = await query;
  if (!error) return data;

  if (status === 401) throw httpError(401, "Invalid or expired bearer token");
  if (status === 403 || error.code === "42501") {
    throw httpError(403, "You do not have permission to perform this action");
  }
  if (error.code === "23503") {
    throw httpError(409, "A required user profile or related record is missing");
  }
  if (error.code === "23505") throw httpError(409, "The record already exists");
  if (status === 0 || status >= 500) {
    throw httpError(503, "Supabase data is unavailable");
  }

  throw new Error(`Supabase query failed (${error.code || status})`);
}

module.exports = { isUuid, httpError, queryData };

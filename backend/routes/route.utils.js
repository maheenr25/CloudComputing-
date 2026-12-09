function asyncRoute(handler) {
  return (req, res, next) => Promise.resolve(handler(req, res, next)).catch(next);
}

function applyFilters(query, filters) {
  return Object.entries(filters).reduce(
    (current, [key, value]) => (value === undefined ? current : current.eq(key, value)),
    query,
  );
}

function pick(source, keys) {
  return Object.fromEntries(
    keys.filter((key) => source[key] !== undefined).map((key) => [key, source[key]]),
  );
}

function isUuid(value) {
  return typeof value === "string" &&
    /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(value);
}

function timeToSeconds(value) {
  const match = /^([01]\d|2[0-3]):([0-5]\d)(?::([0-5]\d))?$/.exec(String(value || ""));
  if (!match) return null;
  return Number(match[1]) * 3600 + Number(match[2]) * 60 + Number(match[3] || 0);
}

function isValidTimeRange(start, end) {
  const startSeconds = timeToSeconds(start);
  const endSeconds = timeToSeconds(end);
  return startSeconds !== null && endSeconds !== null && endSeconds > startSeconds;
}

function haversineKm(from, to) {
  const radians = (degrees) => (degrees * Math.PI) / 180;
  const latitudeDelta = radians(to.latitude - from.latitude);
  const longitudeDelta = radians(to.longitude - from.longitude);
  const a =
    Math.sin(latitudeDelta / 2) ** 2 +
    Math.cos(radians(from.latitude)) *
      Math.cos(radians(to.latitude)) *
      Math.sin(longitudeDelta / 2) ** 2;
  return 6371 * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

function isValidRadiusKm(radiusKm) {
  return Number.isFinite(radiusKm) && radiusKm > 0 && radiusKm <= 100;
}

module.exports = {
  asyncRoute,
  applyFilters,
  pick,
  isUuid,
  isValidTimeRange,
  haversineKm,
  isValidRadiusKm,
};

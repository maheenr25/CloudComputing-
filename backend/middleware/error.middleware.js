function notFound(req, res) {
  res.status(404).json({ error: "Route not found" });
}

function errorHandler(error, req, res, next) {
  if (res.headersSent) return next(error);

  const statusByCode = {
    "23505": 409,
    "23502": 400,
    "23503": 400,
    "23514": 400,
    "22003": 400,
    "22007": 400,
    "22008": 400,
    "22P02": 400,
    "42501": 403,
    P0001: 409,
    P0002: 404,
    PGRST116: 404,
  };
  const status = error.status || statusByCode[error.code] || 500;
  const message = error.publicMessage ||
    (status >= 500 ? "An unexpected server error occurred" : error.message || "The request could not be completed");

  if (status >= 500 && !error.publicMessage) console.error(error);
  res.status(status).json({ error: message });
}

module.exports = { notFound, errorHandler };

const { STATUS_CODES } = require("node:http");
const express = require("express");
const { requireAuth } = require("./auth");
const services = require("./routes/services.routes");
const bookings = require("./routes/bookings.routes");

const app = express();

app.disable("x-powered-by");
app.use(express.json({ limit: "100kb" }));

app.get(["/health", "/api/health"], (_req, res) => {
  res.json({ status: "ok", instance: process.env.HOSTNAME || `${process.pid}-local` });
});

app.get("/api/auth/me", requireAuth(), (req, res) => {
  res.json({
    id: req.auth.user.id,
    email: req.auth.user.email || null,
    role: req.auth.role || null,
  });
});

app.use("/api/services", services);
app.use("/api/bookings", bookings);

app.use((_req, res) => {
  res.status(404).json({ error: "Route not found" });
});

app.use((error, _req, res, next) => {
  if (res.headersSent) return next(error);

  if (error.type === "entity.parse.failed") {
    return res.status(400).json({ error: "Invalid JSON" });
  }

  if (error.type === "entity.too.large") {
    return res.status(413).json({ error: "Request body too large" });
  }

  if (error.publicMessage) {
    return res.status(error.status).json({ error: error.publicMessage });
  }

  if (error.status >= 400 && error.status < 500) {
    return res.status(error.status).json({ error: STATUS_CODES[error.status] });
  }

  console.error(error);
  return res.status(500).json({ error: "Internal server error" });
});

module.exports = app;

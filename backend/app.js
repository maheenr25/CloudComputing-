require("dotenv").config();

const express = require("express");
const cors = require("cors");
const helmet = require("helmet");
const { createRateLimiter } = require("./middleware/rateLimit.middleware");
const { notFound, errorHandler } = require("./middleware/error.middleware");

const app = express();
app.disable("x-powered-by");
app.use(helmet());
app.use(cors({
  origin: process.env.CORS_ORIGIN ? process.env.CORS_ORIGIN.split(",").map((origin) => origin.trim()) : true,
  methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
  allowedHeaders: ["Content-Type", "Authorization"],
}));
app.use(express.json({ limit: "100kb" }));

<<<<<<< HEAD
// Expo web needs CORS; native clients do not send an Origin header.
app.use((req, res, next) => {
  const allowedOrigins = (process.env.CORS_ORIGIN || "")
    .split(",")
    .map((origin) => origin.trim())
    .filter(Boolean);
  const requestOrigin = req.headers.origin;
  if (requestOrigin && (allowedOrigins.length === 0 || allowedOrigins.includes(requestOrigin))) {
    res.setHeader("Access-Control-Allow-Origin", requestOrigin);
    res.setHeader("Vary", "Origin");
  }
  res.setHeader("Access-Control-Allow-Headers", "Content-Type, Authorization");
  res.setHeader("Access-Control-Allow-Methods", "GET,POST,PATCH,PUT,DELETE,OPTIONS");
  if (req.method === "OPTIONS") return res.sendStatus(204);
  next();
});

app.get(["/health", "/api/health"], (_req, res) => {
  res.json({ status: "ok", instance: process.env.HOSTNAME || `${process.pid}-local` });
});

app.get("/api/auth/me", requireAuth(), (req, res) => {
  res.json({
    id: req.auth.user.id,
    email: req.auth.user.email || null,
    role: req.auth.role || null,
=======
const instanceId = process.env.HOSTNAME || `${process.pid}-local`;
const health = (req, res) =>
  res.status(200).json({
    status: "ok",
    instance: instanceId,
>>>>>>> 856be58f712e8ae8949974dce63b43c0c96549bb
  });

app.get("/health", health);
app.get("/api/health", health);
app.use(createRateLimiter({
  windowMs: Number(process.env.RATE_LIMIT_WINDOW_MS) || 15 * 60 * 1000,
  max: Number(process.env.RATE_LIMIT_MAX) || 120,
}));
app.get("/api/instance", (req, res) => res.status(200).json({ instance: instanceId }));
app.use("/api/auth", require("./routes/auth.routes"));
app.use("/api/services", require("./routes/services.routes"));
app.use("/api/bookings", require("./routes/bookings.routes"));
app.use("/api/messages", require("./routes/messages.routes"));
app.use("/api/payments", require("./routes/payments.routes"));
app.use("/api/users", require("./routes/users.routes"));
app.use("/api/admin", require("./routes/admin.routes"));
app.use("/api/location", require("./routes/location.routes"));

app.use(notFound);
app.use(errorHandler);

module.exports = app;

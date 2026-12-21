// Load environment variables before anything reads them.
require("dotenv").config();

const path = require("path");
const express = require("express");
const cors = require("cors");
const helmet = require("helmet");

const authRoutes = require("./routes/auth");
const messageRoutes = require("./routes/messages");
const friendsRoutes = require("./routes/friends");
const realtimeRoutes = require("./routes/realtime");

const app = express();

// Security headers. The CORS policy for /uploads is relaxed because profile
// pictures are loaded cross-origin by the frontend dev server / static host.
app.use(
  helmet({
    crossOriginResourcePolicy: { policy: "cross-origin" },
  })
);
app.disable("x-powered-by");

// CORS: only origins listed in CLIENT_URL (comma separated) may call the API.
const allowedOrigins = (process.env.CLIENT_URL || "http://localhost:5173")
  .split(",")
  .map((origin) => origin.trim())
  .filter(Boolean);
app.use(cors({ origin: allowedOrigins }));

app.use(express.json({ limit: "100kb" }));
// Pusher's auth endpoint posts application/x-www-form-urlencoded bodies.
app.use(express.urlencoded({ extended: false }));

// Global rate limit to slow down scraping / brute force. Tests can disable it.
if (process.env.DISABLE_RATE_LIMIT !== "true") {
  const { rateLimit } = require("express-rate-limit");
  app.use(
    rateLimit({
      windowMs: 15 * 60 * 1000,
      limit: 300,
      standardHeaders: "draft-7",
      legacyHeaders: false,
      message: { success: false, message: "Too many requests, please slow down" },
    })
  );
}

// Server health check.
app.get("/", (req, res) =>
  res.json({ success: true, message: "Server is running" })
);

// Uploaded profile pictures. Absolute path so it does not depend on cwd.
app.use(
  "/uploads",
  express.static(path.join(__dirname, "uploads"), {
    dotfiles: "deny",
    index: false,
    maxAge: "7d",
  })
);

app.use("/auth", authRoutes);
app.use("/messages", messageRoutes);
app.use("/friends", friendsRoutes);
app.use("/pusher", realtimeRoutes);

// 404 for unknown routes (JSON, not the HTML default).
app.use((req, res) =>
  res.status(404).json({ success: false, message: "Route not found" })
);

// Central error handler: multer errors, thrown validation errors and anything
// forwarded by asyncHandler land here with a JSON body.
// eslint-disable-next-line no-unused-vars
app.use((err, req, res, next) => {
  const status = err.statusCode || err.status || 500;
  if (status >= 500) console.error(err);
  const message =
    status >= 500 && process.env.NODE_ENV === "production"
      ? "Internal server error"
      : err.message;
  res.status(status).json({ success: false, message });
});

module.exports = app;

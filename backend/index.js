// Entry point: validate configuration, connect to MongoDB, start the server.
require("dotenv").config();

function requireEnv(name) {
  if (!process.env[name]) {
    console.error(`FATAL: missing required environment variable ${name}`);
    console.error("Copy backend/.env.example to backend/.env and fill it in.");
    process.exit(1);
  }
  return process.env[name];
}

requireEnv("DATABASE_URL");
requireEnv("JWT_SECRET");

const mongoose = require("mongoose");
const app = require("./app");

const PORT = Number(process.env.PORT) || 8000;

mongoose
  .connect(process.env.DATABASE_URL)
  .then(() => console.log("Database connected"))
  .catch((err) => {
    console.error("Database connection failed: " + err.message);
    // In production a broken database is fatal so the process manager can
    // restart us; in development keep the API up so routes can be inspected.
    if (process.env.NODE_ENV === "production") process.exit(1);
  });

app.listen(PORT, "0.0.0.0", () =>
  console.log(`Server listening on port ${PORT}`)
);

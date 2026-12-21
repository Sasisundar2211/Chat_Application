// Shared test bootstrap. Environment MUST be set before ../app is required
// because the rate limiter reads its config at import time.

process.env.JWT_SECRET = process.env.JWT_SECRET || "test-secret";
process.env.DISABLE_RATE_LIMIT = "true";
process.env.CLIENT_URL = "http://localhost:5173";
delete process.env.OPENAI_API_KEY;
delete process.env.PUSHER_APP_ID;
delete process.env.PUSHER_KEY;
delete process.env.PUSHER_SECRET;
delete process.env.PUSHER_CLUSTER;

const mongoose = require("mongoose");
// Fail fast instead of buffering forever when a test reaches the database:
// the test suite intentionally runs without a MongoDB instance.
mongoose.set("bufferCommands", false);

const app = require("../app");
const { signAccessToken } = require("../utils/tokens");

const TEST_USER_ID = "64a000000000000000000001";
const OTHER_USER_ID = "64a000000000000000000002";

function tokenFor(userId = TEST_USER_ID, name = "Tester") {
  return signAccessToken({ _id: userId, name });
}

async function startServer() {
  const server = await new Promise((resolve) => {
    const s = app.listen(0, "127.0.0.1", () => resolve(s));
  });
  const base = `http://127.0.0.1:${server.address().port}`;
  return { server, base };
}

async function post(base, path, { body, token, headers } = {}) {
  const finalHeaders = { ...(headers || {}) };
  if (token) finalHeaders.Authorization = `Bearer ${token}`;
  if (body !== undefined && !(body instanceof FormData)) {
    finalHeaders["Content-Type"] = "application/json";
  }
  const res = await fetch(`${base}${path}`, {
    method: "POST",
    headers: finalHeaders,
    body:
      body instanceof FormData
        ? body
        : body !== undefined
          ? JSON.stringify(body)
          : undefined,
  });
  return { status: res.status, json: await res.json().catch(() => null) };
}

async function get(base, path, { token, headers } = {}) {
  const finalHeaders = { ...(headers || {}) };
  if (token) finalHeaders.Authorization = `Bearer ${token}`;
  const res = await fetch(`${base}${path}`, { headers: finalHeaders });
  return { status: res.status, json: await res.json().catch(() => null) };
}

module.exports = {
  app,
  startServer,
  post,
  get,
  tokenFor,
  TEST_USER_ID,
  OTHER_USER_ID,
};

const { rateLimit } = require("express-rate-limit");

// Shared limiter factory. Everything is skipped when DISABLE_RATE_LIMIT=true
// (used by the test suite).
const disabled = process.env.DISABLE_RATE_LIMIT === "true";
const noop = (req, res, next) => next();

function makeLimiter(limit, windowMs, message) {
  if (disabled) return noop;
  return rateLimit({
    windowMs,
    limit,
    standardHeaders: "draft-7",
    legacyHeaders: false,
    message: { success: false, message },
  });
}

// Login / signup / resend: strict, to blunt credential stuffing.
const authLimiter = makeLimiter(
  20,
  15 * 60 * 1000,
  "Too many attempts, please try again later"
);

// AI reply suggestions: generous but bounded.
const aiLimiter = makeLimiter(
  15,
  60 * 1000,
  "Too many AI requests, please wait a moment"
);

module.exports = { authLimiter, aiLimiter };

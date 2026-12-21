// Helpers for building the deterministic ids that join a pair of users:
// the same value is used as a conversation id (messages) and as a
// connection id (friendships), so both sides always derive it identically.

const OBJECT_ID_RE = /^[0-9a-f]{24}$/i;
const PAIR_ID_RE = /^[0-9a-f]{48}$/i;

function badRequest(message) {
  const err = new Error(message);
  err.statusCode = 400;
  return err;
}

// Validate and normalize a 24-hex id (lowercase, trimmed).
function normalizeId(value, label = "id") {
  if (typeof value !== "string" || !OBJECT_ID_RE.test(value.trim())) {
    throw badRequest(`Invalid ${label}`);
  }
  return value.trim().toLowerCase();
}

// Order-independent pair id: min(a,b) + max(a,b) as lowercase hex.
function buildPairId(a, b) {
  const x = normalizeId(a, "user id");
  const y = normalizeId(b, "user id");
  return x <= y ? x + y : y + x;
}

function splitPairId(pair) {
  if (typeof pair !== "string" || !PAIR_ID_RE.test(pair)) {
    throw badRequest("Invalid connection id");
  }
  const left = pair.slice(0, 24).toLowerCase();
  const right = pair.slice(24).toLowerCase();
  return [left, right];
}

module.exports = {
  OBJECT_ID_RE,
  normalizeId,
  buildConversationId: buildPairId,
  buildConnectionId: buildPairId,
  splitPairId,
};

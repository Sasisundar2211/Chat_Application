// All JWT signing/verification goes through here so the secret lives in
// exactly one place (JWT_SECRET) and every token carries an expiry.

const jwt = require("jsonwebtoken");

function getSecret() {
  const secret = process.env.JWT_SECRET;
  if (!secret) {
    throw new Error("JWT_SECRET is not configured");
  }
  return secret;
}

function signAccessToken(user) {
  return jwt.sign(
    { _id: String(user._id), name: user.name },
    getSecret(),
    { expiresIn: "7d" }
  );
}

// Short-lived token used for the email verification link. The `purpose`
// claim keeps it from being replayed as an access token (same secret).
function signActivationToken(user) {
  return jwt.sign({ _id: String(user._id), purpose: "activate" }, getSecret(), {
    expiresIn: "24h",
  });
}

function verifyAccessToken(token) {
  if (typeof token !== "string" || !token.trim()) {
    throw new Error("Missing token");
  }
  // Accept both raw tokens and standard "Bearer <token>" headers.
  const raw = token.startsWith("Bearer ") ? token.slice(7).trim() : token.trim();
  const data = jwt.verify(raw, getSecret());
  if (data.purpose) throw new Error("Wrong token type");
  return data;
}

function verifyActivationToken(token) {
  const data = jwt.verify(token, getSecret());
  if (data.purpose !== "activate") throw new Error("Wrong token type");
  return data;
}

module.exports = {
  signAccessToken,
  signActivationToken,
  verifyAccessToken,
  verifyActivationToken,
};

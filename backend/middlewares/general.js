const { verifyAccessToken } = require("../utils/tokens");

// Attaches the verified token payload to req.user for downstream handlers.
function isLoggedIn(req, res, next) {
  try {
    req.user = verifyAccessToken(req.headers.authorization);
    return next();
  } catch (err) {
    return res
      .status(401)
      .json({ success: false, message: "Invalid or expired token" });
  }
}

module.exports = { isLoggedIn };

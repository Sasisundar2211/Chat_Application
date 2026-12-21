const User = require("../modals/ChatUser");
const bcrypt = require("bcrypt");
const nodemailer = require("nodemailer");

const {
  signAccessToken,
  signActivationToken,
  verifyActivationToken,
} = require("../utils/tokens");
const path = require("path");
const fs = require("fs/promises");

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const UPLOAD_DIR = path.join(__dirname, "..", "uploads");

function isEmailConfigured() {
  return Boolean(process.env.EMAIL_USER && process.env.EMAIL_PASS);
}

function trimSlash(url) {
  return url.replace(/\/+$/, "");
}

function apiBaseUrl() {
  return trimSlash(
    process.env.API_URL || `http://localhost:${process.env.PORT || 8000}`
  );
}

function clientUrl() {
  return trimSlash(process.env.CLIENT_URL || "http://localhost:5173");
}

async function sendActivationEmail(to, token) {
  const transport = nodemailer.createTransport({
    host: process.env.EMAIL_HOST || "smtp.gmail.com",
    port: Number(process.env.EMAIL_PORT || 587),
    secure: Number(process.env.EMAIL_PORT || 587) === 465,
    auth: { user: process.env.EMAIL_USER, pass: process.env.EMAIL_PASS },
  });

  await transport.sendMail({
    from: process.env.EMAIL_FROM || process.env.EMAIL_USER,
    to,
    subject: "Verify your GupShup email address",
    html: `
      <h1>Welcome to GupShup!</h1>
      <p>Confirm your email address to start chatting.</p>
      <p><a href="${apiBaseUrl()}/auth/activate-account/${token}">Verify my email</a></p>
      <p>This link expires in 24 hours. If you didn't create this account, ignore this email.</p>
    `,
  });
}

const login = async (req, res) => {
  const { email, password } = req.body || {};
  if (
    typeof email !== "string" ||
    typeof password !== "string" ||
    !email.trim() ||
    !password
  ) {
    return res
      .status(400)
      .json({ success: false, message: "Email and password are required" });
  }

  const user = await User.findOne({
    email: email.trim().toLowerCase(),
  }).select("+password");

  // Same message for "no such user" and "wrong password" to avoid leaking
  // which addresses are registered.
  if (!user || !user.verified) {
    return res.status(401).json({
      success: false,
      message: user
        ? "Please verify your email first"
        : "Invalid email or password",
    });
  }

  const passwordOk = await bcrypt.compare(password, user.password);
  if (!passwordOk) {
    return res
      .status(401)
      .json({ success: false, message: "Invalid email or password" });
  }

  const token = signAccessToken(user);
  return res.json({
    success: true,
    message: "Logged in",
    token,
    name: user.name,
    _id: user._id,
    profilePic: user.profilePic,
  });
};

const signup = async (req, res) => {
  const { name, email, password } = req.body || {};
  if (
    typeof name !== "string" ||
    typeof email !== "string" ||
    typeof password !== "string"
  ) {
    return res
      .status(400)
      .json({ success: false, message: "Name, email and password are required" });
  }

  const cleanName = name.trim();
  const cleanEmail = email.trim().toLowerCase();

  if (cleanName.length < 2 || cleanName.length > 60) {
    return res
      .status(400)
      .json({ success: false, message: "Name must be 2-60 characters" });
  }
  if (!EMAIL_RE.test(cleanEmail)) {
    return res
      .status(400)
      .json({ success: false, message: "Enter a valid email address" });
  }
  if (password.length < 8) {
    return res.status(400).json({
      success: false,
      message: "Password must be at least 8 characters",
    });
  }

  const existing = await User.findOne({ email: cleanEmail }).select("_id");
  if (existing) {
    return res.status(409).json({
      success: false,
      message: "An account with this email already exists",
    });
  }

  const emailEnabled = isEmailConfigured();
  const user = await User.create({
    name: cleanName,
    email: cleanEmail,
    password: await bcrypt.hash(password, 12),
    // Without SMTP configured we cannot verify anyone, so accounts are
    // auto-verified (development mode). Production MUST set EMAIL_*.
    verified: !emailEnabled,
  });

  if (!emailEnabled) {
    console.warn(
      "[auth] EMAIL_USER/EMAIL_PASS not set — auto-verifying new account (dev mode)"
    );
    return res.status(201).json({
      success: true,
      message: "Account created (dev mode: email verification skipped)",
    });
  }

  try {
    await sendActivationEmail(cleanEmail, signActivationToken(user));
  } catch (err) {
    console.error("Sending verification email failed:", err.message);
    // Roll back so the user can simply retry instead of being stuck
    // with an unverifiable account.
    await User.deleteOne({ _id: user._id });
    return res.status(500).json({
      success: false,
      message: "Could not send the verification email, please try again",
    });
  }

  return res.status(201).json({
    success: true,
    message: "Account created — check your email to verify it",
  });
};

const resendActivation = async (req, res) => {
  const { email } = req.body || {};
  if (typeof email !== "string" || !EMAIL_RE.test(email.trim())) {
    return res
      .status(400)
      .json({ success: false, message: "Enter a valid email address" });
  }

  // Identical response whether or not the account exists, so this endpoint
  // cannot be used to enumerate registered addresses.
  const genericResponse = {
    success: true,
    message:
      "If an unverified account exists for that email, a new verification link has been sent",
  };

  if (isEmailConfigured()) {
    const user = await User.findOne({ email: email.trim().toLowerCase() });
    if (user && !user.verified) {
      try {
        await sendActivationEmail(user.email, signActivationToken(user));
      } catch (err) {
        console.error("Resending verification email failed:", err.message);
      }
    }
  }

  return res.json(genericResponse);
};

const activateAccount = async (req, res) => {
  try {
    const data = verifyActivationToken(req.params.token);
    await User.findByIdAndUpdate(data._id, { verified: true });
    return res.redirect(`${clientUrl()}/?verification=success`);
  } catch (err) {
    return res.redirect(`${clientUrl()}/?verification=failed`);
  }
};

const uploadProfilPic = async (req, res) => {
  if (!req.file) {
    return res
      .status(400)
      .json({ success: false, message: "No image file provided" });
  }

  try {
    const profilePic = `/uploads/${req.file.filename}`;

    const current = await User.findById(req.user._id).select("profilePic");
    await User.findByIdAndUpdate(req.user._id, { profilePic });

    // Best-effort cleanup of the previous picture.
    if (current?.profilePic?.startsWith("/uploads/")) {
      const oldFile = path.join(UPLOAD_DIR, path.basename(current.profilePic));
      fs.unlink(oldFile).catch(() => {});
    }

    return res.json({
      success: true,
      message: "Profile picture updated",
      profilePic,
    });
  } catch (err) {
    return res
      .status(500)
      .json({ success: false, message: "Upload failed: " + err.message });
  }
};

module.exports = {
  login,
  signup,
  resendActivation,
  activateAccount,
  uploadProfilPic,
};

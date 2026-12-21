const mongoose = require("mongoose");

const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
      minlength: 2,
      maxlength: 60,
      index: true,
    },
    profilePic: {
      type: String,
      required: true,
      default: "https://cdn-icons-png.flaticon.com/512/149/149071.png",
    },
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },
    password: {
      type: String,
      required: true,
      // Never returned by queries unless explicitly selected (+password).
      select: false,
    },
    verified: {
      type: Boolean,
      // Accounts start unverified; signup flips this after the email check
      // (or immediately when SMTP is not configured, i.e. dev mode).
      default: false,
      required: true,
    },
  },
  { timestamps: true }
);

// Supports the friend search endpoint.
userSchema.index({ name: "text", email: "text" });

module.exports = mongoose.model("ChatUser", userSchema);

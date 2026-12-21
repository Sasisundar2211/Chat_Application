const fs = require("fs");
const path = require("path");
const crypto = require("crypto");
const multer = require("multer");

// Only real image formats are accepted, capped at 5 MB.
const ALLOWED_TYPES = {
  "image/png": ".png",
  "image/jpeg": ".jpg",
  "image/jpg": ".jpg",
  "image/webp": ".webp",
  "image/gif": ".gif",
};

const UPLOAD_DIR = path.join(__dirname, "..", "uploads");
// The directory must exist regardless of the process cwd.
fs.mkdirSync(UPLOAD_DIR, { recursive: true });

const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, UPLOAD_DIR),
  // Server-generated filename: the client's original name is never used,
  // which removes the path-traversal and overwrite risks.
  filename: (req, file, cb) => {
    const unique = `${Date.now()}-${crypto.randomBytes(6).toString("hex")}`;
    cb(null, `${req.user._id}-${unique}${ALLOWED_TYPES[file.mimetype]}`);
  },
});

const upload = multer({
  storage,
  limits: { fileSize: 5 * 1024 * 1024, files: 1 },
  fileFilter: (req, file, cb) => {
    if (ALLOWED_TYPES[file.mimetype]) return cb(null, true);
    const err = new Error("Only PNG, JPEG, WebP or GIF images are allowed");
    err.statusCode = 415;
    cb(err);
  },
});

module.exports = { upload, ALLOWED_TYPES, UPLOAD_DIR };

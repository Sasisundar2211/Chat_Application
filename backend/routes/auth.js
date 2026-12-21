const express = require("express");
const router = express.Router();

const asyncHandler = require("../utils/asyncHandler");
const {
  login,
  signup,
  resendActivation,
  activateAccount,
  uploadProfilPic,
} = require("../controllers/auth");
const { upload } = require("../middlewares/multer");
const { isLoggedIn } = require("../middlewares/general");
const { authLimiter } = require("../middlewares/rateLimit");

router.post("/login", authLimiter, asyncHandler(login));
router.post("/signup", authLimiter, asyncHandler(signup));
router.post("/resend-activation", authLimiter, asyncHandler(resendActivation));
router.get("/activate-account/:token", asyncHandler(activateAccount));
router.post(
  "/upload/profile-pic",
  isLoggedIn,
  upload.single("profilepic"),
  asyncHandler(uploadProfilPic)
);

module.exports = router;

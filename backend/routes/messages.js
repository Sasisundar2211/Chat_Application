const express = require("express");
const router = express.Router();

const asyncHandler = require("../utils/asyncHandler");
const {
  sendMessage,
  fetchAllMessages,
  aiSuggest,
} = require("../controllers/messages");
const { isLoggedIn } = require("../middlewares/general");
const { aiLimiter } = require("../middlewares/rateLimit");

router.post("/send-message", isLoggedIn, asyncHandler(sendMessage));
router.get("/get-message/:reciever", isLoggedIn, asyncHandler(fetchAllMessages));
router.post("/ai-suggest", isLoggedIn, aiLimiter, asyncHandler(aiSuggest));

module.exports = router;

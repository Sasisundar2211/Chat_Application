const express = require("express");
const router = express.Router();

const { pusherAuth } = require("../controllers/realtime");
const { isLoggedIn } = require("../middlewares/general");

// pusher-js posts form-encoded channel_name/socket_id to this endpoint.
router.post("/auth", isLoggedIn, pusherAuth);

module.exports = router;

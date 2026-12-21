// Pusher channel authorization. The server decides whether the caller may
// join a private channel; without this, client-side filtering would be the
// only thing keeping conversations private.

const { isConfigured, authenticateChannel } = require("../services/pusher");
const { splitPairId } = require("../utils/ids");

const USER_CHANNEL_PREFIX = "private-user-";
const CONVERSATION_CHANNEL_PREFIX = "private-conversation-";

function deny(res, message, status = 403) {
  return res.status(status).json({ success: false, message });
}

const pusherAuth = (req, res) => {
  const channel = req.body?.channel_name;
  const socketId = req.body?.socket_id;

  if (!channel || !socketId) {
    return deny(
      res,
      "channel_name and socket_id are required",
      400
    );
  }
  if (!channel.startsWith("private-")) {
    return deny(res, "Only private channels are allowed");
  }

  if (channel.startsWith(USER_CHANNEL_PREFIX)) {
    // A user may only join their own personal channel.
    const userId = channel.slice(USER_CHANNEL_PREFIX.length);
    if (userId !== req.user._id) {
      return deny(res, "Cannot join another user's channel");
    }
  } else if (channel.startsWith(CONVERSATION_CHANNEL_PREFIX)) {
    // The caller must be one of the two participants of the conversation.
    let ids;
    try {
      ids = splitPairId(channel.slice(CONVERSATION_CHANNEL_PREFIX.length));
    } catch (err) {
      return deny(res, err.message);
    }
    if (!ids.includes(req.user._id)) {
      return deny(res, "Not a participant of this conversation");
    }
  } else {
    return deny(res, "Unknown channel");
  }

  if (!isConfigured()) {
    return deny(res, "Realtime is not configured on this server", 503);
  }

  try {
    return res.json(authenticateChannel(channel, socketId));
  } catch (err) {
    return deny(res, err.message, 400);
  }
};

module.exports = { pusherAuth };

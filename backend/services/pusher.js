// Single shared Pusher client. Everything degrades gracefully when the
// Pusher env vars are missing: triggers become no-ops and the auth route
// answers 503, while the frontend falls back to polling.

const Pusher = require("pusher");

let client;

function isConfigured() {
  return Boolean(
    process.env.PUSHER_APP_ID &&
      process.env.PUSHER_KEY &&
      process.env.PUSHER_SECRET &&
      process.env.PUSHER_CLUSTER
  );
}

function getPusher() {
  if (!isConfigured()) return null;
  if (!client) {
    client = new Pusher({
      appId: process.env.PUSHER_APP_ID,
      key: process.env.PUSHER_KEY,
      secret: process.env.PUSHER_SECRET,
      cluster: process.env.PUSHER_CLUSTER,
      useTLS: true,
    });
  }
  return client;
}

async function triggerUser(userId, event, data) {
  const pusher = getPusher();
  if (!pusher) return;
  try {
    await pusher.trigger(`private-user-${userId}`, event, data);
  } catch (err) {
    console.error(`Pusher trigger ${event} failed: ${err.message}`);
  }
}

async function triggerConversation(conversationId, event, data) {
  const pusher = getPusher();
  if (!pusher) return;
  try {
    await pusher.trigger(`private-conversation-${conversationId}`, event, data);
  } catch (err) {
    console.error(`Pusher trigger ${event} failed: ${err.message}`);
  }
}

function authenticateChannel(channelName, socketId) {
  const pusher = getPusher();
  if (!pusher) throw new Error("Realtime is not configured");
  // `authorizeChannel` returns the { auth } payload pusher-js expects.
  return pusher.authorizeChannel(channelName, socketId);
}

module.exports = {
  isConfigured,
  getPusher,
  triggerUser,
  triggerConversation,
  authenticateChannel,
};

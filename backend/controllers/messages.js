const Messages = require("../modals/Messages");
const Friends = require("../modals/Friends");
const { buildConversationId, normalizeId } = require("../utils/ids");
const { triggerConversation } = require("../services/pusher");

const MAX_MESSAGE_LENGTH = 2000;

function invalid(res, message, status = 400) {
  return res.status(status).json({ success: false, message });
}

const sendMessage = async (req, res) => {
  const { message, reciever } = req.body || {};

  if (typeof message !== "string" || !message.trim()) {
    return invalid(res, "Message cannot be empty");
  }
  if (message.length > MAX_MESSAGE_LENGTH) {
    return invalid(
      res,
      `Message must be at most ${MAX_MESSAGE_LENGTH} characters`
    );
  }

  let receiverId;
  try {
    receiverId = normalizeId(reciever, "receiver id");
  } catch (err) {
    return invalid(res, err.message);
  }

  const senderId = normalizeId(req.user._id, "user id");
  if (senderId === receiverId) {
    return invalid(res, "You cannot message yourself");
  }

  const conversationId = buildConversationId(senderId, receiverId);

  // Only accepted friends may talk to each other — stops spam from strangers.
  const friendship = await Friends.findOne({
    connectionId: conversationId,
    status: "Accepted",
  });
  if (!friendship) {
    return invalid(
      res,
      "You can only send messages to friends",
      403
    );
  }

  const newMessage = await Messages.create({
    message: message.trim(),
    sender: senderId,
    reciever: receiverId,
    messageId: conversationId,
  });

  // Event goes to a private channel only the two participants can join.
  await triggerConversation(conversationId, "message-added", newMessage);

  return res.status(201).json({
    success: true,
    message: "Message sent",
    data: newMessage,
  });
};

const fetchAllMessages = async (req, res) => {
  let otherId;
  try {
    otherId = normalizeId(req.params.reciever, "receiver id");
  } catch (err) {
    return invalid(res, err.message);
  }

  const myId = normalizeId(req.user._id, "user id");
  if (myId === otherId) {
    return invalid(res, "Invalid conversation");
  }

  const conversationId = buildConversationId(myId, otherId);

  // The conversation id is derived from *my* id plus the requested peer,
  // so a caller can only ever read conversations they take part in.
  const messages = await Messages.find({ messageId: conversationId })
    .sort({ createdAt: 1 })
    .limit(500);

  return res.json({ success: true, messages });
};

// AI reply suggestion: uses any OpenAI-compatible endpoint. Returns 501 when
// the server has no OPENAI_API_KEY so the UI can show a friendly message.
const aiSuggest = async (req, res) => {
  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) {
    return res.status(501).json({
      success: false,
      message: "AI suggestions are not configured on this server",
    });
  }

  let otherId;
  try {
    otherId = normalizeId((req.body || {}).reciever, "receiver id");
  } catch (err) {
    return invalid(res, err.message);
  }

  const myId = normalizeId(req.user._id, "user id");
  if (myId === otherId) {
    return invalid(res, "Invalid conversation");
  }

  const conversationId = buildConversationId(myId, otherId);
  const history = await Messages.find({ messageId: conversationId })
    .sort({ createdAt: -1 })
    .limit(20)
    .lean();
  history.reverse();

  const transcript = history
    .map((m) => `${String(m.sender) === myId ? "Me" : "Them"}: ${m.message}`)
    .join("\n");

  const baseUrl = (
    process.env.OPENAI_API_URL || "https://api.openai.com/v1"
  ).replace(/\/+$/, "");

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 15000);

  try {
    const response = await fetch(`${baseUrl}/chat/completions`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model: process.env.OPENAI_MODEL || "gpt-4o-mini",
        max_tokens: 120,
        temperature: 0.7,
        messages: [
          {
            role: "system",
            content:
              "You are a quick reply assistant inside a chat app. Given the recent conversation, write ONE short reply (max 40 words) that the user would plausibly send next, in the same language as the conversation. Output only the reply text: no quotes, no preamble, no label.",
          },
          {
            role: "user",
            content: `Conversation so far:\n${
              transcript || "(no messages yet)"
            }\n\nWrite the next reply from me:`,
          },
        ],
      }),
      signal: controller.signal,
    });

    if (!response.ok) {
      const detail = await response.text().catch(() => "");
      console.error(`AI upstream error ${response.status}:`, detail.slice(0, 300));
      return res.status(502).json({
        success: false,
        message: "The AI service is unavailable right now",
      });
    }

    const data = await response.json();
    const suggestion = data?.choices?.[0]?.message?.content?.trim();
    if (!suggestion) {
      return res
        .status(502)
        .json({ success: false, message: "The AI returned no suggestion" });
    }

    return res.json({ success: true, suggestion });
  } catch (err) {
    console.error("AI request failed:", err.message);
    return res.status(502).json({
      success: false,
      message: "The AI service is unavailable right now",
    });
  } finally {
    clearTimeout(timer);
  }
};

module.exports = { sendMessage, fetchAllMessages, aiSuggest };

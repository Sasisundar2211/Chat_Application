const User = require("../modals/ChatUser");
const Friends = require("../modals/Friends");
const { buildConnectionId, normalizeId } = require("../utils/ids");
const { triggerUser } = require("../services/pusher");

function invalid(res, message, status = 400) {
  return res.status(status).json({ success: false, message });
}

// Full-text search over name/email. Returns a bounded list without the
// password field (password has select:false in the schema anyway).
const searchFriend = async (req, res) => {
  const { query } = req.body || {};
  if (typeof query !== "string" || !query.trim()) {
    return invalid(res, "Search query is required");
  }

  const users = await User.find({ $text: { $search: query.trim().slice(0, 100) } })
    .limit(20);

  const myId = normalizeId(req.user._id, "user id");
  return res.json({
    success: true,
    users: users.filter((u) => String(u._id) !== myId),
  });
};

const addFriend = async (req, res) => {
  let friendId;
  try {
    friendId = normalizeId(req.params.friendid, "friend id");
  } catch (err) {
    return invalid(res, err.message);
  }

  const myId = normalizeId(req.user._id, "user id");
  if (friendId === myId) {
    return invalid(res, "You cannot send a request to yourself");
  }

  const friend = await User.findById(friendId).select("_id");
  if (!friend) {
    return invalid(res, "No user found with that id", 404);
  }

  const connectionId = buildConnectionId(myId, friendId);

  const existing = await Friends.findOne({
    connectionId,
    $or: [{ status: "Pending" }, { status: "Accepted" }],
  });
  if (existing) {
    return invalid(res, "A request between you two already exists", 409);
  }

  let newFriend;
  try {
    newFriend = await Friends.create({
      sender: myId,
      receiver: friendId,
      connectionId,
      liveConnectionId: connectionId,
    });
  } catch (err) {
    // Unique index on liveConnectionId closes the race window.
    if (err.code === 11000) {
      return invalid(res, "A request between you two already exists", 409);
    }
    throw err;
  }

  const populated = await Friends.findById(newFriend._id).populate("sender");
  await triggerUser(friendId, "friend-request", populated);

  return res.status(201).json({ success: true, message: "Friend request sent" });
};

const giveConnectedFriends = async (req, res) => {
  const friends = await Friends.find({
    status: "Accepted",
    $or: [{ sender: req.user._id }, { receiver: req.user._id }],
  }).populate("sender receiver");

  return res.json({ success: true, friends });
};

const fetchPendingRequest = async (req, res) => {
  const friends = await Friends.find({
    status: "Pending",
    receiver: req.user._id,
  }).populate("sender");

  return res.json({ success: true, friends });
};

const acceptFriendRequest = async (req, res) => {
  let docId;
  try {
    docId = normalizeId(req.params.docid, "request id");
  } catch (err) {
    return invalid(res, err.message);
  }

  // Only the receiver may accept, and only while the request is Pending —
  // this prevents flipping an existing friendship to Rejected.
  const result = await Friends.findOneAndUpdate(
    { _id: docId, receiver: req.user._id, status: "Pending" },
    { status: "Accepted" },
    { new: true }
  );

  if (!result) {
    return invalid(res, "Invalid or already handled request");
  }

  const populated = await Friends.findById(result._id).populate(
    "sender receiver"
  );
  await triggerUser(String(populated.sender._id), "friend-request-accepted", populated);
  await triggerUser(String(populated.receiver._id), "friend-request-accepted", populated);

  return res.json({ success: true, message: "Request accepted" });
};

const rejectFriendRequest = async (req, res) => {
  let docId;
  try {
    docId = normalizeId(req.params.docid, "request id");
  } catch (err) {
    return invalid(res, err.message);
  }

  const result = await Friends.findOneAndUpdate(
    { _id: docId, receiver: req.user._id, status: "Pending" },
    { status: "Rejected", $unset: { liveConnectionId: "" } },
    { new: true }
  );

  if (!result) {
    return invalid(res, "Invalid or already handled request");
  }

  return res.json({ success: true, message: "Request rejected" });
};

module.exports = {
  searchFriend,
  addFriend,
  giveConnectedFriends,
  fetchPendingRequest,
  acceptFriendRequest,
  rejectFriendRequest,
};

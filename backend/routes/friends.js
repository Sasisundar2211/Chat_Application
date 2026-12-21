const express = require("express");
const router = express.Router();

const asyncHandler = require("../utils/asyncHandler");
const {
  searchFriend,
  addFriend,
  giveConnectedFriends,
  fetchPendingRequest,
  acceptFriendRequest,
  rejectFriendRequest,
} = require("../controllers/friends");
const { isLoggedIn } = require("../middlewares/general");

// Mutating operations use POST (not GET) so they cannot be triggered by
// prefetching, crawlers or a stray <img> tag.
router.post("/search-friend", isLoggedIn, asyncHandler(searchFriend));
router.post("/add-friend/:friendid", isLoggedIn, asyncHandler(addFriend));
router.get("/all-friends", isLoggedIn, asyncHandler(giveConnectedFriends));
router.get("/all-pending", isLoggedIn, asyncHandler(fetchPendingRequest));
router.post("/accept-request/:docid", isLoggedIn, asyncHandler(acceptFriendRequest));
router.post("/reject-request/:docid", isLoggedIn, asyncHandler(rejectFriendRequest));

module.exports = router;

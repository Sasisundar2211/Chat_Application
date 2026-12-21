const mongoose = require("mongoose");

const friendSchema = new mongoose.Schema(
  {
    sender: {
      type: mongoose.Types.ObjectId,
      ref: "ChatUser",
      required: true,
    },
    receiver: {
      type: mongoose.Types.ObjectId,
      ref: "ChatUser",
      required: true,
    },
    status: {
      type: String,
      enum: ["Pending", "Accepted", "Rejected"],
      default: "Pending",
      required: true,
    },
    connectionId: {
      type: String,
      required: true,
    },
    // Mirrors connectionId while the relationship is live (Pending or
    // Accepted) and is removed when the request is rejected. The sparse
    // unique index below therefore allows many historical Rejected docs
    // per pair but at most one live relationship — closing the
    // duplicate-request race at the database level.
    liveConnectionId: {
      type: String,
    },
  },
  { timestamps: true }
);

friendSchema.index(
  { liveConnectionId: 1 },
  { unique: true, sparse: true }
);

friendSchema.index({ connectionId: 1 });

module.exports = mongoose.model("Friends", friendSchema);

const mongoose = require("mongoose");

const messageSchema = new mongoose.Schema(
  {
    message: {
      type: String,
      required: true,
      trim: true,
      maxlength: 2000,
    },
    sender: {
      type: mongoose.Types.ObjectId,
      required: true,
    },
    reciever: {
      type: mongoose.Types.ObjectId,
      required: true,
    },
    // Deterministic id for the pair of participants; all reads of a
    // conversation filter on it, so it must be indexed.
    messageId: {
      type: String,
      required: true,
      index: true,
    },
  },
  {
    timestamps: true,
  }
);

module.exports = mongoose.model("Messages", messageSchema);

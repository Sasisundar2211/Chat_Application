const Messages = require("../modals/Messages");
const Pusher = require("pusher");
const dotenv = require("dotenv");
dotenv.config();

const pusher = new Pusher({
  appId: process.env.appId,
  key: process.env.key,
  secret: process.env.secret,
  cluster: process.env.cluster,
  useTLS: true,
});

// this function will send the message
const sendMessage = async (req, res) => {
  // receiver = objectId ( String)
  // message = String
  try {
    const { message, reciever } = req.body;
    const userIdStr = String(req.user._id);
    const recieverStr = String(reciever);
    let messageId;
    if (recieverStr > userIdStr) {
      messageId = recieverStr + userIdStr;
    } else {
      messageId = userIdStr + recieverStr;
    }

    // insert the data
    const newMessege = await Messages.create({
      message: message,
      sender: req.user._id,
      reciever: reciever,
      messageId: messageId,
    });

    // after inserting message we will trigger the pusher channel
    pusher.trigger("new-messege-channel", "messege-added", newMessege);

    return res.status(200).json({ success: true, message: "Messege Sent" });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
};

// It will read all the messages
const fetchAllMessages = async (req, res) => {
  try {
    const { reciever } = req.params;

    const userIdStr = String(req.user._id);
    const recieverStr = String(reciever);

    // generate message Id
    let messageId;
    if (recieverStr > userIdStr) {
      messageId = recieverStr + userIdStr;
    } else {
      messageId = userIdStr + recieverStr;
    }

    // fetch all the messages of this messageId
    const messeges = await Messages.find({ messageId: messageId });

    return res.status(200).json({ success: true, messeges });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
};

module.exports = { sendMessage, fetchAllMessages };

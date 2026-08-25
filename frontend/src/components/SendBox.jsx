import { useContext, useState } from "react";
import ChatContext from "../../ChatContext";

export default function SendBox() {
  const [message, setMessage] = useState("");

  const { sendMessage } = useContext(ChatContext);
  const handleSend = () => {
    if (!message.trim()) return;
    sendMessage(message);
    setMessage("");
  };

  const handleKeyDown = (e) => {
    if (e.key === "Enter") {
      e.preventDefault();
      handleSend();
    }
  };

  return (
    <div
      className="d-flex justify-content-evenly mt-1 p-2  "
      style={{
        position: "absolute",
        bottom: "0px",
        width: "100%",

        backgroundColor: "#d5d5d5",
      }}
    >
      <input
        value={message}
        onChange={(e) => setMessage(e.currentTarget.value)}
        onKeyDown={handleKeyDown}
        className="border-0 px-2"
        style={{ outline: "none", width: "90%", borderRadius: 5 }}
        placeholder="Type your Message"
      />
      <button
        onClick={handleSend}
        className="btn btn-primary btn-sm"
      >
        Send
      </button>
    </div>
  );
}

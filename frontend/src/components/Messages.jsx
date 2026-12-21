import { useContext, useEffect, useRef } from "react";
import ChatContext from "../ChatContext";

export default function Messages() {
  const { messages, user } = useContext(ChatContext);
  const endMessageRef = useRef(null);

  // Scroll to the newest message whenever the list changes.
  useEffect(() => {
    endMessageRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const formatTime = (timeString) => {
    const date = new Date(timeString);
    if (Number.isNaN(date.getTime())) return "";

    let hours = date.getHours();
    const minutes = String(date.getMinutes()).padStart(2, "0");
    let period = "am";
    if (hours >= 12) {
      period = "pm";
      if (hours > 12) hours -= 12;
    }
    if (hours === 0) hours = 12;

    return `${date.toDateString()} at ${hours}:${minutes} ${period}`;
  };

  if (messages.length === 0) {
    return (
      <div
        className="p-3 d-flex align-items-center justify-content-center"
        style={{ height: "570px", color: "var(--muted)" }}
      >
        No messages yet — say hello!
      </div>
    );
  }

  return (
    <div className="p-3" style={{ height: "570px", overflow: "auto" }}>
      {messages.map((item, index) => {
        const mine = item.sender == user?._id;
        const isLast = index === messages.length - 1;
        return (
          <div key={item._id || index} ref={isLast ? endMessageRef : null}>
            <div className={`bubble ${mine ? "bubble-mine" : "bubble-theirs"}`}>
              {item.message}
            </div>
            <p
              className={`chat-meta ${mine ? "text-end me-2" : "ms-2"}`}
              style={{ marginTop: 0 }}
            >
              {formatTime(item.createdAt)}
            </p>
          </div>
        );
      })}
    </div>
  );
}

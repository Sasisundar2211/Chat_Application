import { useContext, useState } from "react";
import { toast } from "react-toastify";
import ChatContext from "../ChatContext";
import { suggestReply } from "../ai/edge.js";
import { formatScore } from "../ai/ranking.js";

export default function SendBox() {
  const [message, setMessage] = useState("");
  const [aiLoading, setAiLoading] = useState(false);
  const [edgeLoading, setEdgeLoading] = useState(false);
  const { sendMessage, aiSuggest, receiver, messages, user } =
    useContext(ChatContext);

  const canSend = Boolean(receiver) && message.trim().length > 0;

  const handleSend = (event) => {
    event.preventDefault();
    if (!canSend) return;
    sendMessage(message);
    setMessage("");
  };

  // Cloud assistant (server-side LLM, needs OPENAI_API_KEY on the server).
  const handleAiSuggest = async () => {
    if (aiLoading || !receiver) return;
    setAiLoading(true);
    try {
      const suggestion = await aiSuggest();
      if (suggestion) setMessage(suggestion);
    } finally {
      setAiLoading(false);
    }
  };

  // Edge assistant: retrieval-based reply computed 100% on-device from
  // this conversation's own embeddings — no server, no key, no upload.
  const handleEdgeSuggest = async () => {
    if (edgeLoading || !receiver || !user) return;
    setEdgeLoading(true);
    try {
      const result = await suggestReply(messages, user._id, 3);
      if (!result || result.options.length === 0) {
        toast.info("Not enough of your own messages to suggest from yet");
        return;
      }
      const best = result.options[0];
      setMessage(String(best.message.message).slice(0, 2000));
      toast.success(`⚡ On-device suggestion · ${formatScore(best.score)} match`);
    } catch (err) {
      toast.error(`Edge AI: ${err.message}`);
    } finally {
      setEdgeLoading(false);
    }
  };

  return (
    <form
      onSubmit={handleSend}
      className="d-flex justify-content-evenly align-items-center mt-1 p-2 gap-2 send-bar"
      style={{ position: "absolute", bottom: "0px", width: "100%" }}
    >
      <input
        value={message}
        onChange={(e) => setMessage(e.currentTarget.value)}
        className="border-0 px-2"
        style={{ outline: "none", width: "55%", borderRadius: 5 }}
        placeholder={receiver ? "Type your message" : "Select a friend to chat"}
        maxLength={2000}
        disabled={!receiver}
      />
      <button
        type="button"
        onClick={handleAiSuggest}
        className="btn btn-outline-light btn-sm"
        disabled={!receiver || aiLoading}
        title="Cloud AI: draft a reply with the server LLM"
      >
        {aiLoading ? "Thinking…" : "✨ AI"}
      </button>
      <button
        type="button"
        onClick={handleEdgeSuggest}
        className="btn btn-outline-light btn-sm"
        disabled={!receiver || edgeLoading || !messages.length}
        title="Edge AI: on-device retrieval of a reply from your own history"
      >
        {edgeLoading ? "⚡…" : "⚡ Edge"}
      </button>
      <button type="submit" className="btn btn-primary btn-sm" disabled={!canSend}>
        Send
      </button>
    </form>
  );
}

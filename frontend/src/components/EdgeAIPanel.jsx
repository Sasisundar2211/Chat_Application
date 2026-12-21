import { useContext, useEffect, useState, useSyncExternalStore } from "react";
import { toast } from "react-toastify";
import ChatContext from "../ChatContext";
import {
  getEngineSnapshot,
  preloadModel,
  searchConversation,
  subscribeEngine,
} from "../ai/edge.js";
import { formatScore } from "../ai/ranking.js";

const STATUS_META = {
  idle: { label: "Idle", className: "badge-edge-idle" },
  loading: { label: "Loading", className: "badge-edge-loading" },
  ready: { label: "On-device", className: "badge-edge-ready" },
  error: { label: "Error", className: "badge-edge-error" },
};

export default function EdgeAIPanel() {
  const { messages, user } = useContext(ChatContext);
  // External-store subscription: live engine telemetry with zero
  // setState-in-effect wiring.
  const engine = useSyncExternalStore(subscribeEngine, getEngineSnapshot);
  const [query, setQuery] = useState("");
  const [results, setResults] = useState([]);
  const [busy, setBusy] = useState(false);

  const meta = STATUS_META[engine.status] || STATUS_META.idle;

  // Debounced semantic search (timer callback — data work, not sync state).
  useEffect(() => {
    if (!query.trim()) return undefined;
    const timer = setTimeout(() => {
      (async () => {
        if (!messages.length) return;
        setBusy(true);
        try {
          const ranked = await searchConversation(query, messages, 4);
          setResults(ranked);
        } catch (err) {
          toast.error(`Edge AI: ${err.message}`);
        } finally {
          setBusy(false);
        }
      })();
    }, 350);
    return () => clearTimeout(timer);
  }, [query, messages]);

  const handleChange = (event) => {
    const value = event.currentTarget.value;
    setQuery(value);
    if (!value.trim()) setResults([]);
  };

  const handleWarmup = () => {
    preloadModel();
  };

  return (
    <div className="edge-panel">
      <div className="edge-panel-header">
        <span className="edge-title">🧠 Edge AI</span>
        <span className={`edge-badge ${meta.className}`}>
          {engine.status === "loading" ? `${engine.progress}%` : meta.label}
        </span>
      </div>

      <p className="edge-sub">
        Semantic search in this conversation — embeddings computed on your
        device, nothing is uploaded.
      </p>

      {engine.status === "idle" ? (
        <button className="btn btn-sm btn-outline-light w-100" onClick={handleWarmup}>
          ⬇ Load model ({(23).toFixed(0)} MB, cached after first visit)
        </button>
      ) : null}

      {engine.status === "loading" ? (
        <div className="edge-progress" aria-label="Model download progress">
          <div className="edge-progress-bar" style={{ width: `${engine.progress}%` }} />
        </div>
      ) : null}

      {engine.status === "error" ? (
        <div className="edge-error">
          {engine.error}
          <button className="btn btn-link btn-sm p-0 ms-2" onClick={handleWarmup}>
            Retry
          </button>
        </div>
      ) : null}

      {engine.status === "ready" ? (
        <>
          <input
            className="edge-input"
            value={query}
            onChange={handleChange}
            placeholder="Search by meaning…"
            aria-label="Semantic search"
          />
          <div className="edge-telemetry">
            {engine.loadMs} ms load · {engine.dim}-dim · {engine.indexed} indexed ·{" "}
            {engine.lastQueryMs} ms/query
          </div>
        </>
      ) : null}

      {busy ? <div className="edge-hint">Ranking…</div> : null}

      {!busy && results.length > 0 ? (
        <ul className="edge-results">
          {results.map(({ message, score }) => (
            <li key={message._id} className="edge-result">
              <div className="edge-result-top">
                <span className="edge-result-who">
                  {String(message.sender) === String(user?._id) ? "me" : "them"}
                </span>
                <span className="edge-result-score">{formatScore(score)}</span>
              </div>
              <div className="edge-result-bar">
                <div
                  className="edge-result-bar-fill"
                  style={{ width: `${Math.round(score * 100)}%` }}
                />
              </div>
              <p className="edge-result-text">{message.message}</p>
            </li>
          ))}
        </ul>
      ) : null}

      {engine.status === "ready" && !busy && results.length === 0 && query.trim() ? (
        <div className="edge-hint">No close matches</div>
      ) : null}
    </div>
  );
}

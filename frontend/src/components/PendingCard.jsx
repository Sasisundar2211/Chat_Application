import { useContext } from "react";
import ChatContext from "../ChatContext";

export default function PendingCard({ name, email, docId }) {
  const { handleAcceptRequest, handleRejectRequest } = useContext(ChatContext);

  return (
    <div className="card p-2" style={{ width: "100%", borderRadius: 10 }}>
      <div className="row">
        <div className="col col-6">
          <p className="mx-2 mt-1 mb-0">{name}</p>
          <p className="mx-2 mt-1 mb-0 text-muted" style={{ fontSize: "0.85em" }}>
            {email}
          </p>
        </div>

        <div className="col col-3">
          <button
            className="btn btn-sm btn-success"
            onClick={() => handleAcceptRequest(docId)}
          >
            ✓ Accept
          </button>
        </div>

        <div className="col col-3">
          <button
            onClick={() => handleRejectRequest(docId)}
            className="btn btn-sm btn-danger"
          >
            ✕ Reject
          </button>
        </div>
      </div>
    </div>
  );
}

import { useContext } from "react";
import ChatContext from "../ChatContext";
import PendingCard from "./PendingCard";

export default function PendingModal() {
  const { pendingRequest } = useContext(ChatContext);

  return (
    <>
      <div
        className="modal fade"
        id="pendingdiv"
        tabIndex={-1}
        aria-labelledby="pendingModalLabel"
        aria-hidden="true"
      >
        <div className="modal-dialog">
          <div className="modal-content">
            <div className="modal-header">
              <h1 className="modal-title fs-5" id="pendingModalLabel">
                Pending Requests
              </h1>
              <button
                type="button"
                className="btn-close"
                data-bs-dismiss="modal"
                aria-label="Close"
              />
            </div>
            <div className="modal-body p-2">
              {pendingRequest.length === 0 ? (
                <p className="text-muted mb-0">No pending requests</p>
              ) : null}
              {pendingRequest.map((item) => (
                <PendingCard
                  key={item._id}
                  email={item.sender?.email}
                  name={item.sender?.name}
                  docId={item._id}
                />
              ))}
            </div>
            <div className="modal-footer">
              <button
                type="button"
                className="btn btn-secondary"
                data-bs-dismiss="modal"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}

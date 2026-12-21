import FriendCard from "./FriendCard";
import ChatContext from "../ChatContext";
import { useContext } from "react";

import Modal from "./Modal";
import PendingModal from "./PendingModal";

export default function Friends() {
  const { pendingRequest, acceptedRequests, user } = useContext(ChatContext);

  return (
    <div className="p-2 friends-section">
      <button
        type="button"
        className="btn btn-primary btn-sm"
        data-bs-toggle="modal"
        data-bs-target="#exampleModal"
      >
        Search a Friend
      </button>

      <button
        type="button"
        className="btn btn-warning btn-sm mx-2"
        data-bs-toggle="modal"
        data-bs-target="#pendingdiv"
      >
        Pending ( {pendingRequest.length} )
      </button>

      <Modal />
      <PendingModal />

      {acceptedRequests.map((item) => {
        const iAmSender = item.sender._id === user?._id;
        const peer = iAmSender ? item.receiver : item.sender;
        return (
          <FriendCard
            key={item._id}
            name={peer.name}
            profilePic={peer.profilePic}
            connectionId={item.connectionId}
          />
        );
      })}

      {acceptedRequests.length === 0 ? (
        <p className="text-muted small mt-2 mb-0">
          No friends yet — search for someone to get started.
        </p>
      ) : null}
    </div>
  );
}

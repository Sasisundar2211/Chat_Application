import { useContext } from "react";
import ChatContext from "../ChatContext";

export default function ReceiverCard() {
  const { receiver, resolveAsset } = useContext(ChatContext);

  return (
    <div className="card p-2 chat-header" style={{ borderRadius: 0, border: "none", boxShadow: "none" }}>
      <div className="row">
        <div className="col col-2 d-flex">
          <img
            className="rounded-circle mt-1"
            width={30}
            height={30}
            src={resolveAsset(receiver?.profilePic)}
            alt=""
          />
        </div>
        <div className="col col-10 d-flex">
          <p className="mx-2 mt-1 mb-0">
            {receiver ? receiver.name : "Select a friend to start chatting"}
          </p>
        </div>
      </div>
    </div>
  );
}

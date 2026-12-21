import { useContext } from "react";
import ChatContext from "../ChatContext";

export default function FriendCard({ connectionId, name, profilePic }) {
  const { selectReceiver, resolveAsset } = useContext(ChatContext);

  return (
    <div
      onClick={() => {
        selectReceiver(connectionId);
      }}
      className="card p-2 my-2"
      style={{ width: "100%", cursor: "pointer" }}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => {
        if (e.key === "Enter") {
          selectReceiver(connectionId);
        }
      }}
    >
      <div className="row">
        <div className="col col-12 d-flex">
          <img
            className="rounded-circle mt-1"
            width={30}
            height={30}
            src={resolveAsset(profilePic)}
            alt=""
          />
          <p className="mx-2 mt-1 mb-0">{name}</p>
        </div>
      </div>
    </div>
  );
}

import { useContext } from "react";
import ChatContext from "../ChatContext";

export default function SearchResultCard({
  name,
  email,
  sendRequest,
  friendId,
  profilePic,
}) {
  const { resolveAsset } = useContext(ChatContext);

  return (
    <div className="card p-2 my-2" style={{ width: "100%" }}>
      <div className="row">
        <div className="col col-8 d-flex">
          <img
            className="rounded-circle mt-1"
            width={30}
            height={30}
            src={resolveAsset(profilePic)}
            alt=""
          />
          <div>
            <p className="mx-2 mt-1 mb-0">{name}</p>
            <p className="mx-2 mb-0 text-muted" style={{ fontSize: "0.85em" }}>
              {email}
            </p>
          </div>
        </div>
        <div className="col col-4 d-flex align-items-center justify-content-end">
          <button
            onClick={() => sendRequest(friendId)}
            className="btn btn-primary btn-sm"
          >
            Add Friend
          </button>
        </div>
      </div>
    </div>
  );
}

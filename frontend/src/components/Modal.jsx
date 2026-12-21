import { useContext, useState } from "react";
import ChatContext from "../ChatContext";
import SearchResultCard from "./SearchResultCard";

export default function Modal() {
  const [query, setQuery] = useState("");
  const { searchFriends, searchResults, sendFriendRequest } =
    useContext(ChatContext);

  const submitSearch = (event) => {
    event.preventDefault();
    if (query.trim()) searchFriends(query);
  };

  return (
    <>
      <div
        className="modal fade"
        id="exampleModal"
        tabIndex={-1}
        aria-labelledby="exampleModalLabel"
        aria-hidden="true"
      >
        <div className="modal-dialog">
          <div className="modal-content">
            <div className="modal-header">
              <h1 className="modal-title fs-5" id="exampleModalLabel">
                Find friends
              </h1>
              <button
                type="button"
                className="btn-close"
                data-bs-dismiss="modal"
                aria-label="Close"
              />
            </div>
            <div className="modal-body">
              <form onSubmit={submitSearch}>
                <div className="d-flex justify-content-between my-2">
                  <input
                    onChange={(e) => setQuery(e.currentTarget.value)}
                    className="border-1 px-2"
                    style={{ outline: "none", width: "80%" }}
                    placeholder="Search by name or email"
                    value={query}
                    aria-label="Search by name or email"
                  />
                  <button type="submit" className="btn btn-primary btn-sm">
                    Search
                  </button>
                </div>
              </form>

              <div className="my-2">
                {searchResults.map((item) => (
                  <SearchResultCard
                    key={item._id}
                    sendRequest={sendFriendRequest}
                    name={item.name}
                    email={item.email}
                    friendId={item._id}
                    profilePic={item.profilePic}
                  />
                ))}
              </div>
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

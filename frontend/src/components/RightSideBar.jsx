import Messages from "./Messages";
import ReceiverCard from "./ReceiverCard";
import SendBox from "./SendBox";

export default function RightSideBar() {
  return (
    <div
      className="col col-9 chat-shell"
      style={{ padding: 0, position: "relative" }}
    >
      <ReceiverCard />
      <Messages />
      <SendBox />
    </div>
  );
}

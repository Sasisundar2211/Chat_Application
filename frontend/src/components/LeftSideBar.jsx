import Friends from "./Friends";
import UserProfileCard from "./UserProfileCard";
import EdgeAIPanel from "./EdgeAIPanel";

export default function LeftSideBar() {
  return (
    <div className="side-panel">
      <UserProfileCard />
      <Friends />
      <EdgeAIPanel />
    </div>
  );
}

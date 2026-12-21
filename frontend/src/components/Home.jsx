import { useContext, useEffect } from "react";
import ChatContext from "../ChatContext";
import { useNavigate } from "react-router-dom";
import LeftSideBar from "./LeftSideBar";
import RightSideBar from "./RightSideBar";

export default function Home() {
  const { user } = useContext(ChatContext);
  const navigate = useNavigate();

  // Guard: unauthenticated visitors are sent to the login page.
  useEffect(() => {
    if (!user) {
      navigate("/", { replace: true });
    }
  }, [user, navigate]);

  if (!user) return null;

  return (
    <div className="container mt-5 p-0">
      <div style={{ display: "flex", gap: "20px", height: "80vh" }}>
        <LeftSideBar />
        <RightSideBar />
      </div>
    </div>
  );
}

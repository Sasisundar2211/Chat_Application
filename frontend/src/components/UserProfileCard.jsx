import { useContext, useRef } from "react";
import { toast } from "react-toastify";
import ChatContext from "../ChatContext";

export default function UserProfileCard() {
  const { logout, user, BASE_URL, setUser, resolveAsset } =
    useContext(ChatContext);
  const imageRef = useRef();

  const fileChange = async (e) => {
    const fileToUpload = e.currentTarget.files[0];
    if (!fileToUpload) return;

    const formData = new FormData();
    formData.append("profilepic", fileToUpload);

    try {
      // NOTE: no Content-Type header — the browser must set the multipart
      // boundary itself.
      const res = await fetch(`${BASE_URL}/auth/upload/profile-pic`, {
        method: "POST",
        headers: { Authorization: `Bearer ${user.token}` },
        body: formData,
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.message || "Upload failed");
      }
      const updated = { ...user, profilePic: data.profilePic };
      localStorage.setItem("chatuser", JSON.stringify(updated));
      setUser(updated);
      toast.success("Profile picture updated");
    } catch (err) {
      toast.error("Failed to upload the file: " + err.message);
    } finally {
      e.target.value = "";
    }
  };

  return (
    <div className="card p-2" style={{ width: "100%", borderRadius: 0, border: "none", boxShadow: "none" }}>
      <div className="row">
        <div className="col col-8 d-flex">
          <input
            onChange={fileChange}
            ref={imageRef}
            style={{ display: "none" }}
            type="file"
            accept="image/png, image/jpeg, image/jpg, image/webp"
          />
          <img
            onClick={() => imageRef.current.click()}
            className="rounded-circle mt-1"
            width={30}
            height={30}
            src={resolveAsset(user?.profilePic)}
            alt="Profile"
            style={{ cursor: "pointer" }}
            title="Change profile picture"
          />
          <p className="mx-2 mt-1 mb-0">{user?.name}</p>
        </div>
        <div className="col col-4">
          <button onClick={logout} className="btn btn-sm btn-warning">
            Logout
          </button>
        </div>
      </div>
    </div>
  );
}

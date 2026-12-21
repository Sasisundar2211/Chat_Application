import { useCallback, useEffect, useMemo, useState } from "react";
import { Navigate, Route, Routes, useLocation, useNavigate } from "react-router-dom";
import { ToastContainer, toast } from "react-toastify";
import "react-toastify/dist/ReactToastify.css";
import Pusher from "pusher-js";

import ChatContext from "./ChatContext";
import Login from "./components/Login";
import Register from "./components/Register";
import Home from "./components/Home";

// Everything network-related is configurable; nothing is hardcoded to a
// machine. An empty VITE_API_URL means same-origin (dev-server proxy),
// see vite.config.js. See also frontend/.env.example.
const BASE_URL = (import.meta.env.VITE_API_URL ?? "http://localhost:8000").replace(
  /\/+$/,
  ""
);
const PUSHER_KEY = import.meta.env.VITE_PUSHER_KEY || "";
const PUSHER_CLUSTER = import.meta.env.VITE_PUSHER_CLUSTER || "ap2";

// Read the session defensively: corrupt localStorage must not crash the app.
function readStoredUser() {
  try {
    const raw = localStorage.getItem("chatuser");
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    return parsed && parsed.token && parsed._id ? parsed : null;
  } catch {
    return null;
  }
}

export default function App() {
  const [user, setUser] = useState(readStoredUser);
  const [pendingRequest, setPendingRequest] = useState([]);
  const [acceptedRequests, setAcceptedRequest] = useState([]);
  // Only the *selection* is stored; the receiver object is derived from the
  // friend list so a removed friend can never leave a stale selection behind.
  const [selectedConnectionId, setSelectedConnectionId] = useState(null);
  // Messages are tagged with the conversation they belong to, so switching
  // chats never flashes the previous conversation's messages.
  const [messagesState, setMessagesState] = useState({
    conversationId: null,
    items: [],
  });
  const [searchResults, setSearchResults] = useState([]);

  const navigator = useNavigate();
  const location = useLocation();

  const authHeaders = useCallback(
    () => ({
      "Content-Type": "application/json",
      Authorization: `Bearer ${user?.token || ""}`,
    }),
    [user]
  );

  // One fetch wrapper for the whole app: consistent errors, JSON handling
  // and authentication headers everywhere.
  const request = useCallback(
    async (path, { method = "GET", body, headers } = {}) => {
      const res = await fetch(`${BASE_URL}${path}`, {
        method,
        headers: headers || authHeaders(),
        body: body !== undefined ? JSON.stringify(body) : undefined,
      });
      const data = await res
        .json()
        .catch(() => ({ success: false, message: "Invalid server response" }));
      if (!res.ok || data.success === false) {
        throw new Error(data.message || `Request failed (${res.status})`);
      }
      return data;
    },
    [authHeaders]
  );

  const fetchPendingRequest = useCallback(async () => {
    if (!user) return;
    try {
      const data = await request("/friends/all-pending");
      setPendingRequest(data.friends);
    } catch (err) {
      toast.error(err.message);
    }
  }, [user, request]);

  const fetchAcceptedRequests = useCallback(async () => {
    if (!user) return;
    try {
      const data = await request("/friends/all-friends");
      setAcceptedRequest(data.friends);
    } catch (err) {
      toast.error(err.message);
    }
  }, [user, request]);

  // Derived state: resolve the active conversation from the friend list.
  // Falls back to the first friend when nothing is selected (or the selected
  // friend was removed) — no effect needed, so no stale-sync bugs.
  const receiver = useMemo(() => {
    if (!acceptedRequests.length) return null;
    const connection =
      acceptedRequests.find((c) => c.connectionId === selectedConnectionId) ||
      acceptedRequests[0];
    const peer =
      user && connection.sender._id === user._id
        ? connection.receiver
        : connection.sender;
    return {
      connectionId: connection.connectionId,
      name: peer.name,
      receiverId: peer._id,
      profilePic: peer.profilePic,
    };
  }, [acceptedRequests, selectedConnectionId, user]);

  // Derived state: expose messages only when they belong to the active chat.
  const messages = useMemo(
    () =>
      receiver && messagesState.conversationId === receiver.connectionId
        ? messagesState.items
        : [],
    [receiver, messagesState]
  );

  const fetchMessages = useCallback(async () => {
    if (!user || !receiver?.receiverId) return;
    const conversationId = receiver.connectionId;
    try {
      const data = await request(`/messages/get-message/${receiver.receiverId}`);
      setMessagesState({ conversationId, items: data.messages });
    } catch (err) {
      toast.error(err.message);
    }
  }, [user, receiver, request]);

  const login = async (email, password) => {
    try {
      const data = await request("/auth/login", {
        method: "POST",
        body: { email, password },
      });
      setUser(data);
      localStorage.setItem("chatuser", JSON.stringify(data));
      navigator("/home");
    } catch (err) {
      toast.error(err.message);
    }
  };

  const signup = async (email, password, name) => {
    try {
      const data = await request("/auth/signup", {
        method: "POST",
        body: { email, password, name },
      });
      toast.success(data.message);
      navigator("/");
    } catch (err) {
      toast.error(err.message);
    }
  };

  const logout = () => {
    setUser(null);
    setMessagesState({ conversationId: null, items: [] });
    setSelectedConnectionId(null);
    setPendingRequest([]);
    setAcceptedRequest([]);
    setSearchResults([]);
    localStorage.removeItem("chatuser");
    navigator("/");
  };

  const searchFriends = async (query) => {
    try {
      const data = await request("/friends/search-friend", {
        method: "POST",
        body: { query },
      });
      setSearchResults(data.users);
      if (data.users.length === 0) toast.info("No users found");
    } catch (err) {
      toast.error(err.message);
    }
  };

  const sendFriendRequest = async (friendId) => {
    try {
      await request(`/friends/add-friend/${friendId}`, { method: "POST" });
      toast.success("Friend request sent");
    } catch (err) {
      toast.error(err.message);
    }
  };

  const handleAcceptRequest = async (docid) => {
    try {
      await request(`/friends/accept-request/${docid}`, { method: "POST" });
      toast.success("Request accepted");
      await Promise.all([fetchPendingRequest(), fetchAcceptedRequests()]);
    } catch (err) {
      toast.error(err.message);
    }
  };

  const handleRejectRequest = async (docid) => {
    try {
      await request(`/friends/reject-request/${docid}`, { method: "POST" });
      toast.success("Request rejected");
      await fetchPendingRequest();
    } catch (err) {
      toast.error(err.message);
    }
  };

  const sendMessage = async (message) => {
    const text = (message || "").trim();
    if (!text || !receiver?.receiverId) return;
    try {
      await request("/messages/send-message", {
        method: "POST",
        body: { message: text, reciever: receiver.receiverId },
      });
    } catch (err) {
      toast.error(err.message);
    }
  };

  // Ask the backend AI endpoint for a reply suggestion; returns null (with a
  // toast) when the server has no AI configured or the call fails.
  const aiSuggest = async () => {
    if (!receiver?.receiverId) return null;
    try {
      const data = await request("/messages/ai-suggest", {
        method: "POST",
        body: { reciever: receiver.receiverId },
      });
      return data.suggestion;
    } catch (err) {
      toast.error(err.message);
      return null;
    }
  };

  // Resolve a stored asset path ("/uploads/x.jpg") against the API origin;
  // absolute URLs (e.g. the default avatar CDN) pass through untouched.
  const resolveAsset = useCallback((url) => {
    if (!url) return "";
    if (/^https?:\/\//i.test(url)) return url;
    return `${BASE_URL}${url.startsWith("/") ? "" : "/"}${url}`;
  }, []);

  // Selecting a chat stores only the connection id; the receiver object is
  // derived (see above) so it can never go stale.
  const selectReceiver = useCallback((connectionId) => {
    setSelectedConnectionId(connectionId || null);
  }, []);

  // Send logged-in users away from the auth screens (e.g. after refresh).
  useEffect(() => {
    if (user && (location.pathname === "/" || location.pathname === "/register")) {
      navigator("/home");
    }
  }, [user, location.pathname, navigator]);

  // Initial data load whenever the session changes.
  useEffect(() => {
    if (user) {
      // Async IIFE: fetching data in an effect is the intended React
      // pattern; the setState happens after the network response.
      (async () => {
        await Promise.all([fetchPendingRequest(), fetchAcceptedRequests()]);
      })();
    }
  }, [user, fetchPendingRequest, fetchAcceptedRequests]);

  // Load messages whenever the conversation changes. (Clearing the old
  // conversation's messages happens implicitly: `messages` is derived and
  // only returns items tagged with the active conversation.)
  useEffect(() => {
    if (user && receiver?.receiverId) {
      (async () => {
        await fetchMessages();
      })();
    }
  }, [user, receiver, fetchMessages]);

  // Realtime: one Pusher connection with private channels (server-authorized).
  // Without a configured key, fall back to light polling so chat still works.
  useEffect(() => {
    if (!user) return undefined;
    const connectionId = receiver?.connectionId;

    if (!PUSHER_KEY) {
      if (!connectionId) return undefined;
      const timer = setInterval(fetchMessages, 4000);
      return () => clearInterval(timer);
    }

    const pusher = new Pusher(PUSHER_KEY, {
      cluster: PUSHER_CLUSTER,
      authEndpoint: `${BASE_URL}/pusher/auth`,
      auth: { headers: { Authorization: `Bearer ${user.token}` } },
    });

    const userChannel = pusher.subscribe(`private-user-${user._id}`);
    const onFriendRequest = () => fetchPendingRequest();
    const onFriendAccepted = () => {
      fetchPendingRequest();
      fetchAcceptedRequests();
    };
    userChannel.bind("friend-request", onFriendRequest);
    userChannel.bind("friend-request-accepted", onFriendAccepted);

    let conversationChannel = null;
    const onMessage = (data) => {
      if (connectionId && data.messageId === connectionId) {
        setMessagesState((prev) => {
          // Ignore events that arrive for a conversation we have switched
          // away from, and deduplicate by id.
          if (prev.conversationId !== connectionId) return prev;
          if (prev.items.some((m) => m._id === data._id)) return prev;
          return { ...prev, items: [...prev.items, data] };
        });
      }
    };
    if (connectionId) {
      conversationChannel = pusher.subscribe(
        `private-conversation-${connectionId}`
      );
      conversationChannel.bind("message-added", onMessage);
    }

    return () => {
      if (conversationChannel) {
        conversationChannel.unbind("message-added", onMessage);
        pusher.unsubscribe(conversationChannel.name);
      }
      userChannel.unbind("friend-request", onFriendRequest);
      userChannel.unbind("friend-request-accepted", onFriendAccepted);
      pusher.unsubscribe(userChannel.name);
      pusher.disconnect();
    };
  }, [
    user,
    receiver?.connectionId,
    fetchPendingRequest,
    fetchAcceptedRequests,
    fetchMessages,
  ]);

  const contextValue = {
    login,
    signup,
    logout,
    user,
    setUser,
    searchFriends,
    searchResults,
    sendFriendRequest,
    fetchPendingRequest,
    fetchAcceptedRequests,
    BASE_URL,
    resolveAsset,
    pendingRequest,
    acceptedRequests,
    handleAcceptRequest,
    handleRejectRequest,
    receiver,
    selectReceiver,
    sendMessage,
    messages,
    aiSuggest,
  };

  return (
    <div>
      <ChatContext.Provider value={contextValue}>
        <ToastContainer position="top-right" autoClose={3000} />
        <Routes>
          <Route path="/" element={<Login />} />
          <Route path="/register" element={<Register />} />
          <Route path="/home" element={<Home />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </ChatContext.Provider>
    </div>
  );
}

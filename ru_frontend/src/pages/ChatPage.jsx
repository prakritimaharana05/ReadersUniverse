// === src/pages/ChatPage.jsx ===
import { useEffect, useState, useRef } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { io } from "socket.io-client";
import API from "../services/api";
import Sidebar from "../components/Sidebar";
import Topbar from "../components/Topbar";

function ChatPage() {
  const { targetUsername } = useParams();
  const navigate = useNavigate();
  const [messages, setMessages] = useState([]);
  const [newMessage, setNewMessage] = useState("");
  const [socket, setSocket] = useState(null);
  const username = localStorage.getItem("username")?.toLowerCase();
  const chatRef = useRef(null);

  useEffect(() => {
    if (!username || !targetUsername) return;
    API.get(`/user/chat/${targetUsername}`)
      .then((res) => setMessages(res.data.messages))
      .catch((err) => console.error("Fetch chat error:", err));
  }, [targetUsername]);

  useEffect(() => {
    const newSocket = io("http://localhost:5000");
    setSocket(newSocket);
    newSocket.emit("register", username);

    newSocket.on("receive-message", (msg) => {
      if (msg.from === targetUsername || msg.from === "You") {
        setMessages((prev) => [...prev, msg]);
      }
    });

    return () => newSocket.disconnect();
  }, [targetUsername, username]);

  useEffect(() => {
    chatRef.current?.scrollTo({ top: chatRef.current.scrollHeight, behavior: "smooth" });
  }, [messages]);

  const handleSendMessage = () => {
    if (!newMessage.trim() || !username || !socket) return;
    const msg = { from: username, to: targetUsername, content: newMessage };
    socket.emit("send-message", msg);
    setNewMessage("");
  };

  return (
    <div className="min-h-screen bg-sky-50">
      <Sidebar />
      <Topbar />
      <main className="pt-24 px-4 lg:px-20">
        <div className="bg-white rounded-xl shadow p-5 max-w-3xl mx-auto">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-xl font-semibold text-sky-700">Chat with @{targetUsername}</h2>
            <button
              onClick={() => navigate(-1)}
              className="text-sm text-sky-600 hover:underline"
            >
              ← Go Back
            </button>
          </div>

          <div
            className="h-96 overflow-y-auto border border-gray-200 rounded p-3 mb-4 space-y-2"
            ref={chatRef}
          >
            {messages.map((msg, i) => (
              <div
                key={i}
                className={`max-w-xs px-3 py-2 rounded-lg text-sm ${
                  msg.from === username || msg.from === "You"
                    ? "bg-sky-100 self-end ml-auto"
                    : "bg-gray-100"
                }`}
              >
                <span className="block font-semibold">
                  {msg.from === username || msg.from === "You" ? "You" : msg.from}:
                </span>
                {msg.content}
              </div>
            ))}
          </div>

          <div className="flex gap-2">
            <input
              type="text"
              value={newMessage}
              onChange={(e) => setNewMessage(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && handleSendMessage()}
              className="flex-1 p-2 border rounded"
              placeholder="Type a message..."
            />
            <button
              onClick={handleSendMessage}
              className="bg-sky-600 text-white px-4 py-2 rounded hover:bg-sky-700"
            >
              Send
            </button>
          </div>
        </div>
      </main>
    </div>
  );
}

export default ChatPage;

import { apiUrl } from "../config/api.js";
import React, { useEffect, useState } from "react";
import axios from "axios";
import socket from "../socket";
import { useParams, useNavigate, useLocation } from "react-router-dom";
import { ArrowLeft, Send } from "lucide-react";

export default function Message() {
  const { projectId } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const [messages, setMessages] = useState([]);
  const [text, setText] = useState("");
  const [chatInfo, setChatInfo] = useState(null);
  const [loading, setLoading] = useState(true);

  const userId = sessionStorage.getItem("user_id");
  const chatData = location.state?.chat;

  // Redirect to login if not authenticated
  useEffect(() => {
    if (!userId) {
      console.warn("⚠️ No user_id found. Redirecting to login...");
      navigate("/Login");
    }
  }, [userId, navigate]);

  useEffect(() => {
    if (!projectId || !userId) {
      console.warn("Missing projectId or userId");
      return;
    }

    console.log("📍 Joining project room:", projectId);
    
    // Remove any existing listeners first to prevent duplicates
    socket.off("receiveMessage");
    socket.off("messageSeen");
    
    socket.emit("joinProject", projectId);

    // Fetch messages
    const fetchMessages = async () => {
      try {
        setLoading(true);
        const res = await axios.get(
          apiUrl(`/api/messages/${projectId}`),
          { withCredentials: true }
        );
        setMessages(res.data);
      } catch (error) {
        console.error("Failed to fetch messages:", error);
      } finally {
        setLoading(false);
      }
    };

    // Fetch chat info
    const fetchChatInfo = async () => {
      try {
        // Fetch inbox to find the chat for this project
        const res = await axios.get(
          apiUrl("/api/messages/inbox"),
          { withCredentials: true }
        );
        
        const currentChat = res.data.find((chat) => chat.project_id === projectId);
        if (currentChat) {
          console.log("✅ Found chat info:", currentChat);
          setChatInfo(currentChat);
        } else {
          console.warn("⚠️ Chat not found in inbox");
        }
      } catch (error) {
        console.error("Failed to fetch chat info:", error);
      }
    };

    fetchMessages();
    
    // If chatData is provided via state, use it
    if (chatData) {
      console.log("✅ Using chat data from state");
      setChatInfo(chatData);
    } else {
      // Fallback: Fetch chat info from inbox
      console.log("⬇️ Fetching chat info from inbox");
      fetchChatInfo();
    }

    // Define listener functions
    const handleReceiveMessage = (msg) => {
      console.log("📨 Received message:", msg);
      if (msg.project_id === projectId) {
        // Don't add the message if we're the sender (already added from HTTP response)
        if (msg.sender_id !== userId) {
          // Check if message already exists to prevent duplicates
          setMessages((prev) => {
            const messageExists = prev.some((m) => m.message_id === msg.message_id);
            if (messageExists) {
              console.log("⚠️ Message already exists, skipping:", msg.message_id);
              return prev;
            }
            console.log("✅ Adding new received message:", msg.message_id);
            return [...prev, msg];
          });
          
          if (msg.receiver_id === userId) {
            socket.emit("seenMessage", {
              project_id: projectId,
              message_id: msg.message_id,
            });
          }
        }
      }
    };

    const handleMessageSeen = ({ message_id }) => {
      console.log("👁️ Message seen:", message_id);
      setMessages((prev) =>
        prev.map((m) =>
          m.message_id === message_id
            ? { ...m, status: "seen" }
            : m
        )
      );
    };

    // Register listeners
    socket.on("receiveMessage", handleReceiveMessage);
    socket.on("messageSeen", handleMessageSeen);

    // Cleanup function
    return () => {
      socket.off("receiveMessage", handleReceiveMessage);
      socket.off("messageSeen", handleMessageSeen);
    };
  }, [projectId, userId, chatData]);

  const sendMessage = async () => {
    if (!text.trim()) {
      console.warn("Cannot send: text is empty");
      return;
    }

    if (!chatInfo) {
      console.warn("Cannot send: chatInfo is not loaded yet");
      return;
    }

    try {
      console.log("Sending message:", { projectId, receiver: chatInfo.other_user_id, text });
      const res = await axios.post(
        apiUrl("/api/messages/send"),
        {
          project_id: projectId,
          receiver_id: chatInfo.other_user_id,
          message: text,
        },
        { withCredentials: true }
      );

      console.log("Message sent successfully:", res.data);
      // Message will be added via Socket.io receiveMessage event
      setText("");
      socket.emit("stopTyping", projectId);
    } catch (error) {
      console.error("Failed to send message:", error.response?.data || error.message);
    }
  };

  // Show loading while checking authentication
  if (!userId) {
    return (
      <div className="flex items-center justify-center h-screen bg-gray-100">
        <p className="text-gray-500">Redirecting to login...</p>
      </div>
    );
  }

  return (
    <div className="flex flex-col h-screen bg-gray-100">
      <div className="bg-white border-b shadow-sm">
        <div className="max-w-4xl mx-auto flex items-center justify-between p-4">
          <div className="flex items-center gap-3">
            <button
              onClick={() => navigate("/Inbox")}
              className="p-2 hover:bg-gray-100 rounded-lg"
            >
              <ArrowLeft className="w-5 h-5" />
            </button>
            <div>
              <h2 className="text-lg font-semibold text-gray-800">
                {chatInfo?.project_title || "Chat"}
              </h2>
              <p className="text-sm text-gray-500">
                {chatInfo?.other_user_name || "User"}
                {chatInfo?.online && (
                  <span className="ml-2 inline-block w-2 h-2 bg-green-500 rounded-full"></span>
                )}
              </p>
            </div>
          </div>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto p-4 max-w-4xl mx-auto w-full">
        {loading ? (
          <div className="flex items-center justify-center h-full">
            <p className="text-gray-500">Loading messages...</p>
          </div>
        ) : messages.length === 0 ? (
          <div className="flex items-center justify-center h-full">
            <p className="text-gray-500">No messages yet. Start the conversation!</p>
          </div>
        ) : (
          messages.map((m) => (
            <div
              key={m.message_id}
              className={`mb-4 flex ${m.sender_id === userId ? "justify-end" : "justify-start"}`}
            >
              <div
                className={`max-w-xs px-4 py-2 rounded-lg ${
                  m.sender_id === userId
                    ? "bg-blue-600 text-white"
                    : "bg-white border border-gray-200"
                }`}
              >
                {m.message_type === "file" ? (
                  <a
                    href={m.file_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={`inline-flex items-center gap-2 ${
                      m.sender_id === userId ? "text-blue-100" : "text-blue-600"
                    }`}
                  >
                    📎 Download File
                  </a>
                ) : (
                  <p className="text-sm">{m.message}</p>
                )}

                <div
                  className={`text-xs mt-1 ${
                    m.sender_id === userId ? "text-blue-100" : "text-gray-500"
                  }`}
                >
                  {m.status === "seen" ? "✔✔ Seen" : "✔ Sent"}
                </div>
              </div>
            </div>
          ))
        )}
      </div>

      <div className="bg-white border-t p-4">
        <div className="max-w-4xl mx-auto flex gap-2">
          <input
            className="flex-1 border border-gray-300 rounded-lg px-4 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
            value={text}
            onChange={(e) => {
              setText(e.target.value);
              socket.emit("typing", projectId);
            }}
            onKeyPress={(e) => {
              if (e.key === "Enter") {
                sendMessage();
              }
            }}
            placeholder="Type a message..."
          />

          <button
            onClick={sendMessage}
            disabled={!text.trim()}
            className="bg-blue-600 hover:bg-blue-700 disabled:bg-gray-400 text-white px-6 rounded-lg flex items-center gap-2 transition"
          >
            <Send className="w-4 h-4" />
            Send
          </button>
        </div>
      </div>
    </div>
  );
}
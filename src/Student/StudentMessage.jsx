import { apiUrl } from "../config/api.js";
import React, { useEffect, useState, useRef } from "react";
import axios from "axios";
import socket from "../socket";
import { useParams, useNavigate, useLocation } from "react-router-dom";
import { ArrowLeft, Send, Loader } from "lucide-react";
import StudentHeader from "./StudentHeader";
import toast, { Toaster } from "react-hot-toast";

export default function StudentMessage() {
  const { projectId } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const [messages, setMessages] = useState([]);
  const [text, setText] = useState("");
  const [chatInfo, setChatInfo] = useState(null);
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const messagesEndRef = useRef(null);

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
        console.log("✅ Fetched messages:", res.data);
        setMessages(res.data);

        // Mark all unseen messages from receiver as seen
        const unseenMessages = res.data.filter(
          (msg) => msg.sender_id !== userId && msg.status !== "seen"
        );
        unseenMessages.forEach((msg) => {
          socket.emit("seenMessage", {
            project_id: projectId,
            message_id: msg.message_id,
          });
        });
      } catch (error) {
        console.error("Failed to fetch messages:", error);
        toast.error("Failed to load messages");
      } finally {
        setLoading(false);
      }
    };

    // Fetch chat info
    const fetchChatInfo = async () => {
      try {
        // Fetch inbox to find the chat for this project
        const res = await axios.get(
          apiUrl("/api/messages/student-inbox"),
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
      console.log("✅ Message marked as seen:", message_id);
      // Update message status in the messages list
      setMessages((prev) =>
        prev.map((msg) =>
          msg.message_id === message_id ? { ...msg, status: "seen" } : msg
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
  }, [projectId, userId]);

  // Auto-scroll to latest message
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const handleSendMessage = async () => {
    if (!text.trim() || !chatInfo) return;

    try {
      setSending(true);
      const response = await axios.post(
        apiUrl("/api/messages/send"),
        {
          project_id: projectId,
          receiver_id: chatInfo.other_user_id,
          message: text,
        },
        { withCredentials: true }
      );

      console.log("✅ Message sent:", response.data);
      setMessages((prev) => [...prev, response.data]);
      setText("");
      toast.success("Message sent");
    } catch (error) {
      console.error("Failed to send message:", error);
      toast.error("Failed to send message");
    } finally {
      setSending(false);
    }
  };

  if (!userId) {
    return (
      <div className="flex items-center justify-center h-screen bg-gray-100">
        <p className="text-gray-500">Redirecting to login...</p>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-100">
        <StudentHeader />
        <div className="w-full h-screen flex items-center justify-center mt-32">
          <p className="text-gray-500">Loading conversation...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-100 flex flex-col">
      <StudentHeader />
      <Toaster position="top-right" />

      <div className="flex-1 flex flex-col mt-32 max-w-4xl mx-auto w-full">
        {/* CHAT HEADER */}
        <div className="bg-white border-b shadow-sm p-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <button
              onClick={() => navigate("/StudentInbox")}
              className="text-blue-600 hover:text-blue-700 p-1"
            >
              <ArrowLeft size={24} />
            </button>
            <div>
              <h2 className="text-xl font-bold text-gray-800">
                {chatInfo?.project_title}
              </h2>
              <p className="text-sm text-gray-600">
                with {chatInfo?.other_user_name}
              </p>
            </div>
          </div>
          <span
            className={`w-3 h-3 rounded-full ${
              chatInfo?.online ? "bg-green-500" : "bg-gray-300"
            }`}
            title={chatInfo?.online ? "Online" : "Offline"}
          />
        </div>

        {/* MESSAGES AREA */}
        <div className="flex-1 overflow-y-auto p-4 space-y-4 bg-gradient-to-b from-gray-50 to-white">
          {messages.length === 0 ? (
            <div className="flex items-center justify-center h-full text-gray-400">
              <p>No messages yet. Start the conversation!</p>
            </div>
          ) : (
            messages.map((message, index) => (
              <div
                key={message.message_id || index}
                className={`flex ${message.sender_id === userId ? "justify-end" : "justify-start"}`}
              >
                <div
                  className={`max-w-xs lg:max-w-md px-4 py-2 rounded-xl ${
                    message.sender_id === userId
                      ? "bg-blue-600 text-white rounded-br-none"
                      : "bg-gray-300 text-gray-800 rounded-bl-none"
                  }`}
                >
                  <p className="break-words">{message.message}</p>
                  <p
                    className={`text-xs mt-1 ${
                      message.sender_id === userId
                        ? "text-blue-100"
                        : "text-gray-600"
                    }`}
                  >
                    {new Date(message.createdAt).toLocaleTimeString([], {
                      hour: "2-digit",
                      minute: "2-digit",
                    })}
                  </p>
                </div>
              </div>
            ))
          )}
          <div ref={messagesEndRef} />
        </div>

        {/* MESSAGE INPUT */}
        <div className="bg-white border-t p-4 shadow-lg">
          <div className="flex gap-3">
            <input
              type="text"
              value={text}
              onChange={(e) => setText(e.target.value)}
              onKeyPress={(e) => e.key === "Enter" && !sending && handleSendMessage()}
              placeholder="Type a message..."
              className="flex-1 border border-gray-300 rounded-xl px-4 py-3 focus:outline-none focus:ring-2 focus:ring-blue-500"
              disabled={sending}
            />
            <button
              onClick={handleSendMessage}
              disabled={!text.trim() || sending}
              className={`px-6 py-3 rounded-xl font-semibold transition-all flex items-center gap-2 ${
                !text.trim() || sending
                  ? "bg-gray-300 text-gray-500 cursor-not-allowed"
                  : "bg-blue-600 text-white hover:bg-blue-700"
              }`}
            >
              {sending ? (
                <>
                  <Loader size={18} className="animate-spin" />
                  Sending...
                </>
              ) : (
                <>
                  <Send size={18} />
                  Send
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

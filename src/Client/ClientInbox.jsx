import { apiUrl } from "../config/api.js";
import React, { useEffect, useState } from "react";
import axios from "axios";
import socket from "../socket";
import { useNavigate } from "react-router-dom";
import { MessageCircle, X, ArrowLeft } from "lucide-react";
import ClientHeader from "./ClientHeader";

export default function ClientInbox() {
  const [chats, setChats] = useState([]);
  const [loading, setLoading] = useState(true);
  const userId = sessionStorage.getItem("user_id");
  const navigate = useNavigate();

  // Redirect to login if not authenticated
  useEffect(() => {
    if (!userId) {
      console.warn("⚠️ No user_id found. Redirecting to login...");
      navigate("/ClientSignup");
    }
  }, [userId, navigate]);

  useEffect(() => {
    if (!userId) return;
    
    // Remove any existing listeners first to prevent duplicates
    socket.off("messageNotification");
    socket.off("userOnline");
    socket.off("userOffline");
    socket.off("messageSeen");
    
    fetchInbox();

    // Register user for online tracking
    socket.emit("registerUser", userId);

    // Define listener functions
    const handleMessageNotification = ({ project_id }) => {
      setChats((prev) =>
        prev.map((chat) =>
          chat.project_id === project_id
            ? { ...chat, unread: chat.unread + 1 }
            : chat
        )
      );
    };

    const handleUserOnline = ({ user_id }) => {
      updateStatus(user_id, true);
    };

    const handleUserOffline = ({ user_id }) => {
      updateStatus(user_id, false);
    };

    const handleMessageSeen = ({ project_id }) => {
      // When message is seen, clear unread count for that conversation
      setChats((prev) =>
        prev.map((chat) =>
          chat.project_id === project_id
            ? { ...chat, unread: 0 }
            : chat
        )
      );
    };

    // Register listeners
    socket.on("messageNotification", handleMessageNotification);
    socket.on("userOnline", handleUserOnline);
    socket.on("userOffline", handleUserOffline);
    socket.on("messageSeen", handleMessageSeen);

    // Cleanup function
    return () => {
      socket.off("messageNotification", handleMessageNotification);
      socket.off("userOnline", handleUserOnline);
      socket.off("userOffline", handleUserOffline);
      socket.off("messageSeen", handleMessageSeen);
    };
  }, [userId]);

  const updateStatus = (user_id, online) => {
    setChats((prev) =>
      prev.map((chat) =>
        chat.other_user_id === user_id
          ? { ...chat, online }
          : chat
      )
    );
  };

  const fetchInbox = async () => {
    try {
      setLoading(true);
      const res = await axios.get(
        apiUrl("/api/messages/inbox"),
        { withCredentials: true }
      );
      console.log("✅ Fetched client inbox:", res.data);
      setChats(res.data);
    } catch (error) {
      console.error("Failed to fetch inbox:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleSelectChat = (chat) => {
    // Navigate to Message page with project ID
    navigate(`/ClientMessage/${chat.project_id}`, {
      state: { chat },
    });
  };

  // Show loading while checking authentication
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
        <ClientHeader />
        <div className="w-full h-screen flex items-center justify-center mt-32">
          <p className="text-gray-500">Loading conversations...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-100">
      <ClientHeader />
      
      <div className="pt-32 pb-16 max-w-4xl mx-auto px-6">
        {/* BACK BUTTON */}
        <button
          onClick={() => navigate("/ClientHome")}
          className="mb-6 text-blue-600 hover:text-blue-700 font-semibold flex items-center gap-2"
        >
          <ArrowLeft size={20} /> Back to Home
        </button>

        {/* HEADER */}
        <div className="bg-white rounded-2xl shadow-lg p-6 mb-6 border-l-4 border-blue-500">
          <div className="flex items-center gap-3 mb-2">
            <MessageCircle className="w-7 h-7 text-blue-600" />
            <h1 className="text-3xl font-bold text-gray-800">Messages</h1>
          </div>
          <p className="text-gray-600">Communicate with students and team leaders</p>
        </div>

        {/* CONVERSATIONS LIST */}
        <div className="bg-white rounded-2xl shadow-lg overflow-hidden">
          {chats.length === 0 ? (
            <div className="flex flex-col items-center justify-center p-12 text-gray-500">
              <MessageCircle className="w-16 h-16 mb-4 text-gray-300" />
              <p className="text-lg">No conversations yet</p>
              <p className="text-sm text-gray-400 mt-2">
                Once you accept a proposal, you'll be able to message the student or team leader here.
              </p>
            </div>
          ) : (
            <div className="divide-y divide-gray-200">
              {chats.map((chat) => (
                <div
                  key={chat.project_id}
                  onClick={() => handleSelectChat(chat)}
                  className="p-4 hover:bg-gray-50 cursor-pointer transition-all border-b last:border-b-0"
                >
                  <div className="flex justify-between items-start">
                    <div className="flex-1">
                      <h3 className="font-semibold text-gray-800 text-lg">
                        {chat.project_title}
                      </h3>
                      <p className="text-sm text-gray-600 mt-1">
                        Communicating with:{" "}
                        <span className="font-medium">{chat.other_user_name}</span>
                      </p>
                      <p className="text-sm text-gray-600 truncate mt-2">
                        {chat.last_message}
                      </p>
                    </div>

                    <div className="text-right ml-4 flex flex-col items-end">
                      <span
                        className={`inline-block w-3 h-3 rounded-full mb-2 ${
                          chat.online ? "bg-green-500" : "bg-gray-300"
                        }`}
                        title={chat.online ? "Online" : "Offline"}
                      />
                      {chat.unread > 0 && (
                        <div className="bg-blue-600 text-white text-xs px-2.5 py-1 rounded-full font-semibold">
                          {chat.unread}
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

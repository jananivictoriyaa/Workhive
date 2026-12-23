import { apiUrl } from "../config/api.js";
import React, { useEffect, useState } from "react";
import axios from "axios";
import socket from "../socket";
import { useNavigate } from "react-router-dom";
import { MessageCircle, X } from "lucide-react";

export default function Inbox() {
  const [chats, setChats] = useState([]);
  const [loading, setLoading] = useState(true);
  const userId = sessionStorage.getItem("user_id");
  const navigate = useNavigate();

  // Redirect to login if not authenticated
  useEffect(() => {
    if (!userId) {
      console.warn("⚠️ No user_id found. Redirecting to login...");
      navigate("/Login");
    }
  }, [userId, navigate]);

  useEffect(() => {
    if (!userId) return;
    
    // Remove any existing listeners first to prevent duplicates
    socket.off("messageNotification");
    socket.off("userOnline");
    socket.off("userOffline");
    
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

    // Register listeners
    socket.on("messageNotification", handleMessageNotification);
    socket.on("userOnline", handleUserOnline);
    socket.on("userOffline", handleUserOffline);

    // Cleanup function
    return () => {
      socket.off("messageNotification", handleMessageNotification);
      socket.off("userOnline", handleUserOnline);
      socket.off("userOffline", handleUserOffline);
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
      setChats(res.data);
    } catch (error) {
      console.error("Failed to fetch inbox:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleSelectChat = (chat) => {
    // Navigate to Message page with project ID
    navigate(`/Message/${chat.project_id}`, {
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
      <div className="w-full h-screen flex items-center justify-center">
        <p>Loading conversations...</p>
      </div>
    );
  }

  return (
    <div className="w-full h-screen bg-white">
      <div className="h-16 bg-gradient-to-r from-blue-600 to-blue-700 text-white flex items-center px-4">
        <MessageCircle className="w-6 h-6 mr-3" />
        <h1 className="text-xl font-bold">Messages</h1>
      </div>

      <div className="overflow-y-auto h-[calc(100vh-64px)]">
        {chats.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-96 text-gray-500">
            <MessageCircle className="w-12 h-12 mb-4" />
            <p>No conversations yet</p>
          </div>
        ) : (
          chats.map((chat) => (
            <div
              key={chat.project_id}
              onClick={() => handleSelectChat(chat)}
              className="p-4 border-b hover:bg-gray-50 cursor-pointer transition"
            >
              <div className="flex justify-between items-start">
                <div className="flex-1">
                  <h3 className="font-semibold text-gray-800">
                    {chat.project_title}
                  </h3>
                  <p className="text-sm text-gray-500 truncate">
                    {chat.other_user_name}
                  </p>
                  <p className="text-sm text-gray-600 truncate mt-1">
                    {chat.last_message}
                  </p>
                </div>

                <div className="text-right ml-4">
                  <span
                    className={`inline-block w-3 h-3 rounded-full ${
                      chat.online ? "bg-green-500" : "bg-gray-300"
                    }`}
                  />
                  {chat.unread > 0 && (
                    <div className="mt-2 bg-blue-600 text-white text-xs px-2 py-1 rounded-full">
                      {chat.unread}
                    </div>
                  )}
                </div>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
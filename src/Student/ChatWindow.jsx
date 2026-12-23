import { apiUrl } from "../config/api.js";
import React, { useEffect, useState } from "react";
import socket from "../socket";
import axios from "axios";

export default function ChatWindow({ chat }) {
  const [messages, setMessages] = useState([]);
  const [text, setText] = useState("");
  const [typing, setTyping] = useState(false);

  const userId = sessionStorage.getItem("user_id");

  useEffect(() => {
    if (!chat?.project_id) return;

    console.log("📍 ChatWindow: Joining project room:", chat.project_id);
    
    // Remove any existing listeners first to prevent duplicates
    socket.off("receiveMessage");
    socket.off("typing");
    socket.off("stopTyping");
    socket.off("messageSeen");
    
    socket.emit("joinProject", chat.project_id);

    // Fetch messages
    const fetchMessages = async () => {
      try {
        const res = await axios.get(
          apiUrl(`/api/messages/${chat.project_id}`),
          { withCredentials: true }
        );
        setMessages(res.data);
      } catch (error) {
        console.error("Failed to fetch messages:", error);
      }
    };

    fetchMessages();

    // Define listener functions
    const handleReceiveMessage = (msg) => {
      console.log("📨 ChatWindow: Received message:", msg);
      if (msg.project_id === chat.project_id) {
        setMessages((prev) => [...prev, msg]);

        if (msg.receiver_id === userId) {
          socket.emit("seenMessage", {
            project_id: chat.project_id,
            message_id: msg.message_id,
          });
        }
      }
    };

    const handleTyping = () => {
      console.log("✍️ User is typing");
      setTyping(true);
    };

    const handleStopTyping = () => {
      console.log("⏹️ User stopped typing");
      setTyping(false);
    };

    const handleMessageSeen = (message_id) => {
      console.log("✅ ChatWindow: Message seen:", message_id);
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
    socket.on("typing", handleTyping);
    socket.on("stopTyping", handleStopTyping);
    socket.on("messageSeen", handleMessageSeen);

    // Cleanup function
    return () => {
      socket.off("receiveMessage", handleReceiveMessage);
      socket.off("typing", handleTyping);
      socket.off("stopTyping", handleStopTyping);
      socket.off("messageSeen", handleMessageSeen);
    };
  }, [chat, userId]);

  const sendMessage = async () => {
    if (!text.trim()) {
      console.warn("Cannot send: text is empty");
      return;
    }

    if (!chat?.project_id || !chat?.other_user_id) {
      console.warn("Cannot send: incomplete chat info", chat);
      return;
    }

    try {
      console.log("Sending message from ChatWindow:", { projectId: chat.project_id, receiver: chat.other_user_id, text });
      const msgData = {
        project_id: chat.project_id,
        receiver_id: chat.other_user_id,
        message: text,
      };

      const res = await axios.post(
        apiUrl("/api/messages/send"),
        msgData,
        { withCredentials: true }
      );

      console.log("Message sent successfully:", res.data);
      // Message will be added via Socket.io receiveMessage event
      setText("");
      socket.emit("stopTyping", chat.project_id);
    } catch (error) {
      console.error("Failed to send message:", error.response?.data || error.message);
    }
  };

  return (
    <div className="flex-1 flex flex-col">
      <div className="flex-1 p-4 overflow-y-auto">
        {messages.map((m) => (
          <div
            key={m.message_id}
            className={`mb-2 ${
              m.sender_id === userId
                ? "text-right"
                : "text-left"
            }`}
          >
            <span className="inline-block bg-blue-100 p-2 rounded">
              {m.message}
            </span>

            <div className="text-xs text-gray-500">
              {m.status === "seen" ? "✔✔ Seen" : "✔ Sent"}
            </div>
          </div>
        ))}

        {typing && (
          <p className="text-sm italic text-gray-500">
            Typing...
          </p>
        )}
      </div>

      <div className="p-4 border-t flex">
        <input
          value={text}
          onChange={(e) => {
            setText(e.target.value);
            socket.emit("typing", chat.project_id);
          }}
          className="flex-1 border rounded px-3 py-2"
          placeholder="Type a message"
        />

        <button
          onClick={sendMessage}
          className="ml-2 bg-blue-600 text-white px-4 rounded"
        >
          Send
        </button>
      </div>
    </div>
  );
}
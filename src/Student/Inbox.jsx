import React, { useEffect, useState } from "react";
import axios from "axios";
import socket from "../socket";

export default function Inbox({ onSelectChat }) {
  const [chats, setChats] = useState([]);

  useEffect(() => {
    fetchInbox();

    socket.on("messageNotification", ({ project_id }) => {
      setChats((prev) =>
        prev.map((c) =>
          c.project_id === project_id
            ? { ...c, unread: c.unread + 1 }
            : c
        )
      );
    });

    socket.on("userOnline", updateStatus);
    socket.on("userOffline", updateStatus);

    return () => socket.off();
  }, []);

  const updateStatus = ({ user_id, online }) => {
    setChats((prev) =>
      prev.map((c) =>
        c.other_user_id === user_id ? { ...c, online } : c
      )
    );
  };

  const fetchInbox = async () => {
    const res = await axios.get("http://localhost:5000/api/messages/inbox", {
      withCredentials: true,
    });
    setChats(res.data);
  };

  return (
    <div className="w-1/3 border-r overflow-y-auto">
      {chats.map((chat) => (
        <div
          key={chat.project_id}
          onClick={() => onSelectChat(chat)}
          className="p-4 hover:bg-gray-100 cursor-pointer flex justify-between"
        >
          <div>
            <p className="font-semibold">{chat.project_title}</p>
            <p className="text-sm text-gray-500 truncate">
              {chat.last_message}
            </p>
          </div>

          <div className="text-right">
            <span
              className={`text-xs ${
                chat.online ? "text-green-600" : "text-gray-400"
              }`}
            >
              ●
            </span>

            {chat.unread > 0 && (
              <span className="ml-2 bg-red-500 text-white text-xs px-2 rounded-full">
                {chat.unread}
              </span>
            )}
          </div>
        </div>
      ))}
    </div>
  );
}

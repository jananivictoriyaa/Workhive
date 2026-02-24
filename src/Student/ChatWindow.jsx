import React, { useEffect, useState } from "react";
import socket from "../socket";
import axios from "axios";

export default function ChatWindow({ chat }) {
  const [messages, setMessages] = useState([]);
  const [text, setText] = useState("");
  const [typing, setTyping] = useState(false);

  useEffect(() => {
    socket.emit("joinProject", chat.project_id);
    fetchMessages();

    socket.on("receiveMessage", (msg) => {
      if (msg.project_id === chat.project_id) {
        setMessages((prev) => [...prev, msg]);
        socket.emit("seenMessage", msg.message_id);
      }
    });

    socket.on("typing", () => setTyping(true));
    socket.on("stopTyping", () => setTyping(false));

    return () => socket.off();
  }, [chat.project_id]);

  const fetchMessages = async () => {
    const res = await axios.get(
      `http://localhost:5000/api/messages/${chat.project_id}`,
      { withCredentials: true }
    );
    setMessages(res.data);
  };

  const sendMessage = () => {
    if (!text.trim()) return;

    const msg = {
      project_id: chat.project_id,
      receiver_id: chat.other_user_id,
      message: text,
    };

    socket.emit("sendMessage", msg);
    setMessages((prev) => [...prev, { ...msg, sender: "me" }]);
    setText("");
    socket.emit("stopTyping", chat.project_id);
  };

  return (
    <div className="flex-1 flex flex-col">
      <div className="flex-1 p-4 overflow-y-auto">
        {messages.map((m, i) => (
          <div
            key={i}
            className={`mb-2 ${
              m.sender === "me" ? "text-right" : "text-left"
            }`}
          >
            <span className="inline-block bg-blue-100 p-2 rounded">
              {m.message}
            </span>
          </div>
        ))}
        {typing && <p className="text-sm italic">Typing...</p>}
      </div>

<input
  type="file"
  onChange={async (e) => {
    const form = new FormData();
    form.append("file", e.target.files[0]);
    form.append("project_id", chat.project_id);
    form.append("receiver_id", chat.other_user_id);

    await axios.post("http://localhost:5000/api/messages/upload", form, {
      withCredentials: true,
    });
  }}
/>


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

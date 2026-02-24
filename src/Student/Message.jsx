import React, { useEffect, useState } from "react";
import axios from "axios";
import { io } from "socket.io-client";
import { useParams } from "react-router-dom";

const socket = io("http://localhost:5000", {
  withCredentials: true,
});

export default function Message() {
  const { projectId } = useParams();
  const [messages, setMessages] = useState([]);
  const [text, setText] = useState("");

  const userId = sessionStorage.getItem("user_id"); // client or student

  useEffect(() => {
    socket.emit("joinProject", projectId);

    axios
      .get(`http://localhost:5000/api/messages/${projectId}`)
      .then((res) => setMessages(res.data));

    socket.on("receiveMessage", (msg) => {
      setMessages((prev) => [...prev, msg]);
    });

    return () => socket.off("receiveMessage");
  }, [projectId]);

  const sendMessage = async () => {
    if (!text.trim()) return;

    const msgData = {
      project_id: projectId,
      sender_id: userId,
      receiver_id: "OTHER_USER_ID", // set dynamically
      message: text,
    };

    const res = await axios.post(
      "http://localhost:5000/api/messages/send",
      msgData
    );

    socket.emit("sendMessage", res.data);
    setText("");
  };

  return (
    <div className="max-w-3xl mx-auto p-4">
      <h2 className="text-xl font-semibold mb-3">Project Messages</h2>

      <div className="h-96 overflow-y-auto border p-3 rounded">
        {messages.map((m) => (
          <div
            key={m.message_id}
            className={`mb-2 ${
              m.sender_id === userId ? "text-right" : "text-left"
            }`}
          >
            <span className="px-3 py-1 bg-gray-200 rounded inline-block">
              {m.message}
            </span>
            <div className="text-xs text-gray-500">
              {m.status === "seen" ? "✔✔ Seen" : "✔ Sent"}
            </div>
          </div>
        ))}
      </div>

      <div className="flex gap-2 mt-3">
        <input
          className="border flex-1 p-2 rounded"
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="Type message..."
        />
        <button
          onClick={sendMessage}
          className="bg-blue-600 text-white px-4 rounded"
        >
          Send
        </button>
      </div>
    </div>
  );
}

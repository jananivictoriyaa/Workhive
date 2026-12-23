import { API_URL } from "./config/api.js";
import { io } from "socket.io-client";

const socket = io(API_URL, {
  withCredentials: true,
});

// Register user on connection
socket.on("connect", () => {
  console.log("🟢 Socket connected:", socket.id);
  const userId = sessionStorage.getItem("user_id");
  if (userId) {
    console.log("📝 Registering user:", userId);
    socket.emit("registerUser", userId);
  }
  // Silently skip if not logged in - this is normal
});

socket.on("disconnect", () => {
  console.log("🔴 Socket disconnected");
});

socket.on("error", (error) => {
  console.error("❌ Socket error:", error);
});

// Re-register user when logineffect happens (when user logs in)
window.addEventListener("storage", () => {
  const userId = sessionStorage.getItem("user_id");
  if (userId && socket.connected) {
    console.log("📝 Re-registering user after login:", userId);
    socket.emit("registerUser", userId);
  }
});

export default socket;
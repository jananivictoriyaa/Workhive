import express from "express";
import mongoose from "mongoose";
import cors from "cors";
import path from "path";

import cookieParser from "cookie-parser";
import session from "express-session";
import { Server } from "socket.io";
import http from "http";

// Routes
import studentAuthRoutes from "./routes/StudentAuth.js";
import clientAuthRoutes from "./routes/ClientAuth.js";
import Auth from "./routes/Auth.js";
import ClientProjects from "./routes/ClientProjects.js";
import StudentProjects from "./routes/StudentProjects.js";
import TaskRoutes from "./routes/TaskRoutes.js";
import SkillsRoutes from "./routes/SkillsRoutes.js";
import StudentSkill from "./routes/StudentSkill.js";
import StudentProfile from "./routes/StudentProfile.js";
import AdminRoutes from "./routes/Admin.js";

const app = express();

/* -------- MIDDLEWARE -------- */
app.use(cookieParser());
app.use(express.json());
app.use(
  cors({
    origin: ["http://localhost:3000", "http://localhost:5173"],
    credentials: true, // important for session cookies
  })
);
app.use(
  session({
    name: "freelance.sid",
    secret: "secretkey",
    resave: false,
    saveUninitialized: false,
    cookie: { httpOnly: true, secure: false, sameSite: "lax" },
  })
);
//app.use("/uploads", express.static("uploads"));
app.use("/uploads", express.static(path.join(process.cwd(), "uploads")));

/* -------- ROUTES -------- */
/* -------- ROUTES -------- */
app.use("/api/student", studentAuthRoutes);
app.use("/api/client", clientAuthRoutes);
app.use("/api/auth", Auth);

// Project routes
app.use("/api/project", ClientProjects);   // ✅ now /add works
app.use("/api/project/student", StudentProjects);

// Task & Skills
app.use("/api/task", TaskRoutes);
app.use("/api/skills", SkillsRoutes);
app.use("/api/student-profile", StudentProfile);
app.use("/api/student-skill", StudentSkill);
app.use("/api/admin", AdminRoutes);

/* -------- HTTP + SOCKET -------- */
const server = http.createServer(app);

const io = new Server(server, {
  cors: { origin: ["http://localhost:3000", "http://localhost:5173"], credentials: true },
});

const onlineUsers = new Map();

io.on("connection", (socket) => {
  console.log("🟢 User connected:", socket.id);

  socket.on("userOnline", (user_id) => {
    onlineUsers.set(user_id, socket.id);
    socket.user_id = user_id;
    io.emit("userStatus", { user_id, online: true });
  });

  socket.on("joinProject", (project_id) => {
    socket.join(project_id);
    console.log(`📂 Joined project room: ${project_id}`);
  });

  socket.on("sendMessage", (msg) =>
    io.to(msg.project_id).emit("receiveMessage", { ...msg, status: "delivered" })
  );

  socket.on("typing", ({ project_id, sender_id }) =>
    socket.to(project_id).emit("typing", sender_id)
  );

  socket.on("stopTyping", ({ project_id, sender_id }) =>
    socket.to(project_id).emit("stopTyping", sender_id)
  );

  socket.on("messageSeen", ({ project_id, message_id }) =>
    io.to(project_id).emit("messageSeen", message_id)
  );

  socket.on("disconnect", () => {
    if (socket.user_id) {
      onlineUsers.delete(socket.user_id);
      io.emit("userStatus", { user_id: socket.user_id, online: false });
    }
    console.log("🔴 User disconnected:", socket.id);
  });
});

export { io };

/* -------- START SERVER -------- */
const startServer = async () => {
  try {
    await mongoose.connect("mongodb://127.0.0.1:27017/Freelance");
    console.log("✅ MongoDB connected");

    // check if port is free (optional, prevents EADDRINUSE)
    server.listen(5000, () => {
      console.log("🚀 Server running on http://localhost:5000");
    });
  } catch (err) {
    console.error("❌ Server failed to start:", err);
    process.exit(1);
  }
};

startServer();

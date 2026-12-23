import express from "express";
import mongoose from "mongoose";
import cors from "cors";
import path from "path";
import cookieParser from "cookie-parser";
import session from "express-session";
import { Server } from "socket.io";
import http from "http";
import dotenv from "dotenv";

dotenv.config();

/* -------- ROUTES -------- */
import studentAuthRoutes from "./routes/StudentAuth.js";
import clientAuthRoutes from "./routes/ClientAuth.js";
import Auth from "./routes/Auth.js";
import ratingRoutes from "./routes/Rating.js";
import ClientProjects from "./routes/ClientProjects.js";
import StudentProjects from "./routes/StudentProjects.js";
import TaskRoutes from "./routes/TaskRoutes.js";
import SkillsRoutes from "./routes/SkillsRoutes.js";
import StudentSkill from "./routes/StudentSkill.js";
import StudentProfile from "./routes/StudentProfile.js";
import Payment from "./routes/Payment.js";
import AdminRoutes from "./routes/Admin.js";
import Subscript from "./routes/Subscription.js"
import ClientProfile from "./routes/ClientProfile.js";
import MessageRoutes, { setIO } from "./routes/MessageRoutes.js";

const app = express();
const isProduction = process.env.NODE_ENV === "production";

if (isProduction && !process.env.SESSION_SECRET) {
  throw new Error("SESSION_SECRET is required in production");
}

const allowedOrigins = (process.env.FRONTEND_URL || "http://localhost:3000")
  .split(",")
  .map((origin) => origin.trim())
  .filter(Boolean);

app.set("trust proxy", 1);

/* -------- MIDDLEWARE -------- */
app.use(cookieParser());
app.use(express.json());

app.use(
  cors({
    origin: allowedOrigins,
    credentials: true,
  })
);

app.use(
  session({
    name: "freelance.sid",
    secret: process.env.SESSION_SECRET || "development-only-secret",
    resave: false,
    saveUninitialized: false,
    cookie: {
      httpOnly: true,
      secure: isProduction,
      sameSite: isProduction ? "none" : "lax",
    },
  })
);

app.use("/uploads", express.static(path.join(process.cwd(), "uploads")));

/* -------- ROUTES -------- */
app.use("/api/student", studentAuthRoutes);
app.use("/api/client", clientAuthRoutes);
app.use("/api/auth", Auth);

// ✅ Register StudentProjects first (more specific path) before ClientProjects
app.use("/api/project/student", StudentProjects);
app.use("/api/project", ClientProjects);
app.use("/api/ratings", ratingRoutes);
app.use("/api/task", TaskRoutes);
app.use("/api/skills", SkillsRoutes);
app.use("/api/subscriptions", Subscript);
app.use("/api/payment", Payment); 
app.use("/api/student-profile", StudentProfile);
app.use("/api/client-profile", ClientProfile);
app.use("/api/student-skill", StudentSkill);
app.use("/api/admin", AdminRoutes);

app.get("/health", (_req, res) => {
  res.status(200).json({ status: "ok" });
});

/* -------- HTTP + SOCKET -------- */
const server = http.createServer(app);

export const io = new Server(server, {
  cors: {
    origin: allowedOrigins,
    credentials: true,
  },
});

/* Inject socket into routes */
setIO(io);

app.use("/api/messages", MessageRoutes);

/* -------- SOCKET LOGIC -------- */
const onlineUsers = new Map();

io.on("connection", (socket) => {
  console.log("🟢 User connected:", socket.id);

  socket.on("registerUser", (user_id) => {
    onlineUsers.set(user_id, socket.id);
    socket.user_id = user_id;
    io.emit("userOnline", { user_id, online: true });
  });

  socket.on("joinProject", (project_id) => {
    console.log(`👤 User ${socket.id} joined project room: ${project_id}`);
    socket.join(project_id);
  });

  socket.on("joinTeam", (team_id) => {
    console.log(`👥 User ${socket.id} joined team room: team-${team_id}`);
    socket.join(`team-${team_id}`);
  });

  socket.on("sendMessage", (msg) => {
    console.log(`📨 Socket sendMessage event from ${socket.id}:`, msg);
    io.to(msg.project_id).emit("receiveMessage", msg);

    const receiverSocket = onlineUsers.get(msg.receiver_id);
    if (receiverSocket) {
      io.to(receiverSocket).emit("messageNotification", {
        project_id: msg.project_id,
      });
    }
  });

  socket.on("typing", (project_id) => {
    socket.to(project_id).emit("typing");
  });

  socket.on("stopTyping", (project_id) => {
    socket.to(project_id).emit("stopTyping");
  });

  socket.on("seenMessage", ({ project_id, message_id }) => {
    io.to(project_id).emit("messageSeen", { project_id, message_id });
  });

  /* ===== TEAM MESSAGING SOCKET EVENTS ===== */
  socket.on("teamTyping", (team_id) => {
    socket.to(`team-${team_id}`).emit("teamTyping", {
      user_id: socket.user_id,
    });
  });

  socket.on("teamStopTyping", (team_id) => {
    socket.to(`team-${team_id}`).emit("teamStopTyping", {
      user_id: socket.user_id,
    });
  });

  socket.on("teamSeenMessage", ({ team_id, message_id }) => {
    io.to(`team-${team_id}`).emit("teamMessageSeen", {
      message_id,
      user_id: socket.user_id,
    });
  });

  socket.on("disconnect", () => {
    if (socket.user_id) {
      onlineUsers.delete(socket.user_id);
      io.emit("userOffline", {
        user_id: socket.user_id,
        online: false,
      });
    }

    console.log("🔴 User disconnected:", socket.id);
  });
});

/* -------- START SERVER -------- */
const startServer = async () => {
  try {
    const mongoUri = process.env.MONGO_URI;

    if (!mongoUri) {
      throw new Error("MONGO_URI is required");
    }

    await mongoose.connect(mongoUri);
    console.log("✅ MongoDB connected");

    const port = process.env.PORT || 5000;

    server.listen(port, () => {
      console.log(`🚀 Server running on port ${port}`);
    });
  } catch (err) {
    console.error("❌ Server failed to start:", err);
    process.exit(1);
  }
};

startServer();
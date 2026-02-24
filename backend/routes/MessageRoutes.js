import express from "express";
import multer from "multer";
import Message from "../models/Message.js";
import { io } from "../server.js"; // import Socket.io instance

const router = express.Router();

/* ---------------- MULTER CONFIG ---------------- */
const storage = multer.diskStorage({
  destination: "uploads/",
  filename: (req, file, cb) => {
    cb(null, Date.now() + "-" + file.originalname);
  },
});

const upload = multer({ storage });

/* ---------------- GET CHAT BY PROJECT ---------------- */
router.get("/:project_id", async (req, res) => {
  try {
    const messages = await Message.find({ project_id: req.params.project_id })
      .sort({ createdAt: 1 });

    res.json(messages);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

/* ---------------- SEND TEXT MESSAGE ---------------- */
router.post("/send", async (req, res) => {
  try {
    const { project_id, receiver_id, message } = req.body;

    // Get sender_id from session
    const sender_id =
      req.session.student?.student_id || req.session.client?.client_id;

    if (!sender_id) return res.status(401).json({ message: "Not logged in" });

    const newMsg = new Message({
      message_id: `MSG-${Date.now()}`,
      project_id,
      sender_id,
      receiver_id,
      message,
      message_type: "text",
      status: "sent",
    });

    await newMsg.save();

    // Emit via Socket.io to project room
    io.to(project_id).emit("receiveMessage", newMsg);

    res.status(201).json(newMsg);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

/* ---------------- UPLOAD FILE MESSAGE ---------------- */
router.post("/upload", upload.single("file"), async (req, res) => {
  try {
    if (!req.file) return res.status(400).json({ message: "No file uploaded" });

    const sender_id =
      req.session.student?.student_id || req.session.client?.client_id;

    if (!sender_id) return res.status(401).json({ message: "Not logged in" });

    const msg = await Message.create({
      message_id: `MSG-${Date.now()}`,
      project_id: req.body.project_id,
      sender_id,
      receiver_id: req.body.receiver_id,
      message_type: "file",
      file_url: `/uploads/${req.file.filename}`,
      status: "sent",
    });

    // Emit via Socket.io to project room
    io.to(req.body.project_id).emit("receiveMessage", msg);

    res.status(201).json(msg);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

/* ---------------- MARK AS SEEN ---------------- */
router.put("/seen/:project_id/:receiver_id", async (req, res) => {
  try {
    const result = await Message.updateMany(
      {
        project_id: req.params.project_id,
        receiver_id: req.params.receiver_id,
        status: { $ne: "seen" },
      },
      { status: "seen" }
    );

    // Emit seen status via Socket.io
    io.to(req.params.project_id).emit("messageSeen", {
      receiver_id: req.params.receiver_id,
    });

    res.json({ message: "Messages marked as seen", updated: result.modifiedCount });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

export default router;

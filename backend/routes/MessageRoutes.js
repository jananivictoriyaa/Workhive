import express from "express";
import multer from "multer";
import Message from "../models/Message.js";
import Project from "../models/Project.js";
import Proposal from "../models/Proposal.js";
import Student from "../models/Student.js";
import Client from "../models/Client.js";
import Team from "../models/Team.js";
import TeamMember from "../models/TeamMember.js";

const router = express.Router();

/* Helper function to generate unique message IDs */
const generateMessageId = () => {
  return `MSG-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
};

/* ---------------- SOCKET INJECTION ---------------- */
let ioInstance;

export const setIO = (io) => {
  ioInstance = io;
};

/* ---------------- MULTER CONFIG ---------------- */
const storage = multer.diskStorage({
  destination: "uploads/",
  filename: (req, file, cb) => {
    cb(null, Date.now() + "-" + file.originalname);
  },
});

const upload = multer({ storage });

/* ===== GET INBOX (conversations list) ===== */
router.get("/inbox", async (req, res) => {
  try {
    const userId =
      req.session.student?.student_id ||
      req.session.client?.client_id;

    if (!userId)
      return res.status(401).json({ message: "Not logged in" });

    console.log("📬 Fetching inbox for user:", userId, "Type:", req.session.client ? "CLIENT" : "STUDENT");

    // Get all messages where user is sender or receiver
    const messages = await Message.find({
      $or: [
        { sender_id: userId },
        { receiver_id: userId },
      ],
    }).sort({ createdAt: -1 });

    console.log(`📊 Found ${messages.length} messages for user`);

    // Group by project and get the other user
    const inboxMap = new Map();

    for (const msg of messages) {
      if (!inboxMap.has(msg.project_id)) {
        // Get project details
        const project = await Project.findOne(
          { project_id: msg.project_id },
          "project_id title requester_id"
        ).lean();

        if (!project) continue;

        const otherUserId =
          msg.sender_id === userId ? msg.receiver_id : msg.sender_id;

        // Get other user's name
        let otherUserName = "Unknown";
        const student = await Student.findOne(
          { student_id: otherUserId },
          "name"
        ).lean();
        const client = await Client.findOne(
          { client_id: otherUserId },
          "name"
        ).lean();
        otherUserName = student?.name || client?.name || "Unknown";

        inboxMap.set(msg.project_id, {
          project_id: msg.project_id,
          project_title: project.title,
          other_user_id: otherUserId,
          other_user_name: otherUserName,
          last_message:
            msg.message_type === "file"
              ? "📎 File shared"
              : msg.message,
          last_message_time: msg.createdAt,
          unread: 0,
          online: false,
        });
      }
    }

    // If this is a client, also fetch accepted proposals that may not have messages yet
    if (req.session.client?.client_id) {
      console.log("🔍 Client request - checking for accepted proposals without messages...");
      const clientId = req.session.client.client_id;
      
      const acceptedProposals = await Proposal.find({
        proposal_status: "accepted",
      }).lean();

      for (const proposal of acceptedProposals) {
        // Get project to check if it belongs to this client
        const project = await Project.findOne({
          project_id: proposal.project_id,
        }).lean();

        if (!project || project.requester_id !== clientId) continue;

        // Skip if already in inboxMap
        if (inboxMap.has(proposal.project_id)) {
          console.log(`✓ Project ${proposal.project_id} already in inbox`);
          continue;
        }

        // Get student name
        let studentName = "Unknown";
        const student = await Student.findOne(
          { student_id: proposal.student_id },
          "name"
        ).lean();
        studentName = student?.name || "Unknown";

        console.log(
          `➕ Adding accepted proposal project ${proposal.project_id} to client inbox (no messages yet)`
        );

        inboxMap.set(proposal.project_id, {
          project_id: proposal.project_id,
          project_title: project.title,
          other_user_id: proposal.student_id,
          other_user_name: studentName,
          last_message: "Proposal accepted. Start conversation!",
          last_message_time: proposal.createdAt,
          unread: 0,
          online: false,
        });
      }
    }

    // Count unread for current user
    for (const projectId of inboxMap.keys()) {
      const unreadCount = await Message.countDocuments({
        project_id: projectId,
        receiver_id: userId,
        status: { $ne: "seen" },
      });
      inboxMap.get(projectId).unread = unreadCount;
    }

    const results = Array.from(inboxMap.values()).sort(
      (a, b) => new Date(b.last_message_time) - new Date(a.last_message_time)
    );

    console.log(`📤 Returning ${results.length} conversations`);
    res.json(results);
  } catch (err) {
    console.error("❌ Inbox Error:", err);
    res.status(500).json({ error: err.message });
  }
});

/* ===== GET STUDENT INBOX (conversations list) ===== */
router.get("/student-inbox", async (req, res) => {
  try {
    const studentId = req.session.student?.student_id;
    console.log("📬 Fetching student inbox for:", studentId);

    if (!studentId)
      return res.status(401).json({ message: "Not logged in as student" });

    // Get all messages where student is sender or receiver
    const messages = await Message.find({
      $or: [
        { sender_id: studentId },
        { receiver_id: studentId },
      ],
    }).sort({ createdAt: -1 });

    console.log(`📊 Found ${messages.length} messages for student ${studentId}`);

    // Group by project and get the client
    const inboxMap = new Map();

    for (const msg of messages) {
      if (!inboxMap.has(msg.project_id)) {
        // Get project details
        const project = await Project.findOne(
          { project_id: msg.project_id },
          "project_id title requester_id"
        ).lean();

        if (!project) continue;

        const otherUserId =
          msg.sender_id === studentId ? msg.receiver_id : msg.sender_id;

        // Get other user's name (should be client)
        let otherUserName = "Unknown";
        const client = await Client.findOne(
          { client_id: otherUserId },
          "name"
        ).lean();
        otherUserName = client?.name || "Unknown";

        inboxMap.set(msg.project_id, {
          project_id: msg.project_id,
          project_title: project.title,
          other_user_id: otherUserId,
          other_user_name: otherUserName,
          last_message:
            msg.message_type === "file"
              ? "📎 File shared"
              : msg.message,
          last_message_time: msg.createdAt,
          unread: 0,
          online: false,
        });
      }
    }

    // Also fetch accepted proposals that may not have messages yet (edge case)
    console.log("🔍 Also checking for accepted proposals without messages...");
    const acceptedProposals = await Proposal.find({
      student_id: studentId,
      proposal_status: "accepted",
    }).lean();

    console.log(`✅ Found ${acceptedProposals.length} accepted proposals for student`);

    for (const proposal of acceptedProposals) {
      // Skip if already in inboxMap
      if (inboxMap.has(proposal.project_id)) {
        console.log(`✓ Project ${proposal.project_id} already in inbox`);
        continue;
      }

      // Get project details
      const project = await Project.findOne(
        { project_id: proposal.project_id },
        "project_id title requester_id"
      ).lean();

      if (!project) continue;

      // Get client name
      let clientName = "Unknown";
      const client = await Client.findOne(
        { client_id: project.requester_id },
        "name"
      ).lean();
      clientName = client?.name || "Unknown";

      console.log(
        `➕ Adding accepted proposal project ${proposal.project_id} to inbox (no messages yet)`
      );

      inboxMap.set(proposal.project_id, {
        project_id: proposal.project_id,
        project_title: project.title,
        other_user_id: project.requester_id,
        other_user_name: clientName,
        last_message: "Proposal accepted. Start conversation!",
        last_message_time: proposal.createdAt,
        unread: 0,
        online: false,
      });
    }

    // Count unread for current student
    for (const projectId of inboxMap.keys()) {
      const unreadCount = await Message.countDocuments({
        project_id: projectId,
        receiver_id: studentId,
        status: { $ne: "seen" },
      });
      inboxMap.get(projectId).unread = unreadCount;
    }

    const results = Array.from(inboxMap.values()).sort(
      (a, b) => new Date(b.last_message_time) - new Date(a.last_message_time)
    );

    console.log(`📤 Returning ${results.length} conversations for student`);
    res.json(results);
  } catch (err) {
    console.error("❌ Student Inbox Error:", err);
    res.status(500).json({ error: err.message });
  }
});

/* ===== SEND TEXT MESSAGE ===== */
router.post("/send", async (req, res) => {
  try {
    const { project_id, receiver_id, message } = req.body;

    if (!project_id || !receiver_id || !message) {
      console.error("Missing required fields:", { project_id, receiver_id, message });
      return res
        .status(400)
        .json({ message: "Missing required fields" });
    }

    const sender_id =
      req.session.student?.student_id ||
      req.session.client?.client_id;

    if (!sender_id) {
      console.error("User not authenticated. Session:", req.session);
      return res.status(401).json({ message: "Not logged in" });
    }

    console.log("✉️ Sending message:", { sender_id, receiver_id, project_id, message });

    const newMsg = new Message({
      message_id: generateMessageId(),
      project_id,
      sender_id,
      receiver_id,
      message,
      message_type: "text",
      status: "sent",
    });

    await newMsg.save();
    console.log("✅ Message saved:", newMsg);

    // Emit to project room
    if (ioInstance) {
      console.log("📡 Emitting to room:", project_id);
      ioInstance.to(project_id).emit("receiveMessage", newMsg);
    } else {
      console.error("❌ ioInstance not available!");
    }

    res.status(201).json(newMsg);
  } catch (err) {
    console.error("Send Message Error:", err);
    res.status(500).json({ error: err.message });
  }
});

/* ===== GET MESSAGES BY PROJECT ===== */
router.get("/:project_id", async (req, res) => {
  try {
    const messages = await Message.find({
      project_id: req.params.project_id,
    }).sort({ createdAt: 1 });

    res.json(messages);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

/* ===== SEND TEXT MESSAGE (by project_id route) ===== */
router.post("/:project_id", async (req, res) => {
  try {
    const { message } = req.body;
    const projectId = req.params.project_id;

    if (!message || !projectId) {
      return res.status(400).json({ message: "Missing message or projectId" });
    }

    const senderId =
      req.session.student?.student_id ||
      req.session.client?.client_id;

    if (!senderId) {
      return res.status(401).json({ message: "Not authenticated" });
    }

    // Get project
    let project;
    try {
      project = await Project.findOne({ project_id: projectId }).lean();
    } catch (err) {
      console.error("Error finding project:", err.message);
      return res.status(500).json({ message: "Database error finding project" });
    }

    if (!project) {
      return res.status(404).json({ message: "Project not found" });
    }

    // Determine receiver
    let receiverId = null;
    
    if (req.session.student?.student_id) {
      // Student -> receiver is project client (requester)
      receiverId = project.requester_id;
    } else if (req.session.client?.client_id) {
      // Client -> find accepted student
      try {
        const proposal = await Proposal.findOne({
          project_id: projectId,
          proposal_status: "accepted",
        }).lean();
        receiverId = proposal?.student_id || null;
      } catch (err) {
        console.error("Error finding proposal:", err.message);
      }
    }

    if (!receiverId) {
      return res.status(400).json({ message: "Could not determine receiver" });
    }

    // Create and save message
    try {
      const newMsg = new Message({
        message_id: generateMessageId(),
        project_id: projectId,
        sender_id: senderId,
        receiver_id: receiverId,
        message: message,
        message_type: "text",
        conversation_type: "project",
        status: "sent",
      });

      await newMsg.save();

      // Emit real-time update
      if (ioInstance) {
        ioInstance.to(projectId).emit("receiveMessage", newMsg.toObject());
      }

      console.log(`✅ Message sent: ${senderId} -> ${receiverId}`);
      res.status(201).json(newMsg.toObject());
    } catch (saveErr) {
      console.error("Error saving message:", saveErr.message);
      return res.status(500).json({ message: "Error saving message", error: saveErr.message });
    }
  } catch (err) {
    console.error("Unexpected error in POST /:project_id:", err.message);
    res.status(500).json({ message: "Server error", error: err.message });
  }
});

/* ===== UPLOAD FILE MESSAGE ===== */
router.post("/upload", upload.single("file"), async (req, res) => {
  try {
    if (!req.file)
      return res.status(400).json({ message: "No file uploaded" });

    const { project_id, receiver_id } = req.body;

    if (!project_id || !receiver_id) {
      return res
        .status(400)
        .json({ message: "Missing project_id or receiver_id" });
    }

    const sender_id =
      req.session.student?.student_id ||
      req.session.client?.client_id;

    if (!sender_id)
      return res.status(401).json({ message: "Not logged in" });

    const msg = await Message.create({
      message_id: generateMessageId(),
      project_id,
      sender_id,
      receiver_id,
      message_type: "file",
      file_url: `/uploads/${req.file.filename}`,
      status: "sent",
    });

    if (ioInstance) {
      ioInstance.to(project_id).emit("receiveMessage", msg);
    }

    res.status(201).json(msg);
  } catch (err) {
    console.error("Upload Error:", err);
    res.status(500).json({ error: err.message });
  }
});

/* ===== MARK AS SEEN ===== */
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

    if (ioInstance) {
      ioInstance.to(req.params.project_id).emit("messageSeen", {
        receiver_id: req.params.receiver_id,
      });
    }

    res.json({
      message: "Messages marked as seen",
      updated: result.modifiedCount,
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

/* ======================== TEAM MESSAGING ======================== */

/* ===== GET TEAM MESSAGES ===== */
router.get("/team/messages/:team_id", async (req, res) => {
  try {
    const messages = await Message.find({
      team_id: req.params.team_id,
      conversation_type: "team",
    }).sort({ createdAt: 1 });

    res.json(messages);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

/* ===== GET TEAM INBOX (conversations list) ===== */
router.get("/team/inbox", async (req, res) => {
  try {
    const userId =
      req.session.student?.student_id ||
      req.session.client?.client_id;

    if (!userId)
      return res.status(401).json({ message: "Not logged in" });

    // Get all team messages for user
    const teamMessages = await Message.find({
      $or: [
        { sender_id: userId },
        // For team messages, everyone in the team should see them
      ],
      conversation_type: "team",
    }).sort({ createdAt: -1 });

    // Also get teams where user is a member (for team messages)
    let userTeamIds = [];
    const studentTeams = await Team.find({ leader_id: userId }, "team_id").lean();
    const memberTeams = await TeamMember.find(
      { student_id: userId },
      "team_id"
    ).lean();

    userTeamIds = [
      ...studentTeams.map((t) => t.team_id),
      ...memberTeams.map((t) => t.team_id),
    ];

    // Get all messages for teams where user is involved
    const allTeamMessages = await Message.find({
      team_id: { $in: userTeamIds },
      conversation_type: "team",
    }).sort({ createdAt: -1 });

    // Group by team
    const teamInboxMap = new Map();

    for (const msg of allTeamMessages) {
      if (!teamInboxMap.has(msg.team_id)) {
        // Get team details
        const team = await Team.findOne(
          { team_id: msg.team_id },
          "team_id team_name"
        ).lean();

        if (!team) continue;

        // Get sender name
        let senderName = "Unknown";
        const student = await Student.findOne(
          { student_id: msg.sender_id },
          "name"
        ).lean();
        const client = await Client.findOne(
          { client_id: msg.sender_id },
          "name"
        ).lean();
        senderName = student?.name || client?.name || "Unknown";

        teamInboxMap.set(msg.team_id, {
          team_id: msg.team_id,
          team_name: team.team_name,
          last_message:
            msg.message_type === "file"
              ? "📎 File shared"
              : msg.message,
          last_message_sender: senderName,
          last_message_time: msg.createdAt,
          unread: 0,
        });
      }
    }

    // Count unread for current user in each team
    for (const teamId of teamInboxMap.keys()) {
      const unreadCount = await Message.countDocuments({
        team_id: teamId,
        conversation_type: "team",
        seen_by: { $ne: userId },
      });
      teamInboxMap.get(teamId).unread = unreadCount;
    }

    res.json(
      Array.from(teamInboxMap.values()).sort(
        (a, b) => new Date(b.last_message_time) - new Date(a.last_message_time)
      )
    );
  } catch (err) {
    console.error("Team Inbox Error:", err);
    res.status(500).json({ error: err.message });
  }
});

/* ===== SEND TEAM TEXT MESSAGE ===== */
router.post("/team/send", async (req, res) => {
  try {
    const { team_id, message } = req.body;

    if (!team_id || !message) {
      return res.status(400).json({ message: "Missing required fields" });
    }

    const sender_id =
      req.session.student?.student_id ||
      req.session.client?.client_id;

    if (!sender_id) {
      return res.status(401).json({ message: "Not logged in" });
    }

    // Verify user is part of the team
    const team = await Team.findOne({ team_id });
    const teamMember = await TeamMember.findOne({
      team_id,
      student_id: sender_id,
    });

    const isLeader = team?.leader_id === sender_id;
    const isMember = !!teamMember;
    const isClient = await Client.findOne({ client_id: sender_id });

    if (!isLeader && !isMember && !isClient) {
      return res.status(403).json({ message: "Not part of this team" });
    }

    console.log("✉️ Sending team message:", { sender_id, team_id, message });

    const newMsg = new Message({
      message_id: generateMessageId(),
      team_id,
      sender_id,
      message,
      message_type: "text",
      conversation_type: "team",
      status: "sent",
      seen_by: [sender_id],
    });

    await newMsg.save();
    console.log("✅ Team message saved:", newMsg);

    // Emit to team room
    if (ioInstance) {
      console.log("📡 Emitting to team room:", team_id);
      ioInstance.to(`team-${team_id}`).emit("receiveTeamMessage", newMsg);
    }

    res.status(201).json(newMsg);
  } catch (err) {
    console.error("Send Team Message Error:", err);
    res.status(500).json({ error: err.message });
  }
});

/* ===== UPLOAD FILE TO TEAM ===== */
router.post("/team/upload", upload.single("file"), async (req, res) => {
  try {
    if (!req.file)
      return res.status(400).json({ message: "No file uploaded" });

    const { team_id } = req.body;

    if (!team_id) {
      return res.status(400).json({ message: "Missing team_id" });
    }

    const sender_id =
      req.session.student?.student_id ||
      req.session.client?.client_id;

    if (!sender_id)
      return res.status(401).json({ message: "Not logged in" });

    // Verify user is part of the team
    const team = await Team.findOne({ team_id });
    const teamMember = await TeamMember.findOne({
      team_id,
      student_id: sender_id,
    });

    const isLeader = team?.leader_id === sender_id;
    const isMember = !!teamMember;
    const isClient = await Client.findOne({ client_id: sender_id });

    if (!isLeader && !isMember && !isClient) {
      return res.status(403).json({ message: "Not part of this team" });
    }

    const msg = await Message.create({
      message_id: generateMessageId(),
      team_id,
      sender_id,
      message_type: "file",
      conversation_type: "team",
      file_url: `/uploads/${req.file.filename}`,
      status: "sent",
      seen_by: [sender_id],
    });

    if (ioInstance) {
      ioInstance.to(`team-${team_id}`).emit("receiveTeamMessage", msg);
    }

    res.status(201).json(msg);
  } catch (err) {
    console.error("Team Upload Error:", err);
    res.status(500).json({ error: err.message });
  }
});

/* ===== MARK TEAM MESSAGES AS SEEN ===== */
router.put("/team/seen/:team_id", async (req, res) => {
  try {
    const userId =
      req.session.student?.student_id ||
      req.session.client?.client_id;

    if (!userId) return res.status(401).json({ message: "Not logged in" });

    const result = await Message.updateMany(
      {
        team_id: req.params.team_id,
        conversation_type: "team",
        seen_by: { $ne: userId },
      },
      { $push: { seen_by: userId } }
    );

    if (ioInstance) {
      ioInstance.to(`team-${req.params.team_id}`).emit("teamMessageSeen", {
        user_id: userId,
      });
    }

    res.json({
      message: "Team messages marked as seen",
      updated: result.modifiedCount,
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

export default router;

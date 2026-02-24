import express from "express";
import Student from "../models/Student.js";
import Client from "../models/Client.js";
import bcrypt from "bcryptjs";

const router = express.Router();

/* ---------- LOGIN (STUDENT / CLIENT) ---------- */
router.post("/login", async (req, res) => {
  try {
    const { email, password, role } = req.body;

    // Basic validation
    if (!email || !password || !role) {
      return res.status(400).json({ message: "All fields are required" });
    }

    if (!/^[0-9]{4}$/.test(password)) {
      return res.status(400).json({
        message: "Password must be exactly 4 digits",
      });
    }

    /* ================= STUDENT LOGIN ================= */
    if (role === "student") {
      const student = await Student.findOne({ email });

      if (!student) {
        return res.status(404).json({ message: "Student not found" });
      }

      const isMatch = await bcrypt.compare(password, student.password);
      if (!isMatch) {
        return res.status(401).json({ message: "Invalid password" });
      }

      // ✅ Store S101 in session
      req.session.student = {
        student_id: student.student_id, // 🔥 S101
        email: student.email,
        name: student.name,
        role: "student",
      };

      return res.status(200).json({
        message: "Student login successful",
        role: "student",
        userId: student.student_id, // 🔥 S101
      });
    }

    /* ================= CLIENT LOGIN ================= */
    if (role === "client") {
      const client = await Client.findOne({ email });

      if (!client) {
        return res.status(404).json({ message: "Client not found" });
      }

      const isMatch = await bcrypt.compare(password, client.password);
      if (!isMatch) {
        return res.status(401).json({ message: "Invalid password" });
      }

      // ✅ Store C101 in session
      req.session.client = {
        client_id: client.client_id, // 🔥 C101
        email: client.email,
        name: client.name,
        role: "client",
      };

      return res.status(200).json({
        message: "Client login successful",
        role: "client",
        userId: client.client_id, // 🔥 C101
      });
    }

    return res.status(400).json({ message: "Invalid role" });

  } catch (err) {
    console.error("Login Error:", err);
    res.status(500).json({ message: "Server error" });
  }
});

router.get("/me", (req, res) => {
  if (req.session.student) {
    return res.json({ role: "student", user: req.session.student });
  }
  if (req.session.client) {
    return res.json({ role: "client", user: req.session.client });
  }
  if (req.session.admin) {
    return res.json({ role: "admin", user: req.session.admin });
  }
  res.status(401).json({ message: "Not logged in" });
});

export default router;

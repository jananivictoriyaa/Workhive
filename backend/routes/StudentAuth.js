import express from "express";
import Student from "../models/Student.js";
import Client from "../models/Client.js";
import Education from "../models/Education.js";
import Skill from "../models/Skill.js";
import StudentSkill from "../models/Student_Skill.js";
import bcrypt from "bcryptjs";

const router = express.Router();

/* ---------------- STUDENT REGISTER ---------------- */
router.post("/register", async (req, res) => {
  try {
    const { name, email, password, phone_no, education } = req.body;

    // 1️⃣ Basic validation
    if (!name || !email || !password || !phone_no) {
      return res.status(400).json({ message: "Name, email, password, and phone are required" });
    }
    if (!/^\S+@\S+\.edu$/.test(email)) {
      return res.status(400).json({ message: "Email must end with .edu" });
    }
    
    if (!/^\d{4}$/.test(password)) {
      return res.status(400).json({ message: "Password must be exactly 4 digits" });
    }

    const phoneOrEmailExists =
  (await Student.findOne({ $or: [{ phone_no }, { email }] })) ||
  (await Client.findOne({ $or: [{ phone_no }, { email }] }));


    // 3️⃣ Hash password
    const hashedPassword = await bcrypt.hash(password, 10);

    // 4️⃣ Create student
    const student = new Student({ name, email, password: hashedPassword, phone_no });
    await student.save();

    // 5️⃣ Save education records safely
    if (Array.isArray(education) && education.length > 0) {
      for (const edu of education) {
        const { college_name, degree, start_year, end_year, graduated } = edu;

        // Validate education entry
        if (!college_name || !degree || !start_year || !end_year) {
          return res.status(400).json({ message: "All education fields are required" });
        }

        try {
          const newEdu = new Education({
            student_id: student.student_id,
            college_name,
            degree,
            start_year: Number(start_year),
            end_year: Number(end_year),
            graduated: graduated || false,
          });
          await newEdu.save();
        } catch (err) {
          console.error("Failed to save education:", err);
          return res.status(500).json({ message: "Failed to save education record" });
        }
      }
    }

    // ✅ Success
    return res.status(201).json({
      message: "Student registered successfully",
      student_id: student.student_id,
    });

  } catch (error) {
    console.error("Student Register Error:", error);
    return res.status(500).json({ message: error.message || "Server error" });
  }
});

/* ---------------- GET CURRENT STUDENT ---------------- */
router.get("/me", (req, res) => {
  if (req.session.student) {
    return res.json({ role: "student", ...req.session.student });
  }
  res.status(401).json({ message: "Not authenticated" });
});

/* -------- GET ALL STUDENTS (for top 3 leaderboard) -------- */
router.get("/", async (req, res) => {
  try {
    const students = await Student.find()
      .select("student_id name email profile_image")
      .lean();
    res.json(students);
  } catch (err) {
    console.error("Error fetching students:", err);
    res.status(500).json({ message: "Failed to fetch students" });
  }
});

/* -------- VALIDATE STUDENT EMAIL -------- */
router.get("/validate-email", async (req, res) => {
  try {
    const { email } = req.query;

    if (!email) {
      return res.status(400).json({ message: "Email is required" });
    }

    const student = await Student.findOne({ email }).lean();

    if (!student) {
      return res.status(200).json({ exists: false });
    }

    res.status(200).json({
      exists: true,
      student_id: student.student_id,
      name: student.name,
      email: student.email,
    });
  } catch (err) {
    console.error("Error validating email:", err);
    res.status(500).json({ message: "Failed to validate email", error: err.message });
  }
});

/* ---------------- CHECK STUDENT EMAIL EXISTS (for team member validation) ---------------- */
router.get("/check-email", async (req, res) => {
  try {
    const { email } = req.query;

    if (!email) {
      return res.status(400).json({ message: "Email is required" });
    }

    const student = await Student.findOne({ email })
      .select("student_id name email")
      .lean();

    if (student) {
      return res.json({
        exists: true,
        student_name: student.name,
        student_id: student.student_id,
      });
    } else {
      return res.json({ exists: false });
    }
  } catch (error) {
    console.error("Check Email Error:", error);
    res.status(500).json({ message: error.message || "Server error" });
  }
});

/* ===============================
   GET STUDENT EDUCATION (PUBLIC)
================================ */
router.get("/education/:studentId", async (req, res) => {
  try {
    const { studentId } = req.params;
    
    const education = await Education.find({ student_id: studentId }).lean();
    
    res.json(education || []);
  } catch (err) {
    console.error("Failed to fetch education:", err);
    res.status(500).json({ message: "Failed to fetch education" });
  }
});

/* ===============================
   GET STUDENT SKILLS (PUBLIC)
================================ */
router.get("/:studentId/skills", async (req, res) => {
  try {
    const { studentId } = req.params;
    
    const studentSkills = await StudentSkill.find({ student_id: studentId }).lean();
    const skillIds = studentSkills.map((s) => s.skill_id);

    // Try finding by skill_id first
    let skills = await Skill.find({ skill_id: { $in: skillIds } }).lean();

    if (skills.length === 0 && skillIds.length > 0) {
      try {
        skills = await Skill.find({ _id: { $in: skillIds } }).lean();
      } catch (err) {
        // Ignore casting errors
      }
    }

    res.json(skills || []);
  } catch (err) {
    console.error("Failed to fetch skills:", err);
    res.status(500).json({ message: "Failed to fetch skills" });
  }
});

/* ---------------- GET STUDENT BY ID (for public profile) - MUST BE LAST ---------------- */
router.get("/:student_id", async (req, res) => {
  try {
    const student = await Student.findOne({ student_id: req.params.student_id })
      .select("student_id name email phone_no specialization bio profile_image")
      .lean();
    
    if (!student) {
      return res.status(404).json({ message: "Student not found" });
    }

    res.json(student);
  } catch (error) {
    console.error("Get Student Error:", error);
    res.status(500).json({ message: error.message || "Server error" });
  }
});

export default router;

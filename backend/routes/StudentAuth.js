import express from "express";
import Student from "../models/Student.js";
import Client from "../models/Client.js";
import Education from "../models/Education.js";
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

export default router;

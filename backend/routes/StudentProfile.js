import express from "express";
import multer from "multer";
import path from "path";
import Student from "../models/Student.js";
import Education from "../models/Education.js";
import Skill from "../models/Skill.js";
import StudentSkill from "../models/Student_Skill.js";

const router = express.Router();

/* ===============================
   MULTER CONFIG
================================ */
const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, "uploads/"),
  filename: (req, file, cb) =>
    cb(null, Date.now() + path.extname(file.originalname)),
});

const upload = multer({ storage });

/* ===============================
   GET ALL SKILLS
================================ */
router.get("/skills/all", async (req, res) => {
  try {
    const skills = await Skill.find().sort({ skill_name: 1 }).lean();
    res.json(skills);
  } catch (err) {
    res.status(500).json({ message: "Failed to fetch skills" });
  }
});

/* ===============================
   GET LOGGED-IN PROFILE
================================ */
router.get("/me", async (req, res) => {
  try {
    if (!req.session.student)
      return res.status(401).json({ message: "Not logged in" });

    const student_id = req.session.student.student_id;

    const student = await Student.findOne({ student_id }).lean();
    const education = await Education.find({ student_id }).lean();

    const studentSkills = await StudentSkill.find({ student_id }).lean();
    const skillIds = studentSkills.map((s) => s.skill_id);

    // Try finding by skill_id first, fallback to _id if needed
    let skills = await Skill.find({ skill_id: { $in: skillIds } }).lean();

    if (skills.length === 0 && skillIds.length > 0) {
      try {
        skills = await Skill.find({ _id: { $in: skillIds } }).lean();
      } catch (err) {
        // Ignore casting errors if skillIds are not valid ObjectIds
      }
    }

    res.json({ student, education, skills });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

/* ===============================
   UPDATE BIO + IMAGE
================================ */
router.put("/me", upload.single("profile_image"), async (req, res) => {
  try {
    if (!req.session.student)
      return res.status(401).json({ message: "Not logged in" });

    const student_id = req.session.student.student_id;
    const update = {};

    if (req.body.bio !== undefined) update.bio = req.body.bio;

    if (req.file) {
      update.profile_image = `/uploads/${req.file.filename}`;
    }

    const student = await Student.findOneAndUpdate(
      { student_id },
      { $set: update },
      { new: true }
    );

    res.json({ message: "Profile updated", student });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Failed to update profile" });
  }
});

/* ===============================
   SAVE SKILLS
================================ */
router.post("/me/skills", async (req, res) => {
  try {
    if (!req.session.student)
      return res.status(401).json({ message: "Not logged in" });

    const student_id = req.session.student.student_id;
    let { skill_ids } = req.body;

    if (!Array.isArray(skill_ids))
      return res.status(400).json({ message: "skill_ids must be an array" });

    // This line was converting string IDs (e.g., 'K1') to NaN. It has been removed.
    // skill_ids = skill_ids.map((id) => Number(id));

    // Filter duplicates and invalid values (null, undefined, "NaN")
    skill_ids = [...new Set(skill_ids)].filter(
      (id) =>
        id !== null &&
        id !== undefined &&
        String(id) !== "NaN"
    );

    console.log(`Saving skills for student ${student_id}:`, skill_ids);

    await StudentSkill.deleteMany({ student_id });

    if (skill_ids.length > 0) {
      // Manual ID generation to bypass broken pre-save hook (next is not a function)
      const lastSkill = await StudentSkill.findOne()
        .sort({ student_skill_id: -1 })
        .collation({ locale: "en_US", numericOrdering: true });

      let nextNum = 1;
      if (lastSkill && lastSkill.student_skill_id) {
        const match = lastSkill.student_skill_id.match(/\d+$/);
        if (match) nextNum = parseInt(match[0], 10) + 1;
      }

      const newSkills = skill_ids.map((skill_id, i) => ({
        student_id,
        skill_id,
        student_skill_id: `SK${nextNum + i}`,
      }));

      await StudentSkill.insertMany(newSkills);
    }

    res.json({ message: "Skills saved" });
  } catch (err) {
    console.error("Save Skills Error:", err);
    res.status(500).json({ message: "Failed to save skills: " + err.message });
  }
});

export default router;

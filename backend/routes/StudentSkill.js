import express from "express";
import StudentSkill from "../models/Student_Skill.js";
import Skill from "../models/Skill.js";

const router = express.Router();

/* ---------------- GET ALL SKILLS ---------------- */
router.get("/skills/all", async (req, res) => {
  try {
    const skills = await Skill.find().sort({ skill_name: 1 });
    res.json(skills);
  } catch (err) {
    res.status(500).json({ message: "Failed to fetch skills" });
  }
});

/* ---------------- GET STUDENT SKILLS ---------------- */
router.get("/:student_id", async (req, res) => {
  try {
    const skills = await StudentSkill.find({
      student_id: req.params.student_id,
    });

    res.json({ skills });
  } catch (err) {
    res.status(500).json({ message: "Failed to fetch student skills" });
  }
});

/* ---------------- SAVE STUDENT SKILLS ---------------- */
router.post("/:student_id/skills", async (req, res) => {
  try {
    const { skill_ids } = req.body;
    const { student_id } = req.params;

    await StudentSkill.deleteMany({ student_id });

    // Manual ID generation to bypass broken pre-save hook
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

    res.status(201).json({ message: "Skills saved successfully" });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Failed to save skills" });
  }
});

export default router;

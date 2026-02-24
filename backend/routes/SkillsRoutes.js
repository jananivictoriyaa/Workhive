import express from "express";
import Skill from "../models/Skill.js";

const router = express.Router();

/* ---------------- GET ALL SKILLS ---------------- */
router.get("/", async (req, res) => {
  try {
    const skills = await Skill.find({})
      .select("_id skill_id skill_name") // KEEP _id
      .sort({ skill_name: 1 });

    res.status(200).json({ skills });
  } catch (err) {
    console.error("Fetch Skills Error:", err);
    res.status(500).json({ message: "Failed to fetch skills" });
  }
});



/* ---------------- ADD SKILL ---------------- */
router.post("/", async (req, res) => {
  try {
    const { skill_name } = req.body;

    if (!skill_name || !skill_name.trim()) {
      return res.status(400).json({ message: "Skill name is required" });
    }

    const trimmedSkill = skill_name.trim();

    // Check if skill already exists
    const exists = await Skill.findOne({ skill_name: trimmedSkill });
    if (exists) {
      return res.status(200).json({ message: "Skill already exists", skill: exists });
    }

    // Add new skill
    const skill_id = await Skill.generateSkillId();
    const skill = new Skill({ skill_name: trimmedSkill, skill_id });
    await skill.save();

    res.status(201).json({
      message: "Skill added successfully",
      skill,
    });
  } catch (err) {
    console.error("Add Skill Error:", err);
    res.status(500).json({ message: "Failed to add skill" });
  }
});

/* ---------------- BULK ADD SKILLS ----------------
   This is for adding multiple skills at once (e.g., from project creation) */
router.post("/bulk", async (req, res) => {
  try {
    const { skills } = req.body; // expects array of skill names
    if (!Array.isArray(skills) || skills.length === 0) {
      return res.status(400).json({ message: "Skills array is required" });
    }

    const addedSkills = [];

    for (let skillName of skills) {
      skillName = skillName.trim();
      if (!skillName) continue;

      const exists = await Skill.findOne({ skill_name: skillName });
      if (!exists) {
        const newSkill = new Skill({ skill_name: skillName });
        await newSkill.save();
        addedSkills.push(newSkill);
      }
    }

    res.status(201).json({
      message: "Skills added successfully",
      skills: addedSkills,
    });
  } catch (err) {
    console.error("Bulk Add Skills Error:", err);
    res.status(500).json({ message: "Failed to add skills" });
  }
});

/* ---------------- DELETE SKILL ---------------- */
router.delete("/:id", async (req, res) => {
  try {
    const deleted = await Skill.findByIdAndDelete(req.params.id);
    if (!deleted) {
      return res.status(404).json({ message: "Skill not found" });
    }
    res.status(200).json({ message: "Skill deleted successfully" });
  } catch (err) {
    console.error("Delete Skill Error:", err);
    res.status(500).json({ message: "Failed to delete skill" });
  }
});

export default router;

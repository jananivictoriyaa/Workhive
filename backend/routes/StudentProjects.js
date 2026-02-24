import express from "express";
import Project from "../models/Project.js";
import Proposal from "../models/Proposal.js";
import ProjectSkill from "../models/Project_Skill.js";
import Skill from "../models/Skill.js";
import Client from "../models/Client.js";

const router = express.Router();

/* =========================================
   STUDENT PROJECT LIST (VIEW PROJECTS)
   ========================================= */
router.get("/student", async (req, res) => {
  try {
    const projects = await Project.find({ status: "open" }).lean();

    const projectIds = projects.map(p => p.project_id);

    const projectSkills = await ProjectSkill.find({
      project_id: { $in: projectIds }
    }).lean();

    const skillIds = [...new Set(projectSkills.map(ps => ps.skill_id))];

    const skills = await Skill.find({
      skill_id: { $in: skillIds }
    }).lean();

    // skill_id -> skill_name map
    const skillMap = {};
    skills.forEach(skill => {
      skillMap[skill.skill_id] = skill.skill_name;
    });

    const result = projects.map(project => {
      const skillNames = projectSkills
        .filter(ps => ps.project_id === project.project_id)
        .map(ps => skillMap[ps.skill_id]) // 🔥 KEY LINE
        .filter(Boolean);

      return {
        ...project,
        skills: skillNames   // ✅ ONLY SKILL NAMES
      };
    });

    res.json(result);

  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Server error" });
  }
});

/* =========================================
   STUDENT MY PROJECTS (ASSIGNED)
   ========================================= */
router.get("/my-projects", async (req, res) => {
  try {
    const studentId = req.session.student?.student_id;
    if (!studentId) {
      return res.status(401).json({ message: "Login required" });
    }

    const proposals = await Proposal.find({
      student_id: studentId,
      proposal_status: "accepted"
    }).lean();

    const projectIds = proposals.map(p => p.project_id);

    const projects = await Project.find({
      project_id: { $in: projectIds }
    }).lean();

    const clientIds = [...new Set(projects.map(p => p.requester_id))];
    const clients = await Client.find({ client_id: { $in: clientIds } }).lean();
    const clientMap = {};
    clients.forEach(c => {
      clientMap[c.client_id] = c.name;
    });

    const projectSkills = await ProjectSkill.find({
      project_id: { $in: projectIds }
    }).lean();

    const skillIds = [...new Set(projectSkills.map(ps => ps.skill_id))];
    const skills = await Skill.find({ skill_id: { $in: skillIds } }).lean();

    const skillMap = {};
    skills.forEach(s => {
      skillMap[s.skill_id] = s.skill_name;
    });

    // Fetch tasks for each project
    const tasksByProject = {};
    const Task = require("../models/Task.js");
    for (const proj of projects) {
      tasksByProject[proj.project_id] = await Task.find({ project_id: proj.project_id }).lean();
    }

    const result = projects.map(proj => {
      const skillNames = projectSkills
        .filter(ps => ps.project_id === proj.project_id)
        .map(ps => skillMap[ps.skill_id])
        .filter(Boolean);

      return {
        ...proj,
        skills: skillNames,
        client_name: clientMap[proj.requester_id] || "Unknown",
        tasks: tasksByProject[proj.project_id] || []
      };
    });

    res.json(result);

  } catch (err) {
    console.error("My projects error:", err);
    res.status(500).json({ message: "Failed to load projects" });
  }
});

/* =========================================
   GET SINGLE PROJECT BY ID
   ========================================= */
router.get("/:projectId", async (req, res) => {
  try {
    const { projectId } = req.params;

    const project = await Project.findOne({
      project_id: projectId
    }).lean();

    if (!project) {
      return res.status(404).json({ message: "Project not found" });
    }

    const projectSkills = await ProjectSkill.find({
      project_id: projectId
    }).lean();

    const skillIds = projectSkills.map(ps => ps.skill_id);
    const skills = await Skill.find({ skill_id: { $in: skillIds } }).lean();

    const skillMap = {};
    skills.forEach(s => {
      skillMap[s.skill_id] = s.skill_name;
    });

    const skillNames = projectSkills
      .map(ps => skillMap[ps.skill_id])
      .filter(Boolean);

    res.json({
      ...project,
      skills: skillNames
    });

  } catch (err) {
    console.error("Get project error:", err);
    res.status(500).json({ message: "Failed to fetch project" });
  }
});

/* =========================================
   STUDENT SEND BID
   ========================================= */
router.post("/bid", async (req, res) => {
  try {
    const studentId = req.session.student?.student_id;
    if (!studentId) {
      return res.status(401).json({ message: "Login required" });
    }

    const { project_id, cover_letter, bid_amount } = req.body;
    if (!project_id || !cover_letter || !bid_amount) {
      return res.status(400).json({ message: "All fields are required" });
    }

    const project = await Project.findOne({ project_id });
    if (!project) {
      return res.status(404).json({ message: "Project not found" });
    }

    const alreadyBid = await Proposal.findOne({
      project_id,
      student_id: studentId
    });

    if (alreadyBid) {
      return res.status(400).json({ message: "Already bid on this project" });
    }

    await Proposal.create({
      project_id,
      student_id: studentId,
      cover_letter,
      bid_amount,
      proposal_status: "pending"
    });

    res.status(201).json({ message: "Bid sent successfully" });

  } catch (err) {
    console.error("Bid error:", err);
    res.status(500).json({ message: "Bid failed" });
  }
});

export default router;

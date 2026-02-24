import express from "express";
import Project from "../models/Project.js";
import ProjectSkill from "../models/Project_Skill.js";
import Proposal from "../models/Proposal.js";
import Skill from "../models/Skill.js";

const router = express.Router();

/* ---------------- CREATE PROJECT ---------------- */
router.post("/add", async (req, res) => {
  try {
    if (!req.session.client)
      return res.status(401).json({ message: "Client not logged in" });

    const { title, description, skills_required, budget, deadline } = req.body;

    // Validation
    if (
      !title ||
      !description ||
      !Array.isArray(skills_required) ||
      !skills_required.length ||
      !budget ||
      !deadline
    ) {
      return res.status(400).json({ message: "All fields are required" });
    }

    // 1️⃣ Verify all skills exist in admin Skill table
    const adminSkills = await Skill.find({}).select("skill_name skill_id -_id");
    const adminSkillNames = adminSkills.map((s) => s.skill_name.toLowerCase());

    for (let skillName of skills_required) {
      if (!adminSkillNames.includes(skillName.toLowerCase())) {
        return res.status(400).json({
          message: `Invalid skill: "${skillName}". Please select only admin-provided skills.`,
        });
      }
    }

    // 2️⃣ Create project
    const project = new Project({
      requester_id: req.session.client.client_id,
      title,
      description,
      budget,
      deadline,
    });
    await project.save();

    // 3️⃣ Add ProjectSkill entries
    const lastPS = await ProjectSkill.findOne({ project_skill_id: { $regex: /^PK\d+$/ } })
      .sort({ createdAt: -1 })
      .lean();

    let nextPkNum = lastPS
      ? (parseInt(lastPS.project_skill_id.substring(2), 10) || 100) + 1
      : 101;

    const projectSkills = [];
    for (let skillName of skills_required) {
      const skill = adminSkills.find(
        (s) => s.skill_name.toLowerCase() === skillName.toLowerCase()
      );

      projectSkills.push({
        project_skill_id: `PK${nextPkNum++}`,
        project_id: project.project_id,
        skill_id: skill.skill_id,
      });
    }

    await ProjectSkill.insertMany(projectSkills);

    res.status(201).json({
      message: "Project created successfully with selected skills",
      project,
      skills: skills_required,
    });
  } catch (err) {
    console.error("Create Project Error:", err);
    res.status(500).json({ message: "Server error", error: err.message });
  }
});

/* ---------------- GET PROJECTS FOR STUDENTS ---------------- */
/* ---------------- GET PROJECTS FOR STUDENTS (ONLY OPEN PROJECTS) ---------------- */
router.get("/student", async (req, res) => {
  try {
    const projects = await Project.aggregate([
      // ✅ SHOW ONLY OPEN PROJECTS
      { $match: { status: "open" } },

      {
        $lookup: {
          from: "clients",
          localField: "requester_id",
          foreignField: "client_id",
          as: "client",
        },
      },
      { $unwind: "$client" },

      {
        $lookup: {
          from: "projectskills",
          localField: "project_id",
          foreignField: "project_id",
          as: "project_skills",
        },
      },
      {
        $lookup: {
          from: "skills",
          localField: "project_skills.skill_id",
          foreignField: "skill_id",
          as: "skill_details",
        },
      },
      {
        $project: {
          project_id: 1,
          title: 1,
          description: 1,
          budget: 1,
          deadline: 1,
          status: 1,
          client_name: "$client.name",
          skills: "$skill_details.skill_name",
        },
      },
      { $sort: { createdAt: -1 } },
    ]);

    res.status(200).json(projects);
  } catch (err) {
    console.error("Student Projects Error:", err);
    res.status(500).json({ error: err.message });
  }
});

/* ---------------- GET PROJECTS FOR CLIENT ---------------- */
router.get("/client", async (req, res) => {
  try {
    if (!req.session.client)
      return res.status(401).json({ message: "Client not logged in" });

    const projects = await Project.aggregate([
      { $match: { requester_id: req.session.client.client_id } },
      {
        $lookup: {
          from: "projectskills",
          localField: "project_id",
          foreignField: "project_id",
          as: "skills",
        },
      },
      {
        $project: {
          project_id: 1,
          title: 1,
          description: 1,
          budget: 1,
          deadline: 1,
          status: 1,
          skills: "$skills.skill_id",
        },
      },
      { $sort: { createdAt: -1 } },
    ]);

    res.status(200).json(projects);
  } catch (err) {
    console.error("Client Projects Error:", err);
    res.status(500).json({ error: err.message });
  }
});

/* ---------------- GET CLIENT PROJECTS WITH PROPOSALS ---------------- */
router.get("/client/projects-with-bids", async (req, res) => {
  try {
    if (!req.session.client)
      return res.status(401).json({ message: "Client not logged in" });

    const projects = await Project.aggregate([
      { $match: { requester_id: req.session.client.client_id } },
      {
        $lookup: {
          from: "proposals",
          localField: "project_id",
          foreignField: "project_id",
          as: "proposals",
        },
      },
      {
        $lookup: {
          from: "students",
          localField: "proposals.student_id",
          foreignField: "student_id",
          as: "students",
        },
      },
      {
        $addFields: {
          proposals: {
            $map: {
              input: "$proposals",
              as: "p",
              in: {
                bid_id: "$$p.proposal_id",
                bid_amount: "$$p.bid_amount",
                cover_letter: "$$p.cover_letter",
                proposal_status: "$$p.proposal_status",
                student_id: "$$p.student_id",
                student_name: {
                  $arrayElemAt: [
                    {
                      $map: {
                        input: {
                          $filter: {
                            input: "$students",
                            as: "s",
                            cond: { $eq: ["$$s.student_id", "$$p.student_id"] },
                          },
                        },
                        as: "stu",
                        in: "$$stu.name",
                      },
                    },
                    0,
                  ],
                },
                student_email: {
                  $arrayElemAt: [
                    {
                      $map: {
                        input: {
                          $filter: {
                            input: "$students",
                            as: "s",
                            cond: { $eq: ["$$s.student_id", "$$p.student_id"] },
                          },
                        },
                        as: "stu",
                        in: "$$stu.email",
                      },
                    },
                    0,
                  ],
                },
              },
            },
          },
        },
      },
      {
        $project: {
          _id: 0,
          project_id: 1,
          title: 1,
          description: 1,
          budget: 1,
          proposals: 1,
        },
      },
      { $sort: { createdAt: -1 } },
    ]);

    // Attach tasks for each project
    const Task = require("../models/Task.js");
    for (const project of projects) {
      project.tasks = await Task.find({ project_id: project.project_id }).lean();
    }

    res.status(200).json(projects);
  } catch (err) {
    console.error("Projects with bids error:", err);
    res.status(500).json({ error: err.message });
  }
});

/* ---------------- ACCEPT / REJECT PROPOSAL ---------------- */
router.put("/proposal/update-status", async (req, res) => {
  try {
    if (!req.session.client)
      return res.status(401).json({ message: "Client not logged in" });

    const { bid_id, status } = req.body;
    if (!["accepted", "rejected"].includes(status))
      return res.status(400).json({ message: "Invalid status" });

    // Update proposal
    const proposal = await Proposal.findOneAndUpdate(
      { proposal_id: bid_id },
      { proposal_status: status },
      { new: true }
    );

    if (!proposal) return res.status(404).json({ message: "Proposal not found" });

    // If accepted, update project and reject others
    if (status === "accepted") {
      await Project.findOneAndUpdate(
        { project_id: proposal.project_id },
        { status: "assigned", assignee_id: proposal.student_id, start_date: null, end_date: null }
      );

      await Proposal.updateMany(
        { project_id: proposal.project_id, proposal_id: { $ne: bid_id } },
        { proposal_status: "rejected" }
      );
    }

    res.status(200).json({ message: `Proposal ${status} successfully`, proposal });
  } catch (err) {
    console.error("Update Proposal Error:", err);
    res.status(500).json({ error: err.message });
  }
});

/* ---------------- SUBMIT BID (STUDENT) ---------------- */
router.post("/bid", async (req, res) => {
  try {
    if (!req.session.student)
      return res.status(401).json({ message: "Student not logged in" });

    const { project_id, cover_letter, bid_amount } = req.body;

    if (!project_id || !cover_letter || !bid_amount) {
      return res.status(400).json({ message: "All fields are required" });
    }

    // Check if already bid
    const existingBid = await Proposal.findOne({
      project_id,
      student_id: req.session.student.student_id,
    });

    if (existingBid) {
      return res.status(400).json({ message: "You have already bid on this project" });
    }

    const lastBid = await Proposal.findOne({ proposal_id: { $regex: /^BID\d+$/ } })
      .sort({ createdAt: -1 })
      .lean();

    let nextBidNum = lastBid
      ? (parseInt(lastBid.proposal_id.substring(3), 10) || 100) + 1
      : 101;

    const newProposal = new Proposal({
      proposal_id: `BID${nextBidNum}`,
      project_id,
      student_id: req.session.student.student_id,
      bid_amount,
      cover_letter,
      proposal_status: "pending",
    });

    await newProposal.save();

    res.status(201).json({ message: "Bid submitted successfully", proposal: newProposal });
  } catch (err) {
    console.error("Submit Bid Error:", err);
    res.status(500).json({ error: err.message });
  }
});

/* ---------------- GET CLIENT MY PROJECTS (ACTIVE + COMPLETED) ---------------- */
router.get("/client/my-projects", async (req, res) => {
  try {
    if (!req.session.client)
      return res.status(401).json({ message: "Client not logged in" });

    const projects = await Project.aggregate([
      {
        $match: {
          requester_id: req.session.client.client_id,
        },
      },

      // 🔹 Get assigned student details (if any)
      {
        $lookup: {
          from: "students",
          localField: "assignee_id",
          foreignField: "student_id",
          as: "student",
        },
      },
      {
        $unwind: {
          path: "$student",
          preserveNullAndEmptyArrays: true,
        },
      },

      {
        $project: {
          _id: 0,
          project_id: 1,
          title: 1,
          description: 1,
          budget: 1,
          deadline: 1,
          status: 1,
          student_name: "$student.name",
          createdAt: 1,
        },
      },

      { $sort: { createdAt: -1 } },
    ]);

    res.status(200).json(projects);
  } catch (err) {
    console.error("Client My Projects Error:", err);
    res.status(500).json({ error: err.message });
  }
});


export default router;

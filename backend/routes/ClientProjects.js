import express from "express";
import Project from "../models/Project.js";
import ProjectSkill from "../models/Project_Skill.js";
import Proposal from "../models/Proposal.js";
import Skill from "../models/Skill.js";
import Message from "../models/Message.js";
import Task from "../models/Task.js";
import StudentSubscription from "../models/StudentSubscription.js";
import Team from "../models/Team.js";
import Student from "../models/Student.js";
import TeamMember from "../models/TeamMember.js";
import Client from "../models/Client.js";

const router = express.Router();
/* -------- ID Generation Helpers -------- */
const generateProjectId = async () => {
  try {
    const lastProject = await Project.findOne(
      { project_id: { $regex: /^P\d+$/ } },
      { project_id: 1 }
    )
      .sort({ createdAt: -1 })
      .lean()
      .exec();

    if (!lastProject) return "P101";

    const lastNumber = parseInt(lastProject.project_id.substring(1), 10) || 100;
    return `P${lastNumber + 1}`;
  } catch (err) {
    console.error("Error generating Project ID:", err);
    // Fallback: use timestamp-based ID for guaranteed uniqueness
    return `P${Date.now()}`;
  }
};

const generateProjectSkillId = async () => {
  try {
    const lastPS = await ProjectSkill.findOne(
      { project_skill_id: { $regex: /^PK\d+$/ } },
      { project_skill_id: 1 }
    )
      .sort({ createdAt: -1 })
      .lean()
      .exec();

    const lastNumber = lastPS
      ? parseInt(lastPS.project_skill_id.substring(2), 10) || 100
      : 100;

    return `PK${lastNumber + 1}`;
  } catch (err) {
    console.error("Error generating ProjectSkill ID:", err);
    // Fallback: use timestamp-based ID for guaranteed uniqueness
    return `PK${Date.now()}${Math.random().toString(36).substr(2, 3)}`;
  }
};
/* ---------------- CREATE PROJECT ---------------- */
router.post("/add", async (req, res) => {
  // Declare variables outside try block for scope accessibility
  let title, description, skills_required, budget, deadline, project_type;
  let validatedBudget, projectId, uniqueSkills;
  
  /* -------- WORD COUNT HELPER -------- */
  const countWords = (text) => {
    return text.trim().split(/\s+/).filter(word => word.length > 0).length;
  };
  
  try {
    console.log("📨 POST /add - Request received");
    console.log("Session client:", req.session.client);
    
    if (!req.session.client) {
      return res.status(401).json({ message: "Client not logged in" });
    }

    // Check if client is blocked
    const client = await Client.findOne({ client_id: req.session.client.client_id }).lean();
    if (client?.account_status === "blocked") {
      return res.status(403).json({ message: "You're blocked, you can't post projects" });
    }

    const requestData = req.body;
    title = requestData.title;
    description = requestData.description;
    skills_required = requestData.skills_required;
    budget = requestData.budget;
    deadline = requestData.deadline;
    project_type = requestData.project_type || "individual";

    console.log("📝 Form data:", { title, description, skills_required, budget, deadline, project_type });
    console.log("📝 requestData.project_type:", requestData.project_type);
    console.log("📝 typeof project_type:", typeof project_type);
    console.log("📝 Full requestData:", requestData);

    // ✅ Validate project_type
    if (!["individual", "team"].includes(project_type)) {
      return res.status(400).json({ message: "Project type must be 'individual' or 'team'" });
    }

    // ✅ Ensure budget is a valid positive integer
    validatedBudget = parseInt(budget, 10);
    if (isNaN(validatedBudget) || validatedBudget <= 0) {
      return res.status(400).json({ message: "Budget must be a positive number" });
    }
    console.log("💰 Budget validated:", validatedBudget);

    if (
      !title ||
      !description ||
      !Array.isArray(skills_required) ||
      !skills_required.length ||
      !validatedBudget ||
      !deadline
    ) {
      const missingFields = [];
      if (!title) missingFields.push("title");
      if (!description) missingFields.push("description");
      if (!Array.isArray(skills_required) || !skills_required.length) missingFields.push("skills_required");
      if (!validatedBudget) missingFields.push("budget");
      if (!deadline) missingFields.push("deadline");
      
      console.error("❌ Missing fields:", missingFields);
      return res.status(400).json({ message: "All fields are required", missingFields });
    }

    /* -------- VALIDATE DESCRIPTION WORD COUNT (25-200 WORDS) -------- */
    const descriptionWordCount = countWords(description);
    if (descriptionWordCount < 25 || descriptionWordCount > 200) {
      return res.status(400).json({
        message: `Description must be 25-200 words (${descriptionWordCount} words provided)`,
      });
    }
    console.log("✅ Description word count valid:", descriptionWordCount, "words");

    /* -------- REMOVE DUPLICATE SKILLS -------- */
    uniqueSkills = [...new Set(skills_required)];
    console.log("🔧 Unique skills:", uniqueSkills);

    /* -------- VERIFY SKILLS EXIST -------- */
    const foundSkills = await Skill.find({
      skill_id: { $in: uniqueSkills },
    })
      .select("skill_id -_id")
      .lean();

    console.log("✅ Found skills from DB:", foundSkills);

    const foundIds = foundSkills.map((s) => String(s.skill_id));

    const invalid = uniqueSkills.find(
      (id) => !foundIds.includes(String(id))
    );

    if (invalid) {
      return res.status(400).json({
        message: `Invalid skill: "${invalid}"`,
      });
    }

    /* -------- CREATE PROJECT -------- */
    projectId = await generateProjectId();
    console.log("📋 Generated project ID:", projectId);

    /* -------- CREATE PROJECT -------- */
    const project = new Project({
      project_id: projectId,
      requester_id: req.session.client.client_id,
      title,
      description,
      budget: validatedBudget,
      deadline,
      project_type,
    });

    console.log("💾 Project object before save:", project);
    console.log("💾 project.project_type:", project.project_type);
    console.log("💾 Saving project to DB:", project);
    await project.save();
    console.log("💾 Project saved. Final project_type:", project.project_type);
    console.log("✅ Project saved successfully");

    /* -------- INSERT PROJECT SKILLS -------- */
    try {
      console.log("🛠️  Adding project skills...");
      for (const skillId of uniqueSkills) {
        const psId = await generateProjectSkillId();
        console.log(`  Creating skill: ${psId} -> ${skillId}`);
        await ProjectSkill.create({
          project_skill_id: psId,
          project_id: projectId,
          skill_id: skillId,
        });
      }
      console.log("✅ All skills added successfully");
    } catch (skillError) {
      console.error("Skill creation error:", skillError);
      await Project.deleteOne({ project_id: projectId });
      throw skillError;
    }

    console.log("🎉 Returning success response");
    res.status(201).json({
      message: "Project created successfully",
      project,
    });
  } catch (err) {
    console.error("❌ CREATE PROJECT ERROR:");
    console.error("Error message:", err.message);
    console.error("Error code:", err.code);
    console.error("Error name:", err.name);
    if (err.stack) console.error("Stack trace:", err.stack);

    // Handle duplicate key error
    if (err.code === 11000) {
      console.log("🔄 Detected duplicate key error, retrying with unique ID...");
      try {
        const uniqueProjectId = `P${Date.now()}${Math.random().toString(36).substr(2, 5)}`;
        console.log("📝 Retrying with ID:", uniqueProjectId);
        
        const projectRetry = new Project({
          project_id: uniqueProjectId,
          requester_id: req.session.client.client_id,
          title,
          description,
          budget: validatedBudget,
          deadline,
          project_type,
        });

        console.log("💾 Saving project retry...");
        await projectRetry.save();
        console.log("✅ Retry saved successfully");

        // Add skills for retry project
        for (const skillId of uniqueSkills) {
          const psId = await generateProjectSkillId();
          await ProjectSkill.create({
            project_skill_id: psId,
            project_id: uniqueProjectId,
            skill_id: skillId,
          });
        }

        return res.status(201).json({
          message: "Project created successfully",
          project: projectRetry,
        });
      } catch (retryErr) {
        console.error("❌ RETRY FAILED:");
        console.error("Retry error:", retryErr.message);
        if (retryErr.stack) console.error("Retry stack:", retryErr.stack);
        return res.status(500).json({
          message: "Failed to create project after retry",
          error: retryErr.message
        });
      }
    }

    // Any other error
    return res.status(500).json({
      message: "Server error creating project",
      error: err.message,
      code: err.code,
      name: err.name
    });
  }
});
/* ---------------- GET PROJECTS FOR STUDENTS ---------------- */
/* NOTE: This endpoint is deprecated - use /api/project/student/student from StudentProjects instead */
router.get("/student", async (req, res) => {
  try {
    const projects = await Project.find({ status: "open" }).lean();

    const projectIds = projects.map(p => p.project_id);

    // Get all project skills
    const projectSkills = await ProjectSkill.find({
      project_id: { $in: projectIds }
    }).lean();

    // Get all related client data
    const clientIds = [...new Set(projects.map(p => p.requester_id))];
    const clients = await Client.find({ client_id: { $in: clientIds } }).lean();
    const clientMap = {};
    clients.forEach(c => {
      clientMap[c.client_id] = c.name;
    });

    // Get all skill IDs and fetch skill details
    const skillIds = [...new Set(projectSkills.map(ps => ps.skill_id))];
    const skills = await Skill.find({ skill_id: { $in: skillIds } }).lean();
    const skillMap = {};
    skills.forEach(s => {
      skillMap[s.skill_id] = s.skill_name;
    });

    // Map projects with their skills (without duplicates)
    const result = projects.map(project => {
      const skillNames = projectSkills
        .filter(ps => ps.project_id === project.project_id)
        .map(ps => skillMap[ps.skill_id])
        .filter(Boolean);

      return {
        ...project,
        client_name: clientMap[project.requester_id] || "Unknown",
        skills: skillNames,
      };
    });

    res.status(200).json(result);
  } catch (err) {
    console.error("Student Projects Error:", err);
    res.status(500).json({ error: err.message });
  }
});

/* ✅ IMPORTANT: /client routes MUST come before /:project_id (generic route) */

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
        $lookup: {
          from: "proposals",
          localField: "project_id",
          foreignField: "project_id",
          as: "proposals",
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
          proposals: 1,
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

      // ✅ SORT FIRST (before project removes fields)
      { $sort: { createdAt: -1 } },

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
        $lookup: {
          from: "teams",
          localField: "proposals.proposal_id",
          foreignField: "proposal_id",
          as: "teams",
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
                proposal_id: "$$p.proposal_id",
                team_id: {
                  $arrayElemAt: [
                    {
                      $map: {
                        input: {
                          $filter: {
                            input: "$teams",
                            as: "t",
                            cond: { $eq: ["$$t.proposal_id", "$$p.proposal_id"] },
                          },
                        },
                        as: "tm",
                        in: "$$tm.team_id",
                      },
                    },
                    0,
                  ],
                },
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
                team_name: {
                  $arrayElemAt: [
                    {
                      $map: {
                        input: {
                          $filter: {
                            input: "$teams",
                            as: "t",
                            cond: { $eq: ["$$t.proposal_id", "$$p.proposal_id"] },
                          },
                        },
                        as: "tm",
                        in: "$$tm.team_name",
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
    ]);

    // 🔹 DEDUPLICATE PROPOSALS: Keep only the latest from each student per project
    projects.forEach((project) => {
      const studentProposalMap = {};
      
      project.proposals.forEach((proposal) => {
        const key = proposal.student_id;
        
        // Keep the latest proposal from each student for this project
        if (!studentProposalMap[key]) {
          studentProposalMap[key] = proposal;
        }
      });
      
      // Replace proposals with deduplicated ones
      project.proposals = Object.values(studentProposalMap);
    });

    // 🔹 FETCH SUBSCRIPTION DATA FOR EACH PROPOSAL
    const allProposals = [];
    for (const project of projects) {
      if (project.proposals.length > 0) {
        for (const proposal of project.proposals) {
          const subscription = await StudentSubscription.findOne({
            studentId: proposal.student_id,
            isActive: true,
            expiryDate: { $gt: new Date() }
          }).lean();

          proposal.subscriptionPlan = subscription?.subscriptionPlan || "Basic";
          proposal.isPremium = ["Pro", "Premium"].includes(proposal.subscriptionPlan);
          allProposals.push(proposal);
        }

        // 🔹 SORT PROPOSALS: Pro/Premium at top, then others
        project.proposals.sort((a, b) => {
          // Only Pro/Premium get priority, Basic tier proposals remain in original order
          const aPremium = ["Pro", "Premium"].includes(a.subscriptionPlan);
          const bPremium = ["Pro", "Premium"].includes(b.subscriptionPlan);
          
          if (aPremium && !bPremium) return -1;
          if (!aPremium && bPremium) return 1;
          
          // If both Pro/Premium, sort by plan (Premium > Pro)
          if (aPremium && bPremium) {
            const planOrder = { Premium: 1, Pro: 2 };
            const orderA = planOrder[a.subscriptionPlan] || 3;
            const orderB = planOrder[b.subscriptionPlan] || 3;
            return orderA - orderB;
          }
          
          return 0;
        });
      }
    }

    // Attach tasks
    const projectIds = projects.map((p) => p.project_id);
    const tasks = await Task.find({ project_id: { $in: projectIds } }).lean();

    const tasksByProject = {};
    tasks.forEach((t) => {
      if (!tasksByProject[t.project_id]) tasksByProject[t.project_id] = [];
      tasksByProject[t.project_id].push(t);
    });

    projects.forEach((project) => {
      project.tasks = tasksByProject[project.project_id] || [];
    });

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
      // Get the project to check if it's a team project
      const project = await Project.findOne({ project_id: proposal.project_id });
      
      let updateData = {
        status: "assigned",
        assignee_id: proposal.student_id,
        start_date: null,
        end_date: null
      };

      // For team projects, set assignee_id to the team leader's ID
      if (project && project.project_type === "team") {
        const team = await Team.findOne({ proposal_id: bid_id }).lean();
        if (team) {
          updateData.assignee_id = team.leader_id;
          console.log("👑 Team project accepted. Setting assignee_id to team leader_id:", team.leader_id);
        }
      }

      await Project.findOneAndUpdate(
        { project_id: proposal.project_id },
        updateData
      );

      await Proposal.updateMany(
        { project_id: proposal.project_id, proposal_id: { $ne: bid_id } },
        { proposal_status: "rejected" }
      );

      // Create an initial chat message to establish a conversation between client and student
      try {
        console.log("✅ PROPOSAL ACCEPTED - Creating initial message for project:", proposal.project_id);
        
        // Generate unique message ID
        const generateMessageId = () => {
          return `MSG-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
        };
        
        const initialMessage = new Message({
          message_id: generateMessageId(),
          project_id: proposal.project_id,
          sender_id: req.session.client.client_id,
          receiver_id: proposal.student_id,
          message: "✅ Proposal accepted! You can now communicate regarding the project details and timeline.",
          message_type: "text",
          conversation_type: "project",
          status: "sent",
        });
        await initialMessage.save();
        console.log("💬 Initial message created successfully:", {
          message_id: initialMessage.message_id,
          project_id: initialMessage.project_id,
          sender: req.session.client.client_id,
          receiver: proposal.student_id
        });
      } catch (err) {
        console.error("Failed to create initial chat message:", err.message);
        // Don't fail the proposal acceptance if message creation fails
      }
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

    const clientId = req.session.client.client_id;

    // INDIVIDUAL PROJECTS
    const individualProjects = await Project.aggregate([
      {
        $match: {
          requester_id: clientId,
          project_type: { $ne: "team" },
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

      // 🔹 Lookup ratings by this client for each project
      {
        $lookup: {
          from: "ratings",
          let: { projId: "$project_id" },
          pipeline: [
            {
              $match: {
                $expr: {
                  $and: [
                    { $eq: ["$project_id", "$$projId"] },
                    { $eq: ["$client_id", clientId] },
                  ],
                },
              },
            },
            { $project: { _id: 1 } },
          ],
          as: "rating_docs",
        },
      },
      {
        $addFields: {
          alreadyRated: { $gt: [{ $size: "$rating_docs" }, 0] },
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
          project_type: 1,
          student_name: "$student.name",
          student_id: "$student.student_id",
          team_id: { $literal: null },
          team_members: { $literal: [] },
          assignee_id: 1,
          requester_id: 1,
          createdAt: 1,
          alreadyRated: 1,
        },
      },
    ]);

    // TEAM PROJECTS
    const teamProjects = await Project.aggregate([
      {
        $match: {
          requester_id: clientId,
          project_type: "team",
        },
      },

      // 🔹 Get accepted proposal for this project
      {
        $lookup: {
          from: "proposals",
          let: { projId: "$project_id" },
          pipeline: [
            {
              $match: {
                $expr: {
                  $and: [
                    { $eq: ["$project_id", "$$projId"] },
                    { $eq: ["$proposal_status", "accepted"] },
                  ],
                },
              },
            },
          ],
          as: "proposal_info",
        },
      },

      // 🔹 Unwind proposal_info - keep projects without proposals (they'll have null proposal_info)
      {
        $unwind: {
          path: "$proposal_info",
          preserveNullAndEmptyArrays: true,
        },
      },

      // 🔹 Get team details using proposal_id (if proposal exists)
      {
        $lookup: {
          from: "teams",
          localField: "proposal_info.proposal_id",
          foreignField: "proposal_id",
          as: "team_info",
        },
      },
      {
        $unwind: {
          path: "$team_info",
          preserveNullAndEmptyArrays: true,
        },
      },

      // 🔹 Get team leader details (if team exists)
      {
        $lookup: {
          from: "students",
          localField: "team_info.leader_id",
          foreignField: "student_id",
          as: "team_leader",
        },
      },
      {
        $unwind: {
          path: "$team_leader",
          preserveNullAndEmptyArrays: true,
        },
      },

      // 🔹 Get team members from TeamMember collection (if team exists)
      {
        $lookup: {
          from: "team_members",
          localField: "team_info.team_id",
          foreignField: "team_id",
          as: "team_members_data",
        },
      },

      // 🔹 Unwind team members
      {
        $unwind: {
          path: "$team_members_data",
          preserveNullAndEmptyArrays: true,
        },
      },

      // 🔹 Get student details for each team member
      {
        $lookup: {
          from: "students",
          let: { studentId: "$team_members_data.student_id" },
          pipeline: [
            { $match: { $expr: { $eq: ["$student_id", "$$studentId"] } } },
            { $project: { name: 1, student_id: 1 } }
          ],
          as: "member_student",
        },
      },
      {
        $unwind: {
          path: "$member_student",
          preserveNullAndEmptyArrays: true,
        },
      },

      // 🔹 Group back to project level - rebuild team_members_list with student details
      {
        $group: {
          _id: "$project_id",
          project_data: { $first: "$$ROOT" },
          team_members_data_array: { $push: "$team_members_data" },
          member_students_array: { $push: "$member_student" },
        },
      },

      // 🔹 Enrich team members with student details
      {
        $addFields: {
          team_members_list: {
            $map: {
              input: "$team_members_data_array",
              as: "member",
              in: {
                $let: {
                  vars: {
                    studentInfo: {
                      $arrayElemAt: [
                        {
                          $filter: {
                            input: "$member_students_array",
                            as: "student",
                            cond: { $eq: ["$$student.student_id", "$$member.student_id"] },
                          },
                        },
                        0,
                      ],
                    },
                  },
                  in: {
                    student_id: "$$member.student_id",
                    name: { $ifNull: ["$$studentInfo.name", "Unknown"] },
                  },
                },
              },
            },
          },
        },
      },

      // 🔹 Lookup ratings by this client
      {
        $lookup: {
          from: "ratings",
          let: { projId: "$_id" },
          pipeline: [
            {
              $match: {
                $expr: {
                  $and: [
                    { $eq: ["$project_id", "$$projId"] },
                    { $eq: ["$client_id", clientId] },
                  ],
                },
              },
            },
            { $project: { _id: 1 } },
          ],
          as: "rating_docs",
        },
      },

      {
        $project: {
          _id: 0,
          project_id: "$_id",
          title: "$project_data.title",
          description: "$project_data.description",
          budget: "$project_data.budget",
          bid_amount: "$project_data.budget",
          deadline: "$project_data.deadline",
          status: "$project_data.status",
          project_type: "$project_data.project_type",
          team_id: { $ifNull: ["$project_data.team_info.team_id", null] },
          team_name: { $ifNull: ["$project_data.team_info.team_name", null] },
          student_name: { $arrayElemAt: ["$team_members_list.name", 0] },
          student_id: { $ifNull: ["$project_data.team_leader.student_id", null] },
          // Build team_members with leader + regular members (only if team info exists)
          team_members: {
            $cond: {
              if: { $and: [
                { $ne: ["$project_data.team_leader", null] },
                { $ne: ["$project_data.team_info", null] }
              ]},
              then: {
                $concatArrays: [
                  [
                    {
                      student_id: "$project_data.team_leader.student_id",
                      name: "$project_data.team_leader.name",
                      is_leader: true,
                    },
                  ],
                  {
                    $map: {
                      input: {
                        $filter: {
                          input: "$team_members_list",
                          as: "member",
                          cond: { $ne: ["$$member.student_id", "$project_data.team_info.leader_id"] },
                        },
                      },
                      as: "member",
                      in: {
                        student_id: "$$member.student_id",
                        name: "$$member.name",
                        is_leader: false,
                      },
                    },
                  },
                ],
              },
              else: [],
            }
          },
          team_member_ids: { $ifNull: ["$team_members_list.student_id", []] },
          team_leader_id: { $ifNull: ["$project_data.team_info.leader_id", null] },
          team_leader_name: { $ifNull: ["$project_data.team_leader.name", null] },
          assignee_id: "$project_data.assignee_id",
          requester_id: "$project_data.requester_id",
          createdAt: "$project_data.createdAt",
          alreadyRated: { $gt: [{ $size: "$rating_docs" }, 0] },
        },
      },
      
      // Filter out any null values in team_members array
      {
        $addFields: {
          team_members: {
            $filter: {
              input: "$team_members",
              as: "member",
              cond: { 
                $and: [
                  { $ne: ["$$member", null] },
                  { $ne: ["$$member.student_id", null] },
                  { $ne: ["$$member.name", null] }
                ]
              },
            },
          },
        },
      },
    ]);

    // Combine and sort by createdAt descending
    const allProjects = [...individualProjects, ...teamProjects].sort(
      (a, b) => new Date(b.createdAt) - new Date(a.createdAt)
    );

    res.status(200).json(allProjects);
  } catch (err) {
    console.error("Client My Projects Error:", err);
    res.status(500).json({ error: err.message });
  }
});

/* ✅ IMPORTANT: More specific routes like /cancel/:project_id MUST come before /:project_id */

/* ---------------- GET PROJECT BY ID (for viewing details) ---------------- */
router.get("/:project_id", async (req, res) => {
  try {
    const project = await Project.findOne({ project_id: req.params.project_id }).lean();
    
    if (!project) {
      return res.status(404).json({ message: "Project not found" });
    }

    res.json(project);
  } catch (err) {
    console.error("Get Project Error:", err);
    res.status(500).json({ error: err.message });
  }
});

/* ---------------- CANCEL PROJECT (CLIENT) ---------------- */
router.put("/cancel/:project_id", async (req, res) => {
  try {
    if (!req.session.client)
      return res.status(401).json({ message: "Client not logged in" });

    const { project_id } = req.params;

    // Find project
    const project = await Project.findOne({ project_id });

    if (!project)
      return res.status(404).json({ message: "Project not found" });

    // Allow cancel ONLY if status is open
    if (project.status !== "open") {
      return res.status(400).json({
        message: "Only open projects can be cancelled",
      });
    }

    project.status = "cancelled";
    await project.save();

    res.status(200).json({
      message: "Project cancelled successfully",
      project,
    });

  } catch (err) {
    console.error("Cancel Project Error:", err);
    res.status(500).json({ error: err.message });
  }
});

/* =========================================
   GET TEAM INFO BY TEAM ID
   ========================================= */
router.get("/team/:teamId/info", async (req, res) => {
  try {
    const { teamId } = req.params;

    const team = await Team.findOne({ team_id: teamId }).lean();
    if (!team) {
      return res.status(404).json({ message: "Team not found" });
    }

    res.json(team);
  } catch (err) {
    console.error("Get team info error:", err);
    res.status(500).json({ message: "Failed to fetch team info" });
  }
});

/* =========================================
   GET TEAM MEMBERS BY PROJECT ID
   ========================================= */
router.get("/team/members/:projectId", async (req, res) => {
  try {
    const { projectId } = req.params;

    // Fetch project
    const project = await Project.findOne({ project_id: projectId }).lean();
    if (!project) {
      return res.status(404).json({ message: "Project not found" });
    }

    // If not a team project, return empty
    if (project.project_type !== "team") {
      return res.json([]);
    }

    // Find accepted proposal for this project
    const proposal = await Proposal.findOne({
      project_id: projectId,
      proposal_status: "accepted"
    }).lean();

    if (!proposal) {
      return res.json([]);
    }

    // Find team for this proposal
    const team = await Team.findOne({ proposal_id: proposal.proposal_id }).lean();
    if (!team) {
      return res.json([]);
    }

    // Fetch team members
    const teamMembers = await TeamMember.find({ team_id: team.team_id }).lean();

    // Add leader to members list
    const leaderStudent = await Student.findOne({ student_id: team.leader_id }).lean();
    
    const allMembers = [];
    
    // Add leader
    if (leaderStudent) {
      allMembers.push({
        team_member_id: `LEADER_${team.leader_id}`,
        student_id: leaderStudent.student_id,
        student_name: leaderStudent.name,
        student_email: leaderStudent.email,
        is_leader: true
      });
    }

    // Add other team members
    for (const member of teamMembers) {
      const student = await Student.findOne({ student_id: member.student_id }).lean();
      if (student) {
        allMembers.push({
          team_member_id: member.team_member_id,
          student_id: student.student_id,
          student_name: student.name,
          student_email: student.email,
          is_leader: false
        });
      }
    }

    res.json(allMembers);

  } catch (err) {
    console.error("Get team members by project error:", err);
    res.status(500).json({ message: "Failed to fetch team members" });
  }
});

/* =========================================
   GET TEAM MEMBERS BY TEAM ID
   ========================================= */
router.get("/team/:teamId/members", async (req, res) => {
  try {
    const { teamId } = req.params;

    // Fetch team record
    const team = await Team.findOne({ team_id: teamId }).lean();
    if (!team) {
      return res.status(404).json({ message: "Team not found" });
    }

    // Fetch team members
    const teamMembers = await TeamMember.find({ team_id: teamId }).lean();

    // Add leader to members list
    const leaderStudent = await Student.findOne({ student_id: team.leader_id }).lean();
    
    const allMembers = [];
    
    // Add leader
    if (leaderStudent) {
      allMembers.push({
        team_member_id: `LEADER_${team.leader_id}`,
        student_id: leaderStudent.student_id,
        student_name: leaderStudent.name,
        student_email: leaderStudent.email,
        is_leader: true
      });
    }

    // Add other team members
    for (const member of teamMembers) {
      const student = await Student.findOne({ student_id: member.student_id }).lean();
      if (student) {
        allMembers.push({
          team_member_id: member.team_member_id,
          student_id: student.student_id,
          student_name: student.name,
          student_email: student.email,
          is_leader: false
        });
      }
    }

    res.json(allMembers);

  } catch (err) {
    console.error("Get team members error:", err);
    res.status(500).json({ message: "Failed to fetch team members" });
  }
});

/* =========================================
   REASSIGN PROJECT (After Grace Period)
   ========================================= */
router.put("/reassign/:projectId", async (req, res) => {
  try {
    const { projectId } = req.params;

    if (!req.session.client) {
      return res.status(401).json({ message: "Client not logged in" });
    }

    const client_id = req.session.client.client_id;

    // Verify project exists and client owns it
    const project = await Project.findOne({ project_id: projectId });
    if (!project) {
      return res.status(404).json({ message: "Project not found" });
    }

    if (project.requester_id !== client_id) {
      return res.status(403).json({ message: "Not authorized to reassign this project" });
    }

    // Set project back to "open" to accept new bids
    project.status = "open";
    project.assignee_id = null;
    project.start_date = null;
    await project.save();

    // Delete existing proposals for this project (except if needed for history)
    await Proposal.updateMany(
      { project_id: projectId },
      { proposal_status: "rejected" }
    );

    res.json({
      message: "Project reopened for reassignment",
      project
    });
  } catch (err) {
    console.error("Reassign project error:", err);
    res.status(500).json({ message: "Failed to reassign project" });
  }
});

/* =========================================
   CANCEL PROJECT (After Grace Period)
   ========================================= */
router.put("/:projectId/cancel-after-grace", async (req, res) => {
  try {
    const { projectId } = req.params;

    if (!req.session.client) {
      return res.status(401).json({ message: "Client not logged in" });
    }

    const client_id = req.session.client.client_id;

    // Verify project exists and client owns it
    const project = await Project.findOne({ project_id: projectId });
    if (!project) {
      return res.status(404).json({ message: "Project not found" });
    }

    if (project.requester_id !== client_id) {
      return res.status(403).json({ message: "Not authorized to cancel this project" });
    }

    // Mark project as cancelled
    project.status = "cancelled";
    await project.save();

    res.json({
      message: "Project cancelled successfully",
      project
    });
  } catch (err) {
    console.error("Cancel project after grace error:", err);
    res.status(500).json({ message: "Failed to cancel project" });
  }
});

export default router;

import express from "express";
import Project from "../models/Project.js";
import Proposal from "../models/Proposal.js";
import ProjectSkill from "../models/Project_Skill.js";
import Skill from "../models/Skill.js";
import Client from "../models/Client.js";
import Task from "../models/Task.js";
import TeamTask from "../models/TeamTask.js";
import Student from "../models/Student.js";
import StudentSubscription from "../models/StudentSubscription.js";
import Team from "../models/Team.js";
import TeamMember from "../models/TeamMember.js";

const router = express.Router();

/* -------- ID Generation Helper -------- */
const generateProposalId = async () => {
  try {
    const lastProposal = await Proposal.findOne(
      { proposal_id: { $regex: /^B\d+$/ } },
      { proposal_id: 1 }
    )
      .sort({ proposal_id: -1 })
      .lean()
      .exec();

    if (!lastProposal) return "B101";

    const lastNumber = parseInt(lastProposal.proposal_id.substring(1), 10) || 100;
    return `B${lastNumber + 1}`;
  } catch (err) {
    console.error("Error generating Proposal ID:", err);
    return `B${Date.now().toString().slice(-6)}`;
  }
};

/* =========================================
   STUDENT PROJECT LIST (VIEW PROJECTS)
   ========================================= */
// Both routes point to the same handler for compatibility
const getStudentProjects = async (req, res) => {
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

    // Get client names
    const clientIds = [...new Set(projects.map(p => p.requester_id))];
    const clients = await Client.find({ client_id: { $in: clientIds } }).lean();
    const clientMap = {};
    clients.forEach(c => {
      clientMap[c.client_id] = c.name;
    });

    // Check if current student has bid on any projects
    const studentId = req.session.student?.student_id;
    let studentBids = [];
    if (studentId) {
      studentBids = await Proposal.find({
        student_id: studentId,
        project_id: { $in: projectIds }
      }).select("project_id").lean();
    }

    const bidProjectIds = new Set(studentBids.map(b => b.project_id));

    const result = projects.map(project => {
      const skillNames = projectSkills
        .filter(ps => ps.project_id === project.project_id)
        .map(ps => skillMap[ps.skill_id]) // 🔥 KEY LINE
        .filter(Boolean);

      return {
        ...project,
        skills: skillNames,   // ✅ ONLY SKILL NAMES
        client_name: clientMap[project.requester_id] || "Unknown", // ✅ NEW: Add client name
        hasBid: bidProjectIds.has(project.project_id)  // ✅ NEW: Include bid status
      };
    });

    res.json(result);

  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Server error" });
  }
};

// Root path handler for /api/project/student
router.get("/", getStudentProjects);

// Also support /student path for backwards compatibility
router.get("/student", getStudentProjects);

/* =========================================
   STUDENT MY PROJECTS (ASSIGNED)
   ========================================= */
router.get("/my-projects", async (req, res) => {
  try {
    const studentId = req.session.student?.student_id;
    if (!studentId) {
      return res.status(401).json({ message: "Login required" });
    }

    // 🔹 GET PROJECTS FROM STUDENT'S OWN ACCEPTED PROPOSALS
    const myProposals = await Proposal.find({
      student_id: studentId,
      proposal_status: "accepted"
    }).lean();

    let projectIds = myProposals.map(p => p.project_id);

    // 🔹 GET PROJECTS FROM TEAMS WHERE STUDENT IS A MEMBER
    const teamMemberships = await TeamMember.find({
      student_id: studentId
    }).lean();

    if (teamMemberships.length > 0) {
      const teamIds = teamMemberships.map(tm => tm.team_id);
      
      // Get teams where student is a member
      const teams = await Team.find({
        team_id: { $in: teamIds }
      }).lean();

      // Get accepted proposals for these teams
      const teamProposalIds = teams.map(t => t.proposal_id);
      const teamProposals = await Proposal.find({
        proposal_id: { $in: teamProposalIds },
        proposal_status: "accepted"
      }).lean();

      // Add these project IDs to the list
      const teamProjectIds = teamProposals.map(p => p.project_id);
      projectIds = [...new Set([...projectIds, ...teamProjectIds])]; // Combine and deduplicate
    }

    if (projectIds.length === 0) {
      return res.json([]);
    }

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
   GET ACTIVE TEAM PROJECTS
   ========================================= */
router.get("/team/active", async (req, res) => {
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

    // Fetch only TEAM projects
    const projects = await Project.find({
      project_id: { $in: projectIds },
      project_type: "team"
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
    for (const proj of projects) {
      tasksByProject[proj.project_id] = await Task.find({ project_id: proj.project_id }).lean();
    }

    // Filter for ACTIVE team projects only (has incomplete tasks)
    const activeTeamProjects = projects.filter(proj => {
      const tasks = tasksByProject[proj.project_id] || [];
      if (Array.isArray(tasks) && tasks.length > 0) {
        return tasks.some((t) => t.status !== "completed");
      }
      return proj.status === "assigned" || proj.status === "in_progress";
    });

    const result = activeTeamProjects.map(proj => {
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
    console.error("Active team projects error:", err);
    res.status(500).json({ message: "Failed to load team projects" });
  }
});

/* =======================================
   GET TEAM MEMBERS WITH DETAILS
   ======================================== */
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
   GET TEAM MEMBERS BY PROJECT ID
   ========================================= */
router.get("/team-members/:projectId", async (req, res) => {
  try {
    const { projectId } = req.params;

    // Find team for this project via accepted proposal
    const proposal = await Proposal.findOne({
      project_id: projectId,
      proposal_status: "accepted"
    }).lean();

    if (!proposal) {
      return res.status(404).json({ message: "No accepted proposal for this project" });
    }

    // Find team for this proposal
    const team = await Team.findOne({ proposal_id: proposal.proposal_id }).lean();

    if (!team) {
      return res.status(404).json({ message: "Team not found" });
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
   COMPLETE PROJECT (MARK AS FINISHED)
   ========================================= */
router.put("/complete/:projectId", async (req, res) => {
  try {
    const studentId = req.session.student?.student_id;
    if (!studentId) {
      return res.status(401).json({ message: "Login required" });
    }

    const { projectId } = req.params;
    const { end_date } = req.body;

    // Verify student is assigned to this project
    const project = await Project.findOne({ project_id: projectId }).lean();
    if (!project) {
      return res.status(404).json({ message: "Project not found" });
    }

    // Check if student is authorized (individual student or team leader)
    let isAuthorized = false;

    if (project.project_type === "individual") {
      // For individual project, must be the assignee
      isAuthorized = project.assignee_id === studentId;
    } else if (project.project_type === "team") {
      // For team project, check if student is the team leader
      const proposal = await Proposal.findOne({
        project_id: projectId,
        proposal_status: "accepted"
      }).lean();

      if (proposal) {
        const team = await Team.findOne({ proposal_id: proposal.proposal_id }).lean();
        if (team && team.leader_id === studentId) {
          isAuthorized = true;
        }
      }
    }

    if (!isAuthorized) {
      return res.status(403).json({ message: "Not authorized to complete this project" });
    }

    // ========== FOR TEAM PROJECTS: VALIDATE ALL TASKS ARE COMPLETED ==========
    if (project.project_type === "team") {
      console.log("👥 Team project - validating all tasks are completed");
      
      const teamTasks = await TeamTask.find({ project_id: projectId }).lean();
      console.log(`📋 Found ${teamTasks.length} team tasks for project ${projectId}`);
      
      if (teamTasks.length === 0) {
        return res.status(400).json({ 
          message: "Cannot complete project - no tasks assigned yet",
          remaining_tasks: 0
        });
      }
      
      // Check if all tasks are completed
      const pendingOrInProgressTasks = teamTasks.filter(
        task => task.task_assigned_status !== "completed"
      );

      if (pendingOrInProgressTasks.length > 0) {
        console.log(`⚠️  Cannot complete - ${pendingOrInProgressTasks.length} tasks pending/in-progress:`, 
          pendingOrInProgressTasks.map(t => ({ task_id: t.task_id, status: t.task_assigned_status }))
        );
        
        return res.status(400).json({ 
          message: "Cannot complete project - all team tasks must be completed first",
          total_tasks: teamTasks.length,
          remaining_tasks: pendingOrInProgressTasks.length,
          pending_tasks: pendingOrInProgressTasks.map(t => ({
            task_id: t.task_id,
            task_name: t.task_name,
            status: t.task_assigned_status
          }))
        });
      }

      console.log("✅ All team tasks are completed - allowing project completion");
    }

    // Update project with end_date and status
    // Also ensure start_date is set if it's still null (fallback)
    const updateObj = {
      end_date: end_date || new Date(),
      status: "completed"  // Mark project as completed
    };

    // If start_date is null, set it to current date (project work was done but never formally started)
    if (!project.start_date) {
      updateObj.start_date = new Date();
    }

    const updatedProject = await Project.findOneAndUpdate(
      { project_id: projectId },
      updateObj,
      { new: true }
    );

    console.log("✅ Project completed:", {
      project_id: projectId,
      project_type: project.project_type,
      end_date: updatedProject.end_date,
      start_date: updatedProject.start_date,
      status: updatedProject.status
    });

    res.json({
      message: "Project completed successfully",
      project: updatedProject
    });

  } catch (err) {
    console.error("❌ Complete project error:", err);
    res.status(500).json({ message: "Failed to complete project" });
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

    // Check if student is blocked
    const student = await Student.findOne({ student_id: studentId }).lean();
    if (student?.account_status === "blocked") {
      return res.status(403).json({ message: "You're blocked, you can't bid on projects" });
    }

    const { project_id, cover_letter, bid_amount, team_name, team_members } = req.body;
    
    console.log("📋 BID REQUEST:", { project_id, bid_amount, team_name, team_members_count: team_members?.length });
    
    // Validate all required fields
    if (!project_id || !cover_letter || !bid_amount) {
      return res.status(400).json({ message: "All fields are required" });
    }

    // Validate bid_amount is a positive number
    const bidNum = Number(bid_amount);
    if (isNaN(bidNum) || bidNum <= 0) {
      return res.status(400).json({ message: "Bid amount must be a positive number" });
    }

    // Check if project exists
    console.log("🔍 Finding project with ID:", project_id);
    const project = await Project.findOne({ project_id });
    
    if (!project) {
      console.error("❌ Project not found with ID:", project_id);
      // Try to find any project to debug
      const allProjects = await Project.find({}).select("project_id").limit(5).lean();
      console.error("Sample projects in DB:", allProjects);
      return res.status(404).json({ message: "Project not found" });
    }
    
    console.log("✅ Project found:", { project_id, project_type: project.project_type });

    // 🔹 VALIDATE: Team projects MUST have team_name and team_members
    if (project.project_type === "team") {
      if (!team_name || !team_members || team_members.length === 0) {
        return res.status(400).json({ message: "Team projects require team name and at least one team member" });
      }
    }

    // 🔹 PREVENT: Individual projects cannot have team data
    if (project.project_type === "individual" && (team_name || (team_members && team_members.length > 0))) {
      return res.status(400).json({ message: "Individual projects cannot be bid as team" });
    }

    // Check if already bid
    const alreadyBid = await Proposal.findOne({
      project_id,
      student_id: studentId
    });

    if (alreadyBid) {
      return res.status(400).json({ message: "Already bid on this project" });
    }

    // ✅ CHECK FREE PROJECT LIMIT: Count completed projects
    const completedProjects = await Proposal.countDocuments({
      student_id: studentId,
      proposal_status: "accepted"
    });

    // Fetch active subscription from StudentSubscription model
    const activeSubscription = await StudentSubscription.findOne({
      studentId,
      isActive: true,
      expiryDate: { $gt: new Date() } // Not expired
    }).lean();

    const hasPaidSubscription = !!activeSubscription;

    // Block if user has 3+ completed projects and has NOT paid for subscription
    if (completedProjects >= 3 && !hasPaidSubscription) {
      return res.status(403).json({ 
        message: "You have completed 3 free projects. Please upgrade to Basic (₹1000), Pro (₹2000) or Premium (₹3000) to continue bidding.",
        freeProjectsCompleted: completedProjects
      });
    }

    // Generate proposal ID
    const proposalId = await generateProposalId();

    // Create proposal with team data
    const proposalData = {
      proposal_id: proposalId,
      project_id,
      student_id: studentId,
      cover_letter,
      bid_amount: bidNum,
      proposal_status: "pending"
    };

    // If team bidding, add team data and create Team/TeamMember records
    if (team_name && team_members && team_members.length > 0) {
      console.log("👥 TEAM BID detected");
      console.log("   Team Name:", team_name);
      console.log("   Team Members:", team_members);
      
      // Validate team members
      if (team_members.length > 2) {
        return res.status(400).json({ message: "Maximum 2 additional members allowed" });
      }

      // Validate all team member emails exist in Student collection
      const memberStudentIds = [];
      for (const member of team_members) {
        console.log("   Checking member:", member.email);
        const memberStudent = await Student.findOne({ email: member.email }).lean();
        if (!memberStudent) {
          console.error("   ❌ Student not found:", member.email);
          return res.status(400).json({ message: `Student with email ${member.email} not found` });
        }
        console.log("   ✅ Student found:", memberStudent.student_id);
        memberStudentIds.push(memberStudent.student_id);
      }

      // Create proposal first (without team data - team data goes in Team schema)
      const proposal = await Proposal.create(proposalData);
      console.log("✅ Proposal created:", proposal.proposal_id);

      // Generate team_id explicitly before creating Team
      const generateTeamId = async () => {
        const lastTeam = await Team.findOne({ team_id: { $regex: /^TA\d+$/ } })
          .sort({ createdAt: -1 })
          .lean();
        const lastNumber = lastTeam
          ? parseInt(lastTeam.team_id.substring(2), 10) || 100
          : 100;
        return `TA${lastNumber + 1}`;
      };

      const newTeamId = await generateTeamId();
      console.log("📝 Generated Team ID:", newTeamId);

      // Create Team record (leader is the one who submitted the bid)
      try {
        console.log("📝 Creating Team with data:", {
          team_id: newTeamId,
          team_name,
          leader_id: studentId,
          proposal_id: proposalId,
          no_of_members: team_members.length + 1,
        });

        const team = await Team.create({
          team_id: newTeamId,
          team_name,
          leader_id: studentId,
          proposal_id: proposalId,
          no_of_members: team_members.length + 1, // +1 for leader
        });

        console.log("✅ Team created:", team.team_id);

        // Create TeamMember records (excluding leader)
        for (let i = 0; i < team_members.length; i++) {
          // Generate team_member_id explicitly
          const generateTeamMemberId = async () => {
            const lastTeamMember = await TeamMember.findOne({ team_member_id: { $regex: /^TM\d+$/ } })
              .sort({ createdAt: -1 })
              .lean();
            const lastNumber = lastTeamMember
              ? parseInt(lastTeamMember.team_member_id.substring(2), 10) || 100
              : 100;
            return `TM${lastNumber + 1}`;
          };

          const newTeamMemberId = await generateTeamMemberId();
          
          console.log(`📝 Creating TeamMember ${i + 1}:`, {
            team_member_id: newTeamMemberId,
            team_id: team.team_id,
            student_id: memberStudentIds[i],
          });
          
          await TeamMember.create({
            team_member_id: newTeamMemberId,
            team_id: team.team_id,
            student_id: memberStudentIds[i],
          });
          
          console.log(`✅ TeamMember ${i + 1} created`);
        }

        return res.status(201).json({ 
          message: "Team bid sent successfully", 
          proposal_id: proposal.proposal_id,
          team_id: team.team_id 
        });
      } catch (teamErr) {
        console.error("❌ Team creation error:", teamErr.message);
        console.error("Stack:", teamErr.stack);
        throw teamErr;
      }
    } else {
      console.log("👤 INDIVIDUAL BID");
      console.log("   team_name:", team_name);
      console.log("   team_members:", team_members);
      
      // Individual bid
      const proposal = await Proposal.create(proposalData);
      console.log("✅ Proposal created:", proposal.proposal_id);
      return res.status(201).json({ message: "Bid sent successfully", proposal_id: proposal.proposal_id });
    }

  } catch (err) {
    console.error("Bid error:", err);
    res.status(500).json({ message: "Failed to send bid", error: err.message });
  }
});

/* =========================================
   GET COMPLETED PROJECTS FOR STUDENT
   ========================================= */
router.get("/completed", async (req, res) => {
  try {
    const studentId = req.session.student?.student_id;
    if (!studentId) {
      return res.status(401).json({ message: "Login required" });
    }

    // Find all accepted proposals for the student
    const proposals = await Proposal.find({
      student_id: studentId,
      proposal_status: "accepted"
    }).lean();

    const projectIds = proposals.map(p => p.project_id);

    // Find projects that are completed, in_progress, or assigned
    const projects = await Project.find({
      project_id: { $in: projectIds },
      status: { $in: ["completed", "in_progress", "assigned"] }
    }).lean();

    const projectsWithBidAmount = projects.map(proj => {
      const proposal = proposals.find(p => p.project_id === proj.project_id);
      return {
        ...proj,
        bid_amt: proposal?.bid_amount || 0,
        proposal_id: proposal?.proposal_id
      };
    });

    console.log("Completed projects query - Student ID:", studentId);
    console.log("Proposals found:", proposals.length);
    console.log("Projects found:", projects.length);
    console.log("Projects data:", projectsWithBidAmount);

    res.json(projectsWithBidAmount);

  } catch (err) {
    console.error("Get completed projects error:", err);
    res.status(500).json({ message: "Failed to fetch completed projects" });
  }
});

/* =======================================
   GET COMPLETED PROJECTS FOR PUBLIC VIEW (for clients to see in proposal modal)
   ======================================== */
router.get("/:studentId/completed", async (req, res) => {
  try {
    const { studentId } = req.params;
    
    // Find all accepted proposals for the student
    const proposals = await Proposal.find({
      student_id: studentId,
      proposal_status: "accepted"
    }).lean();

    const projectIds = proposals.map(p => p.project_id);

    // Find projects that are completed, in_progress, or assigned
    const projects = await Project.find({
      project_id: { $in: projectIds },
      status: { $in: ["completed", "in_progress", "assigned"] }
    }).lean();

    const projectsWithBidAmount = projects.map(proj => {
      const proposal = proposals.find(p => p.project_id === proj.project_id);
      return {
        ...proj,
        bid_amt: proposal?.bid_amount || 0,
        proposal_id: proposal?.proposal_id
      };
    });

    res.json(projectsWithBidAmount || []);
  } catch (err) {
    console.error("Failed to fetch completed projects:", err);
    res.status(500).json({ message: "Failed to fetch completed projects" });
  }
});

/* =========================================
   GET TEAM ID FOR PROJECT (Student Access)
   ========================================= */
router.get("/team-info/:projectId", async (req, res) => {
  try {
    const studentId = req.session.student?.student_id;
    if (!studentId) {
      return res.status(401).json({ message: "Login required" });
    }

    const { projectId } = req.params;

    // Check if student has their own accepted proposal for this project OR
    // if they are a team member in a team for this project
    
    // CASE 1: Student is the bidder (has accepted proposal)
    let proposal = await Proposal.findOne({
      student_id: studentId,
      project_id: projectId,
      proposal_status: "accepted"
    }).lean();

    if (proposal) {
      // Student is the bidder, find team for this proposal
      const team = await Team.findOne({
        proposal_id: proposal.proposal_id
      }).lean();

      if (team) {
        return res.json({
          team_id: team.team_id,
          team_name: team.team_name,
          leader_id: team.leader_id
        });
      } else {
        return res.json({ team_id: null, team_name: null });
      }
    }

    // CASE 2: Student is a team member (check if they're part of a team for this project)
    const teamMemberships = await TeamMember.find({
      student_id: studentId
    }).lean();

    if (teamMemberships.length > 0) {
      const teamIds = teamMemberships.map(tm => tm.team_id);
      
      // Find teams where student is a member
      const teams = await Team.find({
        team_id: { $in: teamIds }
      }).lean();

      if (teams.length > 0) {
        const teamProposalIds = teams.map(t => t.proposal_id);
        
        // Check if any of these teams have an accepted proposal for this project
        const teamProposal = await Proposal.findOne({
          proposal_id: { $in: teamProposalIds },
          project_id: projectId,
          proposal_status: "accepted"
        }).lean();

        if (teamProposal) {
          const team = teams.find(t => t.proposal_id === teamProposal.proposal_id);
          return res.json({
            team_id: team.team_id,
            team_name: team.team_name,
            leader_id: team.leader_id
          });
        }
      }
    }

    // Student has no access to this project's team info
    return res.status(404).json({ message: "Proposal not found" });

  } catch (err) {
    console.error("Failed to fetch team info:", err);
    res.status(500).json({ message: "Failed to fetch team info" });
  }
});

export default router;

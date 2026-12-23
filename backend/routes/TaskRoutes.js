import express from "express";
import Task from "../models/Task.js";
import Project from "../models/Project.js";
import TeamTask from "../models/TeamTask.js";
import Team from "../models/Team.js";
import TeamMember from "../models/TeamMember.js";
import Proposal from "../models/Proposal.js";

const router = express.Router();

/* -------- ID Generation Helper for Task -------- */
const generateTaskId = async () => {
  try {
    const lastTask = await Task.findOne(
      { task_id: { $regex: /^T\d+$/ } },
      { task_id: 1 }
    )
      .sort({ task_id: -1 })
      .lean()
      .exec();

    if (!lastTask) return "T101";

    const lastNumber = parseInt(lastTask.task_id.substring(1), 10) || 100;
    return `T${lastNumber + 1}`;
  } catch (err) {
    console.error("Error generating Task ID:", err);
    return `T${Date.now().toString().slice(-6)}`;
  }
};

/* -------- ID Generation Helper for TeamTask -------- */
const generateTeamTaskId = async () => {
  try {
    const lastTeamTask = await TeamTask.findOne(
      { task_id: { $regex: /^TT\d+$/ } },
      { task_id: 1 }
    )
      .sort({ task_id: -1 })
      .lean()
      .exec();

    if (!lastTeamTask) return "TT101";

    const lastNumber = parseInt(lastTeamTask.task_id.substring(2), 10) || 100;
    return `TT${lastNumber + 1}`;
  } catch (err) {
    console.error("Error generating TeamTask ID:", err);
    return `TT${Date.now().toString().slice(-6)}`;
  }
};

/* -------------------------------------------------
   ✅ ADD TASK (HANDLES BOTH INDIVIDUAL & TEAM)
-------------------------------------------------- */
router.post("/add", async (req, res) => {
  try {
    if (!req.session.student) {
      return res.status(401).json({ message: "Student not logged in" });
    }

    const { project_id, task_name, assigned_to } = req.body;
    const studentId = req.session.student.student_id;

    console.log("📝 ADD TASK REQUEST:", {
      project_id,
      task_name,
      assigned_to,
      studentId,
      request_body: req.body
    });

    if (!project_id || !task_name.trim()) {
      return res.status(400).json({ message: "All fields required" });
    }

    const project = await Project.findOne({ project_id });

    if (!project) {
      return res.status(404).json({ message: "Project not found" });
    }

    console.log("📋 Project found:", { project_id, type: project.project_type });

    // ============ INDIVIDUAL PROJECT ============
    if (project.project_type === "individual") {
      console.log("👤 Individual project - checking permissions");
      
      // ✅ Only assigned student can add tasks
      if (project.assignee_id !== studentId) {
        console.error("❌ Student not assigned to project");
        return res.status(403).json({ message: "Not authorized" });
      }

      // ✅ Max 5 tasks per project
      const taskCount = await Task.countDocuments({ project_id });
      if (taskCount >= 5) {
        return res
          .status(400)
          .json({ message: "Maximum 5 tasks allowed per project" });
      }

      // ✅ Generate task ID
      const taskId = await generateTaskId();
      console.log("✅ Generated task ID:", taskId);

      const task = new Task({
        task_id: taskId,
        project_id,
        student_id: studentId,
        task_name,
        status: "pending",
      });

      await task.save();
      console.log("✅ Individual task saved:", task._id);

      return res.status(201).json({
        message: "Task added successfully",
        task,
      });
    }

    // ============ TEAM PROJECT ============
    if (project.project_type === "team") {
      console.log("👥 Team project - checking team and permissions");
      
      // Find the team for this project
      const proposal = await Proposal.findOne({
        project_id,
        proposal_status: "accepted"
      }).lean();

      if (!proposal) {
        console.error("❌ No accepted proposal found");
        return res.status(404).json({ message: "No accepted proposal for this project" });
      }

      const team = await Team.findOne({
        proposal_id: proposal.proposal_id
      }).lean();

      if (!team) {
        console.error("❌ Team not found");
        return res.status(404).json({ message: "Team not found" });
      }

      console.log("👑 Team found:", { team_id: team.team_id, leader_id: team.leader_id });

      // ✅ Only team leader can add tasks
      if (team.leader_id !== studentId) {
        console.error("❌ Not team leader. Leader:", team.leader_id, "Current:", studentId);
        return res.status(403).json({ message: "Only team leader can assign tasks" });
      }

      console.log("✅ User is team leader");

      // ✅ For team projects, assigned_to is required
      if (!assigned_to) {
        console.error("❌ assigned_to is required but not provided");
        return res.status(400).json({ message: "Team member assignment required" });
      }

      console.log("✅ Assigned_to provided:", assigned_to);

      // ✅ Get the team_member_id for the assigned student
      let assignedTeamMemberId = null;
      
      const teamMember = await TeamMember.findOne({
        team_id: team.team_id,
        student_id: assigned_to
      }).lean();

      if (teamMember) {
        // Regular team member
        assignedTeamMemberId = teamMember.team_member_id;
        console.log("✅ Regular team member validated, team_member_id:", assignedTeamMemberId);
      } else if (assigned_to === team.leader_id) {
        // Leader being assigned a task  
        assignedTeamMemberId = `LEADER_${assigned_to}`;
        console.log("✅ Leader validated as team member, team_member_id:", assignedTeamMemberId);
      } else {
        console.error("❌ Invalid team member:", assigned_to);
        return res.status(400).json({ message: "Invalid team member" });
      }

      // ✅ Max 10 tasks per team project
      const taskCount = await TeamTask.countDocuments({ project_id });
      if (taskCount >= 10) {
        return res
          .status(400)
          .json({ message: "Maximum 10 tasks allowed per team project" });
      }

      // ✅ Generate team task ID
      const taskId = await generateTeamTaskId();
      console.log("✅ Generated team task ID:", taskId);

      const teamTask = new TeamTask({
        task_id: taskId,
        project_id,
        team_id: team.team_id,
        task_name,
        team_member_id: assignedTeamMemberId, // Use the proper team_member_id
        assigned_by: studentId,
        task_assigned_status: "pending",
      });

      await teamTask.save();
      console.log("✅ Team task saved to TeamTask collection:", teamTask._id);

      return res.status(201).json({
        message: "Task assigned successfully",
        task: teamTask,
      });
    }

  } catch (err) {
    console.error("❌ Add Task Error:", err.message);
    console.error("Stack:", err.stack);
    res.status(500).json({ error: err.message });
  }
});

/* -------------------------------------------------
   ✅ UPDATE TASK STATUS (HANDLES BOTH INDIVIDUAL & TEAM)
-------------------------------------------------- */
router.put("/update-status", async (req, res) => {
  try {
    if (!req.session.student) {
      return res.status(401).json({ message: "Student not logged in" });
    }

    const { task_id, status } = req.body;
    const studentId = req.session.student.student_id;

    console.log("📝 UPDATE-STATUS REQUEST:", { 
      task_id, 
      status, 
      studentId,
      sessionStudent: req.session.student
    });

    if (!["pending", "in_progress", "completed"].includes(status)) {
      return res.status(400).json({ message: "Invalid status" });
    }

    // Try to find as individual task first
    let task = await Task.findOne({ task_id });
    
    if (task) {
      // ✅ Individual task: only the assigned student can update
      if (task.student_id !== studentId) {
        return res.status(403).json({ message: "Unauthorized" });
      }

      // ✅ Update task status
      task.status = status;
      await task.save();

      console.log("✅ Individual task status updated to:", status);

      const project = await Project.findOne({
        project_id: task.project_id,
      });

      if (!project) {
        console.warn("⚠️  Project not found for project_id:", task.project_id);
        return res.status(200).json({
          message: "Task status updated successfully",
          task,
        });
      }

      /* ---------- FIRST TASK STARTS ---------- */
      if (status === "in_progress") {
        console.log("🔄 Updating project start_date for task in_progress");
        
        const updateData = {
          status: "in_progress"
        };

        if (!project.start_date) {
          updateData.start_date = new Date();
          console.log("📅 Setting start_date to:", updateData.start_date);
        }

        const updatedProject = await Project.findOneAndUpdate(
          { project_id: task.project_id },
          updateData,
          { new: true }
        );

        console.log("✅ Project updated:", {
          project_id: updatedProject.project_id,
          status: updatedProject.status,
          start_date: updatedProject.start_date
        });
      }

      /* ---------- TASK COMPLETED ---------- */
      if (status === "completed") {
        console.log("🏁 Individual task completed. Project status remains in_progress until student submits.");
      }

      /* ---------- ROLLBACK TO PENDING ---------- */
      if (status === "pending") {
        console.log("↩️  Checking if project needs rollback...");
        if (project.end_date) {
          console.log("⏮️  Resetting end_date due to task rollback to pending");
          await Project.findOneAndUpdate(
            { project_id: task.project_id },
            {
              end_date: null,
              status: "in_progress"
            },
            { new: true }
          );
        }
      }

      return res.status(200).json({
        message: "Task and project status updated successfully",
        task,
      });
    }

    // Try to find as team task
    let teamTask = await TeamTask.findOne({ task_id });
    
    if (teamTask) {
      console.log("📋 TEAM TASK FOUND:", {
        task_id: teamTask.task_id,
        team_id: teamTask.team_id,
        team_member_id: teamTask.team_member_id,
        task_assigned_status: teamTask.task_assigned_status
      });
      
      // ✅ Team task: only the assigned member OR the team leader can update
      const team = await Team.findOne({ team_id: teamTask.team_id }).lean();
      
      if (!team) {
        console.error("❌ Team not found for team_id:", teamTask.team_id);
        return res.status(404).json({ message: "Team not found" });
      }
      
      console.log("👥 TEAM FOUND:", {
        team_id: team.team_id,
        leader_id: team.leader_id,
        current_student_id: studentId
      });
      
      // Check if current student is the leader (simple direct check)
      const isLeader = String(team.leader_id) === String(studentId);
      console.log("👑 Is current user the leader?", isLeader, "- Comparing", String(team.leader_id), "===", String(studentId));
      console.log("👑 Leader ID type:", typeof team.leader_id, "| Student ID type:", typeof studentId);
      console.log("👑 Raw comparison:", "leader_id:", team.leader_id, "studentId:", studentId);
      
      // Get the team member record for the current student
      const currentMember = await TeamMember.findOne({
        team_id: teamTask.team_id,
        student_id: studentId
      }).lean();
      
      let currentMemberInfo = null;
      if (currentMember) {
        currentMemberInfo = {
          team_member_id: currentMember.team_member_id,
          is_leader: currentMember.is_leader
        };
      }
      
      // ✅ Permission logic:
      // 1. If assigned member matches current member's team_member_id → can update
      // 2. If current student is team leader → can update
      const isAssignedMember = currentMember && currentMember.team_member_id === teamTask.team_member_id;
      const canUpdate = isAssignedMember || isLeader;

      console.log("🔍 TEAM TASK PERMISSION CHECK:", {
        task_id: teamTask.task_id,
        task_assigned_to: teamTask.team_member_id,
        student_id: studentId,
        leader_id: team.leader_id,
        current_member_info: currentMemberInfo,
        is_leader: isLeader,
        is_assigned_member: isAssignedMember,
        can_update: canUpdate,
        decision: isLeader ? "LEADER CAN UPDATE" : isAssignedMember ? "ASSIGNED MEMBER CAN UPDATE" : "PERMISSION DENIED"
      });

      // ✅ Assigned member OR team leader can update
      if (!canUpdate) {
        console.error("❌ PERMISSION DENIED: Student", studentId, "cannot update task. Leader:", isLeader, "AssignedMember:", isAssignedMember);
        return res.status(403).json({ message: "Only the assigned team member or team leader can update this task" });
      }

      console.log("✅ PERMITTED: Updating task status to", status);

      // Update the status - permission check already passed above
      teamTask.task_assigned_status = status;
      await teamTask.save();

      console.log("✅ Team task status updated to:", status);

      /* ---------- FIRST TASK STARTS ---------- */
      if (status === "in_progress") {
        console.log("🔄 Updating project start_date for team task in_progress");
        
        // Get the current project to check start_date
        const currentProject = await Project.findOne({
          project_id: teamTask.project_id,
        });

        if (!currentProject) {
          console.warn("⚠️  Project not found for project_id:", teamTask.project_id);
          return res.status(200).json({
            message: "Team task status updated successfully",
            task: teamTask,
          });
        }

        // Only set start_date if not already set (first task in progress)
        const updateData = {
          status: "in_progress"
        };

        if (!currentProject.start_date) {
          updateData.start_date = new Date();
          console.log("📅 Setting start_date to:", updateData.start_date);
        }

        const updatedProject = await Project.findOneAndUpdate(
          { project_id: teamTask.project_id },
          updateData,
          { new: true }
        );

        console.log("✅ Project updated:", {
          project_id: updatedProject.project_id,
          status: updatedProject.status,
          start_date: updatedProject.start_date
        });
      }

      /* ---------- TASK COMPLETED ---------- */
      if (status === "completed") {
        console.log("🏁 Team task completed. Project status remains in_progress until leader submits.");
      }

      /* ---------- ROLLBACK TO PENDING ---------- */
      if (status === "pending") {
        console.log("↩️  Checking if project needs rollback...");
        const currentProject = await Project.findOne({
          project_id: teamTask.project_id,
        });

        if (currentProject && currentProject.end_date) {
          console.log("⏮️  Resetting end_date due to task rollback to pending");
          await Project.findOneAndUpdate(
            { project_id: teamTask.project_id },
            {
              end_date: null,
              status: "in_progress"
            },
            { new: true }
          );
        }
      }

      return res.status(200).json({
        message: "Team task status updated successfully",
        task: teamTask,
      });
    }

    return res.status(404).json({ message: "Task not found" });

  } catch (err) {
    console.error("Update Task Error:", err);
    res.status(500).json({ error: err.message });
  }
});

/* -------------------------------------------------
   ✅ SUBMIT PROJECT (UPDATE END_DATE WHEN ALL TASKS COMPLETED)
-------------------------------------------------- */
router.post("/submit/:project_id", async (req, res) => {
  try {
    if (!req.session.student) {
      return res.status(401).json({ message: "Student not logged in" });
    }

    const { project_id } = req.params;
    const studentId = req.session.student.student_id;

    console.log("📤 SUBMIT PROJECT REQUEST:", {
      project_id,
      studentId
    });

    const project = await Project.findOne({ project_id });

    if (!project) {
      return res.status(404).json({ message: "Project not found" });
    }

    console.log("📋 Project found:", { project_id, type: project.project_type, status: project.status });

    // ============ INDIVIDUAL PROJECT ============
    if (project.project_type === "individual") {
      console.log("👤 Individual project submission");

      // ✅ Only the assigned student can submit
      if (project.assignee_id !== studentId) {
        return res.status(403).json({ message: "Only the assigned student can submit this project" });
      }

      // ✅ Check if all tasks are completed
      const incompleteTasks = await Task.findOne({
        project_id,
        status: { $ne: "completed" }
      }).lean();

      if (incompleteTasks) {
        return res.status(400).json({
          message: "All tasks must be completed before submitting the project",
          pending_task: {
            task_id: incompleteTasks.task_id,
            task_name: incompleteTasks.task_name,
            status: incompleteTasks.status
          }
        });
      }

      console.log("✅ All tasks completed. Updating project end_date.");

      // ✅ Prepare update data - only update end_date and status
      const updateData = {
        end_date: new Date(),
        status: "completed"
      };

      // ✅ Fallback: if start_date not set, set it now (should have been set when first task went in_progress)
      if (!project.start_date) {
        console.warn("⚠️  start_date not set. Setting it now as fallback.");
        updateData.start_date = new Date();
      }

      // ✅ Update project end_date and status to completed
      const updatedProject = await Project.findOneAndUpdate(
        { project_id },
        updateData,
        { new: true }
      );

      console.log("✅ Individual project submitted:", {
        project_id: updatedProject.project_id,
        status: updatedProject.status,
        start_date: updatedProject.start_date,
        end_date: updatedProject.end_date
      });

      return res.status(200).json({
        message: "Project submitted successfully",
        project: updatedProject
      });
    }

    // ============ TEAM PROJECT ============
    if (project.project_type === "team") {
      console.log("👥 Team project submission");

      // ✅ Get the team for this project
      const proposal = await Proposal.findOne({
        project_id,
        proposal_status: "accepted"
      }).lean();

      if (!proposal) {
        return res.status(404).json({ message: "No accepted proposal found for this project" });
      }

      const team = await Team.findOne({
        proposal_id: proposal.proposal_id
      }).lean();

      if (!team) {
        return res.status(404).json({ message: "Team not found" });
      }

      console.log("👑 Team found:", { team_id: team.team_id, leader_id: team.leader_id });

      // ✅ Only the team leader can submit
      if (team.leader_id !== studentId) {
        return res.status(403).json({
          message: "Only the team leader can submit this project",
          leader_id: team.leader_id,
          current_student: studentId
        });
      }

      // ✅ Check if all team tasks are completed
      const incompleteTasks = await TeamTask.findOne({
        project_id,
        task_assigned_status: { $ne: "completed" }
      }).lean();

      if (incompleteTasks) {
        return res.status(400).json({
          message: "All team tasks must be completed before submitting the project",
          pending_task: {
            task_id: incompleteTasks.task_id,
            task_name: incompleteTasks.task_name,
            status: incompleteTasks.task_assigned_status,
            assigned_to: incompleteTasks.team_member_id
          }
        });
      }

      console.log("✅ All team tasks completed. Updating project end_date.");

      // ✅ Prepare update data - only update end_date and status
      const updateData = {
        end_date: new Date(),
        status: "completed"
      };

      // ✅ Fallback: if start_date not set, set it now (should have been set when first task went in_progress)
      if (!project.start_date) {
        console.warn("⚠️  start_date not set. Setting it now as fallback.");
        updateData.start_date = new Date();
      }

      // ✅ Update project end_date and status to completed
      const updatedProject = await Project.findOneAndUpdate(
        { project_id },
        updateData,
        { new: true }
      );

      console.log("✅ Team project submitted:", {
        project_id: updatedProject.project_id,
        status: updatedProject.status,
        start_date: updatedProject.start_date,
        end_date: updatedProject.end_date
      });

      return res.status(200).json({
        message: "Team project submitted successfully",
        project: updatedProject
      });
    }

  } catch (err) {
    console.error("Submit Project Error:", err);
    res.status(500).json({ error: err.message });
  }
});

/* -------------------------------------------------
   ✅ GET TASKS BY PROJECT (HANDLES BOTH INDIVIDUAL & TEAM)
-------------------------------------------------- */
router.get("/:project_id", async (req, res) => {
  try {
    const project = await Project.findOne({ project_id: req.params.project_id }).lean();
    
    if (!project) {
      return res.status(404).json({ message: "Project not found" });
    }

    let tasks = [];

    // Individual project
    if (project.project_type === "individual") {
      tasks = await Task.find({
        project_id: req.params.project_id,
      }).sort({ createdAt: 1 });
    }

    // Team project
    if (project.project_type === "team") {
      tasks = await TeamTask.find({
        project_id: req.params.project_id,
      }).sort({ createdAt: 1 });
    }

    res.status(200).json(tasks);
  } catch (err) {
    console.error("Get Tasks Error:", err);
    res.status(500).json({ error: err.message });
  }
});

export default router;

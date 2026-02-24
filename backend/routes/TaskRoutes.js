import express from "express";
import Task from "../models/Task.js";
import Project from "../models/Project.js";

const router = express.Router();

/* -------------------------------------------------
   ✅ ADD TASK (MAX 5 TASKS PER PROJECT)
-------------------------------------------------- */
router.post("/add", async (req, res) => {
  try {
    if (!req.session.student) {
      return res.status(401).json({ message: "Student not logged in" });
    }

    const { project_id, task_name } = req.body;

    if (!project_id || !task_name.trim()) {
      return res.status(400).json({ message: "All fields required" });
    }

    const project = await Project.findOne({ project_id });

    if (!project) {
      return res.status(404).json({ message: "Project not found" });
    }

    // ✅ Only assigned student can add tasks
    if (project.assignee_id !== req.session.student.student_id) {
      return res.status(403).json({ message: "Not authorized" });
    }

    // ✅ Max 5 tasks per project
    const taskCount = await Task.countDocuments({ project_id });
    if (taskCount >= 5) {
      return res
        .status(400)
        .json({ message: "Maximum 5 tasks allowed per project" });
    }

    const task = new Task({
      project_id,
      student_id: req.session.student.student_id,
      task_name,
      status: "pending",
    });

    await task.save();

    res.status(201).json({
      message: "Task added successfully",
      task,
    });
  } catch (err) {
    console.error("Add Task Error:", err);
    res.status(500).json({ error: err.message });
  }
});

/* -------------------------------------------------
   ✅ UPDATE TASK STATUS
-------------------------------------------------- */
router.put("/update-status", async (req, res) => {
  try {
    if (!req.session.student) {
      return res.status(401).json({ message: "Student not logged in" });
    }

    const { task_id, status } = req.body;

    if (!["pending", "in_progress", "completed"].includes(status)) {
      return res.status(400).json({ message: "Invalid status" });
    }

    const task = await Task.findOne({ task_id });
    if (!task) {
      return res.status(404).json({ message: "Task not found" });
    }

    if (task.student_id !== req.session.student.student_id) {
      return res.status(403).json({ message: "Unauthorized" });
    }

    // ✅ Update task status
    task.status = status;
    await task.save();

    const project = await Project.findOne({
      project_id: task.project_id,
    });

    /* ---------- FIRST TASK STARTS ---------- */
    if (status === "in_progress") {
      if (!project.start_date) {
        project.start_date = new Date();
      }
      project.end_date = null;

      if (project.status !== "in_progress") {
        project.status = "in_progress";
      }

      await project.save();
    }

    /* ---------- LAST TASK COMPLETED ---------- */
    if (status === "completed") {
      const allTasks = await Task.find({
        project_id: task.project_id,
      });

      const allCompleted = allTasks.every(
        (t) => t.status === "completed"
      );

      if (allCompleted) {
        project.end_date = new Date();
        project.status = "completed";
        await project.save();
      }
    }

    /* ---------- ROLLBACK TO PENDING ---------- */
    if (status === "pending") {
      project.end_date = null;
      if (project.status === "completed") {
        project.status = "in_progress";
      }
      await project.save();
    }

    res.status(200).json({
      message: "Task and project status updated successfully",
      task,
    });
  } catch (err) {
    console.error("Update Task Error:", err);
    res.status(500).json({ error: err.message });
  }
});

/* -------------------------------------------------
   ✅ GET TASKS BY PROJECT
-------------------------------------------------- */
router.get("/:project_id", async (req, res) => {
  try {
    const tasks = await Task.find({
      project_id: req.params.project_id,
    }).sort({ createdAt: 1 });

    res.status(200).json(tasks);
  } catch (err) {
    console.error("Get Tasks Error:", err);
    res.status(500).json({ error: err.message });
  }
});

export default router;

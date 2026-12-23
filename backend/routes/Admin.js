import express from "express";
import Student from "../models/Student.js";
import Project from "../models/Project.js";
import Client from "../models/Client.js";
import StudentSubscription from "../models/StudentSubscription.js";
import ClientSubscription from "../models/ClientSubscription.js";

const router = express.Router();

/**
 * @route   GET /api/admin/students
 * @desc    Get all students with their latest education details
 * @access  Private (Admin)
 */
router.get("/students", async (req, res) => {
  try {
    // Use aggregation to join students with their education and subscription details
    const students = await Student.aggregate([
      {
        $lookup: {
          from: "educations", // The collection name for the Education model
          localField: "student_id",
          foreignField: "student_id",
          as: "education_details",
        },
      },
      {
        // Get the most recent education entry
        $addFields: {
          latest_education: { $arrayElemAt: ["$education_details", -1] },
        },
      },
      {
        $lookup: {
          from: "studentsubscriptions", // Join with subscription details
          localField: "student_id",
          foreignField: "studentId",
          as: "subscription_details",
        },
      },
      {
        $addFields: {
          active_subscription: {
            $arrayElemAt: [
              {
                $filter: {
                  input: "$subscription_details",
                  as: "sub",
                  cond: {
                    $and: [
                      { $eq: ["$$sub.isActive", true] },
                      { $gt: ["$$sub.expiryDate", new Date()] },
                    ],
                  },
                },
              },
              0,
            ],
          },
        },
      },
      {
        // Shape the final output
        $project: {
          _id: 0,
          student_id: 1,
          name: 1,
          email: 1,
          account_status: 1,
          college_name: { $ifNull: ["$latest_education.college_name", "N/A"] },
          degree: { $ifNull: ["$latest_education.degree", "N/A"] },
          graduation_year: { $ifNull: ["$latest_education.end_year", "N/A"] },
          subscription_plan: { $ifNull: ["$active_subscription.subscriptionPlan", "None"] },
        },
      },
      { $sort: { name: 1 } }, // Sort students alphabetically by name
    ]);

    res.json(students);
  } catch (err) {
    console.error("Admin fetch students error:", err);
    res.status(500).json({ message: "Failed to fetch students" });
  }
});

/**
 * @route   PUT /api/admin/students/status/:student_id
 * @desc    Update a student's account status (block/unblock)
 * @access  Private (Admin)
 */
router.put("/students/status/:student_id", async (req, res) => {
  try {
    const { student_id } = req.params;
    const { account_status } = req.body;

    if (!["active", "blocked"].includes(account_status)) {
      return res.status(400).json({ message: "Invalid account status" });
    }

    await Student.updateOne({ student_id }, { $set: { account_status } });

    res.json({ message: "Student status updated successfully" });
  } catch (err) {
    console.error("Admin update status error:", err);
    res.status(500).json({ message: "Failed to update student status" });
  }
});

/**
 * @route   GET /api/admin/projects
 * @desc    Get all projects with requester, assignee, skills, and bid details
 * @access  Private (Admin)
 */
router.get("/projects", async (req, res) => {
  try {
    const projects = await Project.aggregate([
      // 1. Join with Client (Requester)
      {
        $lookup: {
          from: "clients",
          localField: "requester_id",
          foreignField: "client_id",
          as: "requester",
        },
      },
      { $unwind: { path: "$requester", preserveNullAndEmptyArrays: true } },

      // 2. Join with Student (Assignee)
      {
        $lookup: {
          from: "students",
          localField: "assignee_id",
          foreignField: "student_id",
          as: "assignee",
        },
      },
      { $unwind: { path: "$assignee", preserveNullAndEmptyArrays: true } },

      // 3. Join with ProjectSkills & Skills to get names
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

      // 4. Join with Proposals to get accepted bid amount
      {
        $lookup: {
          from: "proposals",
          let: { pid: "$project_id", aid: "$assignee_id" },
          pipeline: [
            {
              $match: {
                $expr: {
                  $and: [
                    { $eq: ["$project_id", "$$pid"] },
                    { $eq: ["$student_id", "$$aid"] },
                    { $eq: ["$proposal_status", "accepted"] },
                  ],
                },
              },
            },
          ],
          as: "accepted_proposal",
        },
      },

      // 5. Project final fields
      {
        $project: {
          _id: 0,
          project_id: 1,
          title: 1,
          status: 1,
          budget: 1,
          deadline: 1,
          requester_name: { $ifNull: ["$requester.name", "Unknown"] },
          assignee_name: { $ifNull: ["$assignee.name", "Not Assigned"] },
          skills: "$skill_details.skill_name",
          bid_amount: {
            $ifNull: [{ $arrayElemAt: ["$accepted_proposal.bid_amount", 0] }, "N/A"],
          },
        },
      },
      { $sort: { createdAt: -1 } },
    ]);

    res.json(projects);
  } catch (err) {
    console.error("Admin fetch projects error:", err);
    res.status(500).json({ message: "Failed to fetch projects" });
  }
});

/**
 * @route   GET /api/admin/clients
 * @desc    Get all clients with company details and project count
 * @access  Private (Admin)
 */
router.get("/clients", async (req, res) => {
  try {
    const clients = await Client.aggregate([
      {
        $lookup: {
          from: "companies",
          localField: "client_id",
          foreignField: "client_id",
          as: "company_details",
        },
      },
      {
        $unwind: {
          path: "$company_details",
          preserveNullAndEmptyArrays: true,
        },
      },
      {
        $lookup: {
          from: "projects",
          localField: "client_id",
          foreignField: "requester_id",
          as: "posted_projects",
        },
      },
      {
        $addFields: {
          project_count: { $size: "$posted_projects" },
        },
      },
      {
        $project: {
          _id: 0,
          client_id: 1,
          name: 1,
          email: 1,
          client_type: 1,
          account_status: 1,
          company_name: { $ifNull: ["$company_details.company_name", "N/A"] },
          industry_type: { $ifNull: ["$company_details.industry_type", "N/A"] },
          project_count: 1,
        },
      },
      { $sort: { name: 1 } },
    ]);

    res.json(clients);
  } catch (err) {
    console.error("Admin fetch clients error:", err);
    res.status(500).json({ message: "Failed to fetch clients" });
  }
});

/**
 * @route   PUT /api/admin/clients/status/:client_id
 * @desc    Update a client's account status (block/unblock)
 * @access  Private (Admin)
 */
router.put("/clients/status/:client_id", async (req, res) => {
  try {
    const { client_id } = req.params;
    const { account_status } = req.body;

    if (!["active", "blocked"].includes(account_status)) {
      return res.status(400).json({ message: "Invalid account status" });
    }

    await Client.updateOne({ client_id }, { $set: { account_status } });

    res.json({ message: "Client status updated successfully" });
  } catch (err) {
    console.error("Admin update client status error:", err);
    res.status(500).json({ message: "Failed to update client status" });
  }
});

/**
 * @route   GET /api/admin/subscriptions
 * @desc    Get all subscriptions with student details
 * @access  Private (Admin)
 */
router.get("/subscriptions", async (req, res) => {
  try {
    const subscriptions = await StudentSubscription.aggregate([
      {
        $lookup: {
          from: "students",
          localField: "studentId",
          foreignField: "student_id",
          as: "student_details",
        },
      },
      {
        $unwind: { path: "$student_details", preserveNullAndEmptyArrays: true },
      },
      {
        $project: {
          _id: 0,
          subscription_id: 1,
          student_id: "$studentId",
          student_name: "$student_details.name",
          student_email: "$student_details.email",
          subscription_plan: "$subscriptionPlan",
          price: 1,
          startDate: 1,
          expiryDate: 1,
          isActive: 1,
          createdAt: 1,
        },
      },
      { $sort: { createdAt: -1 } },
    ]);

    res.json(subscriptions);
  } catch (err) {
    console.error("Admin fetch subscriptions error:", err);
    res.status(500).json({ message: "Failed to fetch subscriptions" });
  }
});

/**
 * @route   GET /api/admin/client-subscriptions
 * @desc    Get all client subscriptions with client details
 * @access  Private (Admin)
 */
router.get("/client-subscriptions", async (req, res) => {
  try {
    const subscriptions = await ClientSubscription.aggregate([
      {
        $lookup: {
          from: "clients",
          localField: "clientId",
          foreignField: "client_id",
          as: "client_details",
        },
      },
      {
        $unwind: { path: "$client_details", preserveNullAndEmptyArrays: true },
      },
      {
        $project: {
          _id: 0,
          subscription_id: 1,
          client_id: "$clientId",
          client_name: "$client_details.name",
          client_email: "$client_details.email",
          subscription_plan: "$subscriptionPlan",
          price: 1,
          startDate: 1,
          expiryDate: 1,
          isActive: 1,
          createdAt: 1,
        },
      },
      { $sort: { createdAt: -1 } },
    ]);

    res.json(subscriptions);
  } catch (err) {
    console.error("Admin fetch client subscriptions error:", err);
    res.status(500).json({ message: "Failed to fetch client subscriptions" });
  }
});

export default router;
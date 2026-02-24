import express from "express";
import Student from "../models/Student.js";
import Project from "../models/Project.js";

const router = express.Router();


 // Get all students with their latest education details

router.get("/students", async (req, res) => {
  try {
    // Use aggregation to join students with their education details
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
        // Shape the final output
        $project: {
          _id: 0,
          student_id: 1,
          name: 1,
          email: 1,
          account_status: 1,
          college_name: "$latest_education.college_name",
          degree: "$latest_education.degree",
          graduation_year: "$latest_education.end_year",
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

//  Update a student's account status (block/unblock)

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

export default router;
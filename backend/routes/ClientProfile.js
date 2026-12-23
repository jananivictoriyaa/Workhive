import express from "express";
import multer from "multer";
import path from "path";
import Client from "../models/Client.js";
import Company from "../models/Company.js";
import Project from "../models/Project.js";

const router = express.Router();

/* ===============================
   MULTER CONFIG
================================ */
const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, "uploads/"),
  filename: (req, file, cb) =>
    cb(null, Date.now() + path.extname(file.originalname)),
});

const upload = multer({ storage });

/* ===============================
   GET LOGGED-IN CLIENT PROFILE
================================ */
router.get("/me", async (req, res) => {
  try {
    if (!req.session.client)
      return res.status(401).json({ message: "Not logged in" });

    const client_id = req.session.client.client_id;

    const client = await Client.findOne({ client_id })
      .select("-password")
      .lean();

    if (!client) {
      return res.status(404).json({ message: "Client not found" });
    }

    res.json({ client });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

/* ===============================
   GET COMPANY DETAILS (for company clients)
================================ */
router.get("/company", async (req, res) => {
  try {
    if (!req.session.client)
      return res.status(401).json({ message: "Not logged in" });

    const client_id = req.session.client.client_id;

    const company = await Company.findOne({ client_id }).lean();

    if (!company) {
      return res.status(404).json({ message: "Company not found" });
    }

    res.json({ company });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

/* ===============================
   GET COMPLETED PROJECTS
================================ */
router.get("/completed", async (req, res) => {
  try {
    if (!req.session.client)
      return res.status(401).json({ message: "Not logged in" });

    const client_id = req.session.client.client_id;

    const projects = await Project.aggregate([
      {
        $match: {
          requester_id: client_id,
          status: "completed",
        },
      },
      {
        $lookup: {
          from: "students",
          localField: "assignee_id",
          foreignField: "student_id",
          as: "student_details",
        },
      },
      {
        $addFields: {
          student_name: {
            $arrayElemAt: ["$student_details.name", 0],
          },
        },
      },
      {
        $project: {
          student_details: 0,
        },
      },
      {
        $sort: { end_date: -1 },
      },
    ]);

    res.json({ projects });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

/* ===============================
   UPDATE PROFILE (bio, image)
================================ */
router.put("/me", upload.single("profile_image"), async (req, res) => {
  try {
    if (!req.session.client)
      return res.status(401).json({ message: "Not logged in" });

    const client_id = req.session.client.client_id;
    const update = {};

    if (req.body.bio !== undefined) update.bio = req.body.bio;

    if (req.file) {
      update.profile_image = `/uploads/${req.file.filename}`;
    }

    const client = await Client.findOneAndUpdate(
      { client_id },
      { $set: update },
      { new: true }
    ).select("-password");

    res.json({ message: "Profile updated", client });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Failed to update profile" });
  }
});

/* ===============================
   UPDATE COMPANY DETAILS
================================ */
router.put("/company", async (req, res) => {
  try {
    if (!req.session.client)
      return res.status(401).json({ message: "Not logged in" });

    const client_id = req.session.client.client_id;
    const { company_name, industry_type, company_address, company_description, company_size } = req.body;

    const update = {};
    if (company_name !== undefined) update.company_name = company_name;
    if (industry_type !== undefined) update.industry_type = industry_type;
    if (company_address !== undefined) update.company_address = company_address;
    if (company_description !== undefined) update.company_description = company_description;
    if (company_size !== undefined) update.company_size = company_size;

    const company = await Company.findOneAndUpdate(
      { client_id },
      { $set: update },
      { new: true }
    );

    res.json({ message: "Company details updated", company });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Failed to update company details" });
  }
});

export default router;

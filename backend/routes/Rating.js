import express from "express";
import Rating from "../models/Rating.js";

const router = express.Router();

/* ===========================
   CREATE RATING
=========================== */
router.post("/", async (req, res) => {
  try {
    const { project_id, client_id, student_id, ratings, feedback } = req.body;

    // prevent the same client from rating the same student on the same project twice
    const existing = await Rating.findOne({ 
      project_id, 
      client_id, 
      student_id 
    });
    if (existing) {
      return res.status(400).json({ message: "You have already rated this student for this project" });
    }

    const newRating = new Rating({
      project_id,
      client_id,
      student_id,
      ratings,
      feedback,
    });

    await newRating.save();

    res.status(201).json({
      message: "Rating created successfully",
      data: newRating,
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

/* ===========================
   GET RATINGS BY STUDENT
=========================== */
router.get("/student/:student_id", async (req, res) => {
  try {
    const ratings = await Rating.find({
      student_id: req.params.student_id,
    }).sort({ createdAt: -1 });

    res.json(ratings);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

/* ===========================
   GET RATINGS BY PROJECT
=========================== */
router.get("/project/:project_id", async (req, res) => {
  try {
    const ratings = await Rating.find({
      project_id: req.params.project_id,
    });

    res.json(ratings);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

/* ===========================
   GET AVERAGE RATING FOR STUDENT
=========================== */
router.get("/student/:student_id/average", async (req, res) => {
  try {
    const ratings = await Rating.find({
      student_id: req.params.student_id,
    });

    if (ratings.length === 0) {
      return res.json({ average: 0, count: 0 });
    }

    const sum = ratings.reduce((acc, r) => acc + (r.ratings || 0), 0);
    const average = (sum / ratings.length).toFixed(1);

    res.json({ average: parseFloat(average), count: ratings.length });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

export default router;
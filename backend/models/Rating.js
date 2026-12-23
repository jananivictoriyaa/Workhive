import mongoose from "mongoose";

/* -------- Generate sequential Rating ID safely -------- */
const generateRatingId = async () => {
  const lastRating = await mongoose
    .model("Rating")
    .findOne({ ratings_id: { $regex: /^R\d+$/ } })
    .sort({ createdAt: -1 })
    .lean();

  const lastNumber = lastRating
    ? parseInt(lastRating.ratings_id.substring(1), 10) || 100
    : 100;

  return `R${lastNumber + 1}`;
};

const ratingSchema = new mongoose.Schema(
  {
    ratings_id: { type: String, unique: true },

    project_id: { type: String, required: true },

    client_id: { type: String, required: true },

    student_id: { type: String, required: true },

    ratings: {
      type: Number,
      required: true,
      min: 1,
      max: 5,
    },

    feedback: {
      type: String,
      trim: true,
    },
  },
  { timestamps: true }
);

// Compound index to prevent duplicate ratings for the same student/project/client
ratingSchema.index({ project_id: 1, client_id: 1, student_id: 1 }, { unique: true });

/* -------- Pre-save Hook -------- */
ratingSchema.pre("save", async function () {
  if (!this.ratings_id) {
    this.ratings_id = await generateRatingId();
  }

  if (!this.project_id || !this.client_id || !this.student_id ||  this.ratings === undefined ||
    this.ratings === null) {
    throw new Error("Project, client, student and rating are required");
  }
});

export default mongoose.model("Rating", ratingSchema);
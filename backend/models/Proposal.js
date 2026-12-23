import mongoose from "mongoose";

const proposalSchema = new mongoose.Schema(
  {
    proposal_id: {
      type: String,
      unique: true,
      required: true,
    },

    project_id: {
      type: String, // P101
      required: true,
    },

    student_id: {
      type: String, // S101
      required: true,
    },

    cover_letter: {
      type: String,
      required: true,
      maxlength: 500,  // Allow more characters for 75 words
    },

    bid_amount: {
      type: Number,
      required: true,
      min: 1,
    },

    proposal_status: {
      type: String,
      enum: ["pending", "accepted", "rejected"],
      default: "pending",
    },
  },
  { timestamps: true }
);

export default mongoose.model("Proposal", proposalSchema);

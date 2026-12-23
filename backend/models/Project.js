import mongoose from "mongoose";

const projectSchema = new mongoose.Schema(
  {
    project_id: {
      type: String,
      unique: true,
      required: true,
    },

    requester_id: {
      type: String,
      required: true,
    },

    title: {
      type: String,
      required: true,
      maxlength: 40,
    },

    description: {
      type: String,
      required: true,
      maxlength: 2000,
    },

    budget: {
      type: Number,
      required: true,
    },

    deadline: {
      type: Date,
      required: true,
    },

    status: {
      type: String,
      enum: ["open", "assigned", "in_progress", "completed", "cancelled"],
      default: "open",
    },

    assignee_id: {
      type: String,
      default: null,
    },

    start_date: {
      type: Date,
      default: null,
    },

    end_date: {
      type: Date,
      default: null,
    },

    project_type: {
      type: String,
      enum: ["individual", "team"],
      default: "individual",
    },
  },
  { timestamps: true }
);

export default mongoose.model("Project", projectSchema);
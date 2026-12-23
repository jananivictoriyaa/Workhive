import mongoose from "mongoose";

const taskSchema = new mongoose.Schema(
  {
    task_id: {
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

    task_name: {
      type: String,
      required: true,
      maxlength: 100,
    },

    status: {
      type: String,
      enum: ["pending", "in_progress", "completed"],
      default: "pending",
    },
  },
  { timestamps: true }
);

export default mongoose.model("Task", taskSchema);

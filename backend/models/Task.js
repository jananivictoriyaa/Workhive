import mongoose from "mongoose";

/* -------- Generate sequential Task ID -------- */
const generateTaskId = async () => {
  const lastTask = await mongoose
    .model("Task")
    .findOne()
    .sort({ createdAt: -1 });

  if (!lastTask) return "T101";

  const lastNumber = parseInt(lastTask.task_id.substring(1), 10);
  return `T${lastNumber + 1}`;
};

const taskSchema = new mongoose.Schema(
  {
    task_id: {
      type: String,
      unique: true,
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

/* -------- Pre-save Hook -------- */
taskSchema.pre("save", async function () {
  try {
    if (!this.task_id) {
      this.task_id = await generateTaskId();
    }
  } catch (err) {
    console.error("Task pre-save hook error:", err);
    throw err;
  }
});

export default mongoose.model("Task", taskSchema);

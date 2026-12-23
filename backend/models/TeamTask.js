import mongoose from "mongoose";

/* -------- Generate sequential TeamTask ID -------- */
const generateTeamTaskId = async () => {
  const lastTeamTask = await mongoose
    .model("TeamTask")
    .findOne({ task_id: { $regex: /^TT\d+$/ } })
    .sort({ createdAt: -1 })
    .lean();

  const lastNumber = lastTeamTask
    ? parseInt(lastTeamTask.task_id.substring(2), 10) || 100
    : 100;

  return `TT${lastNumber + 1}`;
};

const teamTaskSchema = new mongoose.Schema(
  {
    task_id: {
      type: String,
      unique: true,
      required: true,
    },

    project_id: {
      type: String,
      required: true,
      ref: "Project",
    },

    team_id: {
      type: String,
      required: true,
      ref: "Team",
    },

    task_name: {
      type: String,
      required: true,
      maxlength: 100,
    },

    team_member_id: {
      type: String,
      required: true,
      ref: "TeamMember",
    },

    assigned_by: {
      type: String,
      required: true,
      ref: "Student",
    },

    task_assigned_status: {
      type: String,
      enum: ["pending", "in_progress", "completed"],
      default: "pending",
    },
  },
  { timestamps: true }
);

/* -------- Pre-save Hook -------- */
teamTaskSchema.pre("save", async function () {
  // Assign sequential task_id if not present
  if (!this.task_id) {
    this.task_id = await generateTeamTaskId();
  }
});

export default mongoose.model("TeamTask", teamTaskSchema);

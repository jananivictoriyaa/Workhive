import mongoose from "mongoose";

/* -------- Generate sequential Project ID -------- */
const generateProjectId = async () => {
  const lastProject = await mongoose
    .model("Project")
    .findOne()
    .sort({ createdAt: -1 });

  if (!lastProject) return "P101";

  const lastNumber = parseInt(lastProject.project_id.substring(1), 10);
  return `P${lastNumber + 1}`;
};


const projectSchema = new mongoose.Schema(
  {
    project_id: {
      type: String,
      unique: true,
    },

    requester_id: {
      type: String, // client_id (C101)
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
      minlength: 25,
      maxlength: 120,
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
      enum: ["open", "assigned", "in_progress", "completed" ,"cancelled"],
      default: "open",
    },

    assignee_id: {
      type: String, // student_id (S101)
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
  },
  { timestamps: true }
);

/* -------- Pre-save hook: Project ID -------- */
projectSchema.pre("save", async function () {
  try {
    if (!this.project_id) {
      this.project_id = await generateProjectId();
    }
  } catch (err) {
    console.error("Project pre-save hook error:", err);
    throw err;
  }
});

export default mongoose.model("Project", projectSchema);

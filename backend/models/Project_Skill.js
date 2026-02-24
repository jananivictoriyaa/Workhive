import mongoose from "mongoose";

/* -------- Generate sequential ProjectSkill ID -------- */
const generateProjectSkillId = async (model) => {
  const lastPS = await model
    .findOne({ project_skill_id: { $regex: /^PK\d+$/ } })
    .sort({ createdAt: -1 })
    .lean();

  const lastNumber = lastPS
    ? parseInt(lastPS.project_skill_id.substring(2), 10) || 100
    : 100;

  return `PK${lastNumber + 1}`;
};

const projectSkillSchema = new mongoose.Schema(
  {
    project_skill_id: {
      type: String,
      unique: true,
    },

    project_id: {
      type: String, // e.g., P101
      required: true,
    },

    skill_id: {
      type: String, // e.g., K1
      required: true,
    },
  },
  { timestamps: true }
);

/* -------- Pre-save Hook -------- */
projectSkillSchema.pre("save", async function (next) {
  try {
    if (!this.project_skill_id) {
      this.project_skill_id = await generateProjectSkillId(this.constructor);
    }
    next();
  } catch (err) {
    console.error("ProjectSkill pre-save hook error:", err);
    next(err);
  }
});

/* Optional: Prevent duplicate skill for same project */
projectSkillSchema.index({ project_id: 1, skill_id: 1 }, { unique: true });

export default mongoose.model("ProjectSkill", projectSkillSchema);

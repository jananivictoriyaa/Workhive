import mongoose from "mongoose";

const projectSkillSchema = new mongoose.Schema(
  {
    project_skill_id: {
      type: String,
      unique: true,
      required: true,
    },

    project_id: {
      type: String,
      required: true,
    },

    skill_id: {
      type: String,
      required: true,
    },
  },
  { timestamps: true }
);

/* Prevent duplicate skill for same project */
projectSkillSchema.index(
  { project_id: 1, skill_id: 1 },
  { unique: true }
);

export default mongoose.model("ProjectSkill", projectSkillSchema);
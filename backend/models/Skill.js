import mongoose from "mongoose";

const skillSchema = new mongoose.Schema(
  {
    skill_id: { type: String, unique: true },
    skill_name: {
      type: String,
      required: true,
      unique: true,
      trim: true,
    },
  },
  { timestamps: true }
);


skillSchema.statics.generateSkillId = async function () {
  const lastSkill = await this.findOne({ skill_id: { $regex: /^K\d+$/ } })
    .sort({ createdAt: -1 })
    .lean();
  if (!lastSkill) return "K1";
  const lastNumber = parseInt(lastSkill.skill_id.slice(1), 10);
  return `K${lastNumber + 1}`;
};

export default mongoose.model("Skill", skillSchema);

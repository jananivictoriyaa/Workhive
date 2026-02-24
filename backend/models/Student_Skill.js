import mongoose from "mongoose";

/* -------- Generate sequential StudentSkill ID -------- */
const generateStudentSkillId = async () => {
  const last = await mongoose
    .model("StudentSkill")
    .findOne({ student_skill_id: { $regex: /^SK\d+$/ } })
    .sort({ createdAt: -1 })
    .lean();

  const num = last ? parseInt(last.student_skill_id.substring(2), 10) : 0;
  return `SK${num + 1}`;
};

const studentSkillSchema = new mongoose.Schema(
  {
    student_skill_id: { type: String, unique: true },
    student_id: { type: String, required: true }, // S101
    skill_id: { type: String, required: true },   // SKL101
  },
  { timestamps: true }
);

/* ✅ AUTO GENERATE ID */
studentSkillSchema.pre("save", async function (next) {
  if (!this.student_skill_id) {
    this.student_skill_id = await generateStudentSkillId();
  }
  next();
});

/* ✅ PREVENT DUPLICATE SKILLS PER STUDENT */
studentSkillSchema.index(
  { student_id: 1, skill_id: 1 },
  { unique: true }
);

export default mongoose.model("StudentSkill", studentSkillSchema);

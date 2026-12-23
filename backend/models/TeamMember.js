import mongoose from "mongoose";

/* -------- Generate sequential TeamMember ID -------- */
const generateTeamMemberId = async () => {
  const lastTeamMember = await mongoose
    .model("TeamMember")
    .findOne({ team_member_id: { $regex: /^TM\d+$/ } })
    .sort({ createdAt: -1 })
    .lean();

  const lastNumber = lastTeamMember
    ? parseInt(lastTeamMember.team_member_id.substring(2), 10) || 100
    : 100;

  return `TM${lastNumber + 1}`;
};

const teamMemberSchema = new mongoose.Schema(
  {
    team_member_id: {
      type: String,
      unique: true,
      required: true,
    },

    team_id: {
      type: String,
      required: true,
      ref: "Team",
    },

    student_id: {
      type: String,
      required: true,
      ref: "Student",
    },
  },
  { timestamps: true }
);

/* -------- Pre-save Hook -------- */
teamMemberSchema.pre("save", async function () {
  // Assign sequential team_member_id if not present
  if (!this.team_member_id) {
    this.team_member_id = await generateTeamMemberId();
  }
});

export default mongoose.model("TeamMember", teamMemberSchema);

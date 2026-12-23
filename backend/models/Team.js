import mongoose from "mongoose";

/* -------- Generate sequential Team ID -------- */
const generateTeamId = async () => {
  const lastTeam = await mongoose
    .model("Team")
    .findOne({ team_id: { $regex: /^TA\d+$/ } })
    .sort({ createdAt: -1 })
    .lean();

  const lastNumber = lastTeam
    ? parseInt(lastTeam.team_id.substring(2), 10) || 100
    : 100;

  return `TA${lastNumber + 1}`;
};

const teamSchema = new mongoose.Schema(
  {
    team_id: {
      type: String,
      unique: true,
      required: true,
    },

    team_name: {
      type: String,
      required: true,
      maxlength: 50,
    },

    no_of_members: {
      type: Number,
      required: true,
      min: 1,
      max: 3,
      default: 1,
    },

    leader_id: {
      type: String,
      required: true,
      ref: "Student",
    },

    proposal_id: {
      type: String,
      required: true,
      ref: "Proposal",
      unique: true,
    },
  },
  { timestamps: true }
);

/* -------- Pre-save Hook -------- */
teamSchema.pre("save", async function () {
  // Assign sequential team_id if not present
  if (!this.team_id) {
    this.team_id = await generateTeamId();
  }
});

export default mongoose.model("Team", teamSchema);

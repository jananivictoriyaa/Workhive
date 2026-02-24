import mongoose from "mongoose";

/* -------- Generate sequential Proposal ID -------- */
const generateProposalId = async () => {
  const lastProposal = await mongoose
    .model("Proposal")
    .findOne()
    .sort({ createdAt: -1 });

  if (!lastProposal) return "B101";

  const lastNumber = parseInt(lastProposal.proposal_id.substring(1), 10);
  return `B${lastNumber + 1}`;
};

const proposalSchema = new mongoose.Schema(
  {
    proposal_id: {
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

    cover_letter: {
      type: String,
      required: true,
      maxlength: 75,
    },

    bid_amount: {
      type: Number,
      required: true,
      min: 1,
    },

    proposal_status: {
      type: String,
      enum: ["pending", "accepted", "rejected"],
      default: "pending",
    },
  },
  { timestamps: true }
);

/* -------- Pre-save hook: Proposal ID -------- */
proposalSchema.pre("save", async function () {
  try {
    if (!this.proposal_id) {
      this.proposal_id = await generateProposalId();
    }
  } catch (err) {
    console.error("Proposal pre-save hook error:", err);
    throw err;
  }
});

export default mongoose.model("Proposal", proposalSchema);

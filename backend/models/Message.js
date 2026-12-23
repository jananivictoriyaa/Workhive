import mongoose from "mongoose";

const messageSchema = new mongoose.Schema(
  {
    message_id: { type: String, unique: true },
    project_id: { type: String }, // For individual project messages
    team_id: { type: String }, // For team messages
    conversation_type: {
      type: String,
      enum: ["project", "team"],
      default: "project",
    },

    sender_id: { type: String, required: true },
    receiver_id: { type: String }, // For project messages (1:1)
    // For team messages, all team members receive it

    message: { type: String },
    message_type: {
      type: String,
      enum: ["text", "file"],
      default: "text",
    },
    file_url: { type: String },

    status: {
      type: String,
      enum: ["sent", "delivered", "seen"],
      default: "sent",
    },
    seen_by: [{ type: String }], // Array of user IDs who have seen the message
  },
  { timestamps: true }
);

// Ensure at least one conversation type identifier is present
messageSchema.pre("save", async function () {
  if (!this.project_id && !this.team_id) {
    throw new Error("Either project_id or team_id must be provided");
  }
});

export default mongoose.model("Message", messageSchema);

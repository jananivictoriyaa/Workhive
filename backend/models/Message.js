import mongoose from "mongoose";

const messageSchema = new mongoose.Schema(
  {
    message_id: { type: String, unique: true },
    project_id: { type: String, required: true },

    sender_id: { type: String, required: true },
    receiver_id: { type: String, required: true },

    message: { type: String, required: true },

    status: {
      type: String,
      enum: ["sent", "delivered", "seen"],
      default: "sent",
    },
  },
  { timestamps: true }
);

export default mongoose.model("Message", messageSchema);

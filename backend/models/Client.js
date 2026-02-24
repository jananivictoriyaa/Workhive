import mongoose from "mongoose";
import bcrypt from "bcryptjs";

/* -------- Generate sequential Client ID -------- */
const generateClientId = async () => {
  const lastClient = await mongoose
    .model("Client")
    .findOne({ client_id: { $regex: /^CL\d+$/ } })
    .sort({ createdAt: -1 })
    .lean();

  const lastNumber = lastClient
    ? parseInt(lastClient.client_id.substring(2), 10) || 100
    : 100;

  return `CL${lastNumber + 1}`;
};

const clientSchema = new mongoose.Schema(
  {
    client_id: { type: String, unique: true },
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, unique: true, trim: true },
    password: { type: String, required: true },
    phone_no: { type: String, required: true, trim: true,unique: true },
    client_type: {
      type: String,
      enum: ["individual", "sole_proprietor", "company"],
      default: "individual",
    },
    subscription_plan: {
      type: String,
      enum: ["free", "paid", "unpaid"],
      default: "free",
    },
    account_status: {
      type: String,
      enum: ["active", "blocked"],
      default: "active",
    },
  },
  { timestamps: true }
);

/* -------- Pre-save Hook -------- */
clientSchema.pre("save", async function () {
  // Generate sequential ID if not present
  if (!this.client_id) {
    this.client_id = await generateClientId();
  }

  // Hash password if modified
  if (this.isModified("password")) {
    this.password = await bcrypt.hash(this.password, 10);
  }
});

export default mongoose.model("Client", clientSchema);

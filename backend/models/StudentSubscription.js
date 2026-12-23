import mongoose from "mongoose";

/* -------- Generate sequential Subscription ID safely -------- */
const generateSubscriptionId = async () => {
  const lastSub = await mongoose
    .model("StudentSubscription")
    .findOne({ subscription_id: { $regex: /^SUB\d+$/ } })
    .sort({ createdAt: -1 })
    .lean();

  const lastNumber = lastSub
    ? parseInt(lastSub.subscription_id.substring(3), 10) || 100
    : 100;

  return `SUB${lastNumber + 1}`;
};

const studentSubscriptionSchema = new mongoose.Schema(
  {
    subscription_id: { type: String, unique: true }, // Auto-generated ID like SUB101
    studentId: {
        type: String,
      required: true,
    },
    subscriptionPlan: {
      type: String,
      required: true,
      enum: ["Basic", "Pro", "Premium"],
    },
    price: {
      type: Number,
      required: true,
      enum: [1000, 2000, 3000],
    },
    startDate: {
      type: Date,
      default: Date.now,
    },
    expiryDate: {
      type: Date,
      required: true,
    },
    isActive: {
      type: Boolean,
      default: true,
    },
  },
  { timestamps: true }
);

/* -------- Pre-save Hook -------- */
studentSubscriptionSchema.pre("save", async function (next) {
  try {
    // Auto-generate subscription_id
    if (!this.subscription_id) {
      this.subscription_id = await generateSubscriptionId();
    }

    // Only set default expiry date if not provided
    // If expiryDate is provided from route, don't override it
    if (!this.expiryDate) {
      const start = this.startDate || new Date();
      // Add 30 days (not 1 year)
      this.expiryDate = new Date(start.getTime() + 30 * 24 * 60 * 60 * 1000);
    }
  } catch (error) {
    throw error;
  }
});

export default mongoose.model(
  "StudentSubscription",
  studentSubscriptionSchema
);
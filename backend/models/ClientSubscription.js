import mongoose from "mongoose";

/* -------- Generate sequential Client Subscription ID safely -------- */
const generateClientSubscriptionId = async () => {
  const lastSub = await mongoose
    .model("ClientSubscription")
    .findOne({ subscription_id: { $regex: /^CSB\d+$/ } })
    .sort({ createdAt: -1 })
    .lean();

  const lastNumber = lastSub
    ? parseInt(lastSub.subscription_id.substring(3), 10) || 100
    : 100;

  return `CSB${lastNumber + 1}`;
};

const clientSubscriptionSchema = new mongoose.Schema(
  {
    subscription_id: { type: String, unique: true }, // Auto-generated ID like CSB101
    clientId: {
      type: String,
      required: true,
      unique: true, // Only one active subscription per client
    },
    subscriptionPlan: {
      type: String,
      required: true,
      enum: ["Basic", "Premium"],
      default: "Basic",
    },
    price: {
      type: Number,
      required: true,
    },
    billingCycle: {
      type: String,
      required: true,
      enum: ["monthly", "yearly"],
      default: "monthly",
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
clientSubscriptionSchema.pre("save", async function (next) {
  try {
    // Auto-generate subscription_id
    if (!this.subscription_id) {
      this.subscription_id = await generateClientSubscriptionId();
    }

    // Set price based on plan and billing cycle
    if (!this.price) {
      if (this.subscriptionPlan === "Basic") {
        this.price = 199;
        this.billingCycle = "monthly";
      } else if (this.subscriptionPlan === "Premium") {
        this.price = 1999;
        this.billingCycle = "yearly";
      }
    }

    // Only set default expiry date if not provided
    if (!this.expiryDate) {
      const start = this.startDate || new Date();
      
      // Calculate expiry based on billing cycle
      if (this.billingCycle === "yearly") {
        this.expiryDate = new Date(start.getFullYear() + 1, start.getMonth(), start.getDate());
      } else {
        // Monthly: Add 30 days
        this.expiryDate = new Date(start.getTime() + 30 * 24 * 60 * 60 * 1000);
      }
    }
  } catch (error) {
    throw error;
  }
});

export default mongoose.model(
  "ClientSubscription",
  clientSubscriptionSchema
);

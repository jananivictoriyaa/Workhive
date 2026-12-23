import mongoose from "mongoose";

/* -------- Generate sequential Payment ID -------- */
const generatePaymentId = async () => {
  const last = await mongoose
    .model("Payment")
    .findOne({ payment_id: { $regex: /^PAY\d+$/ } }) // ✅ Only match valid PAYxxx IDs
    .sort({ createdAt: -1 })
    .lean();

  if (!last || !last.payment_id) return "PAY101";

  const lastNum = parseInt(last.payment_id.replace(/^PAY/, ""), 10);

  // ✅ Guard against NaN if payment_id was malformed
  if (isNaN(lastNum)) return "PAY101";

  return `PAY${lastNum + 1}`;
};

const paymentSchema = new mongoose.Schema(
  {
    payment_id: {
      type: String,
      unique: true,
    },
    project_id: {
      type: String,
      required: true,
      ref: "Project",
    },
    student_id: {
      type: String,
      required: true,
      ref: "Student",
    },
    bid_amt: {
      type: Number,
      required: true,
    },
    student_earnings: {
      type: Number,
      required: true,
    },
    payment_method: {
      type: String,
      default: "card",
    },
  },
  { timestamps: true }
);

paymentSchema.pre("save", async function () {
  if (!this.payment_id) {
    this.payment_id = await generatePaymentId();
  }
});

export default mongoose.model("Payment", paymentSchema);
import mongoose from "mongoose";

/* -------- Generate sequential Student ID safely -------- */
const generateStudentId = async () => {
  const lastStudent = await mongoose
    .model("Student")
    .findOne({ student_id: { $regex: /^S\d+$/ } })
    .sort({ createdAt: -1 }) // safer than sorting by string
    .lean();

  const lastNumber = lastStudent
    ? parseInt(lastStudent.student_id.substring(1), 10) || 100
    : 100;

  return `S${lastNumber + 1}`;
};

const studentSchema = new mongoose.Schema(
  {
    student_id: { type: String, unique: true },
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, unique: true, trim: true },
    password: { type: String, required: true },
    phone_no: { type: String, required: true, trim: true },
    profile_image_url: { type: String, trim: true },
    bio: { type: String, trim: true },
    account_status: { type: String, enum: ["active", "blocked"], default: "active" },
    hasPaidSubscription: { type: Boolean, default: false }, // true = paid subscription in StudentSubscription, false = free tier
  },
  { timestamps: true }
);

/* -------- Pre-save Hook -------- */
studentSchema.pre("save", async function () {
  // Assign sequential student_id if not present
  if (!this.student_id) {
    this.student_id = await generateStudentId();
  }

  // Extra safety checks
  if (!this.name || !this.email || !this.password || !this.phone_no) {
    throw new Error("Name, email, password, and phone number are required");
  }
});

export default mongoose.model("Student", studentSchema);

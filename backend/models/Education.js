import mongoose from "mongoose";

/* -------- Generate sequential Education ID safely -------- */
const generateEducationId = async () => {
  const lastEdu = await mongoose
    .model("Education")
    .findOne({ education_id: { $regex: /^E\d+$/ } })
    .sort({ createdAt: -1 }) // safer than sorting by string
    .lean();

  const lastNumber = lastEdu
    ? parseInt(lastEdu.education_id.substring(1), 10) || 100
    : 100;

  return `E${lastNumber + 1}`;
};

const educationSchema = new mongoose.Schema(
  {
    education_id: { type: String, unique: true },
    student_id: { type: String, required: true }, // FK to Student
    college_name: { type: String, required: true, trim: true },
    degree: { type: String, required: true, trim: true },
    start_year: { type: Number, required: true },
    end_year: { type: Number, required: true },
    graduated: { type: Boolean, default: false },
    is_selected: { type: Boolean, default: false }, // Track if student wants to show this on profile
  },
  { timestamps: true }
);

/* -------- Pre-save Hook -------- */
educationSchema.pre("save", async function () {
  // Assign sequential education_id if not present
  if (!this.education_id) {
    this.education_id = await generateEducationId();
  }

  // Extra safety checks
  if (!this.student_id) {
    throw new Error("student_id is required before saving Education");
  }
  if (!this.college_name || !this.degree || !this.start_year || !this.end_year) {
    throw new Error("All education fields are required");
  }
});

export default mongoose.model("Education", educationSchema);

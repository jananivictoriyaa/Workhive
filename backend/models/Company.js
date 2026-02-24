import mongoose from "mongoose";

/* -------- Generate sequential Company ID -------- */
const generateCompanyId = async () => {
  const lastCompany = await mongoose
    .model("Company")
    .findOne({ company_id: { $regex: /^CC\d+$/ } })
    .sort({ createdAt: -1 })
    .lean();

  const lastNumber = lastCompany
    ? parseInt(lastCompany.company_id.substring(2), 10) || 100
    : 100;

  return `CC${lastNumber + 1}`;
};

const companySchema = new mongoose.Schema(
  {
    company_id: { type: String, unique: true },
    client_id: { type: String, required: true }, // FK to Client
    company_name: { type: String, required: true, trim: true },
    industry_type: { type: String, trim: true },
    company_address: { type: String, trim: true },
    company_description: { type: String, trim: true },
    company_size: { type: String, enum: ["small", "medium", "large"], default: "small" },
  },
  { timestamps: true }
);

/* -------- Pre-save Hook -------- */
companySchema.pre("save", async function () {
  if (!this.company_id) {
    this.company_id = await generateCompanyId();
  }
});

export default mongoose.model("Company", companySchema);

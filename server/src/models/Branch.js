import mongoose from "mongoose";
import { DEFAULT_COUNTRY } from "../constants/branch.js";
import { emailPattern, gstinPattern, pincodePattern } from "../constants/validationPatterns.js";

const branchSchema = new mongoose.Schema(
  {
    company_id: { type: mongoose.Schema.Types.ObjectId, ref: "Company", required: true },
    branch_name: { type: String, required: true, trim: true, maxlength: 120 },
    branch_code: { type: String, required: true, trim: true, uppercase: true, maxlength: 30 },
    phone: { type: String, required: true, trim: true, maxlength: 30 },
    email: {
      type: String,
      trim: true,
      lowercase: true,
      maxlength: 254,
      default: "",
      validate: { validator: (value) => !value || emailPattern.test(value), message: "Invalid email" },
    },
    gstin: {
      type: String,
      trim: true,
      uppercase: true,
      default: "",
      validate: { validator: (value) => !value || gstinPattern.test(value), message: "Invalid GSTIN" },
    },
    address_line1: { type: String, required: true, trim: true, maxlength: 200 },
    address_line2: { type: String, trim: true, maxlength: 200, default: "" },
    city: { type: String, required: true, trim: true, maxlength: 100 },
    state: { type: String, required: true, trim: true, maxlength: 100 },
    pincode: { type: String, required: true, trim: true, match: pincodePattern },
    country: { type: String, required: true, trim: true, maxlength: 100, default: DEFAULT_COUNTRY },
    is_default: { type: Boolean, required: true, default: false },
    is_active: { type: Boolean, default: true },
  },
  { timestamps: { createdAt: "created_at", updatedAt: "updated_at" } },
);

branchSchema.index({ company_id: 1, branch_code: 1 }, { unique: true });
branchSchema.index(
  { company_id: 1, is_default: 1 },
  { unique: true, partialFilterExpression: { is_default: true } },
);

export default mongoose.model("Branch", branchSchema);

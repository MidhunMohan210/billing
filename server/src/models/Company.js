import mongoose from "mongoose";
import { BUSINESS_TYPES } from "../constants/company.js";
import { emailPattern } from "../constants/validationPatterns.js";
import { addressField, phoneField, websiteField } from "./masterFields.js";

const companySchema = new mongoose.Schema(
  {
    company_name: { type: String, required: true, trim: true, maxlength: 120 },
    business_type: { type: String, required: true, trim: true, enum: BUSINESS_TYPES },
    phone: phoneField,
    email: {
      type: String,
      trim: true,
      lowercase: true,
      maxlength: 254,
      default: "",
      validate: { validator: (value) => !value || emailPattern.test(value), message: "Invalid email" },
    },
    website: websiteField,
    address: addressField,
    branch_sequence: { type: Number, default: 0, select: false },
    branch_write_version: { type: Number, default: 0, select: false },
    logo: { type: String, trim: true, default: "" },
    is_active: { type: Boolean, default: true },
  },
  { timestamps: { createdAt: "created_at", updatedAt: "updated_at" }, autoIndex: false },
);

companySchema.set("toJSON", { transform: (_doc, value) => {
  delete value.branch_sequence;
  delete value.branch_write_version;
  return value;
} });

export default mongoose.model("Company", companySchema);

import mongoose from "mongoose";
import { emailPattern } from "../constants/validationPatterns.js";

const companySchema = new mongoose.Schema(
  {
    company_name: { type: String, required: true, trim: true, maxlength: 120 },
    business_type: { type: String, required: true, trim: true, maxlength: 100 },
    phone: { type: String, required: true, trim: true, maxlength: 30 },
    email: {
      type: String,
      trim: true,
      lowercase: true,
      maxlength: 254,
      default: "",
      validate: { validator: (value) => !value || emailPattern.test(value), message: "Invalid email" },
    },
    is_active: { type: Boolean, default: true },
  },
  { timestamps: { createdAt: "created_at", updatedAt: "updated_at" } },
);

export default mongoose.model("Company", companySchema);

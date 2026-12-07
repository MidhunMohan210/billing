import mongoose from "mongoose";
import { emailPattern, gstinPattern } from "../constants/validationPatterns.js";
import { addressField, phoneField } from "./masterFields.js";
import { validGst } from "../validators/branchValidator.js";

const branchSchema = new mongoose.Schema(
  {
    company_id: { type: mongoose.Schema.Types.ObjectId, ref: "Company", required: true },
    branch_name: { type: String, required: true, trim: true, maxlength: 120 },
    branch_code: { type: String, required: true, immutable: true, trim: true, uppercase: true, maxlength: 30 },
    phone: phoneField,
    gst_registration_type: { type: String, enum: ["unregistered", "regular", "composition"], default: "unregistered", required: true },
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
      validate: { validator: (value) => !value || (value.startsWith("32") && gstinPattern.test(value)), message: "Invalid GSTIN" },
    },
    address: addressField,
    is_default: { type: Boolean, required: true, default: false },
    is_active: { type: Boolean, default: true },
  },
  { timestamps: { createdAt: "created_at", updatedAt: "updated_at" }, autoIndex: false },
);

branchSchema.index({ company_id: 1, branch_code: 1 }, { unique: true });
branchSchema.index({ company_id: 1, branch_name: 1 }, { unique: true, collation: { locale: "en", strength: 2 }, name: "unique_branch_name_per_company" });
branchSchema.pre("validate", function () {
  if (!validGst(this)) this.invalidate("gstin", "GSTIN must match the registration type");
});
branchSchema.index(
  { company_id: 1, is_default: 1 },
  { unique: true, partialFilterExpression: { is_default: true } },
);

export default mongoose.model("Branch", branchSchema);

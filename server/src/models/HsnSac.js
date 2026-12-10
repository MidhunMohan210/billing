import mongoose from "mongoose";

export const HSN_SAC_TYPES = ["GOODS_HSN", "SERVICE_SAC"];

const hsnSacSchema = new mongoose.Schema(
  {
    company_id: { type: mongoose.Schema.Types.ObjectId, ref: "Company", required: true },
    code: { type: String, required: true, trim: true, maxlength: 20 },
    code_type: { type: String, required: true, enum: HSN_SAC_TYPES },
    description: { type: String, required: true, trim: true, maxlength: 500 },
    default_tax_id: { type: mongoose.Schema.Types.ObjectId, ref: "Tax", required: true },
    is_active: { type: Boolean, required: true, default: true },
  },
  { timestamps: { createdAt: "created_at", updatedAt: "updated_at" } },
);

hsnSacSchema.index({ company_id: 1, code_type: 1, code: 1 }, { unique: true });

export default mongoose.model("HsnSac", hsnSacSchema);

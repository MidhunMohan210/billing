import mongoose from "mongoose";

export const TAX_TYPES = ["GST", "CESS", "EXEMPT", "NIL_RATED", "NON_GST"];

const taxSchema = new mongoose.Schema(
  {
    company_id: { type: mongoose.Schema.Types.ObjectId, ref: "Company", required: true },
    tax_code: { type: String, required: true, trim: true, uppercase: true, maxlength: 40 },
    tax_name: { type: String, required: true, trim: true, maxlength: 120 },
    tax_type: { type: String, required: true, enum: TAX_TYPES },
    tax_rate: { type: mongoose.Schema.Types.Decimal128, required: true },
    cess_rate: { type: mongoose.Schema.Types.Decimal128, required: true, default: "0" },
    is_tax_inclusive: { type: Boolean, required: true, default: false },
    effective_from: { type: Date, required: true },
    effective_to: { type: Date, default: null },
    is_default: { type: Boolean, required: true, default: false },
    is_active: { type: Boolean, required: true, default: true },
  },
  { timestamps: { createdAt: "created_at", updatedAt: "updated_at" } },
);

taxSchema.index({ company_id: 1, tax_code: 1 }, { unique: true });
taxSchema.index({ company_id: 1, is_default: 1 }, { unique: true, partialFilterExpression: { is_default: true, is_active: true } });

export default mongoose.model("Tax", taxSchema);

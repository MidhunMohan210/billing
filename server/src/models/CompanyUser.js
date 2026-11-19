import mongoose from "mongoose";

const companyUserSchema = new mongoose.Schema(
  {
    company_id: { type: mongoose.Schema.Types.ObjectId, ref: "Company", required: true },
    user_id: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    role: { type: String, required: true, enum: ["admin", "user"], default: "user" },
    branch_ids: [{ type: mongoose.Schema.Types.ObjectId, ref: "Branch" }],
    is_active: { type: Boolean, default: true },
  },
  { timestamps: { createdAt: "created_at", updatedAt: "updated_at" } },
);

companyUserSchema.index({ company_id: 1, user_id: 1 }, { unique: true });
companyUserSchema.index({ user_id: 1, is_active: 1 });

export default mongoose.model("CompanyUser", companyUserSchema);

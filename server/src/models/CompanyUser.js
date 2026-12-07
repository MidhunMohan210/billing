import mongoose from "mongoose";

const companyUserSchema = new mongoose.Schema(
  {
    company_id: { type: mongoose.Schema.Types.ObjectId, ref: "Company", required: true },
    user_id: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    role: { type: String, required: true, enum: ["admin", "user"], default: "user" },
    branch_ids: [{ type: mongoose.Schema.Types.ObjectId, ref: "Branch" }],
    is_active: { type: Boolean, default: true },
  },
  { timestamps: { createdAt: "created_at", updatedAt: "updated_at" }, autoIndex: false },
);

companyUserSchema.index({ company_id: 1, user_id: 1 }, { unique: true });
companyUserSchema.index(
  { company_id: 1 },
  { unique: true, partialFilterExpression: { role: "admin" }, name: "one_admin_per_company" },
);
companyUserSchema.index({ user_id: 1, is_active: 1 });

const CompanyUser = mongoose.model("CompanyUser", companyUserSchema);

export async function ensureCompanyUserIndexes() {
  const conflicts = await CompanyUser.aggregate([
    { $match: { role: "admin" } },
    { $group: { _id: "$company_id", count: { $sum: 1 } } },
    { $match: { count: { $gt: 1 } } },
    { $limit: 1 },
  ]);
  if (conflicts.length) {
    throw new Error("Cannot enforce one admin per company: conflicting admin memberships exist");
  }
  return CompanyUser.createIndexes();
}

export default CompanyUser;

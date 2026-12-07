import mongoose from "mongoose";
import Branch from "../models/Branch.js";
import Company from "../models/Company.js";

export async function listBranches(companyId, membership) {
  const filter = { company_id: companyId };
  if (membership.role !== "admin") filter._id = { $in: membership.branch_ids };
  return Branch.find(filter).sort({ is_default: -1, branch_name: 1 });
}

export async function createBranch(updates, companyId) {
  return mongoose.connection.transaction(async (session) => {
    const company = await Company.findOneAndUpdate({ _id: companyId },
      { $inc: { branch_sequence: 1 } }, { session, returnDocument: "after" }).select("+branch_sequence");
    await checkGst(updates, companyId, null, session);
    const [branch] = await Branch.create([{ ...updates, company_id: companyId, is_default: false,
      branch_code: `BR${String(company.branch_sequence).padStart(3, "0")}` }], { session });
    return branch;
  });
}

export async function updateBranch(branch, updates) {
  return mongoose.connection.transaction(async (session) => {
    await Company.updateOne({ _id: branch.company_id }, { $inc: { branch_write_version: 1 } }, { session });
    const current = await Branch.findById(branch._id).session(session);
    if (updates.address) updates = { ...updates, address: { ...current.address.toObject(), ...updates.address } };
    Object.assign(current, updates);
    await current.validate();
    await checkGst(current, current.company_id, current._id, session);
    await current.save({ session });
    return current;
  });
}

async function checkGst(values, companyId, branchId, session) {
  if (!values.gstin) return;
  const conflict = await Branch.exists({ company_id: companyId, _id: { $ne: branchId },
    gstin: values.gstin, gst_registration_type: { $ne: values.gst_registration_type } }).session(session);
  if (conflict) { const error = new Error("Branches sharing a GSTIN must have the same registration type"); error.status = 409; throw error; }
}

export async function setBranchStatus(branch, companyId, isActive) {
  if (!isActive && branch.is_default) {
    return { reason: "default_branch" };
  }
  if (!isActive && branch.is_active) {
    const activeBranchCount = await Branch.countDocuments({ company_id: companyId, is_active: true });
    if (activeBranchCount <= 1) return { reason: "last_active_branch" };
  }

  branch.is_active = isActive;
  await branch.save();
  return { branch };
}

export async function makeDefaultBranch(branch, companyId) {
  if (!branch.is_active) {
    const error = new Error("An inactive branch cannot be made the default");
    error.status = 409;
    throw error;
  }
  if (branch.is_default) return branch;

  const session = await mongoose.startSession();
  let defaultBranch;
  try {
    await session.withTransaction(async () => {
      await Branch.updateOne(
        { company_id: companyId, is_default: true },
        { $set: { is_default: false } },
        { session },
      );
      defaultBranch = await Branch.findOneAndUpdate(
        { _id: branch._id, company_id: companyId, is_active: true },
        { $set: { is_default: true } },
        { returnDocument: "after", runValidators: true, session },
      );
      if (!defaultBranch) {
        const error = new Error("An inactive branch cannot be made the default");
        error.status = 409;
        throw error;
      }
    });
    return defaultBranch;
  } finally {
    await session.endSession();
  }
}

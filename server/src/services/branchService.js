import mongoose from "mongoose";
import Branch from "../models/Branch.js";

export async function listBranches(companyId, membership) {
  const filter = { company_id: companyId };
  if (membership.role !== "admin") filter._id = { $in: membership.branch_ids };
  return Branch.find(filter).sort({ is_default: -1, branch_name: 1 });
}

export async function createBranch(updates, companyId) {
  return Branch.create({ ...updates, company_id: companyId, is_default: false });
}

export async function updateBranch(branch, updates) {
  Object.assign(branch, updates);
  await branch.save();
  return branch;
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

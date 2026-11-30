import Branch from "../models/Branch.js";
import { branchIdSchema } from "../validators/branchValidator.js";

export async function loadBranch(req, res, next, branchId) {
  if (!branchIdSchema.safeParse(branchId).success) {
    return res.status(400).json({ message: "Invalid branch ID" });
  }

  try {
    const branch = await Branch.findOne({ _id: branchId, company_id: req.company._id });
    if (!branch) return res.status(404).json({ message: "Branch not found" });
    if (
      req.membership.role !== "admin" &&
      !req.membership.branch_ids.some((id) => id.equals(branch._id))
    ) {
      return res.status(404).json({ message: "Branch not found" });
    }

    req.branch = branch;
    return next();
  } catch (error) {
    return next(error);
  }
}

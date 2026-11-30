import { Router } from "express";
import * as branches from "../controllers/branchController.js";
import { loadBranch } from "../middleware/branchAccess.js";
import { requireActiveCompany, requireAdmin } from "../middleware/companyAccess.js";
import { validate } from "../middleware/validate.js";
import { branchDefaultSchema, branchStatusSchema, createBranchSchema, updateBranchSchema } from "../validators/branchValidator.js";

const router = Router({ mergeParams: true });

router.param("branchId", loadBranch);
router.get("/", branches.index);
router.post("/", requireAdmin, requireActiveCompany, validate(createBranchSchema, "Enter valid branch details and a complete address"), branches.create);
router.get("/:branchId", branches.show);
router.patch("/:branchId", requireAdmin, requireActiveCompany, validate(updateBranchSchema, "Enter valid branch fields to update"), branches.update);
router.patch("/:branchId/status", requireAdmin, requireActiveCompany, validate(branchStatusSchema, "is_active must be a boolean"), branches.setStatus);
router.patch("/:branchId/default", requireAdmin, requireActiveCompany, validate(branchDefaultSchema, "This action does not accept request fields"), branches.setDefault);

export default router;

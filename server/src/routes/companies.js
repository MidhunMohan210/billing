import { Router } from "express";
import * as companies from "../controllers/companyController.js";
import { requireAuth } from "../middleware/auth.js";
import { loadCompany, requireActiveCompany, requireAdmin } from "../middleware/companyAccess.js";
import { validate } from "../middleware/validate.js";
import { companyStatusSchema, createCompanySchema, updateCompanySchema } from "../validators/companyValidator.js";
import branchRoutes from "./branches.js";

const router = Router();

router.use(requireAuth);
router.param("companyId", loadCompany);

router.get("/", companies.index);
router.post("/", validate(createCompanySchema, "Enter valid company details, phone, and a complete Main Branch address"), companies.create);
router.get("/:companyId", companies.show);
router.patch("/:companyId", requireAdmin, requireActiveCompany, validate(updateCompanySchema, "Enter valid company fields to update"), companies.update);
router.patch("/:companyId/status", requireAdmin, validate(companyStatusSchema, "is_active must be a boolean"), companies.setStatus);
router.use("/:companyId/branches", branchRoutes);

router.use(companies.handleError);

export default router;

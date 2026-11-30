import Company from "../models/Company.js";
import CompanyUser from "../models/CompanyUser.js";
import { companyIdSchema } from "../validators/companyValidator.js";

export async function loadCompany(req, res, next, companyId) {
  if (!companyIdSchema.safeParse(companyId).success) {
    return res.status(400).json({ message: "Invalid company ID" });
  }

  try {
    const membership = await CompanyUser.findOne({
      company_id: companyId,
      user_id: req.user._id,
      is_active: true,
    });
    if (!membership) return res.status(404).json({ message: "Company not found" });

    const company = await Company.findById(companyId);
    if (!company) return res.status(404).json({ message: "Company not found" });

    req.membership = membership;
    req.company = company;
    return next();
  } catch (error) {
    return next(error);
  }
}

export function requireAdmin(req, res, next) {
  if (req.membership.role !== "admin") {
    return res.status(403).json({ message: "Company admin access required" });
  }
  next();
}

export function requireActiveCompany(req, res, next) {
  if (!req.company.is_active) {
    return res.status(409).json({ message: "Reactivate the company before changing its branches" });
  }
  next();
}

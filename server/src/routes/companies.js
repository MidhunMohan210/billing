import { Router } from "express";
import mongoose from "mongoose";
import { requireAuth } from "../middleware/auth.js";
import Branch from "../models/Branch.js";
import Company from "../models/Company.js";
import CompanyUser from "../models/CompanyUser.js";
import Tax from "../models/Tax.js";
import HsnSac from "../models/HsnSac.js";
import { HSN_SAC_TYPES } from "../models/HsnSac.js";
import { TAX_TYPES } from "../models/Tax.js";

const router = Router();
const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const gstinPattern = /^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z][1-9A-Z]Z[0-9A-Z]$/;
const pincodePattern = /^[1-9][0-9]{5}$/;
const branchCodePattern = /^[A-Z0-9_-]+$/;
const companyFields = ["company_name", "business_type", "phone", "email"];
const branchFields = [
  "branch_name",
  "branch_code",
  "phone",
  "email",
  "gstin",
  "address_line1",
  "address_line2",
  "city",
  "state",
  "pincode",
  "country",
];
const taxFields = ["tax_code", "tax_name", "tax_type", "tax_rate", "cess_rate", "is_tax_inclusive", "effective_from", "effective_to"];
const hsnSacFields = ["code", "code_type", "description", "default_tax_id"];
const decimalPattern = /^\d+(\.\d+)?$/;

function cleanString(value) {
  return typeof value === "string" ? value.trim() : "";
}

function hasOnlyFields(body, allowedFields) {
  return body && typeof body === "object" && !Array.isArray(body) &&
    Object.keys(body).every((field) => allowedFields.includes(field));
}

function companyUpdates(body, requireAll = false) {
  if (!hasOnlyFields(body, companyFields)) return null;
  const values = {
    company_name: cleanString(body.company_name),
    business_type: cleanString(body.business_type),
    phone: cleanString(body.phone),
    email: cleanString(body.email).toLowerCase(),
  };
  const fields = requireAll ? companyFields : companyFields.filter((field) => body[field] !== undefined);

  if (!fields.length || fields.some((field) => body[field] !== undefined && typeof body[field] !== "string")) return null;
  if (
    (requireAll && (!values.company_name || !values.business_type || !values.phone)) ||
    (fields.includes("company_name") && (!values.company_name || values.company_name.length > 120)) ||
    (fields.includes("business_type") && (!values.business_type || values.business_type.length > 100)) ||
    (fields.includes("phone") && (!values.phone || values.phone.length > 30)) ||
    (fields.includes("email") && (values.email.length > 254 || (values.email && !emailPattern.test(values.email))))
  ) return null;

  return Object.fromEntries(fields.map((field) => [field, values[field]]));
}

function branchUpdates(body, requireAll = false) {
  if (!hasOnlyFields(body, branchFields)) return null;
  const values = Object.fromEntries(branchFields.map((field) => [field, cleanString(body[field])]));
  values.branch_code = values.branch_code.toUpperCase();
  values.email = values.email.toLowerCase();
  values.gstin = values.gstin.toUpperCase();
  if (requireAll && !values.country) values.country = "India";
  const requiredFields = ["branch_name", "branch_code", "phone", "address_line1", "city", "state", "pincode", "country"];
  const fields = requireAll ? branchFields : branchFields.filter((field) => body[field] !== undefined);

  if (!fields.length || fields.some((field) => body[field] !== undefined && typeof body[field] !== "string")) return null;
  if (
    (requireAll && requiredFields.some((field) => !values[field])) ||
    (fields.includes("branch_name") && (!values.branch_name || values.branch_name.length > 120)) ||
    (fields.includes("branch_code") && (!branchCodePattern.test(values.branch_code) || values.branch_code.length > 30)) ||
    (fields.includes("phone") && (!values.phone || values.phone.length > 30)) ||
    (fields.includes("email") && (values.email.length > 254 || (values.email && !emailPattern.test(values.email)))) ||
    (fields.includes("gstin") && values.gstin && !gstinPattern.test(values.gstin)) ||
    (fields.includes("address_line1") && (!values.address_line1 || values.address_line1.length > 200)) ||
    (fields.includes("address_line2") && values.address_line2.length > 200) ||
    (fields.includes("city") && (!values.city || values.city.length > 100)) ||
    (fields.includes("state") && (!values.state || values.state.length > 100)) ||
    (fields.includes("pincode") && !pincodePattern.test(values.pincode)) ||
    (fields.includes("country") && (!values.country || values.country.length > 100))
  ) return null;

  return Object.fromEntries(fields.map((field) => [field, values[field]]));
}

function taxUpdates(body, requireAll = false) {
  if (!hasOnlyFields(body, taxFields)) return null;
  const values = {
    tax_code: cleanString(body.tax_code).toUpperCase(),
    tax_name: cleanString(body.tax_name),
    tax_type: cleanString(body.tax_type).toUpperCase(),
    tax_rate: cleanString(body.tax_rate),
    cess_rate: body.cess_rate === undefined ? "0" : cleanString(body.cess_rate),
    is_tax_inclusive: body.is_tax_inclusive,
    effective_from: body.effective_from ? new Date(body.effective_from) : null,
    effective_to: body.effective_to ? new Date(body.effective_to) : null,
  };
  const fields = requireAll ? taxFields : taxFields.filter((field) => body[field] !== undefined);

  if (!fields.length ||
    (requireAll && (!values.tax_code || !values.tax_name || !values.tax_type || !values.tax_rate || typeof values.is_tax_inclusive !== "boolean" || !values.effective_from)) ||
    (fields.includes("tax_code") && (!values.tax_code || values.tax_code.length > 40)) ||
    (fields.includes("tax_name") && (!values.tax_name || values.tax_name.length > 120)) ||
    (fields.includes("tax_type") && !TAX_TYPES.includes(values.tax_type)) ||
    (fields.includes("tax_rate") && !decimalPattern.test(values.tax_rate)) ||
    (fields.includes("cess_rate") && !decimalPattern.test(values.cess_rate)) ||
    (fields.includes("is_tax_inclusive") && typeof values.is_tax_inclusive !== "boolean") ||
    (fields.includes("effective_from") && Number.isNaN(values.effective_from?.getTime())) ||
    (fields.includes("effective_to") && body.effective_to !== null && (!values.effective_to || Number.isNaN(values.effective_to.getTime()))) ||
    (values.effective_to && values.effective_from && values.effective_to <= values.effective_from)
  ) return null;

  return Object.fromEntries(fields.map((field) => [field, values[field]]));
}

function hsnSacUpdates(body, requireAll = false) {
  if (!hasOnlyFields(body, hsnSacFields)) return null;
  const values = {
    code: cleanString(body.code).toUpperCase(),
    code_type: cleanString(body.code_type).toUpperCase(),
    description: cleanString(body.description),
    default_tax_id: body.default_tax_id || "",
  };
  const fields = requireAll ? hsnSacFields : hsnSacFields.filter((field) => body[field] !== undefined);
  if (!fields.length ||
    (requireAll && (!values.code || !values.code_type || !values.description || !values.default_tax_id)) ||
    (fields.includes("code") && (!values.code || values.code.length > 20)) ||
    (fields.includes("code_type") && !HSN_SAC_TYPES.includes(values.code_type)) ||
    (fields.includes("description") && (!values.description || values.description.length > 500)) ||
    (fields.includes("default_tax_id") && values.default_tax_id && !mongoose.isObjectIdOrHexString(values.default_tax_id))
  ) return null;
  return Object.fromEntries(fields.map((field) => [field, values[field]]));
}

function taxResponse(tax) {
  const value = tax.toObject ? tax.toObject() : tax;
  return { ...value, tax_rate: value.tax_rate?.toString(), cess_rate: value.cess_rate?.toString() };
}

function hsnSacResponse(record) {
  const value = record.toObject ? record.toObject() : record;
  const tax = value.default_tax_id;
  return {
    ...value,
    default_tax_id: tax && typeof tax === "object" ? {
      ...tax,
      tax_rate: tax.tax_rate?.toString(),
    } : tax,
  };
}

function requireAdmin(req, res, next) {
  if (req.membership.role !== "admin") {
    return res.status(403).json({ message: "Company admin access required" });
  }
  next();
}

function requireActiveCompany(req, res, next) {
  if (!req.company.is_active) {
    return res.status(409).json({ message: "Reactivate the company before changing its branches" });
  }
  next();
}

router.use(requireAuth);

router.param("companyId", async (req, res, next, companyId) => {
  if (!mongoose.isObjectIdOrHexString(companyId)) {
    return res.status(400).json({ message: "Invalid company ID" });
  }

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
  next();
});

router.param("branchId", async (req, res, next, branchId) => {
  if (!mongoose.isObjectIdOrHexString(branchId)) {
    return res.status(400).json({ message: "Invalid branch ID" });
  }

  const branch = await Branch.findOne({ _id: branchId, company_id: req.company._id });
  if (!branch) return res.status(404).json({ message: "Branch not found" });
  if (
    req.membership.role !== "admin" &&
    !req.membership.branch_ids.some((id) => id.equals(branch._id))
  ) {
    return res.status(404).json({ message: "Branch not found" });
  }

  req.branch = branch;
  next();
});

router.param("taxId", async (req, res, next, taxId) => {
  if (!mongoose.isObjectIdOrHexString(taxId)) {
    return res.status(400).json({ message: "Invalid tax ID" });
  }
  const tax = await Tax.findOne({ _id: taxId, company_id: req.company._id });
  if (!tax) return res.status(404).json({ message: "Tax configuration not found" });
  req.tax = tax;
  next();
});

router.param("hsnSacId", async (req, res, next, hsnSacId) => {
  if (!mongoose.isObjectIdOrHexString(hsnSacId)) return res.status(400).json({ message: "Invalid HSN/SAC ID" });
  const hsnSac = await HsnSac.findOne({ _id: hsnSacId, company_id: req.company._id });
  if (!hsnSac) return res.status(404).json({ message: "HSN/SAC record not found" });
  req.hsnSac = hsnSac;
  next();
});

router.get("/", async (req, res) => {
  const memberships = await CompanyUser.find({ user_id: req.user._id, is_active: true }).lean();
  const membershipByCompany = new Map(memberships.map((membership) => [String(membership.company_id), membership]));
  const companies = await Company.find({ _id: { $in: memberships.map((membership) => membership.company_id) } })
    .sort({ company_name: 1 })
    .lean();

  return res.json({
    companies: companies.map((company) => ({
      ...company,
      role: membershipByCompany.get(String(company._id)).role,
    })),
  });
});

router.post("/", async (req, res) => {
  const body = req.body ?? {};
  const company = companyUpdates(Object.fromEntries(companyFields.map((field) => [field, body[field]])), true);
  const branch = branchUpdates({
    branch_name: "Main Branch",
    branch_code: "MAIN",
    phone: body.phone,
    email: body.email,
    gstin: body.gstin,
    address_line1: body.address_line1,
    address_line2: body.address_line2,
    city: body.city,
    state: body.state,
    pincode: body.pincode,
    country: body.country,
  }, true);
  const allowedFields = [...companyFields, "gstin", "address_line1", "address_line2", "city", "state", "pincode", "country"];

  if (!company || !branch || !hasOnlyFields(body, allowedFields)) {
    return res.status(400).json({
      message: "Enter valid company details, phone, and a complete Main Branch address",
    });
  }

  const session = await mongoose.startSession();
  let createdCompany;
  let mainBranch;
  let membership;

  try {
    await session.withTransaction(async () => {
      [createdCompany] = await Company.create([company], { session });
      [mainBranch] = await Branch.create([{ ...branch, company_id: createdCompany._id, is_default: true }], { session });
      [membership] = await CompanyUser.create([{
        company_id: createdCompany._id,
        user_id: req.user._id,
        role: "admin",
      }], { session });
    });

    return res.status(201).json({ company: createdCompany, main_branch: mainBranch, membership });
  } finally {
    await session.endSession();
  }
});

router.get("/:companyId", (req, res) => {
  res.json({ company: req.company, role: req.membership.role });
});

router.patch("/:companyId", requireAdmin, async (req, res) => {
  const updates = companyUpdates(req.body ?? {});
  if (!updates) return res.status(400).json({ message: "Enter valid company fields to update" });

  Object.assign(req.company, updates);
  await req.company.save();
  return res.json({ company: req.company });
});

router.patch("/:companyId/status", requireAdmin, async (req, res) => {
  if (!hasOnlyFields(req.body, ["is_active"]) || typeof req.body.is_active !== "boolean") {
    return res.status(400).json({ message: "is_active must be a boolean" });
  }

  req.company.is_active = req.body.is_active;
  await req.company.save();
  return res.json({ company: req.company });
});

router.get("/:companyId/branches", async (req, res) => {
  const filter = { company_id: req.company._id };
  if (req.membership.role !== "admin") filter._id = { $in: req.membership.branch_ids };
  const branches = await Branch.find(filter).sort({ is_default: -1, branch_name: 1 });
  return res.json({ branches });
});

router.post("/:companyId/branches", requireAdmin, requireActiveCompany, async (req, res) => {
  const updates = branchUpdates(req.body ?? {}, true);
  if (!updates) return res.status(400).json({ message: "Enter valid branch details and a complete address" });

  const branch = await Branch.create({ ...updates, company_id: req.company._id, is_default: false });
  return res.status(201).json({ branch });
});

router.get("/:companyId/branches/:branchId", (req, res) => {
  res.json({ branch: req.branch });
});

router.patch("/:companyId/branches/:branchId", requireAdmin, requireActiveCompany, async (req, res) => {
  const updates = branchUpdates(req.body ?? {});
  if (!updates) return res.status(400).json({ message: "Enter valid branch fields to update" });

  Object.assign(req.branch, updates);
  await req.branch.save();
  return res.json({ branch: req.branch });
});

router.patch("/:companyId/branches/:branchId/status", requireAdmin, requireActiveCompany, async (req, res) => {
  if (!hasOnlyFields(req.body, ["is_active"]) || typeof req.body.is_active !== "boolean") {
    return res.status(400).json({ message: "is_active must be a boolean" });
  }

  const isActive = req.body.is_active;
  if (!isActive && req.branch.is_default) {
    return res.status(409).json({ message: "Make another active branch the default before deactivating this branch" });
  }
  if (!isActive && req.branch.is_active) {
    const activeBranchCount = await Branch.countDocuments({ company_id: req.company._id, is_active: true });
    if (activeBranchCount <= 1) {
      return res.status(409).json({ message: "A company must have at least one active branch" });
    }
  }

  req.branch.is_active = isActive;
  await req.branch.save();
  return res.json({ branch: req.branch });
});

router.patch("/:companyId/branches/:branchId/default", requireAdmin, requireActiveCompany, async (req, res) => {
  if (!hasOnlyFields(req.body ?? {}, [])) {
    return res.status(400).json({ message: "This action does not accept request fields" });
  }
  if (!req.branch.is_active) {
    return res.status(409).json({ message: "An inactive branch cannot be made the default" });
  }
  if (req.branch.is_default) return res.json({ branch: req.branch });

  const session = await mongoose.startSession();
  let branch;
  try {
    await session.withTransaction(async () => {
      await Branch.updateOne(
        { company_id: req.company._id, is_default: true },
        { $set: { is_default: false } },
        { session },
      );
      branch = await Branch.findOneAndUpdate(
        { _id: req.branch._id, company_id: req.company._id, is_active: true },
        { $set: { is_default: true } },
        { returnDocument: "after", runValidators: true, session },
      );
      if (!branch) {
        const error = new Error("An inactive branch cannot be made the default");
        error.status = 409;
        throw error;
      }
    });
    return res.json({ branch });
  } finally {
    await session.endSession();
  }
});

router.get("/:companyId/taxes", async (req, res) => {
  const taxes = await Tax.find({ company_id: req.company._id }).sort({ tax_name: 1 });
  return res.json({ taxes: taxes.map(taxResponse) });
});

router.post("/:companyId/taxes", requireAdmin, requireActiveCompany, async (req, res) => {
  const updates = taxUpdates(req.body ?? {}, true);
  if (!updates) return res.status(400).json({ message: "Enter valid tax details" });
  const tax = await Tax.create({ ...updates, company_id: req.company._id });
  return res.status(201).json({ tax: taxResponse(tax) });
});

router.patch("/:companyId/taxes/:taxId", requireAdmin, requireActiveCompany, async (req, res) => {
  const updates = taxUpdates(req.body ?? {});
  if (!updates) return res.status(400).json({ message: "Enter valid tax fields to update" });
  Object.assign(req.tax, updates);
  if (req.tax.effective_to && req.tax.effective_to <= req.tax.effective_from) return res.status(400).json({ message: "effective_to must be after effective_from" });
  await req.tax.save();
  return res.json({ tax: taxResponse(req.tax) });
});

router.patch("/:companyId/taxes/:taxId/status", requireAdmin, requireActiveCompany, async (req, res) => {
  if (!hasOnlyFields(req.body, ["is_active"]) || typeof req.body.is_active !== "boolean") return res.status(400).json({ message: "is_active must be a boolean" });
  if (!req.body.is_active && req.tax.is_default) req.tax.is_default = false;
  req.tax.is_active = req.body.is_active;
  await req.tax.save();
  return res.json({ tax: taxResponse(req.tax) });
});

router.patch("/:companyId/taxes/:taxId/default", requireAdmin, requireActiveCompany, async (req, res) => {
  if (!hasOnlyFields(req.body ?? {}, [])) return res.status(400).json({ message: "This action does not accept request fields" });
  if (!req.tax.is_active) return res.status(409).json({ message: "An inactive tax cannot be the default" });
  const session = await mongoose.startSession();
  let tax;
  try {
    await session.withTransaction(async () => {
      await Tax.updateMany({ company_id: req.company._id, is_default: true }, { $set: { is_default: false } }, { session });
      tax = await Tax.findOneAndUpdate({ _id: req.tax._id, is_active: true }, { $set: { is_default: true } }, { returnDocument: "after", session });
      if (!tax) throw Object.assign(new Error("An inactive tax cannot be the default"), { status: 409 });
    });
    return res.json({ tax: taxResponse(tax) });
  } finally { await session.endSession(); }
});

router.get("/:companyId/hsn-sac", async (req, res) => {
  const hsnSacs = await HsnSac.find({ company_id: req.company._id }).populate("default_tax_id", "tax_code tax_name tax_rate").sort({ code_type: 1, code: 1 });
  return res.json({ hsn_sacs: hsnSacs.map(hsnSacResponse) });
});

router.post("/:companyId/hsn-sac", requireAdmin, requireActiveCompany, async (req, res) => {
  const updates = hsnSacUpdates(req.body ?? {}, true);
  if (!updates) return res.status(400).json({ message: "Enter valid HSN/SAC details" });
  if (!await Tax.exists({ _id: updates.default_tax_id, company_id: req.company._id })) return res.status(400).json({ message: "Default tax must belong to this company" });
  const hsnSac = await HsnSac.create({ ...updates, company_id: req.company._id });
  return res.status(201).json({ hsn_sac: hsnSac });
});

router.patch("/:companyId/hsn-sac/:hsnSacId", requireAdmin, requireActiveCompany, async (req, res) => {
  const updates = hsnSacUpdates(req.body ?? {});
  if (!updates) return res.status(400).json({ message: "Enter valid HSN/SAC fields to update" });
  if (updates.default_tax_id && !await Tax.exists({ _id: updates.default_tax_id, company_id: req.company._id })) return res.status(400).json({ message: "Default tax must belong to this company" });
  Object.assign(req.hsnSac, updates);
  await req.hsnSac.save();
  return res.json({ hsn_sac: req.hsnSac });
});

router.patch("/:companyId/hsn-sac/:hsnSacId/status", requireAdmin, requireActiveCompany, async (req, res) => {
  if (!hasOnlyFields(req.body, ["is_active"]) || typeof req.body.is_active !== "boolean") return res.status(400).json({ message: "is_active must be a boolean" });
  req.hsnSac.is_active = req.body.is_active;
  await req.hsnSac.save();
  return res.json({ hsn_sac: req.hsnSac });
});

router.use((error, _req, res, next) => {
  if (error?.status) {
    return res.status(error.status).json({ message: error.message });
  }
  if (error?.code === 11000) {
    return res.status(409).json({ message: "A record with that company-specific value already exists" });
  }
  if (error instanceof mongoose.Error.ValidationError) {
    return res.status(400).json({ message: "Request validation failed" });
  }
  next(error);
});

export default router;

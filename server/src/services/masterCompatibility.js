import Company from "../models/Company.js";
import Branch from "../models/Branch.js";
import { createCompanySchema } from "../validators/companyValidator.js";
import { createBranchSchema } from "../validators/branchValidator.js";

// Raw reads deliberately avoid Mongoose defaults hiding missing legacy fields.
export async function inspectMasterCompatibility() {
  const companies = await Company.collection.find({}).toArray();
  const branches = await Branch.collection.find({}).toArray();
  const issues = [];
  const names = new Set();
  const codes = new Set();
  const registrations = new Map();
  const canonicalAddress = (v) => v && v.state === "kerala" && v.country === "india";
  for (const company of companies) {
    const { company_name, business_type, phone, email, website, address, logo } = company;
    if (!createCompanySchema.safeParse({ company_name, business_type, phone, email, website, address, logo }).success)
      issues.push({ collection: "companies", id: String(company._id), reason: "Invalid or incomplete master fields" });
    if (!canonicalAddress(address)) issues.push({ collection: "companies", id: String(company._id), reason: "Address state/country require reviewed normalization" });
    const maximum = Math.max(0, ...branches.filter((b) => String(b.company_id) === String(company._id))
      .map((b) => /^BR\d+$/.test(b.branch_code) ? Number(b.branch_code.slice(2)) : 0));
    if (!Number.isSafeInteger(company.branch_sequence) || company.branch_sequence < maximum)
      issues.push({ collection: "companies", id: String(company._id), reason: "Sequence requires reviewed initialization; retain all existing codes" });
  }
  for (const branch of branches) {
    const { branch_name, phone, email, address, gstin, gst_registration_type } = branch;
    const issue = (reason) => issues.push({ collection: "branches", id: String(branch._id), reason });
    if (!createBranchSchema.safeParse({ branch_name, phone, email, address, gstin, gst_registration_type }).success || !gst_registration_type)
      issue("Invalid fields, legacy address, or missing explicit GST registration type");
    if (!canonicalAddress(address)) issue("Address state/country require reviewed normalization");
    if (gstin && gstin !== gstin.trim().toUpperCase()) issue("GSTIN requires reviewed normalization");
    if (["address_line1", "address_line2", "city", "state", "pincode", "country"].some((key) => key in branch))
      issue("Flattened address requires lossless reviewed migration, including address_line2");
    const name = `${branch.company_id}:${branch_name?.trim().toLowerCase()}`;
    if (names.has(name)) issue("Duplicate case-insensitive branch name");
    names.add(name);
    const code = `${branch.company_id}:${branch.branch_code}`;
    if (!branch.branch_code || codes.has(code)) issue("Missing or duplicate branch code");
    codes.add(code);
    if (!companies.some((c) => String(c._id) === String(branch.company_id))) issue("Missing referenced company");
    if (gstin) {
      const key = `${branch.company_id}:${gstin.trim().toUpperCase()}`;
      if (registrations.has(key) && registrations.get(key) !== gst_registration_type) issue("Conflicting GST registration types");
      registrations.set(key, gst_registration_type);
    }
  }
  return issues;
}

export async function ensureMasterIndexes() {
  const issues = await inspectMasterCompatibility();
  if (issues.length) throw new Error(`Master migration required before startup: ${JSON.stringify(issues)}`);
  await Branch.createIndexes();
}

import mongoose from "mongoose";
import Branch from "../models/Branch.js";
import Company from "../models/Company.js";
import CompanyUser from "../models/CompanyUser.js";

export async function listCompanies(userId) {
  const [memberships, allMemberships] = await Promise.all([
    CompanyUser.find({ user_id: userId, is_active: true }).lean(),
    CompanyUser.find({ user_id: userId }).select("company_id role is_active").lean(),
  ]);
  const membershipByCompany = new Map(memberships.map((membership) => [String(membership.company_id), membership]));
  const companies = await Company.find({ _id: { $in: memberships.map((membership) => membership.company_id) } })
    .sort({ company_name: 1 })
    .lean();

  return {
    companies: companies.map((company) => ({
      ...company,
      role: membershipByCompany.get(String(company._id)).role,
    })),
    canCreateCompany: await canCreateCompany(allMemberships),
  };
}

export async function createCompany(company, branch, userId) {
  const session = await mongoose.startSession();
  let createdCompany;
  let mainBranch;
  let membership;

  try {
    await session.withTransaction(async () => {
      const memberships = await CompanyUser.find({ user_id: userId })
        .select("company_id role is_active")
        .session(session)
        .lean();
      if (!await canCreateCompany(memberships, session)) {
        const error = new Error("Active company admin access is required to create another company");
        error.status = 403;
        throw error;
      }
      [createdCompany] = await Company.create([{ ...company, branch_sequence: 1 }], { session });
      [mainBranch] = await Branch.create([{ ...branch, branch_code: "BR001", company_id: createdCompany._id, is_default: true }], { session });
      [membership] = await CompanyUser.create([{
        company_id: createdCompany._id,
        user_id: userId,
        role: "admin",
      }], { session });
    });
    return { company: createdCompany, main_branch: mainBranch, membership };
  } finally {
    await session.endSession();
  }
}

async function canCreateCompany(memberships, session) {
  if (memberships.length === 0) return true;
  const adminCompanyIds = memberships
    .filter((membership) => membership.is_active && membership.role === "admin")
    .map((membership) => membership.company_id);
  if (adminCompanyIds.length === 0) return false;
  const query = Company.exists({ _id: { $in: adminCompanyIds }, is_active: true });
  if (session) query.session(session);
  return Boolean(await query);
}

export async function updateCompany(company, updates) {
  if (updates.address) updates = { ...updates, address: { ...company.address.toObject(), ...updates.address } };
  Object.assign(company, updates);
  await company.save();
  return company;
}

export async function setCompanyStatus(company, isActive) {
  company.is_active = isActive;
  await company.save();
  return company;
}

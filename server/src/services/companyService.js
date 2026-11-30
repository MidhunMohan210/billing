import mongoose from "mongoose";
import Branch from "../models/Branch.js";
import Company from "../models/Company.js";
import CompanyUser from "../models/CompanyUser.js";

export async function listCompanies(userId) {
  const memberships = await CompanyUser.find({ user_id: userId, is_active: true }).lean();
  const membershipByCompany = new Map(memberships.map((membership) => [String(membership.company_id), membership]));
  const companies = await Company.find({ _id: { $in: memberships.map((membership) => membership.company_id) } })
    .sort({ company_name: 1 })
    .lean();

  return companies.map((company) => ({
    ...company,
    role: membershipByCompany.get(String(company._id)).role,
  }));
}

export async function createCompany(company, branch, userId) {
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
        user_id: userId,
        role: "admin",
      }], { session });
    });
    return { company: createdCompany, main_branch: mainBranch, membership };
  } finally {
    await session.endSession();
  }
}

export async function updateCompany(company, updates) {
  Object.assign(company, updates);
  await company.save();
  return company;
}

export async function setCompanyStatus(company, isActive) {
  company.is_active = isActive;
  await company.save();
  return company;
}

import mongoose from "mongoose";
import { createCompany, listCompanies, setCompanyStatus, updateCompany } from "../services/companyService.js";

export async function index(req, res, next) {
  try {
    const { companies, canCreateCompany } = await listCompanies(req.user._id);
    return res.json({ companies, can_create_company: canCreateCompany });
  } catch (error) {
    return next(error);
  }
}

export async function create(req, res, next) {
  try {
    const { company, branch } = req.validatedBody;
    return res.status(201).json(await createCompany(company, branch, req.user._id));
  } catch (error) {
    return next(error);
  }
}

export function show(req, res) {
  return res.json({ company: req.company, role: req.membership.role });
}

export async function update(req, res, next) {
  try {
    return res.json({ company: await updateCompany(req.company, req.validatedBody) });
  } catch (error) {
    return next(error);
  }
}

export async function setStatus(req, res, next) {
  try {
    return res.json({ company: await setCompanyStatus(req.company, req.validatedBody.is_active) });
  } catch (error) {
    return next(error);
  }
}

export function handleError(error, _req, res, next) {
  if (error?.status) return res.status(error.status).json({ message: error.message });
  if (error?.code === 11000) {
    return res.status(409).json({ message: "A record with that company-specific value already exists" });
  }
  if (error instanceof mongoose.Error.ValidationError) {
    return res.status(400).json({ message: "Request validation failed" });
  }
  next(error);
}

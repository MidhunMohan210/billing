import mongoose from "mongoose";
import { z } from "zod";
import { DEFAULT_COUNTRY } from "../constants/branch.js";
import { emailPattern, gstinPattern, pincodePattern } from "../constants/validationPatterns.js";

const branchCodePattern = /^[A-Z0-9_-]+$/;

const required = (max) => z.string().trim().min(1).max(max);
const optional = (max) => z.string().trim().max(max);
const email = optional(254).refine((value) => !value || emailPattern.test(value)).transform((value) => value.toLowerCase());
const gstin = z.string().trim().toUpperCase().refine((value) => !value || gstinPattern.test(value));
const branchCode = z.string().trim().toUpperCase().min(1).max(30).regex(branchCodePattern);
const fields = {
  branch_name: required(120),
  branch_code: branchCode,
  phone: required(30),
  email,
  gstin,
  address_line1: required(200),
  address_line2: optional(200),
  city: required(100),
  state: required(100),
  pincode: z.string().trim().regex(pincodePattern),
  country: required(100),
};

export const branchIdSchema = z.string().refine((value) => mongoose.isObjectIdOrHexString(value));

export const createBranchSchema = z.strictObject({
  ...fields,
  email: email.optional().default(""),
  gstin: gstin.optional().default(""),
  address_line2: fields.address_line2.optional().default(""),
  country: z.string().trim().transform((value) => value || DEFAULT_COUNTRY).optional().default(DEFAULT_COUNTRY),
});

export const updateBranchSchema = z.strictObject(
  Object.fromEntries(Object.entries(fields).map(([field, schema]) => [field, schema.optional()])),
).refine((values) => Object.keys(values).length > 0);

export const branchStatusSchema = z.strictObject({ is_active: z.boolean() });
export const branchDefaultSchema = z.strictObject({});

import mongoose from "mongoose";
import { z } from "zod";
import { BUSINESS_TYPES } from "../constants/company.js";
import { address, updateAddress, requiredText, phone, email, website } from "./masterFields.js";
import { createBranchSchema, gstFields } from "./branchValidator.js";
const fields = { company_name: requiredText(120), business_type: z.enum(BUSINESS_TYPES), phone, email, website, address,
  logo: z.string().trim().max(2048) };
export const companyIdSchema = z.string().refine((v) => mongoose.isObjectIdOrHexString(v));
export const createCompanySchema = z.strictObject({ ...fields, email: email.optional().default(""),
  website: website.optional().default(""), logo: fields.logo.optional().default(""),
  main_branch: z.strictObject({ address: address.optional(), gstin: gstFields.gstin.optional(),
    gst_registration_type: gstFields.gst_registration_type.optional() }).optional().default({}),
}).transform((values, context) => {
  const { main_branch, ...company } = values;
  const result = createBranchSchema.safeParse({ branch_name: "Main Branch", phone: values.phone,
    email: values.email, ...main_branch, address: main_branch.address ?? values.address });
  if (!result.success) { context.addIssue({ code: "custom", message: "Invalid Main Branch" }); return z.NEVER; }
  return { company, branch: result.data };
});
export const updateCompanySchema = z.strictObject({
  ...Object.fromEntries(Object.entries(fields).map(([key, schema]) => [key, schema.optional()])),
  address: updateAddress.optional(),
}).refine((v) => Object.keys(v).length > 0);
export const companyStatusSchema = z.strictObject({ is_active: z.boolean() });

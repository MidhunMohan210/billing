import mongoose from "mongoose";
import { z } from "zod";
import { emailPattern } from "../constants/validationPatterns.js";
import { createBranchSchema } from "./branchValidator.js";

const required = (max) => z.string().trim().min(1).max(max);
const email = z.string().trim().toLowerCase().max(254).refine((value) => !value || emailPattern.test(value));
const fields = {
  company_name: required(120),
  business_type: required(100),
  phone: required(30),
  email,
};

export const companyIdSchema = z.string().refine((value) => mongoose.isObjectIdOrHexString(value));

export const createCompanySchema = z.strictObject({
  ...fields,
  email: email.optional().default(""),
  gstin: z.string().optional(),
  address_line1: z.string().optional(),
  address_line2: z.string().optional(),
  city: z.string().optional(),
  state: z.string().optional(),
  pincode: z.string().optional(),
  country: z.string().optional(),
}).transform((values, context) => {
  const branch = createBranchSchema.safeParse(mainBranch(values));
  if (!branch.success) {
    context.addIssue({ code: "custom", message: "Invalid Main Branch" });
    return z.NEVER;
  }
  const { company_name, business_type, phone, email } = values;
  return {
    company: { company_name, business_type, phone, email },
    branch: branch.data,
  };
});

function mainBranch(values) {
  return {
    branch_name: "Main Branch",
    branch_code: "MAIN",
    phone: values.phone,
    email: values.email,
    gstin: values.gstin,
    address_line1: values.address_line1,
    address_line2: values.address_line2,
    city: values.city,
    state: values.state,
    pincode: values.pincode,
    country: values.country,
  };
}

export const updateCompanySchema = z.strictObject({
  company_name: fields.company_name.optional(),
  business_type: fields.business_type.optional(),
  phone: fields.phone.optional(),
  email: fields.email.optional(),
}).refine((values) => Object.keys(values).length > 0);

export const companyStatusSchema = z.strictObject({ is_active: z.boolean() });

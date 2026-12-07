import mongoose from "mongoose";
import { z } from "zod";
import { address, updateAddress, requiredText, phone, email } from "./masterFields.js";
import { gstinPattern } from "../constants/validationPatterns.js";
export const gstFields = {
  gst_registration_type: z.enum(["unregistered", "regular", "composition"]),
  gstin: z.string().trim().toUpperCase().refine((v) => !v || (v.startsWith("32") && gstinPattern.test(v))),
};
export function validGst(v) { return v.gst_registration_type === "unregistered" ? !v.gstin : Boolean(v.gstin); }
const fields = { branch_name: requiredText(120), phone, email, address, ...gstFields };
export const branchIdSchema = z.string().refine((v) => mongoose.isObjectIdOrHexString(v));
export const createBranchSchema = z.strictObject({ ...fields, email: email.optional().default(""),
  gst_registration_type: gstFields.gst_registration_type.optional().default("unregistered"),
  gstin: gstFields.gstin.optional().default(""),
}).refine(validGst, "GSTIN must match the registration type");
export const updateBranchSchema = z.strictObject({
  ...Object.fromEntries(Object.entries(fields).map(([key, schema]) => [key, schema.optional()])),
  address: updateAddress.optional(),
}).refine((v) => Object.keys(v).length > 0);
export const branchStatusSchema = z.strictObject({ is_active: z.boolean() });
export const branchDefaultSchema = z.strictObject({});

import { z } from "zod";
import { BUSINESS_TYPES } from "@/constants/businessTypes";
import { addressSchema, emptyAddress, requiredText, phone, email, website, gstFields, validateGst } from "./masterFields";

export const companySchema = z.strictObject({ company_name: requiredText("Company name", 120),
  business_type: z.enum(BUSINESS_TYPES, { error: "Select a business type." }), phone, email, website, address: addressSchema });
const mainBranchSchema = z.strictObject({ ...gstFields, address: z.unknown().optional() }).superRefine(validateGst);
export const createCompanySchema = companySchema.extend({
  same_as_company_address: z.boolean(), main_branch: mainBranchSchema,
}).superRefine((values, context) => {
  if (!values.same_as_company_address) {
    const result = addressSchema.safeParse(values.main_branch.address);
    if (!result.success) for (const issue of result.error.issues)
      context.addIssue({ ...issue, path: ["main_branch", "address", ...issue.path] });
  }
}).transform(({ same_as_company_address, main_branch, ...company }) => ({ ...company,
  main_branch: { ...main_branch, address: same_as_company_address ? { ...company.address } : addressSchema.parse(main_branch.address) },
}));
export const emptyCompanyForm = { company_name: "", business_type: "", phone: "", email: "", website: "",
  address: emptyAddress, same_as_company_address: true,
  main_branch: { address: emptyAddress, gst_registration_type: "unregistered", gstin: "" } };
export function companyFormValues(company) {
  return { company_name: company.company_name, business_type: company.business_type, phone: company.phone,
    email: company.email ?? "", website: company.website ?? "", address: { ...emptyAddress, ...company.address } };
}

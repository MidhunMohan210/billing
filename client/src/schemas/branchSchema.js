import { z } from "zod";
import { addressSchema, emptyAddress, requiredText, phone, email, gstFields, validateGst } from "./masterFields";

export const branchSchema = z.strictObject({ branch_name: requiredText("Branch name", 120), phone, email,
  address: addressSchema, ...gstFields }).superRefine(validateGst);
export const emptyBranchForm = { branch_name: "", phone: "", email: "", address: emptyAddress,
  gst_registration_type: "unregistered", gstin: "" };
export function branchFormValues(branch) {
  return { branch_name: branch.branch_name, phone: branch.phone, email: branch.email ?? "",
    address: { ...emptyAddress, ...branch.address }, gst_registration_type: branch.gst_registration_type,
    gstin: branch.gstin ?? "" };
}

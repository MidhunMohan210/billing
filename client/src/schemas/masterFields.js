import { z } from "zod";

export const requiredText = (label, max) => z.string().trim().min(1, `${label} is required.`).max(max, `${label} must be at most ${max} characters.`);
export const phone = z.string().trim().max(30, "Phone must be at most 30 characters.").transform((value) => {
  if (!/^\+?[\d\s().-]+$/.test(value)) return "";
  if (value.startsWith("+") && !/^\+91[\s(.-]*\d/.test(value)) return "";
  let digits = value.replace(/[^\d]/g, "");
  if (digits.startsWith("0091")) digits = digits.slice(4);
  else if (digits.length === 12 && digits.startsWith("91")) digits = digits.slice(2);
  else if (digits.length === 11 && digits.startsWith("0")) digits = digits.slice(1);
  return /^(?:[6-9]\d{9}|[2-8]\d{1,3}[2-6]\d{5,7})$/.test(digits) && digits.length === 10 ? digits : "";
}).pipe(z.string().min(10, "Enter a valid Indian mobile or landline number."));
export const email = z.string().trim().toLowerCase().max(254, "Email must be at most 254 characters.")
  .refine((v) => !v || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v), "Enter a valid email.");
export const website = z.string().trim().transform((v) => v && (!/^[a-z][a-z\d+.-]*:/i.test(v) || /^[^/:]+:\d+(?:\/|$)/.test(v)) ? `https://${v}` : v)
  .pipe(z.string().max(2048, "Website must be at most 2048 characters.").refine((v) => {
    if (!v) return true;
    try {
      const url = new URL(v);
      const fullDomain = /^(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+(?:[a-z]{2,63}|xn--[a-z0-9-]{1,59})$/i;
      return ["http:", "https:"].includes(url.protocol) && url.hostname.length <= 253 &&
        fullDomain.test(url.hostname) && !url.username && !url.password;
    } catch { return false; }
  }, "Enter a full domain such as example.com, using HTTP or HTTPS."));
const fixed = (value) => z.string().trim().toLowerCase().pipe(z.literal(value)).optional().default(value);
export const addressSchema = z.strictObject({
  line: requiredText("Address line", 200), city: requiredText("City", 100),
  pincode: z.string().trim().regex(/^[1-9][0-9]{5}$/, "Enter a valid 6-digit PIN code."),
  state: fixed("kerala"), country: fixed("india"),
});
export const emptyAddress = { line: "", city: "", pincode: "", state: "kerala", country: "india" };
export const gstFields = {
  gst_registration_type: z.enum(["unregistered", "regular", "composition"]),
  gstin: z.string().trim().toUpperCase().refine((v) => !v || /^32[A-Z]{5}[0-9]{4}[A-Z][1-9A-Z]Z[0-9A-Z]$/.test(v), "Enter a valid 15-character Kerala GSTIN starting with 32."),
};
export function validateGst(values, context) {
  if (values.gst_registration_type === "unregistered" ? Boolean(values.gstin) : !values.gstin)
    context.addIssue({ code: "custom", path: ["gstin"], message: values.gst_registration_type === "unregistered" ? "GSTIN must be empty for Unregistered." : "GSTIN is required." });
}

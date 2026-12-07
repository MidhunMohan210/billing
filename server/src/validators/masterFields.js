import { z } from "zod";
import { emailPattern } from "../constants/validationPatterns.js";
export const requiredText = (max) => z.string().trim().min(1).max(max);
export function normalizePhone(value) {
  if (!/^\+?[\d\s().-]+$/.test(value)) return "";
  if (value.startsWith("+") && !/^\+91[\s(.-]*\d/.test(value)) return "";
  let digits = value.replace(/[^\d]/g, "");
  if (digits.startsWith("0091")) digits = digits.slice(4);
  else if (digits.length === 12 && digits.startsWith("91")) digits = digits.slice(2);
  else if (digits.length === 11 && digits.startsWith("0")) digits = digits.slice(1);
  return /^(?:[6-9]\d{9}|[2-8]\d{1,3}[2-6]\d{5,7})$/.test(digits) && digits.length === 10 ? digits : "";
}
export const phone = z.string().trim().max(30).transform(normalizePhone).pipe(z.string().min(10));
export const email = z.string().trim().toLowerCase().max(254).refine((v) => !v || emailPattern.test(v));
export const website = z.string().trim().transform((v) => v && (!/^[a-z][a-z\d+.-]*:/i.test(v) || /^[^/:]+:\d+(?:\/|$)/.test(v)) ? `https://${v}` : v)
  .pipe(z.string().max(2048).refine((v) => {
    if (!v) return true;
    try {
      const url = new URL(v);
      const fullDomain = /^(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+(?:[a-z]{2,63}|xn--[a-z0-9-]{1,59})$/i;
      return ["http:", "https:"].includes(url.protocol) && url.hostname.length <= 253 &&
        fullDomain.test(url.hostname) && !url.username && !url.password;
    } catch { return false; }
  }));
const fixed = (value) => z.string().trim().toLowerCase().pipe(z.literal(value)).optional().default(value);
export const address = z.strictObject({ line: requiredText(200), city: requiredText(100),
  state: fixed("kerala"), pincode: z.string().trim().regex(/^[1-9][0-9]{5}$/), country: fixed("india") });
export const updateAddress = address.partial();

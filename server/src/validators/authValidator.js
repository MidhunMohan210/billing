import { z } from "zod";
import { emailPattern, mobilePattern } from "../constants/validationPatterns.js";

const email = z.string().trim().toLowerCase().max(254).regex(emailPattern);

export const registerSchema = z.object({
  name: z.string().trim().min(1).max(100),
  email,
  phone: z.string().trim().regex(mobilePattern),
  password: z.string().min(8).refine((value) => Buffer.byteLength(value, "utf8") <= 72),
});

export const loginSchema = z.object({
  email,
  password: z.string().min(1).refine((value) => Buffer.byteLength(value, "utf8") <= 72),
});

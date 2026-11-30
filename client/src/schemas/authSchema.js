import { z } from "zod";

const email = z.string().trim().toLowerCase().max(254, "Enter a valid email.")
  .regex(/^[^\s@]+@[^\s@]+\.[^\s@]+$/, "Enter a valid email.");

export const registerSchema = z.object({
  name: z.string().trim().min(1, "Name is required.").max(100, "Name must be at most 100 characters."),
  phone: z.string().trim().regex(/^[6-9]\d{9}$/, "Enter a valid 10-digit Indian mobile number."),
  email,
  password: z.string().min(8, "Password must be at least 8 characters.")
    .refine((value) => new TextEncoder().encode(value).length <= 72, "Password must be at most 72 bytes."),
});

export const loginSchema = z.object({
  email,
  password: z.string().min(1, "Password is required.")
    .refine((value) => new TextEncoder().encode(value).length <= 72, "Password must be at most 72 bytes."),
});

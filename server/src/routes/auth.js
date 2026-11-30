import { Router } from "express";
import { login, logout, me, register } from "../controllers/authController.js";
import { readAuthToken, requireAuth } from "../middleware/auth.js";
import { createAuthRateLimits } from "../middleware/authRateLimit.js";
import { validate } from "../middleware/validate.js";
import { loginSchema, registerSchema } from "../validators/authValidator.js";

export default function createAuthRouter() {
  const router = Router();
  const { registerLimit, loginIpLimit, limitFailedLogins } = createAuthRateLimits();
  router.post("/register", registerLimit, validate(registerSchema, "Enter a valid name, email, 10-digit Indian mobile number, and password of 8–72 bytes"), register);
  router.post("/login", loginIpLimit, limitFailedLogins, validate(loginSchema, "Enter a valid email and password"), login);
  router.post("/logout", readAuthToken, logout);
  router.get("/me", requireAuth, me);

  return router;
}

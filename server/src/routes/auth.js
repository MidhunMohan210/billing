import { Router } from "express";
import { login, logout, me, register } from "../controllers/authController.js";
import { readAuthToken, requireAuth } from "../middleware/auth.js";
import { createAuthRateLimits } from "../middleware/authRateLimit.js";

export default function createAuthRouter() {
  const router = Router();
  const { registerLimit, loginIpLimit, limitFailedLogins } = createAuthRateLimits();
  router.post("/register", registerLimit, register);
  router.post("/login", loginIpLimit, limitFailedLogins, login);
  router.post("/logout", readAuthToken, logout);
  router.get("/me", requireAuth, me);

  return router;
}

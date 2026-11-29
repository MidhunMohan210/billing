import { Router } from "express";
import bcrypt from "bcryptjs";
import { ipKeyGenerator, rateLimit } from "express-rate-limit";
import User from "../models/User.js";
import { clearAuthCookie, createAuthSession, publicUser, requireAuth, revokeAuthSession } from "../middleware/auth.js";

const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const mobilePattern = /^[6-9]\d{9}$/;
const normalizedEmail = (email) => typeof email === "string" ? email.trim().toLowerCase() : "";
const failedLoginKey = (req) => JSON.stringify([ipKeyGenerator(req.ip), normalizedEmail(req.body?.email)]);

export default function createAuthRouter() {
  const router = Router();
  const registerLimit = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 10,
    standardHeaders: "draft-7",
    legacyHeaders: false,
    message: { message: "Too many registration attempts. Please try again later." },
  });
  const loginIpLimit = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 30,
    standardHeaders: "draft-7",
    legacyHeaders: false,
    message: { message: "Too many login requests. Please try again later." },
  });
  const failedLoginLimit = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 5,
    keyGenerator: failedLoginKey,
    skipSuccessfulRequests: true,
    requestWasSuccessful: (_req, res) => res.statusCode < 400 || res.statusCode >= 500,
    standardHeaders: "draft-7",
    legacyHeaders: false,
    message: { message: "Too many failed login attempts. Please try again later." },
  });

  router.post("/register", registerLimit, async (req, res) => {
    const { name, email, phone, password } = req.body ?? {};
    const cleanName = typeof name === "string" ? name.trim() : "";
    const cleanEmail = normalizedEmail(email);
    const cleanPhone = typeof phone === "string" ? phone.trim() : "";

    if (!cleanName || cleanName.length > 100 || !emailPattern.test(cleanEmail) || cleanEmail.length > 254 ||
        !mobilePattern.test(cleanPhone) ||
        typeof password !== "string" || password.length < 8 || Buffer.byteLength(password, "utf8") > 72) {
      return res.status(400).json({ message: "Enter a valid name, email, 10-digit Indian mobile number, and password of 8–72 bytes" });
    }

    try {
      const user = await User.create({ name: cleanName, email: cleanEmail, phone: cleanPhone, password });
      await createAuthSession(res, user);
      return res.status(201).json({ user: publicUser(user) });
    } catch (error) {
      if (error.code === 11000) {
        return res.status(409).json({ message: "Email is already registered" });
      }
      throw error;
    }
  });

  router.post("/login", loginIpLimit, failedLoginLimit, async (req, res) => {
    const { email, password } = req.body ?? {};
    const cleanEmail = normalizedEmail(email);
    if (!emailPattern.test(cleanEmail) || typeof password !== "string" || !password || Buffer.byteLength(password, "utf8") > 72) {
      return res.status(400).json({ message: "Enter a valid email and password" });
    }

    const user = await User.findOne({ email: cleanEmail }).select("+password");
    if (!user || !(await bcrypt.compare(password, user.password))) {
      return res.status(401).json({ message: "Invalid email or password" });
    }
    if (!user.is_active) {
      return res.status(403).json({ message: "Account is inactive" });
    }

    await createAuthSession(res, user);
    await failedLoginLimit.resetKey(failedLoginKey(req));
    res.json({ user: publicUser(user) });
  });

  router.post("/logout", async (req, res) => {
    await revokeAuthSession(req);
    clearAuthCookie(res);
    res.json({ message: "Logged out" });
  });

  router.get("/me", requireAuth, (req, res) => {
    res.json({ user: publicUser(req.user) });
  });

  return router;
}

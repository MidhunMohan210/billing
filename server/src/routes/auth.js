import { Router } from "express";
import bcrypt from "bcryptjs";
import User from "../models/User.js";
import { clearAuthCookie, publicUser, requireAuth, setAuthCookie } from "../middleware/auth.js";

const router = Router();
const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

router.post("/register", async (req, res) => {
  const { name, email, phone, password } = req.body ?? {};
  const cleanName = typeof name === "string" ? name.trim() : "";
  const cleanEmail = typeof email === "string" ? email.trim().toLowerCase() : "";
  const cleanPhone = typeof phone === "string" ? phone.trim() : "";

  if (!cleanName || cleanName.length > 100 || !emailPattern.test(cleanEmail) || cleanEmail.length > 254 ||
      (phone !== undefined && typeof phone !== "string") || cleanPhone.length > 30 ||
      typeof password !== "string" || password.length < 8 || Buffer.byteLength(password, "utf8") > 72) {
    return res.status(400).json({ message: "Enter a valid name, email, optional phone, and password of 8–72 bytes" });
  }

  try {
    const user = await User.create({ name: cleanName, email: cleanEmail, phone: cleanPhone, password });
    setAuthCookie(res, user);
    return res.status(201).json({ user: publicUser(user) });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({ message: "Email is already registered" });
    }
    throw error;
  }
});

router.post("/login", async (req, res) => {
  const { email, password } = req.body ?? {};
  const cleanEmail = typeof email === "string" ? email.trim().toLowerCase() : "";
  if (!emailPattern.test(cleanEmail) || typeof password !== "string" || !password) {
    return res.status(400).json({ message: "Enter a valid email and password" });
  }

  const user = await User.findOne({ email: cleanEmail }).select("+password");
  if (!user || !(await bcrypt.compare(password, user.password))) {
    return res.status(401).json({ message: "Invalid email or password" });
  }
  if (!user.is_active) {
    return res.status(403).json({ message: "Account is inactive" });
  }

  setAuthCookie(res, user);
  res.json({ user: publicUser(user) });
});

router.post("/logout", (_req, res) => {
  clearAuthCookie(res);
  res.json({ message: "Logged out" });
});

router.get("/me", requireAuth, (req, res) => {
  res.json({ user: publicUser(req.user) });
});

export default router;

import { SESSION_MS, loginUser, registerUser, revokeSession } from "../services/authService.js";

const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const mobilePattern = /^[6-9]\d{9}$/;
const cookieName = "retail_billing_session";
const cookieOptions = {
  httpOnly: true,
  secure: process.env.NODE_ENV === "production",
  sameSite: "lax",
  path: "/",
};

function normalizedEmail(email) {
  return typeof email === "string" ? email.trim().toLowerCase() : "";
}

function setSessionCookie(res, token) {
  res.cookie(cookieName, token, { ...cookieOptions, maxAge: SESSION_MS });
}

function clearSessionCookie(res) {
  res.clearCookie(cookieName, cookieOptions);
}

function publicUser(user) {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    phone: user.phone,
    is_active: user.is_active,
    created_at: user.created_at,
    updated_at: user.updated_at,
  };
}

export async function register(req, res, next) {
  const { name, email, phone, password } = req.body ?? {};
  const values = {
    name: typeof name === "string" ? name.trim() : "",
    email: normalizedEmail(email),
    phone: typeof phone === "string" ? phone.trim() : "",
    password,
  };

  if (!values.name || values.name.length > 100 || !emailPattern.test(values.email) || values.email.length > 254 ||
      !mobilePattern.test(values.phone) || typeof password !== "string" || password.length < 8 || Buffer.byteLength(password, "utf8") > 72) {
    return res.status(400).json({ message: "Enter a valid name, email, 10-digit Indian mobile number, and password of 8–72 bytes" });
  }

  try {
    const { user, token } = await registerUser(values);
    setSessionCookie(res, token);
    return res.status(201).json({ user: publicUser(user) });
  } catch (error) {
    if (error.code === 11000) {
      const field = error.keyPattern?.phone ? "phone" : "email";
      return res.status(409).json({
        field,
        message: field === "phone" ? "Phone number is already registered" : "Email is already registered",
      });
    }
    return next(error);
  }
}

export async function login(req, res, next) {
  const { email, password } = req.body ?? {};
  const cleanEmail = normalizedEmail(email);
  if (!emailPattern.test(cleanEmail) || typeof password !== "string" || !password || Buffer.byteLength(password, "utf8") > 72) {
    return res.status(400).json({ message: "Enter a valid email and password" });
  }

  try {
    const result = await loginUser(cleanEmail, password);
    if (result.reason === "invalid_credentials") {
      return res.status(401).json({ message: "Invalid email or password" });
    }
    if (result.reason === "inactive_account") {
      return res.status(403).json({ message: "Account is inactive" });
    }

    setSessionCookie(res, result.token);
    await req.resetFailedLoginLimit();
    return res.json({ user: publicUser(result.user) });
  } catch (error) {
    return next(error);
  }
}

export async function logout(req, res, next) {
  try {
    await revokeSession(req.authToken);
    clearSessionCookie(res);
    return res.json({ message: "Logged out" });
  } catch (error) {
    return next(error);
  }
}

export function me(req, res) {
  return res.json({ user: publicUser(req.user) });
}

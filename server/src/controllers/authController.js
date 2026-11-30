import { SESSION_COOKIE_NAME, SESSION_MS } from "../constants/auth.js";
import { loginUser, registerUser, revokeSession } from "../services/authService.js";

const cookieOptions = {
  httpOnly: true,
  secure: process.env.NODE_ENV === "production",
  sameSite: "lax",
  path: "/",
};

function setSessionCookie(res, token) {
  res.cookie(SESSION_COOKIE_NAME, token, { ...cookieOptions, maxAge: SESSION_MS });
}

function clearSessionCookie(res) {
  res.clearCookie(SESSION_COOKIE_NAME, cookieOptions);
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
  try {
    const { user, token } = await registerUser(req.validatedBody);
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
  try {
    const { email, password } = req.validatedBody;
    const result = await loginUser(email, password);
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

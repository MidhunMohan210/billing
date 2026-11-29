import jwt from "jsonwebtoken";
import mongoose from "mongoose";
import User from "../models/User.js";
import UserSession from "../models/UserSession.js";

const COOKIE_NAME = "retail_billing_session";
const SESSION_MS = 7 * 24 * 60 * 60 * 1000;

export const cookieOptions = {
  httpOnly: true,
  secure: process.env.NODE_ENV === "production",
  sameSite: "lax",
  path: "/",
};

function sessionPayload(req) {
  const cookie = req.headers.cookie
    ?.split(";")
    .map((part) => part.trim())
    .find((part) => part.startsWith(`${COOKIE_NAME}=`));
  const token = cookie?.slice(COOKIE_NAME.length + 1);
  if (!token) return null;

  try {
    const payload = jwt.verify(token, process.env.JWT_SECRET, { algorithms: ["HS256"] });
    if (!mongoose.isObjectIdOrHexString(payload.sub) || !mongoose.isObjectIdOrHexString(payload.sid)) return null;
    return payload;
  } catch {
    return null;
  }
}

export async function createAuthSession(res, user) {
  const expiresAt = new Date(Date.now() + SESSION_MS);
  const session = await UserSession.create({ user_id: user._id, expires_at: expiresAt });
  const token = jwt.sign(
    { sub: user.id, sid: session.id, exp: Math.floor(expiresAt.getTime() / 1000) },
    process.env.JWT_SECRET,
    { algorithm: "HS256" },
  );
  res.cookie(COOKIE_NAME, token, { ...cookieOptions, maxAge: SESSION_MS });
}

export function clearAuthCookie(res) {
  res.clearCookie(COOKIE_NAME, cookieOptions);
}

export async function revokeAuthSession(req) {
  const payload = sessionPayload(req);
  if (payload) await UserSession.deleteOne({ _id: payload.sid, user_id: payload.sub });
}

export function publicUser(user) {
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

export async function requireAuth(req, res, next) {
  const payload = sessionPayload(req);
  if (!payload) return res.status(401).json({ message: "Authentication required" });

  const session = await UserSession.findOne({
    _id: payload.sid,
    user_id: payload.sub,
    expires_at: { $gt: new Date() },
  });
  if (!session) return res.status(401).json({ message: "Authentication required" });
  const user = await User.findById(payload.sub);
  if (!user || !user.is_active) {
    return res.status(401).json({ message: "Authentication required" });
  }
  req.user = user;
  req.authSession = session;
  next();
}

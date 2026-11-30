import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import mongoose from "mongoose";
import { SESSION_MS } from "../constants/auth.js";
import User from "../models/User.js";
import UserSession from "../models/UserSession.js";

export { SESSION_MS } from "../constants/auth.js";

function validSessionPayload(payload) {
  return mongoose.isObjectIdOrHexString(payload?.sub) && mongoose.isObjectIdOrHexString(payload?.sid);
}

export async function createSession(user) {
  const expiresAt = new Date(Date.now() + SESSION_MS);
  const session = await UserSession.create({ user_id: user._id, expires_at: expiresAt });
  const token = jwt.sign(
    { sub: user.id, sid: session.id, exp: Math.floor(expiresAt.getTime() / 1000) },
    process.env.JWT_SECRET,
    { algorithm: "HS256" },
  );

  return { session, token };
}

export async function registerUser(values) {
  const user = await User.create(values);
  const { token } = await createSession(user);
  return { user, token };
}

export async function loginUser(email, password) {
  const user = await User.findOne({ email }).select("+password");
  if (!user || !(await bcrypt.compare(password, user.password))) {
    return { reason: "invalid_credentials" };
  }
  if (!user.is_active) return { reason: "inactive_account" };

  const { token } = await createSession(user);
  return { user, token };
}

export async function authenticatedSession(token) {
  if (!token) return null;

  let payload;
  try {
    payload = jwt.verify(token, process.env.JWT_SECRET, { algorithms: ["HS256"] });
  } catch {
    return null;
  }
  if (!validSessionPayload(payload)) return null;

  const session = await UserSession.findOne({
    _id: payload.sid,
    user_id: payload.sub,
    expires_at: { $gt: new Date() },
  });
  if (!session) return null;

  const user = await User.findById(payload.sub);
  if (!user || !user.is_active) return null;
  return { user, session };
}

export async function revokeSession(token) {
  if (!token) return;

  let payload;
  try {
    payload = jwt.verify(token, process.env.JWT_SECRET, { algorithms: ["HS256"] });
  } catch {
    return;
  }
  if (validSessionPayload(payload)) {
    await UserSession.deleteOne({ _id: payload.sid, user_id: payload.sub });
  }
}

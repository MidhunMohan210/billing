import { SESSION_COOKIE_NAME } from "../constants/auth.js";
import { authenticatedSession } from "../services/authService.js";

export function authToken(req) {
  const cookie = req.headers.cookie
    ?.split(";")
    .map((part) => part.trim())
    .find((part) => part.startsWith(`${SESSION_COOKIE_NAME}=`));
  return cookie?.slice(SESSION_COOKIE_NAME.length + 1);
}

export function readAuthToken(req, _res, next) {
  req.authToken = authToken(req);
  next();
}

export async function requireAuth(req, res, next) {
  try {
    const result = await authenticatedSession(authToken(req));
    if (!result) return res.status(401).json({ message: "Authentication required" });
    req.user = result.user;
    req.authSession = result.session;
    return next();
  } catch (error) {
    return next(error);
  }
}

import { authenticatedSession } from "../services/authService.js";

const cookieName = "retail_billing_session";

export function authToken(req) {
  const cookie = req.headers.cookie
    ?.split(";")
    .map((part) => part.trim())
    .find((part) => part.startsWith(`${cookieName}=`));
  return cookie?.slice(cookieName.length + 1);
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

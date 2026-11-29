import { ipKeyGenerator, rateLimit } from "express-rate-limit";

function normalizedEmail(email) {
  return typeof email === "string" ? email.trim().toLowerCase() : "";
}

function failedLoginKey(req) {
  return JSON.stringify([ipKeyGenerator(req.ip), normalizedEmail(req.body?.email)]);
}

export function createAuthRateLimits() {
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

  function limitFailedLogins(req, res, next) {
    req.resetFailedLoginLimit = () => failedLoginLimit.resetKey(failedLoginKey(req));
    return failedLoginLimit(req, res, next);
  }

  return { registerLimit, loginIpLimit, limitFailedLogins };
}

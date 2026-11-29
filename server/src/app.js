import cors from "cors";
import express from "express";
import createAuthRouter from "./routes/auth.js";
import companyRoutes from "./routes/companies.js";

export function createApp() {
  const app = express();
  const trustedProxyHops = Number(process.env.TRUST_PROXY_HOPS || 0);
  if (!Number.isInteger(trustedProxyHops) || trustedProxyHops < 0) {
    throw new Error("TRUST_PROXY_HOPS must be a non-negative integer");
  }
  app.set("trust proxy", trustedProxyHops);
  const allowedOrigins = (process.env.CLIENT_ORIGIN || "http://localhost:5173")
    .split(",")
    .map((origin) => origin.trim())
    .filter(Boolean);

  app.use(cors({ origin: allowedOrigins, credentials: true }));
  app.use(express.json());

  function requireAllowedOrigin(req, res, next) {
    if (["POST", "PUT", "PATCH", "DELETE"].includes(req.method)) {
      const origin = req.get("Origin");
      if (origin ? !allowedOrigins.includes(origin) : req.get("X-Requested-With") !== "XMLHttpRequest") {
        return res.status(403).json({ message: "Origin not allowed" });
      }
    }
    next();
  }

  app.use("/api/auth", requireAllowedOrigin, createAuthRouter());
  app.use("/api/companies", requireAllowedOrigin, companyRoutes);
  app.get("/api/health", (_req, res) => res.json({ status: "ok" }));

  return app;
}

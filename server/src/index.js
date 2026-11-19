import "dotenv/config";
import cors from "cors";
import express from "express";
import mongoose from "mongoose";
import authRoutes from "./routes/auth.js";
import companyRoutes from "./routes/companies.js";
import Branch from "./models/Branch.js";
import Company from "./models/Company.js";
import CompanyUser from "./models/CompanyUser.js";
import User from "./models/User.js";

const app = express();
const port = Number(process.env.PORT) || 5001;

const allowedOrigins = (process.env.CLIENT_ORIGIN || "http://localhost:5173")
  .split(",")
  .map((origin) => origin.trim())
  .filter(Boolean);

app.use(cors({ origin: allowedOrigins, credentials: true }));
app.use(express.json());

function requireAllowedOrigin(req, res, next) {
  if (["POST", "PUT", "PATCH", "DELETE"].includes(req.method)) {
    const origin = req.get("Origin");
    if (origin && !allowedOrigins.includes(origin)) {
      return res.status(403).json({ message: "Origin not allowed" });
    }
  }
  next();
}

app.use("/api/auth", requireAllowedOrigin, authRoutes);
app.use("/api/companies", requireAllowedOrigin, companyRoutes);

app.get("/api/health", (_req, res) => {
  res.json({ status: "ok" });
});

async function start() {
  if (!process.env.MONGODB_URI) {
    throw new Error("MONGODB_URI is required");
  }
  if (!process.env.JWT_SECRET || process.env.JWT_SECRET.length < 32) {
    throw new Error("JWT_SECRET must be at least 32 characters");
  }

  await mongoose.connect(process.env.MONGODB_URI);
  await Promise.all([User.init(), Company.init(), Branch.init(), CompanyUser.init()]);
  console.log("MongoDB connected");

  app.listen(port, () => {
    console.log(`API listening on http://localhost:${port}`);
  });
}

start().catch((error) => {
  console.error("Failed to start API:", error);
  process.exit(1);
});

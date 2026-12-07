import "dotenv/config";
import mongoose from "mongoose";
import { createApp } from "./app.js";
import Branch from "./models/Branch.js";
import Company from "./models/Company.js";
import { ensureCompanyUserIndexes } from "./models/CompanyUser.js";
import User from "./models/User.js";
import UserSession from "./models/UserSession.js";
import { ensureMasterIndexes } from "./services/masterCompatibility.js";

const app = createApp();
const port = Number(process.env.PORT) || 5001;

async function start() {
  if (!process.env.MONGODB_URI) {
    throw new Error("MONGODB_URI is required");
  }
  if (!process.env.JWT_SECRET || process.env.JWT_SECRET.length < 32) {
    throw new Error("JWT_SECRET must be at least 32 characters");
  }

  await mongoose.connect(process.env.MONGODB_URI);
  await ensureMasterIndexes();
  await Promise.all([
    User.init(),
    UserSession.init(),
    Company.init(),
    Branch.init(),
    ensureCompanyUserIndexes(),
  ]);
  console.log("MongoDB connected");

  app.listen(port, () => {
    console.log(`API listening on http://localhost:${port}`);
  });
}

start().catch((error) => {
  console.error("Failed to start API:", error);
  process.exit(1);
});

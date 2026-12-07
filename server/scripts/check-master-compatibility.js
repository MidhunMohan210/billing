import "dotenv/config";
import mongoose from "mongoose";
import { inspectMasterCompatibility } from "../src/services/masterCompatibility.js";
try {
  await mongoose.connect(process.env.MONGODB_URI, { autoIndex: false, autoCreate: false, serverSelectionTimeoutMS: 10000 });
  const issues = await inspectMasterCompatibility();
  console.log(JSON.stringify({ issues }, null, 2));
  if (issues.length) process.exitCode = 1;
} finally { await mongoose.disconnect(); }

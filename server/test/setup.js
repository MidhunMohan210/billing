import { afterAll, beforeAll, beforeEach } from "@jest/globals";
import mongoose from "mongoose";
import { MongoMemoryServer } from "mongodb-memory-server";
import Branch from "../src/models/Branch.js";
import Company from "../src/models/Company.js";
import CompanyUser from "../src/models/CompanyUser.js";
import User from "../src/models/User.js";
import UserSession from "../src/models/UserSession.js";

let database;
process.env.JWT_SECRET = "test-secret-with-at-least-thirty-two-characters";

beforeAll(async () => {
  database = await MongoMemoryServer.create();
  await mongoose.connect(database.getUri());
  await Promise.all([User.init(), UserSession.init(), Company.init(), Branch.init(), CompanyUser.init()]);
});

beforeEach(async () => {
  await Promise.all(Object.values(mongoose.connection.collections).map((collection) => collection.deleteMany({})));
});

afterAll(async () => {
  await mongoose.disconnect();
  await database?.stop();
});

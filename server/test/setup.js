import { afterAll, beforeAll, beforeEach } from "@jest/globals";
import mongoose from "mongoose";
import { MongoMemoryReplSet } from "mongodb-memory-server";
import Branch from "../src/models/Branch.js";
import Company from "../src/models/Company.js";
import CompanyUser from "../src/models/CompanyUser.js";
import HsnSac from "../src/models/HsnSac.js";
import Tax from "../src/models/Tax.js";
import User from "../src/models/User.js";
import UserSession from "../src/models/UserSession.js";

let database;
let testUri;
let testConnection;
let testClient;
const originalOpenUri = mongoose.Connection.prototype.openUri;

mongoose.Connection.prototype.openUri = function (uri, options) {
  if (!testUri || uri !== testUri || options?.dbName) {
    throw new Error("Tests may only connect to the temporary MongoDB replica set");
  }
  return originalOpenUri.call(this, uri, options);
};

function verifiedTestConnection() {
  const connection = mongoose.connection;
  if (
    !database ||
    !testUri ||
    connection !== testConnection ||
    connection.readyState !== 1 ||
    connection.getClient() !== testClient ||
    connection.name !== "retail_billing_test"
  ) {
    throw new Error("Refusing to clean an unverified test database connection");
  }
  return connection;
}

process.env.JWT_SECRET = "test-secret-with-at-least-thirty-two-characters";

beforeAll(async () => {
  database = await MongoMemoryReplSet.create({
    replSet: { count: 1, storageEngine: "wiredTiger" },
  });
  testUri = database.getUri("retail_billing_test");
  await mongoose.connect(testUri);
  testConnection = mongoose.connection;
  testClient = testConnection.getClient();
  await Promise.all([
    User.init(),
    UserSession.init(),
    Company.init(),
    Branch.init(),
    CompanyUser.init(),
    Tax.init(),
    HsnSac.init(),
  ]);
});

beforeEach(async () => {
  const connection = verifiedTestConnection();
  await Promise.all(
    Object.values(connection.collections).map((collection) =>
      collection.deleteMany({}),
    ),
  );
});

afterAll(async () => {
  try {
    await mongoose.disconnect();
  } finally {
    try {
      await database?.stop();
    } finally {
      mongoose.Connection.prototype.openUri = originalOpenUri;
    }
  }
});

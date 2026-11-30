import { expect, it } from "@jest/globals";
import mongoose from "mongoose";

it("rejects connections outside the temporary test database", async () => {
  await expect(mongoose.connect("mongodb://127.0.0.1:27017/retail_billing"))
    .rejects.toThrow("Tests may only connect to the temporary MongoDB replica set");
  expect(mongoose.connection.readyState).toBe(1);
});

it("commits and rolls back transactions on the test replica set", async () => {
  const collection = mongoose.connection.collection("transaction_smoke");
  const session = await mongoose.startSession();

  try {
    session.startTransaction();
    await collection.insertOne({ _id: "committed" }, { session });
    await session.commitTransaction();
    expect(await collection.countDocuments()).toBe(1);

    session.startTransaction();
    await collection.insertOne({ _id: "rolled_back" }, { session });
    await session.abortTransaction();
    expect(await collection.findOne({ _id: "rolled_back" })).toBeNull();
    expect(await collection.countDocuments()).toBe(1);
  } finally {
    await session.endSession();
  }
});

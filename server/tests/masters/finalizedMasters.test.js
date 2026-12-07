import { describe, it, expect } from "@jest/globals";
import request from "supertest";
import { createApp } from "../../src/app.js";
import Company from "../../src/models/Company.js";
import Branch from "../../src/models/Branch.js";
import { createCompanySchema } from "../../src/validators/companyValidator.js";
import { createBranchSchema } from "../../src/validators/branchValidator.js";
import { inspectMasterCompatibility, ensureMasterIndexes } from "../../src/services/masterCompatibility.js";
import { website } from "../../src/validators/masterFields.js";
const origin = "http://localhost:5173";
const address = { line: " Market Road ", city: " Kochi ", pincode: "682001" };
const company = { company_name: " Mixed Case Store ", business_type: "General Retail", phone: "+91 98765-43210", address };
const branch = { branch_name: "North", phone: "0484-2345678", address };
const gstin = "32ABCDE1234F1Z5";
async function setup() {
  const agent = request.agent(createApp());
  await agent.post("/api/auth/register").set("Origin", origin).send({ name: "Owner", email: "owner@example.com", phone: "9876543210", password: "secure-password-123" });
  const created = await agent.post("/api/companies").set("Origin", origin).send(company);
  expect(created.status).toBe(201);
  const url = `/api/companies/${created.body.company._id}/branches`;
  return { agent, created, url, post: (data) => agent.post(url).set("Origin", origin).send(data),
    patch: (id, data) => agent.patch(`${url}/${id}`).set("Origin", origin).send(data) };
}
describe("finalized master contract", () => {
  it.each(["abc123", "https://abc123", "localhost", "http://localhost:3000", "127.0.0.1", "https://[::1]",
    "example..com", "-example.com", "example-.com", "example.c", "example.123", "bad_domain.com", "ftp://example.com", "https://user:pass@example.com"])("rejects websites without a valid full domain: %s", (value) => {
    expect(website.safeParse(value).success).toBe(false);
  });
  it.each([
    ["", ""], ["  example.com  ", "https://example.com"], ["www.example.co.in", "https://www.example.co.in"],
    ["https://shop.example.com/path?q=1#section", "https://shop.example.com/path?q=1#section"],
    ["http://example.com", "http://example.com"], ["example.com:8080/path", "https://example.com:8080/path"],
  ])("normalizes full-domain websites: %s", (input, expected) => {
    expect(website.parse(input)).toBe(expected);
  });
  it("rejects incomplete website domains on Company creation and editing", async () => {
    const { agent, created } = await setup();
    const response = await agent.post("/api/companies").set("Origin", origin).send({ ...company, website: "abc123" });
    expect(response.status).toBe(400);
    const edit = await agent.patch(`/api/companies/${created.body.company._id}`).set("Origin", origin).send({ website: "https://localhost" });
    expect(edit.status).toBe(400);
  });
  it.each([
    { branch_name: "" }, { branch_name: "x".repeat(121) }, { phone: "1111111111" },
    { phone: "+1 9876543210" }, { email: "invalid" }, { address: {} },
    { address: { ...address, pincode: "12345" } }, { address: { ...address, city: "x".repeat(101) } },
    { address_line1: "Legacy" }, { branch_code: "CLIENT" },
  ])("rejects invalid branch fields %j", (updates) => {
    expect(createBranchSchema.safeParse({ ...branch, ...updates }).success).toBe(false);
  });
  it.each([
    { company_name: " " }, { company_name: "x".repeat(121) }, { phone: "123" }, { phone: "abcdefghij" },
    { email: "invalid" }, { email: `${"a".repeat(250)}@x.com` }, { website: "ftp://example.com" },
    { website: "https://" }, { website: "x".repeat(2049) }, { address: {} },
    { address: { ...address, state: "Tamil Nadu" } }, { address: { ...address, country: "USA" } },
    { address: { ...address, pincode: 682001 } }, { address: { ...address, pincode: "082001" } },
    { address: { ...address, line: "x".repeat(201) } }, { address: { ...address, city: "" } },
  ])("rejects invalid company fields %j", (updates) => {
    expect(createCompanySchema.safeParse({ ...company, ...updates }).success).toBe(false);
  });
  it("normalizes contacts and fixed address fields and inherits Main Branch address", async () => {
    const data = createCompanySchema.parse({ ...company, email: " STORE@EXAMPLE.COM ", website: "example.com" });
    expect(data.company).toMatchObject({ company_name: "Mixed Case Store", phone: "9876543210", email: "store@example.com", website: "https://example.com",
      address: { line: "Market Road", city: "Kochi", state: "kerala", country: "india", pincode: "682001" } });
    expect(data.branch.address).toEqual(data.company.address);
    expect(createCompanySchema.parse({ ...company, website: "example.com:8080/path" }).company.website).toBe("https://example.com:8080/path");
    expect(createBranchSchema.parse(branch).phone).toBe("4842345678");
    const { post } = await setup();
    const response = await post(branch);
    expect(response.status).toBe(201);
    expect(response.body.branch).not.toHaveProperty("address_line1");
  });
  it.each([
    {}, { gst_registration_type: "regular" }, { gst_registration_type: "composition" },
    { gst_registration_type: "unregistered", gstin }, { gst_registration_type: "regular", gstin: "29ABCDE1234F1Z5" },
    { gst_registration_type: "regular", gstin: "32INVALID" },
  ])("validates conditional GST fields %j", (gst) => {
    const valid = Object.keys(gst).length === 0;
    expect(createBranchSchema.safeParse({ ...branch, ...gst }).success).toBe(valid);
    expect(createCompanySchema.safeParse({ ...company, main_branch: gst }).success).toBe(valid);
  });
  it("enforces names at database level, allows duplicate companies, and rejects client codes", async () => {
    const { agent, post, patch, created } = await setup();
    expect((await agent.post("/api/companies").set("Origin", origin).send(company)).status).toBe(201);
    const north = await post(branch);
    expect((await post({ ...branch, branch_name: " NORTH " })).status).toBe(409);
    await expect(Branch.create({ ...createBranchSchema.parse(branch), branch_name: "nOrTh", company_id: created.body.company._id, branch_code: "BR999" })).rejects.toMatchObject({ code: 11000 });
    expect((await post({ ...branch, branch_code: "CUSTOM" })).status).toBe(400);
    expect((await patch(north.body.branch._id, { branch_code: "CUSTOM" })).status).toBe(400);
    const doc = await Branch.findById(north.body.branch._id);
    doc.branch_code = "CUSTOM";
    await doc.save();
    expect((await Branch.findById(doc._id)).branch_code).toBe("BR002");
  });
  it("allocates concurrent codes per company and never reuses a committed code", async () => {
    const { post, created } = await setup();
    const responses = await Promise.all(Array.from({ length: 8 }, (_, i) => post({ ...branch, branch_name: `Branch ${i}` })));
    expect(responses.every((r) => r.status === 201)).toBe(true);
    expect(responses.map((r) => r.body.branch.branch_code).sort()).toEqual(Array.from({ length: 8 }, (_, i) => `BR00${i + 2}`));
    await Branch.deleteOne({ _id: responses[0].body.branch._id });
    expect((await post({ ...branch, branch_name: "Later" })).body.branch.branch_code).toBe("BR010");
    expect(created.body.main_branch.branch_code).toBe("BR001");
  });
  it("serializes concurrent GST creates and edits, with consistent sharing allowed", async () => {
    const { post, patch } = await setup();
    const responses = await Promise.all(["regular", "composition"].map((type) => post({ ...branch, branch_name: type, gstin, gst_registration_type: type })));
    expect(responses.map((r) => r.status).sort()).toEqual([201, 409]);
    const winner = responses.find((r) => r.status === 201).body.branch;
    const shared = await post({ ...branch, branch_name: "Shared", gstin: ` ${gstin.toLowerCase()} `, gst_registration_type: winner.gst_registration_type });
    expect(shared.status).toBe(201);
    expect(shared.body.branch.gstin).toBe(gstin);
    expect((await patch(winner._id, { gst_registration_type: winner.gst_registration_type === "regular" ? "composition" : "regular" })).status).toBe(409);
    expect((await patch(winner._id, { gst_registration_type: "unregistered" })).status).toBe(400);
    expect((await patch(winner._id, { gst_registration_type: "unregistered", gstin: "" })).status).toBe(200);
    const a = await post({ ...branch, branch_name: "Edit A" });
    const b = await post({ ...branch, branch_name: "Edit B" });
    const edits = await Promise.all([
      patch(a.body.branch._id, { gstin: "32ABCDE1234F2Z5", gst_registration_type: "regular" }),
      patch(b.body.branch._id, { gstin: "32ABCDE1234F2Z5", gst_registration_type: "composition" }),
    ]);
    expect(edits.map((r) => r.status).sort()).toEqual([200, 409]);
  });
  it("reports legacy data without changing it or building indexes", async () => {
    const inserted = await Company.collection.insertOne({ company_name: "Legacy" });
    const before = await Company.collection.findOne({ _id: inserted.insertedId });
    expect((await inspectMasterCompatibility()).length).toBeGreaterThan(0);
    await expect(ensureMasterIndexes()).rejects.toThrow("Master migration required");
    expect(await Company.collection.findOne({ _id: inserted.insertedId })).toEqual(before);
  });
});

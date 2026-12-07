import { describe, expect, it, jest } from "@jest/globals";
import request from "supertest";
import { createApp } from "../../src/app.js";
import { createCompany } from "../../src/services/companyService.js";
import Branch from "../../src/models/Branch.js";
import Company from "../../src/models/Company.js";
import CompanyUser from "../../src/models/CompanyUser.js";
import User from "../../src/models/User.js";

const origin = "http://localhost:5173";
const address = {
  line: "Market Road",
  city: "Kochi",
  state: "kerala", country: "india",
  pincode: "682001",
};

const companyPayload = {
  company_name: "Asha Store",
  business_type: "General Retail",
  phone: "9876543210",
  address, main_branch: { address },
};

describe("company and branch routes", () => {
  it("creates a company and changes its default branch through the existing URLs", async () => {
    const agent = request.agent(createApp());
    const registration = await agent.post("/api/auth/register").set("Origin", origin).send({
      name: "Asha Patel",
      email: "asha@example.com",
      phone: "9876543210",
      password: "secure-password-123",
    });
    expect(registration.status).toBe(201);

    const invalidCompany = await agent.post("/api/companies").set("Origin", origin).send({
      company_name: "Asha Store",
      business_type: "Retail",
      phone: "9876543210",
      address, main_branch: { address },
      unexpected: true,
    });
    expect(invalidCompany.status).toBe(400);
    expect(invalidCompany.body.message).toBe("Enter valid company details, phone, and a complete Main Branch address");

    const created = await agent.post("/api/companies").set("Origin", origin).send({
      company_name: "Asha Store",
      business_type: "General Retail",
      phone: "9876543210",
      email: "store@example.com",
      website: "https://example.com",
      logo: "https://example.com/logo.png",
      address: { line: "Company Road", city: "Kochi", state: "kerala", country: "india", pincode: "682001" },
      main_branch: { address },
    });
    expect(created.status).toBe(201);
    expect(created.body.main_branch).toMatchObject({ branch_code: "BR001", is_default: true });
    expect(created.body.company).toMatchObject({
      business_type: "General Retail",
      website: "https://example.com",
      logo: "https://example.com/logo.png",
      address: { line: "Company Road", city: "Kochi", state: "kerala", country: "india", pincode: "682001" },
    });
    expect(created.body.main_branch.address.line).toBe("Market Road");

    const companyId = created.body.company._id;
    const renamed = await agent.patch(`/api/companies/${companyId}`).set("Origin", origin).send({
      email: "  STORE@EXAMPLE.COM  ",
    });
    expect(renamed.status).toBe(200);
    expect(renamed.body.company.email).toBe("store@example.com");
    const mainBranchId = created.body.main_branch._id;
    const branchUrl = `/api/companies/${companyId}/branches`;
    const invalidBranch = await agent.post(branchUrl).set("Origin", origin).send({
      branch_name: "North Branch",
      phone: "9876543210",
      address: { ...address, pincode: "invalid" },
    });
    expect(invalidBranch.status).toBe(400);
    expect(invalidBranch.body.message).toBe("Enter valid branch details and a complete address");
    const added = await agent.post(branchUrl).set("Origin", origin).send({
      branch_name: "North Branch",
      phone: "9876543210",
      address,
    });
    expect(added.status).toBe(201);
    expect(added.body.branch.branch_code).toBe("BR002");
    const northBranchId = added.body.branch._id;

    expect((await agent.get(branchUrl)).body.branches).toHaveLength(2);
    expect((await agent.get(`${branchUrl}/${northBranchId}`)).status).toBe(200);
    const invalidDefault = await agent.patch(`${branchUrl}/${northBranchId}/default`).set("Origin", origin).send({ unexpected: true });
    expect(invalidDefault.status).toBe(400);
    expect(invalidDefault.body.message).toBe("This action does not accept request fields");
    const defaulted = await agent.patch(`${branchUrl}/${northBranchId}/default`).set("Origin", origin).send({});
    expect(defaulted.status).toBe(200);
    expect(defaulted.body.branch.is_default).toBe(true);

    const deactivated = await agent.patch(`${branchUrl}/${mainBranchId}/status`)
      .set("Origin", origin).send({ is_active: false });
    expect(deactivated.status).toBe(200);
    expect(deactivated.body.branch.is_active).toBe(false);
  });

  it("keeps membership, admin, branch assignment, and active-company restrictions", async () => {
    const app = createApp();
    const admin = request.agent(app);
    const member = request.agent(app);
    await admin.post("/api/auth/register").set("Origin", origin).send({
      name: "Asha Patel", email: "asha@example.com", phone: "9876543210", password: "secure-password-123",
    });
    const created = await admin.post("/api/companies").set("Origin", origin).send({
      company_name: "Asha Store", business_type: "General Retail", phone: "9876543210", address, main_branch: { address },
    });
    expect(created.status).toBe(201);
    const companyId = created.body.company._id;
    const branchId = created.body.main_branch._id;
    const companyUrl = `/api/companies/${companyId}`;
    const branchUrl = `${companyUrl}/branches/${branchId}`;

    const registeredMember = await member.post("/api/auth/register").set("Origin", origin).send({
      name: "Maya Shah", email: "maya@example.com", phone: "9123456789", password: "secure-password-123",
    });
    expect(registeredMember.status).toBe(201);
    expect((await member.get(companyUrl)).status).toBe(404);

    const membership = await CompanyUser.create({
      company_id: companyId, user_id: registeredMember.body.user.id, role: "user", branch_ids: [],
    });
    expect((await member.get(companyUrl)).body.role).toBe("user");
    expect((await member.get(`${companyUrl}/branches`)).body.branches).toHaveLength(0);
    expect((await member.get(branchUrl)).status).toBe(404);
    const deniedUpdate = await member.patch(companyUrl).set("Origin", origin).send({ company_name: "Changed" });
    expect(deniedUpdate.status).toBe(403);
    expect(deniedUpdate.body.message).toBe("Company admin access required");

    membership.branch_ids = [branchId];
    await membership.save();
    expect((await member.get(branchUrl)).status).toBe(200);

    await admin.patch(`${companyUrl}/status`).set("Origin", origin).send({ is_active: false });
    const inactive = await admin.post(`${companyUrl}/branches`).set("Origin", origin).send({});
    expect(inactive.status).toBe(409);
    expect(inactive.body.message).toBe("Reactivate the company before making changes");

    membership.is_active = false;
    await membership.save();
    expect((await member.get(companyUrl)).status).toBe(404);
  });

  it("enforces finalized business types and keeps company address separate from the Main Branch", async () => {
    const agent = request.agent(createApp());
    await agent.post("/api/auth/register").set("Origin", origin).send({
      name: "Asha Patel", email: "asha@example.com", phone: "9876543210", password: "secure-password-123",
    });

    const invalidType = await agent.post("/api/companies").set("Origin", origin).send({
      company_name: "Asha Store", business_type: "Retail", phone: "9876543210", address, main_branch: { address },
    });
    expect(invalidType.status).toBe(400);

    const created = await agent.post("/api/companies").set("Origin", origin).send({
      company_name: "Asha Store",
      business_type: "Other",
      phone: "9876543210",
      address: { line: "Company Road", city: "Kochi", state: "kerala", country: "india", pincode: "682001" },
      main_branch: { address, gst_registration_type: "regular", gstin: "32ABCDE1234F1Z5" },
    });
    expect(created.status).toBe(201);
    expect(created.body.company.address.line).toBe("Company Road");
    expect(created.body.company).not.toHaveProperty("gstin");
    expect(created.body.main_branch).toMatchObject({ address: expect.objectContaining({ line: "Market Road" }), gstin: "32ABCDE1234F1Z5" });

    const updated = await agent.patch(`/api/companies/${created.body.company._id}`).set("Origin", origin).send({
      business_type: "Hardware",
      address: { city: "Thrissur" },
    });
    expect(updated.status).toBe(200);
    expect(updated.body.company.business_type).toBe("Hardware");
    expect(updated.body.company.address).toMatchObject({ city: "Thrissur" });
  });

  it("allows first and active-admin companies, but rejects normal, inactive, removed, and unauthenticated users", async () => {
    const app = createApp();
    const firstUser = request.agent(app);
    const normalUser = request.agent(app);

    expect((await request(app).post("/api/companies").set("Origin", origin).send(companyPayload)).status).toBe(401);

    const firstRegistration = await firstUser.post("/api/auth/register").set("Origin", origin).send({
      name: "Asha Patel", email: "asha@example.com", phone: "9876543210", password: "secure-password-123",
    });
    const firstCompany = await firstUser.post("/api/companies").set("Origin", origin).send(companyPayload);
    expect(firstCompany.status).toBe(201);
    const secondCompany = await firstUser.post("/api/companies").set("Origin", origin).send({
      ...companyPayload, company_name: "Asha Wholesale", business_type: "Wholesale",
    });
    expect(secondCompany.status).toBe(201);

    const normalRegistration = await normalUser.post("/api/auth/register").set("Origin", origin).send({
      name: "Maya Shah", email: "maya@example.com", phone: "9123456789", password: "secure-password-123",
    });
    const membership = await CompanyUser.create({
      company_id: firstCompany.body.company._id,
      user_id: normalRegistration.body.user.id,
      role: "user",
    });
    expect((await normalUser.post("/api/companies").set("Origin", origin).send(companyPayload)).status).toBe(403);

    membership.is_active = false;
    await membership.save();
    expect((await normalUser.post("/api/companies").set("Origin", origin).send(companyPayload)).status).toBe(403);

    await User.findByIdAndUpdate(firstRegistration.body.user.id, { is_active: false });
    expect((await firstUser.post("/api/companies").set("Origin", origin).send(companyPayload)).status).toBe(401);
  });

  it("rolls back Company and Main Branch creation when admin membership creation fails", async () => {
    const createMembership = jest.spyOn(CompanyUser, "create").mockRejectedValueOnce(new Error("membership failed"));

    await expect(createCompany(
      { company_name: "Rollback Store", business_type: "General Retail", phone: "9876543210", address },
      { branch_name: "Main Branch", branch_code: "BR001", phone: "9876543210", address },
      "507f1f77bcf86cd799439011",
    )).rejects.toThrow("membership failed");

    expect(await Company.countDocuments()).toBe(0);
    expect(await Branch.countDocuments()).toBe(0);
    createMembership.mockRestore();
  });

  it("keeps inactive companies readable, blocks modifications, and preserves branches and memberships when reactivated", async () => {
    const app = createApp();
    const admin = request.agent(app);
    const member = request.agent(app);
    await admin.post("/api/auth/register").set("Origin", origin).send({
      name: "Asha Patel", email: "asha@example.com", phone: "9876543210", password: "secure-password-123",
    });
    const created = await admin.post("/api/companies").set("Origin", origin).send(companyPayload);
    const companyId = created.body.company._id;
    const branchId = created.body.main_branch._id;
    const memberRegistration = await member.post("/api/auth/register").set("Origin", origin).send({
      name: "Maya Shah", email: "maya@example.com", phone: "9123456789", password: "secure-password-123",
    });
    const membership = await CompanyUser.create({
      company_id: companyId,
      user_id: memberRegistration.body.user.id,
      role: "user",
      branch_ids: [branchId],
    });

    expect((await member.get("/api/companies")).body.companies).toEqual([
      expect.objectContaining({ _id: companyId, role: "user", is_active: true }),
    ]);
    expect((await admin.patch(`/api/companies/${companyId}/status`).set("Origin", origin).send({ is_active: false })).status).toBe(200);
    expect((await member.get(`/api/companies/${companyId}`)).status).toBe(200);
    expect((await member.get(`/api/companies/${companyId}/branches/${branchId}`)).status).toBe(200);
    const blockedEdit = await admin.patch(`/api/companies/${companyId}`).set("Origin", origin).send({ company_name: "Changed" });
    expect(blockedEdit.status).toBe(409);
    expect(blockedEdit.body.message).toBe("Reactivate the company before making changes");

    expect((await admin.patch(`/api/companies/${companyId}/status`).set("Origin", origin).send({ is_active: true })).status).toBe(200);
    expect((await Branch.findById(branchId)).is_active).toBe(true);
    expect((await CompanyUser.findById(membership._id)).is_active).toBe(true);
  });

  it("does not let an admin of an inactive company create another company", async () => {
    const agent = request.agent(createApp());
    await agent.post("/api/auth/register").set("Origin", origin).send({
      name: "Asha Patel", email: "asha@example.com", phone: "9876543210", password: "secure-password-123",
    });
    const created = await agent.post("/api/companies").set("Origin", origin).send(companyPayload);
    await agent.patch(`/api/companies/${created.body.company._id}/status`).set("Origin", origin).send({ is_active: false });

    expect((await agent.post("/api/companies").set("Origin", origin).send({
      ...companyPayload, company_name: "Second Store",
    })).status).toBe(403);
  });

  it("does not let an inactive admin membership authorize company creation", async () => {
    const agent = request.agent(createApp());
    await agent.post("/api/auth/register").set("Origin", origin).send({
      name: "Asha Patel", email: "asha@example.com", phone: "9876543210", password: "secure-password-123",
    });
    const created = await agent.post("/api/companies").set("Origin", origin).send(companyPayload);
    await CompanyUser.updateOne({ company_id: created.body.company._id }, { $set: { is_active: false } });

    expect((await agent.post("/api/companies").set("Origin", origin).send({
      ...companyPayload, company_name: "Second Store",
    })).status).toBe(403);
  });

  it("scopes company admins and branch IDs to their company memberships", async () => {
    const app = createApp();
    const adminA = request.agent(app);
    const adminB = request.agent(app);
    await adminA.post("/api/auth/register").set("Origin", origin).send({
      name: "Asha Patel", email: "asha@example.com", phone: "9876543210", password: "secure-password-123",
    });
    await adminB.post("/api/auth/register").set("Origin", origin).send({
      name: "Maya Shah", email: "maya@example.com", phone: "9123456789", password: "secure-password-123",
    });
    const companyA = await adminA.post("/api/companies").set("Origin", origin).send(companyPayload);
    const companyB = await adminB.post("/api/companies").set("Origin", origin).send({
      ...companyPayload, company_name: "Maya Store",
    });
    const companyAId = companyA.body.company._id;
    const companyBId = companyB.body.company._id;
    const companyBBranchId = companyB.body.main_branch._id;

    expect((await adminA.get(`/api/companies/${companyBId}`)).status).toBe(404);
    expect((await adminA.patch(`/api/companies/${companyBId}`).set("Origin", origin).send({ company_name: "Changed" })).status).toBe(404);
    expect((await adminA.get(`/api/companies/${companyAId}/branches/${companyBBranchId}`)).status).toBe(404);

    const adminAUser = await User.findOne({ email: "asha@example.com" });
    await CompanyUser.create({ company_id: companyBId, user_id: adminAUser._id, role: "user" });
    expect((await adminA.patch(`/api/companies/${companyBId}`).set("Origin", origin).send({ company_name: "Changed" })).status).toBe(403);
  });

  it("rejects concurrent company creation by a normal member", async () => {
    const app = createApp();
    const owner = request.agent(app);
    const member = request.agent(app);
    await owner.post("/api/auth/register").set("Origin", origin).send({
      name: "Asha Patel", email: "asha@example.com", phone: "9876543210", password: "secure-password-123",
    });
    const ownerCompany = await owner.post("/api/companies").set("Origin", origin).send(companyPayload);
    const registeredMember = await member.post("/api/auth/register").set("Origin", origin).send({
      name: "Maya Shah", email: "maya@example.com", phone: "9123456789", password: "secure-password-123",
    });
    await CompanyUser.create({ company_id: ownerCompany.body.company._id, user_id: registeredMember.body.user.id, role: "user" });

    const responses = await Promise.all([
      member.post("/api/companies").set("Origin", origin).send({ ...companyPayload, company_name: "Blocked One" }),
      member.post("/api/companies").set("Origin", origin).send({ ...companyPayload, company_name: "Blocked Two" }),
    ]);
    expect(responses.map((response) => response.status)).toEqual([403, 403]);
    expect(await Company.countDocuments()).toBe(1);
  });

  it("keeps each record valid during concurrent first-company creation", async () => {
    const agent = request.agent(createApp());
    const registration = await agent.post("/api/auth/register").set("Origin", origin).send({
      name: "Asha Patel", email: "asha@example.com", phone: "9876543210", password: "secure-password-123",
    });
    const responses = await Promise.all([
      agent.post("/api/companies").set("Origin", origin).send({ ...companyPayload, company_name: "First Store" }),
      agent.post("/api/companies").set("Origin", origin).send({ ...companyPayload, company_name: "Second Store" }),
    ]);
    expect(responses.map((response) => response.status)).toEqual([201, 201]);
    const companies = await Company.find();
    const branches = await Branch.find();
    const memberships = await CompanyUser.find({ user_id: registration.body.user.id });
    expect(companies).toHaveLength(2);
    expect(branches).toHaveLength(2);
    expect(memberships).toHaveLength(2);
    expect(branches.every((branch) => branch.is_default && branch.is_active)).toBe(true);
    expect(memberships.every((membership) => membership.role === "admin" && membership.is_active)).toBe(true);
    expect(new Set(memberships.map((membership) => String(membership.company_id))).size).toBe(2);
  });

  it("rejects a second admin membership for the same company, including an inactive one", async () => {
    const app = createApp();
    const owner = request.agent(app);
    await owner.post("/api/auth/register").set("Origin", origin).send({
      name: "Asha Patel", email: "asha@example.com", phone: "9876543210", password: "secure-password-123",
    });
    const created = await owner.post("/api/companies").set("Origin", origin).send(companyPayload);
    await CompanyUser.updateOne({ company_id: created.body.company._id }, { $set: { is_active: false } });
    const anotherUser = await User.create({
      name: "Maya Shah", email: "maya@example.com", phone: "9123456789", password: "secure-password-123",
    });

    await expect(CompanyUser.create({
      company_id: created.body.company._id,
      user_id: anotherUser._id,
      role: "admin",
    })).rejects.toMatchObject({ code: 11000 });
  });
});

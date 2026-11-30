import { describe, expect, it } from "@jest/globals";
import request from "supertest";
import { createApp } from "../../src/app.js";
import CompanyUser from "../../src/models/CompanyUser.js";

const origin = "http://localhost:5173";
const address = {
  address_line1: "Market Road",
  city: "Kochi",
  state: "Kerala",
  pincode: "682001",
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
      ...address,
      unexpected: true,
    });
    expect(invalidCompany.status).toBe(400);
    expect(invalidCompany.body.message).toBe("Enter valid company details, phone, and a complete Main Branch address");

    const created = await agent.post("/api/companies").set("Origin", origin).send({
      company_name: "Asha Store",
      business_type: "Retail",
      phone: "9876543210",
      ...address,
    });
    expect(created.status).toBe(201);
    expect(created.body.main_branch).toMatchObject({ branch_code: "MAIN", is_default: true });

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
      branch_code: "NORTH",
      phone: "9876543210",
      ...address,
      pincode: "invalid",
    });
    expect(invalidBranch.status).toBe(400);
    expect(invalidBranch.body.message).toBe("Enter valid branch details and a complete address");
    const added = await agent.post(branchUrl).set("Origin", origin).send({
      branch_name: "North Branch",
      branch_code: "  north  ",
      phone: "9876543210",
      ...address,
    });
    expect(added.status).toBe(201);
    expect(added.body.branch.branch_code).toBe("NORTH");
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
      company_name: "Asha Store", business_type: "Retail", phone: "9876543210", ...address,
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
    expect(inactive.body.message).toBe("Reactivate the company before changing its branches");

    membership.is_active = false;
    await membership.save();
    expect((await member.get(companyUrl)).status).toBe(404);
  });
});

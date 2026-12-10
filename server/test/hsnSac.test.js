import { beforeEach, describe, expect, it } from "@jest/globals";
import request from "supertest";
import { createApp } from "../src/app.js";
import { createSession } from "../src/services/authService.js";
import Company from "../src/models/Company.js";
import CompanyUser from "../src/models/CompanyUser.js";
import Tax from "../src/models/Tax.js";
import User from "../src/models/User.js";

const origin = "http://localhost:5173";
let app;

async function account(email, role = "admin") {
  const user = await User.create({ name: "Asha", email, phone: email === "admin@example.com" ? "9876543210" : "9123456789", password: "secure-password-123" });
  const company = await Company.create({ company_name: "Acme", business_type: "Retail", phone: "9876543210" });
  await CompanyUser.create({ company_id: company._id, user_id: user._id, role });
  const { token } = await createSession(user);
  const tax = await Tax.create({ company_id: company._id, tax_code: "GST_18", tax_name: "GST 18%", tax_type: "GST", tax_rate: "18", cess_rate: "0", is_tax_inclusive: false, effective_from: new Date("2026-01-01") });
  return { company, tax, cookie: `retail_billing_session=${token}` };
}

beforeEach(() => { app = createApp(); });

describe("HSN/SAC Master", () => {
  it("creates and lists a company-scoped HSN with its default tax", async () => {
    const { company, tax, cookie } = await account("admin@example.com");
    const create = await request(app).post(`/api/companies/${company.id}/hsn-sac`).set("Origin", origin).set("Cookie", cookie).send({ code: "9401", code_type: "GOODS_HSN", description: "Chairs and seats", default_tax_id: tax.id });
    expect(create.status).toBe(201);

    const list = await request(app).get(`/api/companies/${company.id}/hsn-sac`).set("Cookie", cookie);
    expect(list.status).toBe(200);
    expect(list.body.hsn_sacs[0].default_tax_id).toMatchObject({ tax_code: "GST_18", tax_name: "GST 18%", tax_rate: "18" });
  });

  it("rejects duplicate codes and a tax from another company", async () => {
    const first = await account("admin@example.com");
    const second = await account("other@example.com");
    const payload = { code: "9401", code_type: "GOODS_HSN", description: "Chairs", default_tax_id: first.tax.id };
    expect((await request(app).post(`/api/companies/${first.company.id}/hsn-sac`).set("Origin", origin).set("Cookie", first.cookie).send(payload)).status).toBe(201);
    expect((await request(app).post(`/api/companies/${first.company.id}/hsn-sac`).set("Origin", origin).set("Cookie", first.cookie).send(payload)).status).toBe(409);
    expect((await request(app).post(`/api/companies/${first.company.id}/hsn-sac`).set("Origin", origin).set("Cookie", first.cookie).send({ ...payload, code: "9402", default_tax_id: second.tax.id })).status).toBe(400);
  });

  it("allows members to list but not create HSN/SAC records", async () => {
    const { company, tax, cookie } = await account("admin@example.com");
    const member = await account("other@example.com", "member");
    await CompanyUser.updateOne({ company_id: member.company._id, user_id: (await User.findOne({ email: "other@example.com" }))._id }, { $set: { company_id: company._id } });
    expect((await request(app).get(`/api/companies/${company.id}/hsn-sac`).set("Cookie", member.cookie)).status).toBe(200);
    expect((await request(app).post(`/api/companies/${company.id}/hsn-sac`).set("Origin", origin).set("Cookie", member.cookie).send({ code: "9401", code_type: "GOODS_HSN", description: "Chairs", default_tax_id: tax.id })).status).toBe(403);
  });
});

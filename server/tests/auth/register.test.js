import { beforeEach, describe, expect, it } from "@jest/globals";
import bcrypt from "bcryptjs";
import request from "supertest";
import { createApp } from "../../src/app.js";
import User from "../../src/models/User.js";
import UserSession from "../../src/models/UserSession.js";

const registration = {
  name: "  Asha Patel  ",
  email: "  ASHA@example.com  ",
  phone: "9876543210",
  password: "secure-password-123",
};

let app;

beforeEach(async () => {
  app = createApp();
});

describe("POST /api/auth/register", () => {
  it("creates a normalized user, hashes the password, and logs the user in", async () => {
    const agent = request.agent(app);
    const response = await agent.post("/api/auth/register").set("Origin", "http://localhost:5173").send(registration);

    expect(response.status).toBe(201);
    expect(response.body.user).toMatchObject({
      name: "Asha Patel",
      email: "asha@example.com",
      phone: "9876543210",
      is_active: true,
    });
    expect(response.body.user).toHaveProperty("created_at");
    expect(response.body.user).toHaveProperty("updated_at");
    expect(response.body.user).not.toHaveProperty("password");
    expect(response.headers["set-cookie"][0]).toMatch(/retail_billing_session=.*HttpOnly/);
    expect(response.headers["set-cookie"][0]).toMatch(/SameSite=Lax/);

    const stored = await User.findOne({ email: "asha@example.com" }).select("+password");
    expect((await User.findOne({ email: "asha@example.com" })).password).toBeUndefined();
    expect(stored.password).not.toBe(registration.password);
    expect(stored.password).toMatch(/^\$2[aby]\$12\$/);
    expect(await bcrypt.compare(registration.password, stored.password)).toBe(true);
    expect((await agent.get("/api/auth/me")).body.user.email).toBe("asha@example.com");
    expect(await UserSession.countDocuments({ user_id: stored._id })).toBe(1);
  });

  it.each([
    ["missing name", { name: " " }],
    ["long name", { name: "a".repeat(101) }],
    ["invalid email", { email: "invalid" }],
    ["long email", { email: `${"a".repeat(250)}@b.co` }],
    ["missing phone", { phone: undefined }],
    ["short phone", { phone: "987654321" }],
    ["invalid phone prefix", { phone: "5876543210" }],
    ["nondigit phone", { phone: "98765abc10" }],
    ["short password", { password: "short" }],
    ["long byte password", { password: "é".repeat(37) }],
    ["nonstring password", { password: 12345678 }],
  ])("rejects %s", async (_label, change) => {
    const response = await request(app).post("/api/auth/register").set("Origin", "http://localhost:5173").send({ ...registration, ...change });
    expect(response.status).toBe(400);
    expect(await User.countDocuments()).toBe(0);
  });

  it("accepts a 72-byte password and a trimmed mobile number", async () => {
    const response = await request(app).post("/api/auth/register").set("Origin", "http://localhost:5173").send({
      ...registration, phone: "  9876543210  ", password: "é".repeat(36),
    });
    expect(response.status).toBe(201);
    expect(response.body.user.phone).toBe("9876543210");
  });

  it("returns 409 for an email duplicate regardless of case and spaces", async () => {
    await request(app).post("/api/auth/register").set("Origin", "http://localhost:5173").send(registration);
    const response = await request(app).post("/api/auth/register").set("Origin", "http://localhost:5173").send({
      ...registration, email: " asha@EXAMPLE.com ", phone: "9123456789",
    });
    expect(response.status).toBe(409);
    expect(response.body.field).toBe("email");
    expect(response.body.message).toBe("Email is already registered");
    expect(await User.countDocuments()).toBe(1);
  });

  it("returns 409 for a phone duplicate", async () => {
    const first = await request(app).post("/api/auth/register").set("Origin", "http://localhost:5173").send(registration);
    const second = await request(app).post("/api/auth/register").set("Origin", "http://localhost:5173").send({ ...registration, email: "other@example.com" });
    expect(first.status).toBe(201);
    expect(second.status).toBe(409);
    expect(second.body).toMatchObject({ field: "phone", message: "Phone number is already registered" });
    expect(await User.countDocuments({ phone: registration.phone })).toBe(1);
  });

  it("allows only one of two concurrent requests for the same email", async () => {
    const responses = await Promise.all([
      request(app).post("/api/auth/register").set("Origin", "http://localhost:5173").send(registration),
      request(app).post("/api/auth/register").set("Origin", "http://localhost:5173").send(registration),
    ]);
    expect(responses.map((response) => response.status).sort()).toEqual([201, 409]);
    expect(await User.countDocuments()).toBe(1);
  });

  it("limits registration attempts per IP", async () => {
    for (let attempt = 0; attempt < 10; attempt += 1) {
      const response = await request(app).post("/api/auth/register").set("Origin", "http://localhost:5173").send({});
      expect(response.status).toBe(400);
    }
    const limited = await request(app).post("/api/auth/register").set("Origin", "http://localhost:5173").send(registration);
    expect(limited.status).toBe(429);
    expect(limited.body.message).toMatch(/Too many registration attempts/);
    expect(limited.headers["retry-after"]).toBeDefined();
    expect(await User.countDocuments()).toBe(0);
  });
});

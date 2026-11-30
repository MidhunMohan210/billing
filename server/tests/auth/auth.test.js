import { beforeEach, describe, expect, it } from "@jest/globals";
import jwt from "jsonwebtoken";
import request from "supertest";
import { createApp } from "../../src/app.js";
import User from "../../src/models/User.js";
import UserSession from "../../src/models/UserSession.js";

const origin = "http://localhost:5173";
const password = "secure-password-123";
let app;

beforeEach(() => { app = createApp(); });

async function createUser(email = "asha@example.com") {
  const phone = email === "asha@example.com" ? "9876543210" : "9123456789";
  return User.create({ name: "Asha Patel", email, phone, password });
}

function login(email = "asha@example.com", suppliedPassword = password) {
  return request(app).post("/api/auth/login").set("Origin", origin).send({ email, password: suppliedPassword });
}

function cookie(response) {
  return response.headers["set-cookie"][0].split(";")[0];
}

function tokenCookie(token) {
  return `retail_billing_session=${token}`;
}

function me(sessionCookie) {
  return request(app).get("/api/auth/me").set("Cookie", sessionCookie);
}

describe("login and sessions", () => {
  it("logs in with normalized email and creates an independent seven-day session", async () => {
    const user = await createUser();
    const first = await login(" ASHA@EXAMPLE.COM ");
    const second = await login();

    expect(first.status).toBe(200);
    expect(second.status).toBe(200);
    expect(first.body.user.email).toBe("asha@example.com");
    expect(first.body.user).not.toHaveProperty("password");
    expect(cookie(first)).not.toBe(cookie(second));
    expect(first.headers["set-cookie"][0]).toMatch(/HttpOnly.*SameSite=Lax/);
    expect(first.headers["set-cookie"][0]).toMatch(/Max-Age=604800/);

    const token = cookie(first).split("=")[1];
    const payload = jwt.verify(token, process.env.JWT_SECRET, { algorithms: ["HS256"] });
    const session = await UserSession.findById(payload.sid).lean();
    expect(payload.sub).toBe(user.id);
    expect(String(session.user_id)).toBe(user.id);
    expect(session.expires_at.getTime() - payload.exp * 1000).toBeGreaterThanOrEqual(0);
    expect(session.expires_at.getTime() - payload.exp * 1000).toBeLessThan(1000);
    expect(session.expires_at.getTime() - Date.now()).toBeGreaterThan(6 * 24 * 60 * 60 * 1000);
    expect(Object.keys(session).sort()).toEqual(["_id", "created_at", "expires_at", "user_id"].sort());
    expect(await UserSession.countDocuments({ user_id: user._id })).toBe(2);
    expect((await me(cookie(first))).status).toBe(200);
  });

  it("indexes session ownership and expiry", async () => {
    const indexes = await UserSession.collection.indexes();
    expect(indexes).toEqual(expect.arrayContaining([
      expect.objectContaining({ key: { user_id: 1 } }),
      expect.objectContaining({ key: { expires_at: 1 }, expireAfterSeconds: 0 }),
    ]));
  });

  it("returns generic invalid-credential errors without creating a session", async () => {
    await createUser();
    expect((await login("unknown@example.com")).status).toBe(401);
    const wrong = await login("asha@example.com", "wrong-password");
    expect(wrong.status).toBe(401);
    expect(wrong.body.message).toBe("Invalid email or password");
    expect((await login("bad-email")).status).toBe(400);
    expect(await UserSession.countDocuments()).toBe(0);
  });

  it("rejects passwords over 72 UTF-8 bytes, including a valid prefix with a suffix", async () => {
    await User.create({ name: "Asha Patel", email: "asha@example.com", phone: "9876543210", password: "a".repeat(72) });
    expect((await login("asha@example.com", "a".repeat(72))).status).toBe(200);
    expect((await login("asha@example.com", "a".repeat(72) + "suffix")).status).toBe(400);
    expect((await login("asha@example.com", "é".repeat(37))).status).toBe(400);
    expect(await UserSession.countDocuments()).toBe(1);
  });

  it("rejects inactive users and invalidates an existing session when a user is deactivated", async () => {
    const user = await createUser();
    const signedIn = await login();
    await User.updateOne({ _id: user._id }, { $set: { is_active: false } });
    expect((await me(cookie(signedIn))).status).toBe(401);
    expect((await login()).status).toBe(403);
  });

  it("rejects absent, malformed, tampered, expired, and sessionless JWTs", async () => {
    const user = await createUser();
    const signedIn = await login();
    const validToken = cookie(signedIn).split("=")[1];
    const payload = jwt.decode(validToken);
    const missingSession = jwt.sign({ sub: user.id, sid: "000000000000000000000000" }, process.env.JWT_SECRET, { algorithm: "HS256", expiresIn: "1h" });
    const missingSid = jwt.sign({ sub: user.id }, process.env.JWT_SECRET, { algorithm: "HS256", expiresIn: "1h" });
    const expired = jwt.sign({ sub: user.id, sid: payload.sid }, process.env.JWT_SECRET, { algorithm: "HS256", expiresIn: -1 });

    expect((await request(app).get("/api/auth/me")).status).toBe(401);
    for (const token of ["malformed", `${validToken}x`, missingSession, missingSid, expired]) {
      expect((await me(tokenCookie(token))).status).toBe(401);
    }
  });

  it("rejects session ownership mismatches and expired session records", async () => {
    const firstUser = await createUser();
    const secondUser = await createUser("other@example.com");
    const signedIn = await login(firstUser.email);
    const payload = jwt.decode(cookie(signedIn).split("=")[1]);
    const wrongOwner = jwt.sign({ sub: secondUser.id, sid: payload.sid }, process.env.JWT_SECRET, { algorithm: "HS256", expiresIn: "1h" });
    expect((await me(tokenCookie(wrongOwner))).status).toBe(401);

    await UserSession.updateOne({ _id: payload.sid }, { $set: { expires_at: new Date(Date.now() - 1000) } });
    expect((await me(cookie(signedIn))).status).toBe(401);
  });

  it("revokes only the current device, clears its cookie, and remains idempotent", async () => {
    await createUser();
    const first = await login();
    const second = await login();
    const firstCookie = cookie(first);
    const secondCookie = cookie(second);

    const logout = await request(app).post("/api/auth/logout").set("Origin", origin).set("Cookie", firstCookie);
    expect(logout.status).toBe(200);
    expect(logout.headers["set-cookie"][0]).toMatch(/retail_billing_session=;.*Expires=/);
    expect((await me(firstCookie)).status).toBe(401);
    expect((await me(secondCookie)).status).toBe(200);
    expect(await UserSession.countDocuments()).toBe(1);
    expect((await request(app).post("/api/auth/logout").set("Origin", origin).set("Cookie", firstCookie)).status).toBe(200);
    expect((await request(app).post("/api/auth/logout").set("Origin", origin)).status).toBe(200);
    expect(await UserSession.countDocuments()).toBe(1);
  });

  it("protects company APIs with the same session validation", async () => {
    const user = await createUser();
    const signedIn = await login();
    expect((await request(app).get("/api/companies")).status).toBe(401);
    expect((await request(app).get("/api/companies").set("Cookie", cookie(signedIn))).status).toBe(200);
    await UserSession.deleteMany({ user_id: user._id });
    expect((await request(app).get("/api/companies").set("Cookie", cookie(signedIn))).status).toBe(401);
  });
});

describe("login limits and origin policy", () => {
  it("limits five failed attempts for a normalized email and IP", async () => {
    await createUser();
    for (let attempt = 0; attempt < 5; attempt += 1) {
      expect((await login(attempt % 2 ? " ASHA@EXAMPLE.COM " : "asha@example.com", "wrong-password")).status).toBe(401);
    }
    const limited = await login();
    expect(limited.status).toBe(429);
    expect(limited.headers["retry-after"]).toBeDefined();
    expect(await UserSession.countDocuments()).toBe(0);
  });

  it("resets the failed-attempt count after success", async () => {
    await createUser();
    for (let attempt = 0; attempt < 4; attempt += 1) expect((await login("asha@example.com", "wrong")).status).toBe(401);
    expect((await login()).status).toBe(200);
    for (let attempt = 0; attempt < 5; attempt += 1) expect((await login("asha@example.com", "wrong")).status).toBe(401);
    expect((await login()).status).toBe(429);
  });

  it("keeps failed counters separate by email and trusted client IP", async () => {
    const previousHops = process.env.TRUST_PROXY_HOPS;
    process.env.TRUST_PROXY_HOPS = "1";
    try {
      const proxyApp = createApp();
      await createUser();
      await createUser("other@example.com");
      const from = (ip, email, suppliedPassword) => request(proxyApp).post("/api/auth/login")
        .set("Origin", origin).set("X-Forwarded-For", ip).send({ email, password: suppliedPassword });

      for (let attempt = 0; attempt < 5; attempt += 1) {
        expect((await from("203.0.113.1", "asha@example.com", "wrong")).status).toBe(401);
      }
      expect((await from("203.0.113.1", "asha@example.com", password)).status).toBe(429);
      expect((await from("203.0.113.1", "other@example.com", password)).status).toBe(200);
      expect((await from("203.0.113.2", "asha@example.com", password)).status).toBe(200);
    } finally {
      if (previousHops === undefined) delete process.env.TRUST_PROXY_HOPS;
      else process.env.TRUST_PROXY_HOPS = previousHops;
    }
  });

  it("limits all login requests from one IP after 30 attempts", async () => {
    for (let attempt = 0; attempt < 30; attempt += 1) {
      expect((await login(`unknown${attempt}@example.com`)).status).toBe(401);
    }
    const limited = await login("another@example.com");
    expect(limited.status).toBe(429);
    expect(limited.body.message).toMatch(/Too many login requests/);
  });

  it("rejects missing or disallowed browser origins, while allowing explicit origin-less clients", async () => {
    await createUser();
    expect((await request(app).post("/api/auth/login").send({ email: "asha@example.com", password })).status).toBe(403);
    expect((await request(app).post("/api/auth/login").set("Origin", "https://other.example").send({ email: "asha@example.com", password })).status).toBe(403);
    expect((await request(app).post("/api/auth/login").set("Origin", "https://other.example").set("X-Requested-With", "XMLHttpRequest").send({ email: "asha@example.com", password })).status).toBe(403);
    expect((await request(app).post("/api/auth/login").set("X-Requested-With", "XMLHttpRequest").send({ email: "asha@example.com", password })).status).toBe(200);
    expect((await request(app).post("/api/auth/logout")).status).toBe(403);
    expect((await request(app).post("/api/auth/register").send({})).status).toBe(403);
    expect((await request(app).post("/api/companies").send({})).status).toBe(403);
  });
});

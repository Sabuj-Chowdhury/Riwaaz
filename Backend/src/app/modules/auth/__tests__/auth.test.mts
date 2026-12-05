import "./setup-env";

import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { MongoMemoryServer } from "mongodb-memory-server";
import mongoose from "mongoose";
import os from "node:os";
import path from "node:path";
import request from "supertest";
import {
  afterAll,
  beforeAll,
  beforeEach,
  describe,
  expect,
  it,
} from "vitest";
import app from "../../../../app";
import { Role } from "../../user/user.interface";
import { User } from "../../user/user.model";
import { ensureSuperAdminUser } from "../../user/user.service";

const API = "/api/v1/auth";
const ADMIN_USERNAME = "admin";
const ADMIN_PASSWORD = "AdminPass123!";
const SEED_ADMIN_USERNAME = "superadmin";
const SEED_ADMIN_PASSWORD = "SeedPass123!";
const INVALID_CREDENTIALS = "Invalid username or password";

let mongo: MongoMemoryServer;

let ipSequence = 0;
const nextIp = () => {
  ipSequence += 1;
  return `10.30.${Math.floor(ipSequence / 250)}.${(ipSequence % 250) + 1}`;
};

const post = (path: string, ip = nextIp()) =>
  request(app).post(path).set("X-Forwarded-For", ip);

const get = (path: string, ip = nextIp()) =>
  request(app).get(path).set("X-Forwarded-For", ip);

const login = (password = ADMIN_PASSWORD, username = ADMIN_USERNAME) =>
  post(`${API}/login`).send({ username, password });

const bearer = (token: string) => ({ Authorization: `Bearer ${token}` });

beforeAll(async () => {
  // The default MongoDB 8.x macOS binary needs a newer libc++ than macOS 12
  // provides, so pin a 7.0 build that runs on this platform. The directory is
  // only a cache: on a fresh machine mongodb-memory-server downloads there.
  mongo = await MongoMemoryServer.create({
    binary: {
      version: "7.0.14",
      downloadDir: path.join(os.homedir(), ".cache", "mongodb-binaries"),
    },
  });
  await mongoose.connect(mongo.getUri(), { dbName: "riwaaz-auth-test" });
  await User.init();
}, 120_000);

afterAll(async () => {
  await mongoose.disconnect();
  if (mongo) {
    await mongo.stop();
  }
}, 60_000);

beforeEach(async () => {
  await User.deleteMany({});
  await User.create({
    name: "Test Admin",
    username: ADMIN_USERNAME,
    password: await bcrypt.hash(ADMIN_PASSWORD, 4),
    role: Role.SUPER_ADMIN,
    isActive: true,
    isDeleted: false,
  });
});

describe("POST /auth/login", () => {
  it("returns an access token, a refresh token and a safe user", async () => {
    const response = await login(ADMIN_PASSWORD, "  ADMIN  ");

    expect(response.status).toBe(200);
    expect(response.body.success).toBe(true);
    expect(response.body.message).toBe("Logged in successfully");

    const { accessToken, refreshToken, user } = response.body.data;
    expect(typeof accessToken).toBe("string");
    expect(accessToken.length).toBeGreaterThan(0);
    expect(typeof refreshToken).toBe("string");
    expect(refreshToken.length).toBeGreaterThan(0);

    expect(user).toMatchObject({
      name: "Test Admin",
      username: ADMIN_USERNAME,
      role: Role.SUPER_ADMIN,
      isActive: true,
    });
    expect(typeof user._id).toBe("string");
    expect(user).not.toHaveProperty("password");
    expect(user).not.toHaveProperty("tokenVersion");
    expect(user).not.toHaveProperty("isDeleted");

    const stored = await User.findOne({ username: ADMIN_USERNAME }).lean();
    expect(stored?.lastLoginAt).toBeInstanceOf(Date);

    const payload = jwt.verify(
      accessToken,
      process.env.JWT_ACCESS_SECRET as string,
    ) as jwt.JwtPayload;
    expect(payload.userID).toBe(user._id);
    expect(payload.tokenVersion).toBe(0);
  });

  it("rejects a wrong password with the generic 401 message", async () => {
    const response = await login("WrongPassword1!");

    expect(response.status).toBe(401);
    expect(response.body.success).toBe(false);
    expect(response.body.message).toBe(INVALID_CREDENTIALS);
    expect(response.body.data).toBeUndefined();
  });

  it("rejects an unknown username with the same generic 401 message", async () => {
    const response = await login(ADMIN_PASSWORD, "does-not-exist");

    expect(response.status).toBe(401);
    expect(response.body.message).toBe(INVALID_CREDENTIALS);
  });

  it("rejects an inactive account with the same generic 401 message", async () => {
    await User.create({
      name: "Inactive Admin",
      username: "inactive",
      password: await bcrypt.hash("InactivePass1!", 4),
      role: Role.ADMIN,
      isActive: false,
    });

    const response = await login("InactivePass1!", "inactive");

    expect(response.status).toBe(401);
    expect(response.body.message).toBe(INVALID_CREDENTIALS);

    const stored = await User.findOne({ username: "inactive" }).lean();
    expect(stored?.lastLoginAt).toBeUndefined();
  });

  it("returns a 400 validation error when fields are missing", async () => {
    const response = await post(`${API}/login`).send({});

    expect(response.status).toBe(400);
    expect(response.body.success).toBe(false);
    expect(response.body.message).toBe("Validation error");
    expect(response.body.errorSource).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ path: "username" }),
        expect.objectContaining({ path: "password" }),
      ]),
    );
  });

  it("rate limits repeated attempts with the contract 429 envelope", async () => {
    const ip = nextIp();
    const send = () =>
      request(app)
        .post(`${API}/login`)
        .set("X-Forwarded-For", ip)
        .send({ username: "nobody", password: "nothing" });

    for (let attempt = 0; attempt < 10; attempt += 1) {
      const response = await send();
      expect(response.status).toBe(401);
    }

    const blocked = await send();
    expect(blocked.status).toBe(429);
    expect(blocked.body).toEqual({
      success: false,
      message: "Too many requests. Please try again shortly.",
      errorSource: [],
      err: null,
      stack: null,
    });
  });
});

describe("POST /auth/refresh-token", () => {
  it("rotates both tokens and invalidates the previous pair", async () => {
    const loginResponse = await login();
    const oldAccess = loginResponse.body.data.accessToken as string;
    const oldRefresh = loginResponse.body.data.refreshToken as string;

    const firstRefresh = await post(`${API}/refresh-token`).send({
      refreshToken: oldRefresh,
    });

    expect(firstRefresh.status).toBe(200);
    expect(firstRefresh.body.success).toBe(true);
    const newAccess = firstRefresh.body.data.accessToken as string;
    const newRefresh = firstRefresh.body.data.refreshToken as string;
    expect(newAccess).not.toBe(oldAccess);
    expect(newRefresh).not.toBe(oldRefresh);

    const meWithOldAccess = await get(`${API}/me`).set(
      bearer(oldAccess),
    );
    expect(meWithOldAccess.status).toBe(401);

    const meWithNewAccess = await get(`${API}/me`).set(
      bearer(newAccess),
    );
    expect(meWithNewAccess.status).toBe(200);

    const replay = await post(`${API}/refresh-token`).send({
      refreshToken: oldRefresh,
    });
    expect(replay.status).toBe(401);
    expect(replay.body.message).toBe("Invalid or expired refresh token");

    const secondRefresh = await post(`${API}/refresh-token`).send({
      refreshToken: newRefresh,
    });
    expect(secondRefresh.status).toBe(200);
  });

  it("lets exactly one of two concurrent refreshes win", async () => {
    const loginResponse = await login();
    const refreshToken = loginResponse.body.data.refreshToken as string;

    const [first, second] = await Promise.all([
      post(`${API}/refresh-token`).send({ refreshToken }),
      post(`${API}/refresh-token`).send({ refreshToken }),
    ]);

    const statuses = [first.status, second.status].sort();
    expect(statuses).toEqual([200, 401]);
  });

  it("rejects an access token presented as a refresh token", async () => {
    const loginResponse = await login();

    const response = await post(`${API}/refresh-token`).send({
      refreshToken: loginResponse.body.data.accessToken,
    });

    expect(response.status).toBe(401);
    expect(response.body.message).toBe("Invalid or expired refresh token");
  });

  it("rejects a refresh token for an inactive account", async () => {
    const loginResponse = await login();
    const refreshToken = loginResponse.body.data.refreshToken as string;

    await User.updateOne(
      { username: ADMIN_USERNAME },
      { $set: { isActive: false } },
    );

    const response = await post(`${API}/refresh-token`).send({
      refreshToken,
    });

    expect(response.status).toBe(401);
    expect(response.body.message).toBe("Invalid or expired refresh token");
  });

  it("rejects an expired refresh token", async () => {
    const expired = jwt.sign(
      { userID: "000000000000000000000000", tokenVersion: 0 },
      process.env.JWT_REFRESH_SECRET as string,
      { expiresIn: "-1s" },
    );

    const response = await post(`${API}/refresh-token`).send({
      refreshToken: expired,
    });

    expect(response.status).toBe(401);
  });
});

describe("POST /auth/logout", () => {
  it("increments tokenVersion and revokes the access and refresh tokens", async () => {
    const loginResponse = await login();
    const accessToken = loginResponse.body.data.accessToken as string;
    const refreshToken = loginResponse.body.data.refreshToken as string;

    const logoutResponse = await post(`${API}/logout`).set(
      bearer(accessToken),
    );

    expect(logoutResponse.status).toBe(200);
    expect(logoutResponse.body.success).toBe(true);
    expect(logoutResponse.body.message).toBe("Logged out successfully");

    const stored = await User.findOne({ username: ADMIN_USERNAME }).lean();
    expect(stored?.tokenVersion).toBe(1);

    const meResponse = await get(`${API}/me`).set(bearer(accessToken));
    expect(meResponse.status).toBe(401);

    const refreshResponse = await post(`${API}/refresh-token`).send({
      refreshToken,
    });
    expect(refreshResponse.status).toBe(401);
  });

  it("requires an access token", async () => {
    const response = await post(`${API}/logout`);

    expect(response.status).toBe(401);
    expect(response.body.success).toBe(false);
  });
});

describe("POST /auth/change-password", () => {
  it("rejects an incorrect current password", async () => {
    const loginResponse = await login();
    const accessToken = loginResponse.body.data.accessToken as string;

    const response = await post(`${API}/change-password`)
      .set(bearer(accessToken))
      .send({ oldPassword: "WrongPass1!", newPassword: "NewPass123!" });

    expect(response.status).toBe(400);
    expect(response.body.message).toBe("Current password is incorrect");
  });

  it("rejects a new password equal to the current one", async () => {
    const loginResponse = await login();
    const accessToken = loginResponse.body.data.accessToken as string;

    const response = await post(`${API}/change-password`)
      .set(bearer(accessToken))
      .send({
        oldPassword: ADMIN_PASSWORD,
        newPassword: ADMIN_PASSWORD,
      });

    expect(response.status).toBe(400);
    expect(response.body.errorSource).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ path: "newPassword" }),
      ]),
    );
  });

  it("changes the password and revokes every existing token", async () => {
    const loginResponse = await login();
    const accessToken = loginResponse.body.data.accessToken as string;
    const refreshToken = loginResponse.body.data.refreshToken as string;

    const response = await post(`${API}/change-password`)
      .set(bearer(accessToken))
      .send({ oldPassword: ADMIN_PASSWORD, newPassword: "NewPass123!" });

    expect(response.status).toBe(200);
    expect(response.body.success).toBe(true);
    expect(response.body.message).toBe("Password changed successfully");

    const meResponse = await get(`${API}/me`).set(bearer(accessToken));
    expect(meResponse.status).toBe(401);

    const refreshResponse = await post(`${API}/refresh-token`).send({
      refreshToken,
    });
    expect(refreshResponse.status).toBe(401);

    const oldPasswordLogin = await login(ADMIN_PASSWORD);
    expect(oldPasswordLogin.status).toBe(401);

    const newPasswordLogin = await login("NewPass123!");
    expect(newPasswordLogin.status).toBe(200);
  });

  it("requires an access token", async () => {
    const response = await post(`${API}/change-password`).send({
      oldPassword: ADMIN_PASSWORD,
      newPassword: "NewPass123!",
    });

    expect(response.status).toBe(401);
  });
});

describe("GET /auth/me", () => {
  it("returns the current admin in the safe shape", async () => {
    const loginResponse = await login();
    const accessToken = loginResponse.body.data.accessToken as string;

    const response = await get(`${API}/me`).set(bearer(accessToken));

    expect(response.status).toBe(200);
    expect(response.body.success).toBe(true);
    expect(response.body.data).toMatchObject({
      username: ADMIN_USERNAME,
      name: "Test Admin",
      role: Role.SUPER_ADMIN,
      isActive: true,
    });
    expect(response.body.data).not.toHaveProperty("password");
    expect(response.body.data).not.toHaveProperty("tokenVersion");
    expect(response.body.data).not.toHaveProperty("isDeleted");
  });

  it("rejects a missing token", async () => {
    const response = await get(`${API}/me`);

    expect(response.status).toBe(401);
    expect(response.body.success).toBe(false);
  });

  it("rejects an expired access token", async () => {
    const expired = jwt.sign(
      {
        userID: "000000000000000000000000",
        username: ADMIN_USERNAME,
        role: Role.SUPER_ADMIN,
        tokenVersion: 0,
      },
      process.env.JWT_ACCESS_SECRET as string,
      { expiresIn: "-1s" },
    );

    const response = await get(`${API}/me`).set(bearer(expired));

    expect(response.status).toBe(401);
  });
});

describe("ensureSuperAdminUser", () => {
  it("creates, is idempotent and repairs the seeded super admin", async () => {
    await User.deleteMany({});

    const first = await ensureSuperAdminUser();
    expect(first.created).toBe(true);
    expect(first.repaired).toBe(false);
    expect(first.username).toBe(SEED_ADMIN_USERNAME);

    const created = await User.findOne({
      username: SEED_ADMIN_USERNAME,
    }).select("+password");
    expect(created).not.toBeNull();
    expect(created?.role).toBe(Role.SUPER_ADMIN);
    expect(created?.isActive).toBe(true);
    expect(created?.isDeleted).toBe(false);
    expect(
      await bcrypt.compare(SEED_ADMIN_PASSWORD, created?.password ?? ""),
    ).toBe(true);

    const second = await ensureSuperAdminUser();
    expect(second.created).toBe(false);
    expect(second.repaired).toBe(false);

    await User.updateOne(
      { username: SEED_ADMIN_USERNAME },
      { $set: { role: Role.ADMIN, isActive: false, isDeleted: true } },
    );

    const third = await ensureSuperAdminUser();
    expect(third.created).toBe(false);
    expect(third.repaired).toBe(true);

    const repaired = await User.findOne({ username: SEED_ADMIN_USERNAME });
    expect(repaired?.role).toBe(Role.SUPER_ADMIN);
    expect(repaired?.isActive).toBe(true);
    expect(repaired?.isDeleted).toBe(false);

    const passwordLogin = await login(
      SEED_ADMIN_PASSWORD,
      SEED_ADMIN_USERNAME,
    );
    expect(passwordLogin.status).toBe(200);
  });
});

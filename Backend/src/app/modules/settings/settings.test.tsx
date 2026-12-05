import mongoose from "mongoose";
import { MongoMemoryServer } from "mongodb-memory-server";
import request from "supertest";
import {
  afterAll,
  beforeAll,
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from "vitest";
import app from "../../../app";
import { generateToken } from "../../utils/jwt";
import { Role } from "../user/user.interface";
import { User } from "../user/user.model";
import { Settings } from "./settings.model";

const cloudinary = vi.hoisted(() => {
  let counter = 0;
  const upload = vi.fn(
    async (
      _buffer: Buffer,
      options: { folder?: string; publicId?: string } = {},
    ) => {
      counter += 1;
      const folder = options.folder ?? "riwaaz";
      return {
        url: `https://res.cloudinary.com/demo/image/upload/${folder}/asset-${counter}.svg`,
        publicId: `${folder}/asset-${counter}`,
      };
    },
  );
  const remove = vi.fn(async (_urls: string[]) => undefined);

  return {
    upload,
    remove,
    reset: () => {
      counter = 0;
      upload.mockClear();
      remove.mockClear();
    },
  };
});

vi.mock("../../utils/upload", () => ({
  uploadBufferToCloudinary: cloudinary.upload,
  deleteImagesFromCloudinary: cloudinary.remove,
}));

const testEnv = vi.hoisted(() => {
  const env = {
    NODE_ENV: "test",
    DB_URL: "mongodb://127.0.0.1:27017/riwaaz-unused-settings-db",
    JWT_ACCESS_SECRET: "test-access-secret-value-123456",
    JWT_REFRESH_SECRET: "test-refresh-secret-value-123456",
    SUPER_ADMIN_USERNAME: "admin",
    SUPER_ADMIN_PASSWORD: "password123",
    FRONTEND_URL: "http://localhost:3000",
    CLOUDINARY_CLOUD_NAME: "test",
    CLOUDINARY_API_KEY: "test",
    CLOUDINARY_API_SECRET: "test",
    CLOUDINARY_FOLDER: "riwaaz-test",
  } as const;

  for (const [key, value] of Object.entries(env)) {
    process.env[key] = value;
  }

  return env;
});

const API = "/api/v1/settings";

const SETTINGS_KEYS = [
  "address",
  "copyright",
  "email",
  "facebook",
  "favicon",
  "footerBlurb",
  "instagram",
  "logoDark",
  "logoLight",
  "messenger",
  "phones",
  "seoDescription",
  "seoTitle",
  "whatsapp",
].sort();

const OLD_LOGO_LIGHT =
  "https://res.cloudinary.com/demo/image/upload/riwaaz-test/settings/old-light.svg";
const OLD_LOGO_DARK =
  "https://res.cloudinary.com/demo/image/upload/riwaaz-test/settings/old-dark.svg";
const OLD_FAVICON =
  "https://res.cloudinary.com/demo/image/upload/riwaaz-test/settings/old-favicon.png";

let mongod: MongoMemoryServer;
let authHeader: { Authorization: string };

const auth = () => authHeader;

function settingsPayload(overrides: Record<string, unknown> = {}) {
  return {
    logoLight: OLD_LOGO_LIGHT,
    logoDark: OLD_LOGO_DARK,
    favicon: OLD_FAVICON,
    email: "bdriwaaz@gmail.com",
    phones: ["+880 1632-631133", "+880 01843742952"],
    whatsapp: "+8801632631133",
    messenger: "https://m.me/61585639251682",
    instagram: "https://www.instagram.com/riwaaz_bd/",
    facebook: "https://www.facebook.com/p/Riwaaz-BD-61585639251682/",
    address: "Dhaka, Bangladesh",
    footerBlurb:
      "Riwaaz is a contemporary menswear label rooted in quiet craftsmanship.",
    seoTitle: "Riwaaz",
    seoDescription:
      "Contemporary menswear from Dhaka. Panjabi, festive and signature pieces.",
    copyright: "© 2026 RIWAAZ. All Rights Reserved.",
    ...overrides,
  };
}

async function seedSettings(): Promise<void> {
  await Settings.create(settingsPayload());
}

async function resetData(): Promise<void> {
  await Settings.deleteMany({});
  await seedSettings();
}

beforeAll(async () => {
  mongod = await MongoMemoryServer.create({
    binary: { version: process.env.MONGOMS_VERSION ?? "7.0.14" },
  });
  await mongoose.connect(mongod.getUri(), {
    dbName: "riwaaz-settings-test",
  });
  await Settings.init();

  const admin = await User.create({
    name: "Test Admin",
    username: "test-admin",
    password: "hashed-password",
    role: Role.SUPER_ADMIN,
    isActive: true,
    isDeleted: false,
    tokenVersion: 0,
  });

  const token = generateToken(
    {
      userID: admin._id.toString(),
      username: admin.username,
      role: admin.role,
      tokenVersion: admin.tokenVersion,
    },
    testEnv.JWT_ACCESS_SECRET,
    "15m",
  );

  authHeader = { Authorization: `Bearer ${token}` };
}, 120_000);

beforeEach(async () => {
  cloudinary.reset();
  await resetData();
});

afterAll(async () => {
  await mongoose.disconnect();
  await mongod.stop();
}, 30_000);

describe("GET /api/v1/settings", () => {
  it("returns exactly the contract settings shape", async () => {
    const res = await request(app).get(API).expect(200);

    expect(res.body.success).toBe(true);
    expect(res.body.message).toBe("Settings retrieved");
    expect(Object.keys(res.body.data).sort()).toEqual(SETTINGS_KEYS);
    expect(res.body.data).toEqual(settingsPayload());
  });

  it("returns 404 when settings are not configured and never writes", async () => {
    await Settings.deleteMany({});

    const res = await request(app).get(API).expect(404);

    expect(res.body.success).toBe(false);
    expect(res.body.message).toBe("Settings are not configured yet");
    expect(await Settings.countDocuments({})).toBe(0);
  });
});

describe("PATCH /api/v1/settings", () => {
  it("requires an admin token", async () => {
    const res = await request(app)
      .patch(API)
      .field("data", JSON.stringify({ footerBlurb: "updated" }));

    expect(res.status).toBe(401);
  });

  it("updates fields and public GET reflects them immediately", async () => {
    const res = await request(app)
      .patch(API)
      .set(auth())
      .field(
        "data",
        JSON.stringify({
          footerBlurb: "Scented comfort",
          email: "hello@riwaaz.test",
        }),
      )
      .expect(200);

    expect(res.body.success).toBe(true);
    expect(res.body.message).toBe("Settings updated");
    expect(res.body.data.footerBlurb).toBe("Scented comfort");
    expect(res.body.data.email).toBe("hello@riwaaz.test");

    const publicRes = await request(app).get(API).expect(200);
    expect(publicRes.body.data.footerBlurb).toBe("Scented comfort");
    expect(publicRes.body.data.email).toBe("hello@riwaaz.test");
    expect(publicRes.body.data.address).toBe("Dhaka, Bangladesh");
    expect(await Settings.countDocuments({})).toBe(1);
  });

  it("creates the singleton when missing and never duplicates it", async () => {
    await Settings.deleteMany({});

    await request(app)
      .patch(API)
      .set(auth())
      .field("data", JSON.stringify(settingsPayload()))
      .expect(200);

    await request(app)
      .patch(API)
      .set(auth())
      .field("data", JSON.stringify({ footerBlurb: "second save" }))
      .expect(200);

    expect(await Settings.countDocuments({})).toBe(1);

    const res = await request(app).get(API).expect(200);
    expect(res.body.data.footerBlurb).toBe("second save");
  });

  it("replaces logo and favicon files and deletes only the replaced ones", async () => {
    const res = await request(app)
      .patch(API)
      .set(auth())
      .field("data", JSON.stringify({ footerBlurb: "brand refresh" }))
      .attach("logoLight", Buffer.from("light"), {
        filename: "logo-light.svg",
        contentType: "image/svg+xml",
      })
      .attach("favicon", Buffer.from("icon"), {
        filename: "favicon.png",
        contentType: "image/png",
      })
      .expect(200);

    expect(cloudinary.upload).toHaveBeenCalledTimes(2);
    for (const call of cloudinary.upload.mock.calls) {
      expect(call[1]).toMatchObject({ folder: "riwaaz-test/settings" });
    }
    expect(res.body.data.logoLight).toContain("riwaaz-test/settings/asset-");
    expect(res.body.data.favicon).toContain("riwaaz-test/settings/asset-");
    expect(res.body.data.logoDark).toBe(OLD_LOGO_DARK);

    const removed = cloudinary.remove.mock.calls.flatMap((call) => call[0]);
    expect(removed).toEqual(
      expect.arrayContaining([OLD_LOGO_LIGHT, OLD_FAVICON]),
    );
    expect(removed).not.toContain(OLD_LOGO_DARK);
  });

  it("accepts an asset-only save with an empty data object", async () => {
    const res = await request(app)
      .patch(API)
      .set(auth())
      .field("data", "{}")
      .attach("favicon", Buffer.from("icon"), {
        filename: "favicon.png",
        contentType: "image/png",
      })
      .expect(200);

    expect(res.body.data.favicon).toContain("riwaaz-test/settings/asset-");
    expect(res.body.data.address).toBe("Dhaka, Bangladesh");
    expect(res.body.data.email).toBe("bdriwaaz@gmail.com");
  });

  it("does not delete images that were not replaced", async () => {
    await request(app)
      .patch(API)
      .set(auth())
      .field("data", JSON.stringify({ footerBlurb: "text only" }))
      .expect(200);

    expect(cloudinary.upload).not.toHaveBeenCalled();
    expect(cloudinary.remove).not.toHaveBeenCalled();
    expect(await Settings.countDocuments({})).toBe(1);
  });

  it("rolls back uploaded files when the save fails", async () => {
    const spy = vi
      .spyOn(Settings, "findOneAndUpdate")
      .mockRejectedValueOnce(new Error("database unavailable"));

    const res = await request(app)
      .patch(API)
      .set(auth())
      .field("data", JSON.stringify({}))
      .attach("logoDark", Buffer.from("dark"), {
        filename: "logo-dark.svg",
        contentType: "image/svg+xml",
      });

    expect(res.status).toBe(500);
    expect(cloudinary.upload).toHaveBeenCalledTimes(1);
    expect(cloudinary.remove).toHaveBeenCalledWith([
      "https://res.cloudinary.com/demo/image/upload/riwaaz-test/settings/asset-1.svg",
    ]);

    const settings = await Settings.findOne().lean();
    expect(settings?.logoDark).toBe(OLD_LOGO_DARK);
    spy.mockRestore();
  });

  it.each([
    {
      label: "invalid email",
      payload: { email: "not-an-email" },
      path: "email",
    },
    {
      label: "non-https social URL",
      payload: { messenger: "http://m.me/61585639251682" },
      path: "messenger",
    },
    {
      label: "empty phones",
      payload: { phones: [] },
      path: "phones",
    },
    {
      label: "empty phone entry",
      payload: { phones: [""] },
      path: "phones.0",
    },
  ])("rejects $label", async ({ payload, path }) => {
    const res = await request(app)
      .patch(API)
      .set(auth())
      .field("data", JSON.stringify(payload));

    expect(res.status).toBe(400);
    expect(res.body.message).toBe("Validation error");
    expect(
      res.body.errorSource.some(
        (source: { path: string }) => source.path === path,
      ),
    ).toBe(true);

    const settings = await Settings.findOne().lean();
    expect(settings?.email).toBe("bdriwaaz@gmail.com");
    expect(settings?.messenger).toBe("https://m.me/61585639251682");
  });

  it("rejects an incomplete create when no document exists", async () => {
    await Settings.deleteMany({});

    const res = await request(app)
      .patch(API)
      .set(auth())
      .field("data", JSON.stringify({ footerBlurb: "only a blurb" }));

    expect(res.status).toBe(400);
    expect(res.body.message).toBe("Validation error");
    expect(await Settings.countDocuments({})).toBe(0);
  });
});

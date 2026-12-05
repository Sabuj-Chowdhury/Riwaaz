import "dotenv/config";
import { z } from "zod";

const envSchema = z.object({
  PORT: z.coerce.number().int().positive().default(5000),
  NODE_ENV: z.enum(["development", "production", "test"]).default("development"),
  DB_URL: z.string().min(1, "DB_URL is required"),

  JWT_ACCESS_SECRET: z.string().min(16),
  JWT_ACCESS_EXPIRES: z.string().min(1).default("15m"),
  JWT_REFRESH_SECRET: z.string().min(16),
  JWT_REFRESH_EXPIRES: z.string().min(1).default("7d"),
  BCRYPT_SALT_ROUND: z.coerce.number().int().min(8).max(16).default(12),

  SUPER_ADMIN_NAME: z.string().min(1).default("Super Admin"),
  SUPER_ADMIN_USERNAME: z.string().min(1),
  SUPER_ADMIN_PASSWORD: z.string().min(6),

  FRONTEND_URL: z.string().url(),
  CORS_ORIGINS: z.string().optional(),

  // Public read caching. Enabled by default; set `PUBLIC_CACHE_ENABLED=false`
  // to emit `Cache-Control: no-store` everywhere (e.g. while debugging).
  PUBLIC_CACHE_ENABLED: z
    .string()
    .optional()
    .transform((value) =>
      value === undefined
        ? true
        : !["false", "0", "off", "no"].includes(value.trim().toLowerCase()),
    ),
  PUBLIC_CACHE_MAX_AGE: z.coerce.number().int().min(0).default(30),
  PUBLIC_CACHE_STALE_WHILE_REVALIDATE: z.coerce
    .number()
    .int()
    .min(0)
    .default(120),

  CLOUDINARY_CLOUD_NAME: z.string().min(1),
  CLOUDINARY_API_KEY: z.string().min(1),
  CLOUDINARY_API_SECRET: z.string().min(1),
  CLOUDINARY_FOLDER: z.string().min(1).default("riwaaz"),
});

const parsed = envSchema.safeParse(process.env);

if (!parsed.success) {
  console.error("Invalid environment variables:");
  console.error(JSON.stringify(parsed.error.issues, null, 2));
  process.exit(1);
}

const raw = parsed.data;

const corsOrigins = Array.from(
  new Set([
    raw.FRONTEND_URL,
    ...(raw.CORS_ORIGINS ?? "")
      .split(",")
      .map((origin) => origin.trim())
      .filter(Boolean),
  ]),
);

export const env = {
  ...raw,
  CORS_ORIGINS: corsOrigins,
};

export type Env = typeof env;

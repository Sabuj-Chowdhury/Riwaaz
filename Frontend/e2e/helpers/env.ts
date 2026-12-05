import { existsSync, readFileSync } from "node:fs";
import path from "node:path";

// Playwright transpiles specs to CommonJS for this package, so `__dirname`
// resolves relative to this helper file.
const helperDir = __dirname;

export const frontendRoot = path.resolve(helperDir, "../..");
export const workspaceRoot = path.resolve(frontendRoot, "..");
export const backendEnvPath = path.join(workspaceRoot, "Backend", ".env");
export const uploadImagePath = path.join(
  frontendRoot,
  "public",
  "images",
  "dummy",
  "products",
  "aariz",
  "01.jpg",
);

export interface AdminCredentials {
  username: string;
  password: string;
}

function unquote(value: string): string {
  const trimmed = value.trim();
  if (
    (trimmed.startsWith('"') && trimmed.endsWith('"')) ||
    (trimmed.startsWith("'") && trimmed.endsWith("'"))
  ) {
    return trimmed.slice(1, -1);
  }
  return trimmed.replace(/\s+#.*$/, "").trim();
}

/** Minimal dotenv parser: enough for `KEY=value`, quotes and export prefixes. */
export function readEnvFile(file: string): Record<string, string> {
  if (!existsSync(file)) return {};

  const values: Record<string, string> = {};
  const contents = readFileSync(file, "utf8").replace(/^\uFEFF/, "");

  for (const rawLine of contents.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith("#")) continue;

    const match = /^(?:export\s+)?([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*)$/.exec(
      line,
    );
    if (!match) continue;

    values[match[1]] = unquote(match[2]);
  }

  return values;
}

/**
 * Reads the seeded admin credentials from Backend/.env.
 * Callers must never log the returned object.
 */
export function getAdminCredentials(): AdminCredentials | null {
  const env = readEnvFile(backendEnvPath);
  const username = env.SUPER_ADMIN_USERNAME?.trim();
  const password = env.SUPER_ADMIN_PASSWORD;

  if (!username || !password) return null;
  return { username, password };
}

export const stackUrls = {
  frontend: process.env.E2E_BASE_URL ?? "http://localhost:3000",
  api: process.env.E2E_API_URL ?? "http://localhost:5000/api/v1",
} as const;

export const uploadImagePath2 = path.join(
  frontendRoot,
  "public",
  "images",
  "dummy",
  "products",
  "aariz",
  "02.jpg",
);

export function uploadImageExists(): boolean {
  return existsSync(uploadImagePath) && existsSync(uploadImagePath2);
}

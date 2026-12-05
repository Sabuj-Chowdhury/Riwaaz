import { expect, type Page } from "@playwright/test";
import { loginAdmin } from "./api";
import type { AdminCredentials } from "./env";

export const adminStorageKeys = {
  accessToken: "riwaaz:admin:access-token",
  refreshToken: "riwaaz:admin:refresh-token",
  user: "riwaaz:admin:user",
} as const;

export async function waitForToast(
  page: Page,
  message: string,
): Promise<void> {
  await expect(page.getByText(message, { exact: true }).first()).toBeVisible();
}

/** Real sign-in through the admin form. Credentials are never logged. */
export async function signInThroughUi(
  page: Page,
  credentials: AdminCredentials,
): Promise<void> {
  await page.goto("/admin/signin");
  await page.locator("#username").fill(credentials.username);
  await page.locator("#password").fill(credentials.password);
  await page.getByRole("button", { name: "Sign in", exact: true }).click();

  await expect(page).toHaveURL(/\/admin\/?$/, { timeout: 30_000 });
  await expect(
    page.getByRole("heading", { name: "Dashboard", exact: true }),
  ).toBeVisible({ timeout: 30_000 });
}

/** Reads the current access token. It rotates after refreshes. */
export async function readAccessToken(page: Page): Promise<string> {
  const token = await page.evaluate(
    (key) => window.localStorage.getItem(key),
    adminStorageKeys.accessToken,
  );

  if (!token) {
    throw new Error("Admin access token is not present in localStorage.");
  }
  return token;
}

/**
 * Cleanup token: use the live page token when possible, otherwise perform one
 * API login. Never prints the credentials or token.
 */
export async function resolveAccessToken(
  page: Page,
  credentials: AdminCredentials,
): Promise<string> {
  const token = await page
    .evaluate((key) => window.localStorage.getItem(key), adminStorageKeys.accessToken)
    .catch(() => null);

  if (token) return token;
  return (await loginAdmin(credentials)).accessToken;
}

export function adminNav(page: Page) {
  return page.getByRole("navigation", { name: "Admin" });
}

/** Loads /admin in a seeded context and waits for the guard to release. */
export async function openAdminDashboard(page: Page): Promise<void> {
  await page.goto("/admin");
  await expect(
    page.getByRole("heading", { name: "Dashboard", exact: true }),
  ).toBeVisible({ timeout: 30_000 });
}

export async function hasAdminAccessToken(page: Page): Promise<boolean> {
  return page.evaluate(
    (key) => Boolean(window.localStorage.getItem(key)),
    adminStorageKeys.accessToken,
  );
}

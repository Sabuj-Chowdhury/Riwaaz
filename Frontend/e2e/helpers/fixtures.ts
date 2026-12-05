import { mkdtemp, rm, writeFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { test as base, type Page } from "@playwright/test";
import { adminStorageKeys } from "./admin";
import { loginAdmin } from "./api";
import { getAdminCredentials, stackUrls } from "./env";
import { getStackStatus } from "./stack";

/* eslint-disable react-hooks/rules-of-hooks -- Playwright fixture callbacks use `use`, not React hooks. */

interface WorkerFixtures {
  /** Storage state containing the latest admin token pair. */
  adminStatePath: string;
}

interface TestFixtures {
  /** Fresh browser context seeded with the shared admin session. */
  adminPage: Page;
}

export const test = base.extend<TestFixtures, WorkerFixtures>({
  adminStatePath: [
    async ({}, use) => {
      const credentials = getAdminCredentials();
      if (!credentials) {
        throw new Error(
          "Admin credentials missing: set SUPER_ADMIN_USERNAME and SUPER_ADMIN_PASSWORD in Backend/.env.",
        );
      }

      const session = await loginAdmin(credentials);
      const directory = await mkdtemp(path.join(os.tmpdir(), "riwaaz-e2e-"));
      const file = path.join(directory, "admin-state.json");

      await writeFile(
        file,
        JSON.stringify({
          cookies: [],
          origins: [
            {
              origin: stackUrls.frontend,
              localStorage: [
                {
                  name: adminStorageKeys.accessToken,
                  value: session.accessToken,
                },
                {
                  name: adminStorageKeys.refreshToken,
                  value: session.refreshToken,
                },
                {
                  name: adminStorageKeys.user,
                  value: JSON.stringify(session.user),
                },
              ],
            },
          ],
        }),
        "utf8",
      );

      await use(file);
      await rm(directory, { recursive: true, force: true });
    },
    { scope: "worker" },
  ],

  adminPage: async ({ browser, adminStatePath }, use) => {
    const context = await browser.newContext({
      storageState: adminStatePath,
      baseURL: stackUrls.frontend,
      viewport: { width: 1440, height: 900 },
      reducedMotion: "reduce",
    });

    const page = await context.newPage();
    await use(page);

    // Persist rotated tokens so the next test starts from a valid session.
    await context
      .storageState({ path: adminStatePath })
      .catch(() => undefined);
    await context.close();
  },
});

export { expect } from "@playwright/test";

/**
 * Register this at the top of a spec file. Every test skips with a clear
 * reason when the local stack is down, rather than passing silently.
 */
export function requireLocalStack(): void {
  test.beforeEach(async () => {
    const status = await getStackStatus();
    test.skip(
      !status.ok,
      `Local stack unavailable: ${status.reason ?? "unknown reason"}`,
    );
  });
}

/** Admin mutations need the seeded credentials from Backend/.env. */
export function requireAdminCredentials(): void {
  test.beforeEach(async () => {
    test.skip(
      !getAdminCredentials(),
      "Admin credentials missing: set SUPER_ADMIN_USERNAME and SUPER_ADMIN_PASSWORD in Backend/.env.",
    );
  });
}

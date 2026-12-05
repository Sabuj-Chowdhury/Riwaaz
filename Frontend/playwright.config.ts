import { defineConfig } from "@playwright/test";

/**
 * E2E suite for the local Riwaaz stack.
 *
 * The dev servers are expected to already be running:
 *   - Frontend: http://localhost:3000
 *   - API:      http://localhost:5000/api/v1 (health at http://localhost:5000/health)
 *
 * Tests skip with an explicit reason when either server, or the admin
 * credentials in Backend/.env, are unavailable. System Chrome is used so the
 * suite exercises the same browser a reviewer would open.
 */
export default defineConfig({
  testDir: "./e2e",
  fullyParallel: false,
  workers: 1,
  timeout: 120_000,
  expect: {
    timeout: 15_000,
  },
  reporter: [["list"]],
  use: {
    baseURL: process.env.E2E_BASE_URL ?? "http://localhost:3000",
    channel: "chrome",
    headless: true,
    viewport: { width: 1440, height: 900 },
    reducedMotion: "reduce",
    actionTimeout: 20_000,
    navigationTimeout: 60_000,
    screenshot: "only-on-failure",
    trace: "retain-on-failure",
  },
  projects: [{ name: "system-chrome" }],
});

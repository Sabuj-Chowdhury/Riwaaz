import { expect, test, requireLocalStack } from "./helpers/fixtures";

requireLocalStack();

test("signed-out /admin redirects to the sign-in screen", async ({ page }) => {
  await page.goto("/admin");

  await expect(page).toHaveURL(/\/admin\/signin/, { timeout: 30_000 });
  await expect(
    page.getByRole("heading", { name: "Sign in", exact: true }),
  ).toBeVisible();

  const url = new URL(page.url());
  expect(url.pathname).toBe("/admin/signin");
  expect(url.searchParams.get("next")).toBe("/admin");

  await expect(
    page.getByRole("heading", { name: "Dashboard", exact: true }),
  ).toHaveCount(0);
});

import {
  expect,
  test,
  requireAdminCredentials,
  requireLocalStack,
} from "./helpers/fixtures";
import { getAdminCredentials } from "./helpers/env";
import { deleteReview, getProductReviews, getProducts } from "./helpers/api";
import {
  resolveAccessToken,
  openAdminDashboard,
  waitForToast,
} from "./helpers/admin";
import { uniqueId, uniqueName } from "./helpers/data";

requireLocalStack();
requireAdminCredentials();

test("a submitted review appears immediately and is removed through the admin API", async ({
  adminPage: page,
}) => {
  const credentials = getAdminCredentials();
  if (!credentials) {
    test.skip(true, "Admin credentials are not configured.");
    return;
  }

  const products = await getProducts({ limit: 48 });
  const product = products.data[0];

  if (!product) {
    test.skip(true, "No product exists to review.");
    return;
  }

  const id = uniqueId();
  const reviewer = uniqueName("E2E Reviewer");
  const comment = `E2E review ${id} — published from the product page.`;

  try {
    await page.goto(`/products/${product.slug}`);
    await expect(
      page.getByRole("heading", { level: 1, name: product.name, exact: true }),
    ).toBeVisible();

    await page.getByRole("tab", { name: /^Reviews/ }).click();
    await expect(
      page.getByRole("heading", { name: "Reviews", exact: true }),
    ).toBeVisible();

    await page.getByLabel("Name", { exact: true }).fill(reviewer);
    await expect(
      page.getByRole("radio", { name: "5 stars" }),
    ).toBeChecked();
    await page.getByLabel("Comment", { exact: true }).fill(comment);
    await page.getByRole("button", { name: "Publish review" }).click();

    await waitForToast(page, "Your review is live. Thank you!");
    await expect(page.getByText(reviewer, { exact: true })).toBeVisible();
    await expect(page.getByText(comment, { exact: true })).toBeVisible();

    await expect
      .poll(async () => {
        const result = await getProductReviews(product.slug);
        return result.reviews.some((review) => review.comment === comment);
      })
      .toBe(true);

    const created = (await getProductReviews(product.slug)).reviews.find(
      (review) => review.comment === comment,
    );
    expect(created).toBeTruthy();
    if (!created) return;

    await openAdminDashboard(page);
    const token = await resolveAccessToken(page, credentials);
    await deleteReview(token, created._id);

    await expect
      .poll(async () => {
        const result = await getProductReviews(product.slug);
        return result.reviews.some((review) => review._id === created._id);
      })
      .toBe(false);
  } finally {
    const result = await getProductReviews(product.slug).catch(() => null);
    const leftover = result?.reviews.find(
      (review) => review.comment === comment,
    );

    if (leftover) {
      const token = await resolveAccessToken(page, credentials);
      await deleteReview(token, leftover._id);
    }
  }
});

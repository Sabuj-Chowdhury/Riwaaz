import {
  expect,
  test,
  requireAdminCredentials,
  requireLocalStack,
} from "./helpers/fixtures";
import {
  getAdminCredentials,
  uploadImageExists,
  uploadImagePath,
  uploadImagePath2,
} from "./helpers/env";
import {
  deleteCollection,
  deleteProduct,
  findAdminProductByName,
  getAdminHomepage,
  getHomepage as getPublicHomepage,
  getProducts,
  getSettings as getPublicSettings,
  listAdminCollections,
  updateHomepage,
  updateProductStock,
  updateSettings,
} from "./helpers/api";
import {
  adminNav,
  hasAdminAccessToken,
  openAdminDashboard,
  readAccessToken,
  resolveAccessToken,
  signInThroughUi,
  waitForToast,
} from "./helpers/admin";
import { formatUiBdt, uniqueId, uniqueName } from "./helpers/data";

requireLocalStack();
requireAdminCredentials();

test("real login opens the dashboard and product stock persists across a reload", async ({
  page,
  adminStatePath,
}) => {
  const credentials = getAdminCredentials();
  if (!credentials) {
    test.skip(true, "Admin credentials are not configured.");
    return;
  }

  const products = await getProducts({ limit: 48 });
  const product =
    products.data.find((entry) => entry.slug === "aariz") ?? products.data[0];

  if (!product) {
    test.skip(true, "No product exists to edit stock.");
    return;
  }

  const originalStock = product.stockStatus;
  const nextStock =
    originalStock === "IN_STOCK" ? "OUT_OF_STOCK" : "IN_STOCK";
  const nextLabel = nextStock === "IN_STOCK" ? "In stock" : "Out of stock";
  const originalLabel =
    originalStock === "IN_STOCK" ? "In stock" : "Out of stock";

  try {
    await signInThroughUi(page, credentials);
    await expect(
      page.getByRole("heading", { name: "Dashboard", exact: true }),
    ).toBeVisible();
    await expect(
      page.locator("main").getByText("Products", { exact: true }).first(),
    ).toBeVisible();

    await adminNav(page)
      .getByRole("link", { name: "Products", exact: true })
      .click();
    await expect(page).toHaveURL(/\/admin\/products\/?$/);
    await expect(
      page.getByRole("heading", { name: "Products", exact: true }),
    ).toBeVisible();
    await page.locator("#product-search").fill(product.name);
    await expect(
      page.getByRole("link", { name: product.name, exact: true }).first(),
    ).toBeVisible();

    await page
      .getByRole("link", { name: `Edit ${product.name}`, exact: true })
      .first()
      .click();
    await expect(
      page.getByRole("heading", {
        name: `Edit ${product.name}`,
        exact: true,
      }),
    ).toBeVisible();

    await page.locator("#stockStatus").click();
    await page.getByRole("option", { name: nextLabel, exact: true }).click();
    await page.getByRole("button", { name: "Save changes" }).click();
    await waitForToast(page, "Product updated");
    await expect(page).toHaveURL(/\/admin\/products\/?$/);

    await page.goto(`/admin/products/${product.slug}/edit`);
    await expect(
      page.getByRole("heading", {
        name: `Edit ${product.name}`,
        exact: true,
      }),
    ).toBeVisible();
    await expect(page.locator("#stockStatus")).toContainText(nextLabel);

    await page.locator("#stockStatus").click();
    await page
      .getByRole("option", { name: originalLabel, exact: true })
      .click();
    await page.getByRole("button", { name: "Save changes" }).click();
    await waitForToast(page, "Product updated");

    await page.goto(`/admin/products/${product.slug}/edit`);
    await expect(page.locator("#stockStatus")).toContainText(originalLabel);
  } finally {
    const token = await resolveAccessToken(page, credentials);
    await updateProductStock(token, product._id, originalStock);

    // Hand the refreshed session to the other admin tests.
    if (await hasAdminAccessToken(page)) {
      await page.context().storageState({ path: adminStatePath });
    }
  }
});

test("a product with an uploaded image is visible, then deleted from the catalogue", async ({
  adminPage: page,
}) => {
  test.setTimeout(180_000);

  if (!uploadImageExists()) {
    test.skip(true, `Upload image not found at ${uploadImagePath}.`);
    return;
  }

  const credentials = getAdminCredentials();
  if (!credentials) {
    test.skip(true, "Admin credentials are not configured.");
    return;
  }

  const id = uniqueId();
  const name = uniqueName("E2E Piece");
  const description = `E2E catalogue piece ${id}. This product is created and removed by the Playwright suite.`;
  const price = 12_345;

  try {
    await openAdminDashboard(page);
    const token = await readAccessToken(page);
    const collections = await listAdminCollections(token);
    const collection = collections[0];

    if (!collection) {
      test.skip(true, "No collection exists to place the new product in.");
      return;
    }

    await page.goto("/admin/products/new");
    await expect(
      page.getByRole("heading", { name: "New product", exact: true }),
    ).toBeVisible();

    await page.locator("#name").fill(name);
    await page.locator("#price").fill(String(price));
    await page.locator("#description").fill(description);
    await page.locator("#displayOrder").fill("900");
    await page.locator("#tagsText").fill("e2e, test");

    await page
      .getByRole("checkbox", { name: collection.name, exact: true })
      .check();
    await page
      .locator('input[type="file"]')
      .setInputFiles([uploadImagePath, uploadImagePath2]);
    await expect(page.getByText("Cover", { exact: true })).toBeVisible();

    await page.getByRole("button", { name: "Create product" }).click();
    await waitForToast(page, "Product created");
    await expect(page).toHaveURL(/\/admin\/products\/?$/);

    await expect
      .poll(async () => {
        const currentToken = await readAccessToken(page);
        return Boolean(await findAdminProductByName(currentToken, name));
      })
      .toBe(true);

    const currentToken = await readAccessToken(page);
    const created = await findAdminProductByName(currentToken, name);
    expect(created).toBeTruthy();
    if (!created) return;
    expect(created.images).toHaveLength(2);

    await page.goto(`/products/${created.slug}`);
    await expect(
      page.getByRole("heading", { level: 1, name, exact: true }),
    ).toBeVisible();
    await expect(page.getByText(formatUiBdt(price)).first()).toBeVisible();

    await page.goto("/admin/products");
    await expect(
      page.getByRole("heading", { name: "Products", exact: true }),
    ).toBeVisible();
    await page.locator("#product-search").fill(name);
    await expect(
      page.getByRole("link", { name, exact: true }).first(),
    ).toBeVisible();

    await page
      .getByRole("button", { name: `Delete ${name}`, exact: true })
      .first()
      .click();
    await page
      .getByRole("alertdialog")
      .getByRole("button", { name: "Delete product", exact: true })
      .click();
    await waitForToast(page, "Product deleted");
    await expect(page.getByRole("link", { name, exact: true })).toHaveCount(0);

    await page.goto(`/products/${created.slug}`);
    await expect(page.getByText("404", { exact: true })).toBeVisible();
  } finally {
    const token = await resolveAccessToken(page, credentials);
    const leftover = await findAdminProductByName(token, name);
    if (leftover) {
      await deleteProduct(token, leftover._id);
    }
  }
});

test("a collection can be created and deleted from the admin", async ({
  adminPage: page,
}) => {
  const credentials = getAdminCredentials();
  if (!credentials) {
    test.skip(true, "Admin credentials are not configured.");
    return;
  }

  const name = uniqueName("E2E Collection");
  const description = `Collection created by the Playwright suite (${uniqueId()}).`;

  try {
    await openAdminDashboard(page);
    const token = await readAccessToken(page);
    const before = await listAdminCollections(token);
    expect(Array.isArray(before)).toBe(true);

    await adminNav(page)
      .getByRole("link", { name: "Collections", exact: true })
      .click();
    await expect(page).toHaveURL(/\/admin\/collections\/?$/);
    await expect(
      page.getByRole("heading", { name: "Collections", exact: true }),
    ).toBeVisible();

    await page.getByRole("button", { name: "New collection" }).click();
    await page.locator("#collection-name").fill(name);
    await page.locator("#collection-description").fill(description);
    await page.locator("#collection-order").fill("99");
    await page.getByRole("button", { name: "Create collection" }).click();

    await waitForToast(page, "Collection created");
    await expect(page.getByText(name, { exact: true }).first()).toBeVisible();

    await page
      .getByRole("button", { name: `Delete ${name}`, exact: true })
      .first()
      .click();
    await page
      .getByRole("alertdialog")
      .getByRole("button", { name: "Delete collection", exact: true })
      .click();

    await waitForToast(page, "Collection deleted");
    await expect(page.getByText(name, { exact: true })).toHaveCount(0);
  } finally {
    const token = await resolveAccessToken(page, credentials);
    const leftover = (await listAdminCollections(token)).find(
      (collection) => collection.name === name,
    );
    if (leftover) {
      await deleteCollection(token, leftover._id);
    }
  }
});

test("homepage and settings saves persist and are restored afterwards", async ({
  adminPage: page,
}) => {
  test.setTimeout(180_000);

  const credentials = getAdminCredentials();
  if (!credentials) {
    test.skip(true, "Admin credentials are not configured.");
    return;
  }

  const originalSettings = await getPublicSettings();

  await openAdminDashboard(page);
  const token = await readAccessToken(page);
  const originalHomepage = await getAdminHomepage(token);

  const eyebrow = `E2E ${uniqueId()}`;
  const seoTitle = `E2E ${uniqueId()}`;

  try {
    await page.goto("/admin/homepage");
    await expect(
      page.getByRole("heading", { name: "Homepage", exact: true }),
    ).toBeVisible();
    await expect(page.locator("#hero-eyebrow")).toHaveValue(
      originalHomepage.hero.eyebrow,
    );

    await page.locator("#hero-eyebrow").fill(eyebrow);
    await page.getByRole("button", { name: "Save homepage" }).click();
    await waitForToast(page, "Homepage updated");

    await expect
      .poll(async () => (await getPublicHomepage()).hero.eyebrow)
      .toBe(eyebrow);

    await page.reload();
    await expect(
      page.getByRole("heading", { name: "Homepage", exact: true }),
    ).toBeVisible();
    await expect(page.locator("#hero-eyebrow")).toHaveValue(eyebrow);

    await page.goto("/admin/settings");
    await expect(
      page.getByRole("heading", { name: "Settings", exact: true }),
    ).toBeVisible();
    await expect(page.locator("#seoTitle")).toHaveValue(originalSettings.seoTitle);

    await page.locator("#seoTitle").fill(seoTitle);
    await page.getByRole("button", { name: "Save settings" }).click();
    await waitForToast(page, "Settings saved");

    await expect
      .poll(async () => (await getPublicSettings()).seoTitle)
      .toBe(seoTitle);

    await page.reload();
    await expect(
      page.getByRole("heading", { name: "Settings", exact: true }),
    ).toBeVisible();
    await expect(page.locator("#seoTitle")).toHaveValue(seoTitle);
  } finally {
    const currentToken = await resolveAccessToken(page, credentials);
    await updateHomepage(currentToken, originalHomepage);
    await updateSettings(currentToken, originalSettings);
  }
});

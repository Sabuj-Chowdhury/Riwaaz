import { expect, test, requireLocalStack } from "./helpers/fixtures";
import { getCollections, getProducts } from "./helpers/api";

requireLocalStack();

async function expectGridNames(
  page: import("@playwright/test").Page,
  names: string[],
) {
  await expect(page.locator("main article h3 a")).toHaveText(names);
}

test("catalog applies collection, price and stock filters through URL state", async ({
  page,
}) => {
  const collections = await getCollections();
  const collection =
    collections.find((entry) => entry.slug === "new-arrivals") ?? collections[0];

  if (!collection) {
    test.skip(true, "No collection exists to filter the catalogue.");
    return;
  }

  const defaultPage = await getProducts({ limit: 16 });
  const collectionPage = await getProducts({
    collection: collection.slug,
    limit: 16,
  });
  const pricePage = await getProducts({ maxPrice: 19_999, limit: 16 });
  const stockPage = await getProducts({
    stockStatus: "IN_STOCK",
    limit: 16,
  });

  await page.goto("/products");
  await expect(
    page.getByRole("heading", { level: 1, name: "The Riwaaz Range" }),
  ).toBeVisible();
  await expectGridNames(
    page,
    defaultPage.data.map((product) => product.name),
  );

  const filterButton = page.getByRole("button", { name: /^Filter/ });
  const dialog = page.getByRole("dialog", { name: "Filters" });

  await filterButton.click();
  await expect(dialog).toBeVisible();
  await dialog
    .getByRole("button", { name: collection.name, exact: true })
    .click();
  await dialog.getByRole("button", { name: "Apply filters" }).click();
  await expect(dialog).toBeHidden();

  await expect(page).toHaveURL(
    new RegExp(`(?:\\?|&)collection=${collection.slug}(?:&|$)`),
  );
  await expect(
    page.getByRole("button", { name: `Remove ${collection.name} filter` }),
  ).toBeVisible();
  await expectGridNames(
    page,
    collectionPage.data.map((product) => product.name),
  );

  await filterButton.click();
  await expect(dialog).toBeVisible();
  await dialog.getByRole("button", { name: "Clear all", exact: true }).click();
  await expect(dialog).toBeHidden();
  await expect(page).not.toHaveURL(/collection=/);
  await expectGridNames(
    page,
    defaultPage.data.map((product) => product.name),
  );

  await filterButton.click();
  await expect(dialog).toBeVisible();
  await dialog.getByRole("button", { name: "Under ৳20,000" }).click();
  await dialog.getByRole("button", { name: "Apply filters" }).click();
  await expect(dialog).toBeHidden();

  await expect(page).toHaveURL(/maxPrice=19999/);
  await expect(
    page.getByRole("button", { name: "Remove Under ৳20,000 filter" }),
  ).toBeVisible();
  await expectGridNames(
    page,
    pricePage.data.map((product) => product.name),
  );

  await page.goto("/products");
  await expect(
    page.getByRole("heading", { level: 1, name: "The Riwaaz Range" }),
  ).toBeVisible();
  await expectGridNames(
    page,
    defaultPage.data.map((product) => product.name),
  );

  await filterButton.click();
  await expect(dialog).toBeVisible();
  await dialog.getByRole("button", { name: "In stock", exact: true }).click();
  await dialog.getByRole("button", { name: "Apply filters" }).click();
  await expect(dialog).toBeHidden();

  await expect(page).toHaveURL(/stockStatus=IN_STOCK/);
  await expect(
    page.getByRole("button", { name: "Remove In stock filter" }),
  ).toBeVisible();
  await expectGridNames(
    page,
    stockPage.data.map((product) => product.name),
  );
});

test("removing a collection chip and applying a price filter does not resurrect the collection", async ({
  page,
}) => {
  const collections = await getCollections();
  const collection =
    collections.find((entry) => entry.slug === "new-arrivals") ?? collections[0];

  if (!collection) {
    test.skip(true, "No collection exists to filter the catalogue.");
    return;
  }

  const pricePage = await getProducts({ maxPrice: 19_999, limit: 16 });
  const filterButton = page.getByRole("button", { name: /^Filter/ });
  const dialog = page.getByRole("dialog", { name: "Filters" });

  await page.goto("/products");
  await filterButton.click();
  await expect(dialog).toBeVisible();
  await dialog
    .getByRole("button", { name: collection.name, exact: true })
    .click();
  await dialog.getByRole("button", { name: "Apply filters" }).click();
  await expect(dialog).toBeHidden();
  await expect(page).toHaveURL(
    new RegExp(`(?:\\?|&)collection=${collection.slug}(?:&|$)`),
  );

  await page
    .getByRole("button", { name: `Remove ${collection.name} filter` })
    .click();
  await expect(page).not.toHaveURL(/collection=/);

  await filterButton.click();
  await expect(dialog).toBeVisible();
  // Wait for the panel to reset its draft from the new URL before editing it.
  await expect(
    dialog.getByRole("button", { name: collection.name, exact: true }),
  ).toHaveAttribute("aria-pressed", "false");

  await dialog.getByRole("button", { name: "Under ৳20,000" }).click();
  await dialog.getByRole("button", { name: "Apply filters" }).click();
  await expect(dialog).toBeHidden();

  await expect(page).toHaveURL(/maxPrice=19999/);
  await expect(page).not.toHaveURL(/collection=/);
  await expect(
    page.getByRole("button", { name: `Remove ${collection.name} filter` }),
  ).toHaveCount(0);
  await expectGridNames(
    page,
    pricePage.data.map((product) => product.name),
  );
});

test("catalog sorts by price and loads the remaining products", async ({
  page,
}) => {
  const sorted = await getProducts({ sort: "price-asc", limit: 16 });
  const all = await getProducts({ limit: 48 });

  await page.goto("/products");
  await expect(
    page.getByRole("heading", { level: 1, name: "The Riwaaz Range" }),
  ).toBeVisible();

  await page.getByRole("combobox", { name: "Sort products" }).click();
  await page.getByRole("option", { name: "Price: Low to High" }).click();

  await expect(page).toHaveURL(/sort=price-asc/);
  await expectGridNames(
    page,
    sorted.data.map((product) => product.name),
  );

  await page.getByRole("combobox", { name: "Sort products" }).click();
  await page.getByRole("option", { name: "Newest" }).click();
  await expect
    .poll(() => new URL(page.url()).searchParams.has("sort"))
    .toBe(false);

  if (all.meta.total <= 16) {
    test.skip(true, "Catalogue has 16 or fewer products; load more is not shown.");
    return;
  }

  const nextLimit = Math.min(48, 32);
  const expectedCount = Math.min(all.meta.total, nextLimit);
  await page.getByRole("button", { name: /Load more/ }).click();

  await expect(page).toHaveURL(new RegExp(`limit=${nextLimit}`));
  await expectGridNames(
    page,
    all.data.slice(0, expectedCount).map((product) => product.name),
  );
  await expect(
    page.getByText(`All ${all.meta.total} pieces shown`, { exact: true }),
  ).toBeVisible();
});

test("search overlay returns live results and closing it preserves active filters", async ({
  page,
}) => {
  const collections = await getCollections();
  const collection =
    collections.find((entry) => entry.slug === "new-arrivals") ?? collections[0];

  if (!collection) {
    test.skip(true, "No collection exists to preserve during search.");
    return;
  }

  const filtered = await getProducts({
    collection: collection.slug,
    limit: 16,
  });
  const target = filtered.data[0];

  if (!target) {
    test.skip(true, "The selected collection has no products to search.");
    return;
  }

  await page.goto(`/products?collection=${encodeURIComponent(collection.slug)}`);
  await expect(
    page.getByRole("heading", { level: 1, name: "The Riwaaz Range" }),
  ).toBeVisible();
  await expectGridNames(
    page,
    filtered.data.map((product) => product.name),
  );
  await expect(
    page.getByRole("button", { name: `Remove ${collection.name} filter` }),
  ).toBeVisible();

  await page.getByRole("button", { name: "Search products" }).click();

  const dialog = page.getByRole("dialog");
  await expect(dialog).toBeVisible();

  const searchbox = dialog.getByRole("searchbox");
  await searchbox.fill(target.name);

  const result = dialog
    .getByRole("link")
    .filter({ hasText: target.name })
    .first();
  await expect(result).toBeVisible();

  await dialog.getByRole("button", { name: "Close search" }).click();
  await expect(dialog).toBeHidden();

  const url = new URL(page.url());
  expect(url.searchParams.get("collection")).toBe(collection.slug);
  expect(url.searchParams.has("search")).toBe(false);
  expect(url.searchParams.has("q")).toBe(false);

  await expectGridNames(
    page,
    filtered.data.map((product) => product.name),
  );
  await expect(
    page.getByRole("button", { name: `Remove ${collection.name} filter` }),
  ).toBeVisible();
});

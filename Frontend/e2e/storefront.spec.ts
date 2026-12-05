import { expect, test, requireLocalStack } from "./helpers/fixtures";
import { getHomepage, getProducts } from "./helpers/api";
import { formatOrderBdt, formatUiBdt } from "./helpers/data";

requireLocalStack();

interface HandoffProbeWindow {
  __copiedText: string | null;
  __openedUrls: string[];
}

async function installHandoffProbes(page: import("@playwright/test").Page) {
  await page.addInitScript(() => {
    const probe = window as unknown as HandoffProbeWindow;
    probe.__copiedText = null;
    probe.__openedUrls = [];

    const copy = async (value: string) => {
      probe.__copiedText = value;
    };

    try {
      Object.defineProperty(navigator, "clipboard", {
        configurable: true,
        value: { writeText: copy },
      });
    } catch {
      try {
        navigator.clipboard.writeText = copy;
      } catch {
        // If the browser refuses both stubs, the UI's own fallback still runs.
      }
    }

    window.open = ((url?: string | URL) => {
      probe.__openedUrls.push(String(url));
      return null;
    }) as typeof window.open;
  });
}

async function readHandoffProbe(
  page: import("@playwright/test").Page,
): Promise<HandoffProbeWindow> {
  return page.evaluate(() => {
    const probe = window as unknown as HandoffProbeWindow;
    return {
      __copiedText: probe.__copiedText,
      __openedUrls: probe.__openedUrls,
    };
  });
}

test("home shows the live hero and collection sections, and a card opens product detail", async ({
  page,
}) => {
  const [homepage, inStock] = await Promise.all([
    getHomepage(),
    getProducts({ stockStatus: "IN_STOCK", limit: 48 }),
  ]);

  await page.goto("/");
  await expect(page.locator("[data-home-preloader]")).toBeHidden();

  await expect(
    page.getByRole("heading", { level: 1, name: homepage.hero.title }),
  ).toBeVisible();

  const visibleSections = homepage.sections.filter(
    (section) => section.products.length > 0,
  );

  for (const section of visibleSections) {
    await expect(
      page.getByRole("heading", { level: 2, name: section.title, exact: true }),
    ).toBeVisible();
  }

  const fromHome = visibleSections
    .flatMap((section) => section.products)
    .find((product) => product.stockStatus === "IN_STOCK");
  const product = fromHome ?? inStock.data[0];

  if (!product) {
    test.skip(true, "No in-stock product exists to open a detail page.");
    return;
  }

  await page
    .getByRole("link", { name: product.name, exact: true })
    .first()
    .click();

  await expect(page).toHaveURL(
    new RegExp(`/products/${product.slug}(?:\\?.*)?$`),
  );
  await expect(
    page.getByRole("heading", { level: 1, name: product.name, exact: true }),
  ).toBeVisible();
  await expect(page.getByText(formatUiBdt(product.price)).first()).toBeVisible();
  await expect(
    page.getByRole("button", { name: `Pre-order ${product.name}` }),
  ).toBeVisible();
  await expect(page.getByRole("tab", { name: "Details" })).toBeVisible();
  await expect(page.getByRole("tab", { name: /^Reviews/ })).toBeVisible();
});

test("product adds to cart and the handoff builds a complete WhatsApp order plus copied chat order", async ({
  page,
}) => {
  await installHandoffProbes(page);

  const products = await getProducts({ stockStatus: "IN_STOCK", limit: 48 });
  const product = products.data[0];

  if (!product) {
    test.skip(true, "No in-stock product exists to add to the cart.");
    return;
  }

  await page.goto(`/products/${product.slug}`);
  await expect(
    page.getByRole("heading", { level: 1, name: product.name, exact: true }),
  ).toBeVisible();

  await page
    .getByRole("group", { name: "Select a size" })
    .getByRole("button", { name: "S", exact: true })
    .click();
  await page.getByRole("button", { name: `Pre-order ${product.name}` }).click();
  await expect(
    page.getByText(`${product.name} added to cart`, { exact: true }).first(),
  ).toBeVisible();
  await expect(page.getByLabel("Open cart")).toContainText("1");

  await page.getByLabel("Open cart").click();
  await expect(page).toHaveURL(/\/cart$/);
  await expect(
    page.getByRole("heading", { level: 1, name: "Your bag" }),
  ).toBeVisible();
  await expect(
    page.getByRole("heading", { level: 2, name: product.name, exact: true }),
  ).toBeVisible();

  const summary = page.locator('section[aria-labelledby="cart-summary-title"]');
  await expect(summary).toContainText("Order summary");
  await expect(summary).toContainText(formatUiBdt(product.price));

  await page.getByLabel("Name", { exact: true }).fill("E2E Buyer");
  await page.getByLabel("Phone", { exact: true }).fill("+8801712345678");
  await page
    .getByLabel("Address", { exact: true })
    .fill("House 1, Road 2, Dhanmondi, Dhaka 1207");
  await page.getByLabel(/^Note/).fill("E2E test order");

  const whatsapp = page.getByRole("link", { name: /Order on WhatsApp/ });
  const expectedLine = `1. ${product.name} — Size S — 1 × ${formatOrderBdt(product.price)}`;
  const expectedTotal = `Subtotal: ${formatOrderBdt(product.price)}`;

  await expect
    .poll(async () => {
      const href = await whatsapp.getAttribute("href");
      if (!href) return false;
      const text = new URL(href).searchParams.get("text") ?? "";
      return (
        text.includes("New Riwaaz order") &&
        text.includes(expectedLine) &&
        text.includes(expectedTotal) &&
        text.includes("Name: E2E Buyer") &&
        text.includes("Phone: +8801712345678") &&
        text.includes("Address: House 1, Road 2, Dhanmondi, Dhaka 1207") &&
        text.includes("Note: E2E test order")
      );
    })
    .toBe(true);

  const href = await whatsapp.getAttribute("href");
  expect(href).toBeTruthy();
  if (!href) return;

  const whatsappUrl = new URL(href);
  expect(whatsappUrl.hostname).toBe("wa.me");
  expect(whatsappUrl.pathname.replace(/\//g, "")).toMatch(/^\d+$/);

  const orderText = whatsappUrl.searchParams.get("text") ?? "";
  expect(orderText).toContain("Delivery charge will be confirmed in chat.");

  await page.getByRole("button", { name: "Messenger" }).click();
  await expect(
    page.getByText("Order copied — paste it in the chat.", { exact: true }).first(),
  ).toBeVisible();

  let probe = await readHandoffProbe(page);
  expect(probe.__copiedText).toBe(orderText);
  expect(probe.__openedUrls.at(-1)).toMatch(
    /^https:\/\/(?:www\.)?(?:m\.me|messenger\.com)\//,
  );

  await page.getByRole("button", { name: "Instagram" }).click();
  await expect(
    page.getByText("Order copied — paste it in the chat.", { exact: true }).first(),
  ).toBeVisible();

  probe = await readHandoffProbe(page);
  expect(probe.__copiedText).toBe(orderText);
  expect(probe.__openedUrls.at(-1)).toMatch(/^https:\/\/ig\.me\/m\//);
});

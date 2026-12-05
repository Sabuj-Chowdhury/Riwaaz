import { describe, expect, it, vi, afterEach } from "vitest";
import {
  buildOrderText,
  buildWhatsAppUrl,
  copyTextToClipboard,
  DELIVERY_NOTE,
  normalizeWhatsAppNumber,
  resolveChannelLinks,
  resolveInstagramUrl,
  resolveMessengerUrl,
} from "@/lib/order-channels";

const items = [
  { name: "Aariz", price: 28500, quantity: 1 },
  { name: "Noor", price: 27500, quantity: 2 },
];

const customer = {
  name: "Tanvir Ahmed",
  phone: "+8801632631133",
  address: "12 Road, Dhanmondi, Dhaka",
};

describe("buildOrderText", () => {
  it("matches contract §11 exactly", () => {
    expect(buildOrderText(items, customer)).toBe(
      [
        "New Riwaaz order",
        "",
        "1. Aariz — 1 × ৳28,500",
        "2. Noor — 2 × ৳27,500",
        "",
        "Subtotal: ৳83,500",
        "",
        "Name: Tanvir Ahmed",
        "Phone: +8801632631133",
        "Address: 12 Road, Dhanmondi, Dhaka",
        "Note: —",
        "",
        DELIVERY_NOTE,
      ].join("\n"),
    );
  });

  it("includes the selected size in the order line", () => {
    const text = buildOrderText(
      [{ name: "Nabeel", price: 22500, quantity: 1, size: "M" }],
      customer,
    );

    expect(text).toContain("1. Nabeel — Size M — 1 × ৳22,500");
  });

  it("leaves the size segment out when a line has no size", () => {
    const text = buildOrderText(
      [{ name: "Nabeel", price: 22500, quantity: 1, size: "" }],
      customer,
    );

    expect(text).toContain("1. Nabeel — 1 × ৳22,500");
    expect(text).not.toContain("Size");
  });

  it("trims customer fields and keeps an explicit note", () => {
    const text = buildOrderText(items, {
      ...customer,
      name: "  Tanvir  ",
      note: "  Please call before delivery.  ",
    });

    expect(text).toContain("Name: Tanvir\n");
    expect(text).toContain("Note: Please call before delivery.\n");
  });

  it("formats thousands with en-US grouping and no space after the taka sign", () => {
    const text = buildOrderText(
      [{ name: "Sartaj", price: 1234567, quantity: 1 }],
      customer,
    );
    expect(text).toContain("1. Sartaj — 1 × ৳1,234,567");
    expect(text).toContain("Subtotal: ৳1,234,567");
  });
});

describe("channel links", () => {
  it("strips non-digits from the WhatsApp number", () => {
    expect(normalizeWhatsAppNumber("+880 1632-631133")).toBe("8801632631133");
    expect(normalizeWhatsAppNumber("01632631133")).toBe("8801632631133");
    expect(normalizeWhatsAppNumber("008801632631133")).toBe("8801632631133");
    expect(normalizeWhatsAppNumber(undefined)).toBe("8801632631133");
  });

  it("encodes the prefilled WhatsApp message", () => {
    const url = buildWhatsAppUrl("+880 1632-631133", "A & B\nnext");
    expect(url).toBe("https://wa.me/8801632631133?text=A%20%26%20B%0Anext");
  });

  it("keeps a valid Messenger settings link and falls back otherwise", () => {
    expect(resolveMessengerUrl("https://m.me/61585639251682")).toBe(
      "https://m.me/61585639251682",
    );
    expect(resolveMessengerUrl("https://www.messenger.com/t/123")).toBe(
      "https://www.messenger.com/t/123",
    );
    expect(resolveMessengerUrl("not a url")).toBe(
      "https://m.me/61585639251682",
    );
    expect(resolveMessengerUrl(undefined)).toBe(
      "https://m.me/61585639251682",
    );
  });

  it("derives the ig.me link from the Instagram profile link", () => {
    expect(resolveInstagramUrl("https://www.instagram.com/riwaaz_bd/")).toBe(
      "https://ig.me/m/riwaaz_bd",
    );
    expect(resolveInstagramUrl("@riwaaz_bd")).toBe(
      "https://ig.me/m/riwaaz_bd",
    );
    expect(resolveInstagramUrl("https://ig.me/m/another_shop")).toBe(
      "https://ig.me/m/another_shop",
    );
    expect(resolveInstagramUrl("")).toBe("https://ig.me/m/riwaaz_bd");
  });

  it("resolves all three links from settings", () => {
    const links = resolveChannelLinks(
      {
        whatsapp: "+8801632631133",
        messenger: "https://m.me/61585639251682",
        instagram: "https://www.instagram.com/riwaaz_bd/",
      },
      "New Riwaaz order",
    );

    expect(links.whatsapp).toContain(
      "https://wa.me/8801632631133?text=New%20Riwaaz%20order",
    );
    expect(links.messenger).toBe("https://m.me/61585639251682");
    expect(links.instagram).toBe("https://ig.me/m/riwaaz_bd");
  });
});

describe("copyTextToClipboard", () => {
  afterEach(() => {
    Reflect.deleteProperty(navigator, "clipboard");
    Reflect.deleteProperty(document, "execCommand");
  });

  it("uses the async Clipboard API when available", async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, "clipboard", {
      configurable: true,
      value: { writeText },
    });

    await expect(copyTextToClipboard("hello")).resolves.toBe(true);
    expect(writeText).toHaveBeenCalledWith("hello");
  });

  it("falls back to execCommand and cleans up the textarea", async () => {
    Object.defineProperty(navigator, "clipboard", {
      configurable: true,
      value: { writeText: vi.fn().mockRejectedValue(new Error("denied")) },
    });
    const execCommand = vi.fn(() => true);
    Object.defineProperty(document, "execCommand", {
      configurable: true,
      value: execCommand,
    });

    await expect(copyTextToClipboard("hello")).resolves.toBe(true);
    expect(execCommand).toHaveBeenCalledWith("copy");
    expect(document.querySelector("textarea")).toBeNull();
  });

  it("returns false when both copy paths fail", async () => {
    Object.defineProperty(navigator, "clipboard", {
      configurable: true,
      value: { writeText: vi.fn().mockRejectedValue(new Error("denied")) },
    });
    Object.defineProperty(document, "execCommand", {
      configurable: true,
      value: vi.fn(() => false),
    });

    await expect(copyTextToClipboard("hello")).resolves.toBe(false);
    expect(document.querySelector("textarea")).toBeNull();
  });
});

import { describe, expect, it } from "vitest";
import { buildWhatsAppHref, toTelHref } from "./links";

describe("toTelHref", () => {
  it("strips spaces and dashes from a formatted number", () => {
    expect(toTelHref("+880 1632-631133")).toBe("tel:+8801632631133");
  });

  it("keeps the leading plus", () => {
    expect(toTelHref("+880 01843742952")).toBe("tel:+8801843742952");
  });

  it("returns an empty string when there are no digits", () => {
    expect(toTelHref("  ")).toBe("");
  });
});

describe("buildWhatsAppHref", () => {
  it("turns a formatted number into a wa.me chat link", () => {
    expect(buildWhatsAppHref("+880 1632-631133")).toBe(
      "https://wa.me/8801632631133",
    );
  });

  it("keeps an existing chat URL untouched", () => {
    expect(buildWhatsAppHref("https://wa.me/8801632631133")).toBe(
      "https://wa.me/8801632631133",
    );
  });

  it("falls back to the configured number when the value is blank", () => {
    expect(buildWhatsAppHref("")).toBe("https://wa.me/8801632631133");
  });
});

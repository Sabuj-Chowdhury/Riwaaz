import { describe, expect, it } from "vitest";
import { formatDate, formatPrice } from "@/lib/format";

describe("formatPrice", () => {
  it("formats whole taka with the BDT symbol", () => {
    expect(formatPrice(2500)).toBe("৳ 2,500");
  });

  it("rounds to whole taka without decimals", () => {
    expect(formatPrice(1249.6)).toBe("৳ 1,250");
  });

  it("handles zero", () => {
    expect(formatPrice(0)).toBe("৳ 0");
  });
});

describe("formatDate", () => {
  it("formats an ISO date consistently in UTC", () => {
    expect(formatDate("2026-01-09T23:30:00.000Z")).toBe("09 Jan 2026");
  });
});

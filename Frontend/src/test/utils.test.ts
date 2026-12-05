import { describe, expect, it } from "vitest";
import { cn } from "@/lib/utils";

describe("cn", () => {
  it("merges conflicting Tailwind utilities with the last value winning", () => {
    expect(cn("px-2", "px-4")).toBe("px-4");
    expect(cn("text-ink", "text-body")).toBe("text-body");
  });

  it("drops falsy values and keeps conditional classes", () => {
    expect(cn("text-sm", false, undefined, null, "font-bold")).toBe(
      "text-sm font-bold",
    );
    expect(cn({ "bg-ink": true, "text-white": false })).toBe("bg-ink");
  });
});

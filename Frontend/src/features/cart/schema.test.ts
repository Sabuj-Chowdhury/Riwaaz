import { describe, expect, it } from "vitest";
import { deliverySchema, emptyDeliveryValues } from "./schema";

const valid = {
  ...emptyDeliveryValues,
  name: "Tanvir Ahmed",
  phone: "+880 1632-631133",
  address: "12 Road, Dhanmondi, Dhaka 1209",
};

describe("deliverySchema", () => {
  it("accepts a complete delivery form", () => {
    const result = deliverySchema.safeParse(valid);
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.name).toBe("Tanvir Ahmed");
      expect(result.data.note).toBe("");
    }
  });

  it("requires a name of at least two characters", () => {
    const result = deliverySchema.safeParse({ ...valid, name: "T" });
    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.error.issues[0]?.message).toBe(
        "Please enter your full name.",
      );
    }
  });

  it("rejects a phone number without enough digits", () => {
    const result = deliverySchema.safeParse({ ...valid, phone: "12345" });
    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.error.issues[0]?.message).toBe(
        "Enter a valid phone number.",
      );
    }
  });

  it("requires a full delivery address", () => {
    const result = deliverySchema.safeParse({ ...valid, address: "Dhaka" });
    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.error.issues[0]?.message).toBe(
        "Please enter your full delivery address.",
      );
    }
  });

  it("accepts an optional note and trims it", () => {
    const result = deliverySchema.safeParse({
      ...valid,
      note: "  Please call first.  ",
    });
    expect(result.success).toBe(true);
    if (result.success) expect(result.data.note).toBe("Please call first.");
  });
});

import { beforeEach, describe, expect, it } from "vitest";
import type { ProductCard } from "@/types/api";
import {
  cartCount,
  cartLineId,
  cartLineTotal,
  cartSubtotal,
  normalizeCartItems,
  useCartStore,
} from "@/stores/cart";

function product(overrides: Partial<ProductCard> = {}): ProductCard {
  return {
    _id: "prod-aariz",
    name: "Aariz",
    slug: "aariz",
    price: 28500,
    images: ["/images/dummy/products/aariz/01.jpg"],
    collections: [],
    stockStatus: "IN_STOCK",
    sizes: ["S", "M", "L"],
    isFeatured: true,
    ...overrides,
  };
}

beforeEach(() => {
  window.localStorage.clear();
  useCartStore.setState({ items: [] });
});

describe("cart store", () => {
  it("derives a stable line id from the product and size", () => {
    expect(cartLineId("prod-aariz", "M")).toBe("prod-aariz::M");
    expect(cartLineId("prod-aariz", "")).toBe("prod-aariz::default");
    expect(cartLineId("prod-aariz")).toBe("prod-aariz::default");
  });

  it("adds an item and merges the same product and size", () => {
    useCartStore.getState().addItem(product(), "M");
    useCartStore.getState().addItem(product(), "M", 2);

    const items = useCartStore.getState().items;
    expect(items).toHaveLength(1);
    expect(items[0].quantity).toBe(3);
    expect(items[0].price).toBe(28500);
    expect(items[0].size).toBe("M");
    expect(items[0].lineId).toBe("prod-aariz::M");
  });

  it("keeps different sizes of the same product on separate lines", () => {
    useCartStore.getState().addItem(product(), "M");
    useCartStore.getState().addItem(product(), "L", 2);
    useCartStore.getState().addItem(product());

    const items = useCartStore.getState().items;
    expect(items.map((item) => item.lineId)).toEqual([
      "prod-aariz::M",
      "prod-aariz::L",
      "prod-aariz::default",
    ]);
    expect(items.map((item) => item.size)).toEqual(["M", "L", ""]);
  });

  it("ignores out-of-stock products", () => {
    useCartStore.getState().addItem(product({ stockStatus: "OUT_OF_STOCK" }), "M");
    expect(useCartStore.getState().items).toHaveLength(0);
  });

  it("ignores a non-positive add quantity", () => {
    useCartStore.getState().addItem(product(), "M", 0);
    useCartStore.getState().addItem(product(), "M", -2);
    expect(useCartStore.getState().items).toHaveLength(0);
  });

  it("increments and decrements a line by line id, removing at zero", () => {
    useCartStore.getState().addItem(product(), "M", 2);
    useCartStore.getState().addItem(product(), "L");

    useCartStore.getState().decrement("prod-aariz::M");
    expect(useCartStore.getState().items[0].quantity).toBe(1);

    useCartStore.getState().decrement("prod-aariz::M");
    expect(useCartStore.getState().items.map((item) => item.lineId)).toEqual([
      "prod-aariz::L",
    ]);

    useCartStore.getState().increment("prod-aariz::L");
    expect(useCartStore.getState().items[0].quantity).toBe(2);
  });

  it("removes a line when its quantity is set to zero or below", () => {
    useCartStore.getState().addItem(product(), "M");
    useCartStore.getState().addItem(product(), "L");

    useCartStore.getState().setQuantity("prod-aariz::M", 0);
    expect(useCartStore.getState().items.map((item) => item.lineId)).toEqual([
      "prod-aariz::L",
    ]);

    useCartStore.getState().setQuantity("prod-aariz::L", -4);
    expect(useCartStore.getState().items).toHaveLength(0);
  });

  it("clamps quantities between 1 and the maximum", () => {
    useCartStore.getState().addItem(product(), "M", 1000);
    expect(useCartStore.getState().items[0].quantity).toBe(99);

    useCartStore.getState().addItem(product(), "M", 1000);
    expect(useCartStore.getState().items[0].quantity).toBe(99);
  });

  it("removes one line and clears the rest", () => {
    useCartStore.getState().addItem(product(), "M");
    useCartStore.getState().addItem(product(), "L");
    useCartStore
      .getState()
      .addItem(product({ _id: "prod-noor", name: "Noor" }), "S");

    useCartStore.getState().removeItem("prod-aariz::M");
    expect(useCartStore.getState().items.map((item) => item.lineId)).toEqual([
      "prod-aariz::L",
      "prod-noor::S",
    ]);

    useCartStore.getState().clear();
    expect(useCartStore.getState().items).toHaveLength(0);
  });

  it("computes count, subtotal and line totals", () => {
    useCartStore.getState().addItem(product(), "M", 1);
    useCartStore.getState().addItem(
      product({ _id: "prod-noor", name: "Noor", price: 27500 }),
      "S",
      2,
    );

    const items = useCartStore.getState().items;
    expect(cartCount(items)).toBe(3);
    expect(cartSubtotal(items)).toBe(83500);
    expect(cartLineTotal(items[1])).toBe(55000);
  });
});

describe("normalizeCartItems", () => {
  it("returns an empty list for corrupt input", () => {
    expect(normalizeCartItems(undefined)).toEqual([]);
    expect(normalizeCartItems({ nope: true })).toEqual([]);
    expect(normalizeCartItems([null, 3, "bad"])).toEqual([]);
  });

  it("migrates the legacy persisted shape to a default-size line", () => {
    const items = normalizeCartItems([
      {
        _id: "prod-aariz",
        name: "Aariz",
        price: "28500",
        quantity: "2",
        images: ["/images/dummy/products/aariz/01.jpg"],
      },
      {
        productId: "prod-aariz",
        name: "Aariz",
        slug: "aariz",
        price: 28500,
        quantity: 1,
        image: "/images/dummy/products/aariz/01.jpg",
        stockStatus: "IN_STOCK",
      },
      { productId: "bad", name: "Bad", price: -1 },
    ]);

    expect(items).toHaveLength(1);
    expect(items[0]).toMatchObject({
      lineId: "prod-aariz::default",
      productId: "prod-aariz",
      name: "Aariz",
      slug: "aariz",
      price: 28500,
      size: "",
      quantity: 3,
      image: "/images/dummy/products/aariz/01.jpg",
      stockStatus: "IN_STOCK",
    });
  });

  it("derives line ids, merges matching sizes and splits different sizes", () => {
    const items = normalizeCartItems([
      { productId: "prod-aariz", name: "Aariz", price: 28500, size: "M", quantity: 1 },
      { productId: "prod-aariz", name: "Aariz", price: 28500, size: "M", quantity: 2 },
      { productId: "prod-aariz", name: "Aariz", price: 28500, size: "L", quantity: 1 },
      { productId: "prod-aariz", name: "Aariz", price: 28500, size: "XL", quantity: 1 },
    ]);

    expect(items.map((item) => [item.lineId, item.size, item.quantity])).toEqual([
      ["prod-aariz::M", "M", 3],
      ["prod-aariz::L", "L", 1],
      ["prod-aariz::default", "", 1],
    ]);
  });

  it("keeps a known out-of-stock flag", () => {
    const [item] = normalizeCartItems([
      {
        productId: "prod-amaan",
        name: "Amaan",
        slug: "amaan",
        price: 18500,
        size: "S",
        quantity: 1,
        stockStatus: "OUT_OF_STOCK",
      },
    ]);

    expect(item.stockStatus).toBe("OUT_OF_STOCK");
    expect(item.lineId).toBe("prod-amaan::S");
  });

  it("rehydrates a version-1 cart without losing lines", async () => {
    window.localStorage.setItem(
      "riwaaz-cart",
      JSON.stringify({
        state: {
          items: [
            {
              productId: "prod-aariz",
              name: "Aariz",
              slug: "aariz",
              price: 28500,
              image: "/images/dummy/products/aariz/01.jpg",
              quantity: 2,
              stockStatus: "IN_STOCK",
            },
          ],
        },
        version: 1,
      }),
    );

    await useCartStore.persist.rehydrate();

    const items = useCartStore.getState().items;
    expect(items).toHaveLength(1);
    expect(items[0]).toMatchObject({
      lineId: "prod-aariz::default",
      size: "",
      quantity: 2,
    });
  });
});

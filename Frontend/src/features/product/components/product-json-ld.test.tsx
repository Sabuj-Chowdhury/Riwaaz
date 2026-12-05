import { render } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import type { ProductDetail } from "@/types/api";
import { ProductJsonLd } from "./product-json-ld";

function makeProduct(overrides: Partial<ProductDetail> = {}): ProductDetail {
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
    description: "A quiet statement piece.",
    status: "PUBLISHED",
    tags: ["panjabi"],
    fabric: "cotton silk",
    careInstructions: "Dry clean only.",
    deliveryInfo: "Delivery across Bangladesh.",
    returnPolicy: "Exchange within 3 days.",
    displayOrder: 1,
    ratingAverage: 4.8,
    reviewCount: 8,
    related: [],
    ...overrides,
  };
}

function readJsonLd(container: HTMLElement) {
  const script = container.querySelector<HTMLScriptElement>(
    'script[type="application/ld+json"]',
  );

  expect(script).not.toBeNull();
  return script?.textContent ?? "";
}

describe("ProductJsonLd", () => {
  it("publishes Product and Offer data with BDT currency", () => {
    const { container } = render(<ProductJsonLd product={makeProduct()} />);
    const data = JSON.parse(readJsonLd(container));

    expect(data["@type"]).toBe("Product");
    expect(data.name).toBe("Aariz");
    expect(data.sku).toBe("aariz");
    expect(data.offers.priceCurrency).toBe("BDT");
    expect(data.offers.price).toBe(28500);
    expect(data.offers.availability).toBe("https://schema.org/InStock");
    expect(data.aggregateRating).toEqual({
      "@type": "AggregateRating",
      ratingValue: 4.8,
      reviewCount: 8,
    });
  });

  it("uses OutOfStock availability and omits aggregateRating without reviews", () => {
    const { container } = render(
      <ProductJsonLd
        product={makeProduct({ stockStatus: "OUT_OF_STOCK", reviewCount: 0 })}
      />,
    );
    const data = JSON.parse(readJsonLd(container));

    expect(data.offers.availability).toBe("https://schema.org/OutOfStock");
    expect(data.aggregateRating).toBeUndefined();
  });

  it("escapes markup so serialized product copy cannot break the script", () => {
    const { container } = render(
      <ProductJsonLd
        product={makeProduct({
          name: 'Aariz <script>alert("x")</script>',
          description: "Quiet <piece> & considered.",
        })}
      />,
    );
    const raw = readJsonLd(container);

    expect(raw).not.toContain("<");
    expect(raw).toContain("\\u003c");

    const data = JSON.parse(raw);
    expect(data.name).toBe('Aariz <script>alert("x")</script>');
    expect(data.description).toBe("Quiet <piece> & considered.");
  });
});

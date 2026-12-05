import { siteConfig } from "@/config/site";
import type { ProductDetail } from "@/types/api";

export function ProductJsonLd({ product }: { product: ProductDetail }) {
  const productUrl = `${siteConfig.url}/products/${product.slug}`;
  const inStock = product.stockStatus === "IN_STOCK";

  const data = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: product.name,
    description: product.description,
    image: product.images.map((image) =>
      new URL(image, siteConfig.url).toString(),
    ),
    sku: product.slug,
    brand: {
      "@type": "Brand",
      name: siteConfig.name,
    },
    offers: {
      "@type": "Offer",
      url: productUrl,
      priceCurrency: siteConfig.currency,
      price: product.price,
      availability: inStock
        ? "https://schema.org/InStock"
        : "https://schema.org/OutOfStock",
    },
    ...(product.reviewCount > 0
      ? {
          aggregateRating: {
            "@type": "AggregateRating",
            ratingValue: product.ratingAverage,
            reviewCount: product.reviewCount,
          },
        }
      : {}),
  };

  // `<`, `>` and `&` are escaped so product copy can never break out of the
  // script element (the only safe way to render serialized JSON-LD).
  const serialized = JSON.stringify(data)
    .replace(/</g, "\\u003c")
    .replace(/>/g, "\\u003e")
    .replace(/&/g, "\\u0026");

  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: serialized }}
    />
  );
}

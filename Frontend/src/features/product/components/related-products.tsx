import { Container } from "@/components/shared/container";
import { ProductCard } from "@/components/shared/product-card";
import { UnderlineLink } from "@/components/shared/underline-link";
import type { ProductCard as ProductCardType } from "@/types/api";

export function RelatedProducts({ products }: { products: ProductCardType[] }) {
  if (products.length === 0) return null;

  return (
    <section aria-labelledby="related-products-heading" className="mt-16 lg:mt-24">
      <Container>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 id="related-products-heading" className="text-xl lg:text-2xl">
            Related products
          </h2>
          <UnderlineLink href="/products" className="text-sm">
            Shop All
          </UnderlineLink>
        </div>

        <div className="mt-6 grid grid-cols-2 gap-x-3.5 gap-y-8 md:grid-cols-4">
          {products.slice(0, 4).map((product) => (
            <ProductCard key={product._id} product={product} />
          ))}
        </div>
      </Container>
    </section>
  );
}

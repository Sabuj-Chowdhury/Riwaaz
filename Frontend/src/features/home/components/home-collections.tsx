import Link from "next/link";
import { Suspense } from "react";
import { EmptyState } from "@/components/shared/empty-state";
import { ProductGrid } from "@/components/shared/product-grid";
import { SectionHeading } from "@/components/shared/section-heading";
import type { HomeSection } from "@/types/api";
import { getHomepageData } from "../data";
import { HomeSectionSkeleton } from "./home-skeletons";

function HomeSectionBlock({ section }: { section: HomeSection }) {
  return (
    <section aria-label={section.title} className="mt-12 first:mt-10 lg:mt-20 lg:first:mt-16">
      <SectionHeading
        title={section.title}
        href={section.showShopAll ? `/products?collection=${section.slug}` : undefined}
      />
      <div className="mt-4 lg:mt-6">
        <ProductGrid
          products={section.products.slice(0, section.limit)}
          variant="home"
        />
      </div>
    </section>
  );
}

export async function HomeCollections() {
  const { sections } = await getHomepageData();
  const visibleSections = sections.filter((section) => section.products.length > 0);

  if (visibleSections.length === 0) {
    return (
      <EmptyState
        title="New pieces are on their way"
        description="Our next collection is being prepared. Browse the full range in the meantime."
        action={
          <Link
            href="/products"
            className="inline-flex min-h-11 items-center border-b border-current pb-0.5 text-base font-medium transition-opacity hover:opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
          >
            Shop all products
          </Link>
        }
      />
    );
  }

  return (
    <div className="pb-16 lg:pb-24">
      {visibleSections.map((section) => (
        <Suspense
          key={section.slug}
          fallback={<HomeSectionSkeleton limit={section.limit} />}
        >
          <HomeSectionBlock section={section} />
        </Suspense>
      ))}
    </div>
  );
}

import { Suspense } from "react";
import type { Metadata } from "next";
import { SearchX } from "lucide-react";
import { Container } from "@/components/shared/container";
import { EmptyState } from "@/components/shared/empty-state";
import type { Collection, ProductCard } from "@/types/api";
import { getCollections, getProducts } from "@/features/catalog/repository";
import {
  countActiveFilters,
  PAGE_LIMIT,
  parseCatalogSearchParams,
} from "@/features/catalog/search-params";
import { ActiveFilterChips } from "@/features/catalog/components/active-filter-chips";
import { CatalogErrorState } from "@/features/catalog/components/catalog-error-state";
import { CatalogGrid } from "@/features/catalog/components/catalog-grid";
import { CatalogLoadMore } from "@/features/catalog/components/catalog-load-more";
import { CatalogPageSkeleton } from "@/features/catalog/components/catalog-page-skeleton";
import { CatalogToolbar } from "@/features/catalog/components/catalog-toolbar";
import { CatalogUrlAdapter } from "@/features/catalog/components/catalog-url-adapter";
import { ClearFiltersButton } from "@/features/catalog/components/clear-filters-button";

export const metadata: Metadata = {
  title: { absolute: "The Riwaaz Range" },
  description:
    "Explore the Riwaaz collection — panjabi, festive and signature menswear crafted in Dhaka.",
};

interface ProductsPageProps {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}

export default function ProductsPage({ searchParams }: ProductsPageProps) {
  return (
    <CatalogUrlAdapter>
      <Suspense fallback={<CatalogPageSkeleton />}>
        <ProductsContent searchParams={searchParams} />
      </Suspense>
    </CatalogUrlAdapter>
  );
}

async function ProductsContent({ searchParams }: ProductsPageProps) {
  const { filters } = parseCatalogSearchParams(await searchParams);

  let products: ProductCard[] = [];
  let total = 0;
  let collections: Collection[] = [];

  try {
    const [page, collectionList] = await Promise.all([
      getProducts(filters),
      getCollections(),
    ]);
    products = page.data;
    total = page.meta.total;
    collections = collectionList;
  } catch {
    return (
      <Container className="py-8 lg:py-12">
        <CatalogErrorState />
      </Container>
    );
  }

  return (
    <Container className="pt-4 pb-16 lg:pt-6 lg:pb-20">
      <header className="pt-10 pb-2 text-center lg:pt-14 lg:pb-3">
        <h1 className="text-3xl leading-none sm:text-4xl">The Riwaaz Range</h1>
      </header>

      <CatalogToolbar
        collections={collections}
        activeFilterCount={countActiveFilters(filters)}
        total={total}
      />

      <section aria-labelledby="catalog-results-heading" className="mt-6 min-w-0">
        <h2 id="catalog-results-heading" className="sr-only">
          The Riwaaz Range
        </h2>
        <ActiveFilterChips collections={collections} />

        {products.length === 0 ? (
          <EmptyState
            icon={<SearchX className="size-8" strokeWidth={1.5} aria-hidden />}
            title="No pieces match these filters"
            description="Try removing a filter or explore the full collection."
            action={<ClearFiltersButton />}
          />
        ) : (
          <>
            <CatalogGrid products={products} />
            <CatalogLoadMore
              total={total}
              showing={products.length}
              limit={filters.limit ?? PAGE_LIMIT}
            />
          </>
        )}
      </section>
    </Container>
  );
}

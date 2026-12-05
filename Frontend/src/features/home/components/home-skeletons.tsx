import { Container } from "@/components/shared/container";
import { ProductGridSkeleton } from "@/components/skeletons/product-skeletons";
import { Skeleton } from "@/components/ui/skeleton";

export function HomeHeroSkeleton() {
  return (
    <Skeleton className="-mt-16 h-162 w-full rounded-none lg:-mt-21 lg:h-svh" />
  );
}

export function HomeSectionSkeleton({ limit }: { limit: number }) {
  return (
    <div className="mt-12 first:mt-10 lg:mt-20 lg:first:mt-16">
      <Container className="flex items-center justify-between gap-4 py-1.5">
        <Skeleton className="h-6 w-32" />
        <Skeleton className="h-5 w-16" />
      </Container>
      <div className="mt-4 lg:mt-6">
        <ProductGridSkeleton count={limit} variant="home" />
      </div>
    </div>
  );
}

export function HomeSectionsSkeleton() {
  return (
    <div className="pb-16 lg:pb-24">
      <HomeSectionSkeleton limit={6} />
      <HomeSectionSkeleton limit={9} />
      <HomeSectionSkeleton limit={6} />
    </div>
  );
}

export function HomeLoadingSkeleton() {
  return (
    <div data-home-skeleton role="status" aria-live="polite">
      <span className="sr-only">Loading homepage</span>
      <HomeHeroSkeleton />
      <HomeSectionsSkeleton />
    </div>
  );
}

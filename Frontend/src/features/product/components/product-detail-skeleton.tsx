import { Container } from "@/components/shared/container";
import { ProductCardSkeleton } from "@/components/skeletons/product-skeletons";
import { Skeleton } from "@/components/ui/skeleton";

export function ProductDetailSkeleton() {
  return (
    <div role="status" aria-live="polite" className="pb-24 lg:pb-0">
      <span className="sr-only">Loading product details</span>

      <Container className="pt-3 lg:pt-5">
        <div className="flex min-h-11 items-center gap-2">
          <Skeleton className="h-4 w-12" />
          <Skeleton className="h-4 w-16" />
          <Skeleton className="h-4 w-24" />
        </div>

        <div className="mt-3 grid gap-8 lg:mt-5 lg:grid-cols-2 lg:gap-14">
          <div className="flex flex-col gap-3 lg:flex-row lg:gap-4">
            <div className="order-2 flex gap-2 lg:order-1 lg:w-20 lg:flex-col">
              {Array.from({ length: 3 }).map((_, index) => (
                <Skeleton
                  key={index}
                  className="aspect-[3/4] w-16 shrink-0 rounded-none lg:w-full"
                />
              ))}
            </div>
            <Skeleton className="order-1 aspect-[3/4] w-full rounded-none lg:order-2" />
          </div>

          <div className="space-y-4">
            <Skeleton className="h-4 w-40" />
            <div className="space-y-2">
              <Skeleton className="h-8 w-56" />
              <Skeleton className="h-8 w-40" />
            </div>
            <Skeleton className="h-7 w-24" />
            <Skeleton className="h-7 w-36" />
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <Skeleton className="h-4 w-10" />
                <Skeleton className="h-4 w-16" />
              </div>
              <div className="grid grid-cols-3 gap-2">
                {Array.from({ length: 3 }).map((_, index) => (
                  <Skeleton key={index} className="h-11 rounded-none" />
                ))}
              </div>
            </div>
            <Skeleton className="h-12 w-full rounded-none" />
            <Skeleton className="h-4 w-36" />
            <div className="grid grid-cols-2 gap-3">
              <Skeleton className="h-28 rounded-none" />
              <Skeleton className="h-28 rounded-none" />
            </div>
          </div>
        </div>

        <div className="mt-12 lg:mt-16">
          <div className="flex gap-8 border-b border-line pb-3">
            <Skeleton className="h-5 w-20" />
            <Skeleton className="h-5 w-24" />
          </div>
          <div className="mt-6 max-w-2xl space-y-3">
            <Skeleton className="h-4 w-40" />
            <Skeleton className="h-4 w-full" />
            <Skeleton className="h-4 w-5/6" />
            <Skeleton className="h-4 w-2/3" />
          </div>
        </div>
      </Container>

      <section className="mt-16 lg:mt-24">
        <Container>
          <div className="flex items-center justify-between gap-4">
            <Skeleton className="h-6 w-40" />
            <Skeleton className="h-5 w-16" />
          </div>
          <div className="mt-6 grid grid-cols-2 gap-x-3.5 gap-y-8 md:grid-cols-4">
            {Array.from({ length: 4 }).map((_, index) => (
              <ProductCardSkeleton key={index} />
            ))}
          </div>
        </Container>
      </section>
    </div>
  );
}

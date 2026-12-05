import { Container } from "@/components/shared/container";
import { Skeleton } from "@/components/ui/skeleton";

/**
 * Matches the /cart island so persisted cart contents do not change the
 * initial layout height when the client hydrates.
 */
export function CartIslandSkeleton() {
  return (
    <div
      aria-hidden="true"
      className="grid gap-10 pt-8 lg:grid-cols-3 lg:items-start lg:gap-14 lg:pt-10"
    >
      <div className="min-w-0 lg:col-span-2">
        {Array.from({ length: 2 }).map((_, index) => (
          <div
            key={index}
            className="flex gap-4 border-b border-line py-5 first:pt-0 sm:gap-6"
          >
            <Skeleton className="aspect-[3/4] w-20 shrink-0 rounded-none sm:w-24" />
            <div className="flex min-w-0 flex-1 flex-col">
              <div className="flex items-start justify-between gap-4">
                <div className="min-w-0 space-y-3">
                  <Skeleton className="h-5 w-32 max-w-full" />
                  <Skeleton className="h-4 w-20 max-w-full" />
                </div>
                <Skeleton className="size-9 shrink-0" />
              </div>
              <div className="mt-auto flex items-end justify-between gap-3 pt-6">
                <Skeleton className="h-11 w-28 max-w-full" />
                <Skeleton className="h-4 w-20 max-w-full" />
              </div>
            </div>
          </div>
        ))}
        <div className="mt-6 flex items-center justify-between gap-4">
          <Skeleton className="h-4 w-32 max-w-full" />
          <Skeleton className="h-4 w-20 max-w-full" />
        </div>
      </div>

      <div className="min-w-0 space-y-5 lg:col-span-1">
        <div className="border border-line bg-cream p-5">
          <Skeleton className="h-6 w-40" />
          <div className="mt-5 space-y-3">
            <Skeleton className="h-4 w-full" />
            <Skeleton className="h-4 w-5/6" />
            <Skeleton className="h-4 w-2/3" />
          </div>
          <Skeleton className="mt-5 h-px w-full" />
          <div className="mt-4 flex items-center justify-between">
            <Skeleton className="h-5 w-16" />
            <Skeleton className="h-5 w-24" />
          </div>
        </div>
        <div className="border border-line p-5">
          <Skeleton className="h-6 w-44" />
          <div className="mt-5 grid gap-4 md:grid-cols-2 lg:grid-cols-1 xl:grid-cols-2">
            <Skeleton className="h-11 w-full" />
            <Skeleton className="h-11 w-full" />
          </div>
          <Skeleton className="mt-4 h-11 w-full" />
          <Skeleton className="mt-4 h-24 w-full" />
          <Skeleton className="mt-4 h-11 w-full" />
          <div className="mt-3 grid grid-cols-2 gap-2">
            <Skeleton className="h-11 w-full" />
            <Skeleton className="h-11 w-full" />
          </div>
        </div>
      </div>
    </div>
  );
}

/** Route-level fallback: page masthead plus the cart island. */
export function CartPageSkeleton() {
  return (
    <div role="status" aria-label="Loading bag">
      <span className="sr-only">Loading bag</span>
      <Container className="py-8 pb-28 lg:py-12 lg:pb-20">
        <div className="border-b border-line pb-6">
          <Skeleton className="h-3 w-16" />
          <Skeleton className="mt-3 h-9 w-52 max-w-full" />
          <Skeleton className="mt-3 h-4 w-80 max-w-full" />
        </div>
        <CartIslandSkeleton />
      </Container>
    </div>
  );
}

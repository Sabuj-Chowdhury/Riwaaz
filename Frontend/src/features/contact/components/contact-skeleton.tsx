import { Container } from "@/components/shared/container";
import { Skeleton } from "@/components/ui/skeleton";

/** Mirrors the /contact layout so the route fallback never shifts the page. */
export function ContactPageSkeleton() {
  return (
    <div role="status" aria-label="Loading contact details">
      <span className="sr-only">Loading contact details</span>
      <Container className="py-10 pb-20 lg:py-16 lg:pb-24">
        <div className="max-w-2xl">
          <Skeleton className="h-3 w-20" />
          <Skeleton className="mt-3 h-10 w-56 max-w-full sm:h-12 lg:h-15" />
          <Skeleton className="mt-4 h-4 w-full max-w-xl" />
          <Skeleton className="mt-2 h-4 w-3/4 max-w-md" />
        </div>

        <div className="mt-8 rounded-3xl bg-cream p-6 sm:p-10 lg:mt-12 lg:p-14">
          <div className="grid gap-10 md:grid-cols-3 md:gap-8">
            {Array.from({ length: 3 }).map((_, index) => (
              <div
                key={index}
                className="md:border-l md:border-ink/10 md:pl-8 md:first:border-l-0 md:first:pl-0"
              >
                <Skeleton className="size-12 rounded-full" />
                <Skeleton className="mt-5 h-5 w-24 max-w-full" />
                <Skeleton className="mt-3 h-4 w-full" />
                <Skeleton className="mt-2 h-4 w-2/3" />
              </div>
            ))}
          </div>

          <div className="mt-10 flex flex-col gap-5 border-t border-ink/10 pt-8 sm:flex-row sm:items-center sm:justify-between lg:mt-12">
            <div className="space-y-2">
              <Skeleton className="h-5 w-32 max-w-full" />
              <Skeleton className="h-4 w-64 max-w-full" />
            </div>
            <div className="flex flex-col gap-3 sm:flex-row">
              <Skeleton className="h-11 w-36 rounded-full" />
              <Skeleton className="h-11 w-36 rounded-full" />
            </div>
          </div>
        </div>

        <Skeleton className="mt-8 h-85 w-full rounded-2xl lg:mt-10 lg:h-105" />
      </Container>
    </div>
  );
}

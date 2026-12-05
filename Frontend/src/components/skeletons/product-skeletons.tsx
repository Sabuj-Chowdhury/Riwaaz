import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";

export function ProductCardSkeleton({ className }: { className?: string }) {
  return (
    <div className={cn("min-w-0", className)}>
      <Skeleton className="aspect-[3/4] w-full rounded-none" />
      <div className="flex flex-col items-center gap-2 pt-4">
        <Skeleton className="h-4 w-24" />
        <Skeleton className="h-3.5 w-16" />
      </div>
    </div>
  );
}

export function ProductGridSkeleton({
  count = 8,
  variant = "catalog",
  className,
}: {
  count?: number;
  variant?: "home" | "catalog";
  className?: string;
}) {
  return (
    <div
      className={cn(
        "grid",
        variant === "home"
          ? "grid-cols-2 gap-0.5 lg:grid-cols-3"
          : "grid-cols-2 gap-x-3.5 gap-y-8 md:grid-cols-3 xl:grid-cols-4",
        className,
      )}
    >
      {Array.from({ length: count }).map((_, i) => (
        <ProductCardSkeleton key={i} />
      ))}
    </div>
  );
}

export function HomePageSkeleton() {
  return (
    <div data-home-skeleton role="status" aria-label="Loading homepage">
      <Skeleton className="h-162 w-full rounded-none lg:h-svh" />
      <div className="mx-auto max-w-page px-4 py-4 sm:px-6 lg:px-12">
        <div className="flex items-center justify-between py-2">
          <Skeleton className="h-5 w-32" />
          <Skeleton className="h-4 w-16" />
        </div>
        <ProductGridSkeleton count={6} variant="home" />
      </div>
    </div>
  );
}

import { Container } from "@/components/shared/container";
import { ProductCardSkeleton } from "@/components/skeletons/product-skeletons";
import { Skeleton } from "@/components/ui/skeleton";

export function CatalogPageSkeleton() {
  return (
    <Container className="pt-4 pb-16 lg:pt-6 lg:pb-20">
      <div className="flex justify-center pt-10 pb-2 lg:pt-14 lg:pb-3">
        <Skeleton className="h-8 w-64 sm:h-9 lg:w-72" />
      </div>

      <div className="flex items-center justify-between py-2">
        <Skeleton className="h-11 w-28" />
        <Skeleton className="h-11 w-44" />
      </div>

      <div className="mt-6 grid grid-cols-2 gap-x-3.5 gap-y-6 md:grid-cols-3 md:gap-x-1 xl:grid-cols-4">
        {Array.from({ length: 16 }).map((_, index) => (
          <ProductCardSkeleton key={index} />
        ))}
      </div>
    </Container>
  );
}

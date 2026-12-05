import { Container } from "@/components/shared/container";
import { Skeleton } from "@/components/ui/skeleton";

export function AboutPageSkeleton() {
  return (
    <div role="status" aria-live="polite">
      <span className="sr-only">Loading About Us</span>

      <Skeleton className="h-108 w-full rounded-none lg:h-217" />

      <Container className="py-16 lg:py-24">
        <div className="mx-auto flex max-w-3xl flex-col items-center">
          <Skeleton className="h-3 w-20" />
          <Skeleton className="mt-4 h-10 w-52" />
          <Skeleton className="mt-6 h-5 w-full" />
          <Skeleton className="mt-3 h-5 w-11/12" />
          <Skeleton className="mt-3 h-5 w-2/3" />
        </div>
      </Container>

      <Container>
        <Skeleton className="h-px w-full" />
      </Container>

      <Container className="py-16 lg:grid lg:grid-cols-2 lg:items-center lg:gap-16 lg:py-24 xl:gap-24">
        <div className="max-w-xl">
          <Skeleton className="h-3 w-24" />
          <Skeleton className="mt-4 h-9 w-4/5" />
          <div className="mt-6 space-y-3">
            <Skeleton className="h-5 w-full" />
            <Skeleton className="h-5 w-full" />
            <Skeleton className="h-5 w-11/12" />
            <Skeleton className="h-5 w-full" />
            <Skeleton className="h-5 w-3/4" />
          </div>
        </div>

        <div className="relative mt-12 lg:mt-0 lg:pl-6">
          <Skeleton className="ml-auto aspect-[4/5] w-[82%] rounded-lg" />
          <Skeleton className="absolute bottom-0 left-0 aspect-[3/4] w-[48%] rounded-lg border-4 border-background" />
        </div>
      </Container>

      <Container className="border-t border-line py-12 lg:py-16">
        <div className="grid gap-10 sm:grid-cols-3 sm:gap-8">
          {Array.from({ length: 3 }).map((_, index) => (
            <div key={index} className="border-t border-ink/15 pt-5">
              <Skeleton className="h-7 w-24" />
              <Skeleton className="mt-4 h-4 w-full" />
              <Skeleton className="mt-2 h-4 w-5/6" />
            </div>
          ))}
        </div>
      </Container>

      <div className="border-t border-line bg-cream">
        <Container className="flex flex-col items-center py-16 lg:py-24">
          <Skeleton className="h-3 w-24" />
          <Skeleton className="mt-4 h-10 w-72" />
          <Skeleton className="mt-6 h-5 w-full max-w-xl" />
          <Skeleton className="mt-3 h-5 w-2/3 max-w-md" />
          <Skeleton className="mt-8 h-6 w-44" />
        </Container>
      </div>
    </div>
  );
}

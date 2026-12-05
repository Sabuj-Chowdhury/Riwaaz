import { Skeleton } from "@/components/ui/skeleton";

/**
 * Reserves the exact header box (64px / 84px) while the settings-backed header
 * streams in. Kept transparent and low-contrast so the Home hero never flashes
 * a solid white bar before the real transparent header arrives.
 */
export function SiteHeaderSkeleton() {
  return (
    <header aria-hidden className="sticky top-0 z-50 h-16 lg:h-21">
      <div className="mx-auto grid h-full max-w-[90rem] grid-cols-[1fr_auto_1fr] items-center px-4 sm:px-6 lg:px-12">
        <div className="flex items-center gap-7">
          <Skeleton className="size-11 rounded-none bg-black/5 lg:hidden" />
          <div className="hidden items-center gap-7 lg:flex">
            <Skeleton className="h-4 w-14 bg-black/5" />
            <Skeleton className="h-4 w-20 bg-black/5" />
          </div>
        </div>

        <Skeleton className="h-5 w-40 bg-black/5" />

        <div className="flex items-center justify-end gap-0 sm:gap-2">
          <Skeleton className="size-11 rounded-none bg-black/5" />
          <Skeleton className="size-11 rounded-none bg-black/5" />
        </div>
      </div>
    </header>
  );
}

import { cn } from "@/lib/utils";

function Bar({ className }: { className?: string }) {
  return <div className={cn("animate-pulse rounded-md bg-line/70", className)} />;
}

export function AdminBootSkeleton() {
  return (
    <div className="min-h-dvh bg-cream lg:pl-64">
      <div className="fixed inset-y-0 left-0 hidden w-64 bg-ink lg:block" />
      <div className="flex h-16 items-center justify-between border-b border-line bg-cream/90 px-4 lg:h-20 lg:px-8">
        <Bar className="h-5 w-32" />
        <Bar className="size-9 rounded-full" />
      </div>
      <div className="space-y-6 p-4 sm:p-6 lg:p-8">
        <div className="space-y-3">
          <Bar className="h-3 w-20" />
          <Bar className="h-8 w-64 max-w-full" />
          <Bar className="h-4 w-96 max-w-full" />
        </div>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
          {Array.from({ length: 5 }).map((_, index) => (
            <Bar key={index} className="h-24 rounded-xl" />
          ))}
        </div>
        <Bar className="h-64 rounded-xl" />
      </div>
    </div>
  );
}

export function AdminPageSkeleton({ rows = 4 }: { rows?: number }) {
  return (
    <div className="space-y-6">
      <div className="space-y-3 border-b border-line pb-6">
        <Bar className="h-3 w-24" />
        <Bar className="h-8 w-56 max-w-full" />
        <Bar className="h-4 w-80 max-w-full" />
      </div>
      <div className="rounded-xl border border-line bg-white p-4 sm:p-6">
        <div className="space-y-3">
          {Array.from({ length: rows }).map((_, index) => (
            <div key={index} className="flex items-center gap-4">
              <Bar className="size-12 shrink-0 rounded-lg" />
              <div className="min-w-0 flex-1 space-y-2">
                <Bar className="h-4 w-1/3" />
                <Bar className="h-3 w-1/4" />
              </div>
              <Bar className="h-6 w-20 rounded-full" />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

export function AdminTableSkeleton({ rows = 8 }: { rows?: number }) {
  return (
    <div className="divide-y divide-line">
      {Array.from({ length: rows }).map((_, index) => (
        <div key={index} className="flex items-center gap-4 px-4 py-4 sm:px-6">
          <Bar className="size-14 shrink-0 rounded-lg" />
          <div className="min-w-0 flex-1 space-y-2">
            <Bar className="h-4 w-2/5" />
            <Bar className="h-3 w-1/4" />
          </div>
          <Bar className="hidden h-4 w-20 sm:block" />
          <Bar className="h-6 w-16 rounded-full" />
        </div>
      ))}
    </div>
  );
}

export function DashboardSkeleton() {
  return (
    <div className="space-y-6">
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
        {Array.from({ length: 5 }).map((_, index) => (
          <Bar key={index} className="h-28 rounded-xl" />
        ))}
      </div>
      <div className="grid gap-6 lg:grid-cols-3">
        <Bar className="h-80 rounded-xl lg:col-span-2" />
        <Bar className="h-80 rounded-xl" />
      </div>
    </div>
  );
}

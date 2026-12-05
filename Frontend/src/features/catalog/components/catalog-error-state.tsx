import Link from "next/link";
import { AlertCircle } from "lucide-react";
import { EmptyState } from "@/components/shared/empty-state";

export function CatalogErrorState() {
  return (
    <EmptyState
      icon={<AlertCircle className="size-8" strokeWidth={1.5} aria-hidden />}
      title="The collection could not load"
      description="Something went wrong while fetching the pieces. Please try again."
      action={
        <Link
          href="/products"
          className="inline-flex h-11 items-center justify-center border border-ink px-6 text-sm transition-colors hover:bg-ink hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
        >
          Try again
        </Link>
      }
    />
  );
}

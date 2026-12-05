import Link from "next/link";
import { RefreshCw } from "lucide-react";
import { Container } from "@/components/shared/container";
import { EmptyState } from "@/components/shared/empty-state";

export function ProductLoadError() {
  return (
    <Container className="py-16 lg:py-24">
      <EmptyState
        icon={<RefreshCw aria-hidden className="size-8" strokeWidth={1.25} />}
        title="We couldn't load this piece"
        description="Something went wrong while retrieving the product. Please try again, or browse the full collection."
        action={
          <Link
            href="/products"
            className="inline-flex min-h-11 items-center border border-ink px-6 text-sm font-medium transition-colors hover:bg-ink hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
          >
            Back to products
          </Link>
        }
      />
    </Container>
  );
}

import Link from "next/link";
import type { CollectionRef } from "@/types/api";

const linkClass =
  "inline-flex min-h-11 min-w-11 items-center justify-center transition-opacity hover:opacity-60 focus-visible:outline-none focus-visible:underline focus-visible:underline-offset-4";

export function ProductBreadcrumb({
  name,
  collection,
}: {
  name: string;
  collection?: CollectionRef;
}) {
  const collectionLabel = collection?.name ?? "Products";
  const collectionHref = collection
    ? `/products?collection=${encodeURIComponent(collection.slug)}`
    : "/products";

  return (
    <nav aria-label="Breadcrumb">
      <ol className="flex flex-wrap items-center gap-x-2 text-sm text-body">
        <li>
          <Link href="/" className={linkClass}>
            Home
          </Link>
        </li>
        <li aria-hidden className="text-body">
          /
        </li>
        <li>
          <Link href={collectionHref} className={linkClass}>
            {collectionLabel}
          </Link>
        </li>
        <li aria-hidden className="text-body">
          /
        </li>
        <li className="min-w-0">
          <span
            aria-current="page"
            className="inline-flex min-h-11 max-w-full items-center truncate text-ink"
          >
            {name}
          </span>
        </li>
      </ol>
    </nav>
  );
}

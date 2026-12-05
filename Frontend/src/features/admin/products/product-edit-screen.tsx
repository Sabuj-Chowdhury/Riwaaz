"use client";

import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { ArrowLeft, RotateCw } from "lucide-react";
import { getProduct } from "@/features/admin/api/products";
import { AdminPanel } from "@/features/admin/components/admin-page-header";
import { AdminPageSkeleton } from "@/features/admin/components/admin-skeletons";
import { ProductForm } from "./product-form";
import { getErrorMessage } from "@/features/admin/utils";

export function ProductEditScreen({ slug }: { slug: string }) {
  const query = useQuery({
    queryKey: ["admin", "product", slug],
    queryFn: () => getProduct(slug),
  });

  if (query.isPending) return <AdminPageSkeleton rows={5} />;

  if (query.isError) {
    return (
      <div className="space-y-6">
        <Link
          href="/admin/products"
          className="inline-flex h-11 items-center gap-2 rounded-lg border border-line px-4 text-sm font-medium text-ink transition-colors hover:bg-cream-deep"
        >
          <ArrowLeft className="size-4" aria-hidden="true" />
          Back to products
        </Link>
        <AdminPanel padded>
          <div className="flex flex-col items-start gap-4">
            <p className="text-sm text-ink">{getErrorMessage(query.error)}</p>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => void query.refetch()}
                className="inline-flex h-11 items-center gap-2 rounded-lg border border-line px-4 text-sm font-medium text-ink transition-colors hover:bg-cream-deep"
              >
                <RotateCw className="size-4" aria-hidden="true" />
                Try again
              </button>
              <Link
                href="/admin/products"
                className="inline-flex h-11 items-center rounded-lg bg-ink px-4 text-sm font-medium text-cream"
              >
                All products
              </Link>
            </div>
          </div>
        </AdminPanel>
      </div>
    );
  }

  return <ProductForm mode="edit" product={query.data} />;
}

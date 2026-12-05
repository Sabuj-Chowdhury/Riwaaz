"use client";

import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { ArrowRight, PackagePlus, RotateCw } from "lucide-react";
import { getDashboardStats } from "@/features/admin/api/dashboard";
import { AdminPageHeader, AdminPanel } from "@/features/admin/components/admin-page-header";
import { AdminEmptyState } from "@/features/admin/components/admin-empty-state";
import { DashboardSkeleton } from "@/features/admin/components/admin-skeletons";
import { StatCard } from "@/features/admin/components/stat-card";
import { AdminThumb } from "@/features/admin/components/admin-thumb";
import { StockBadge } from "@/features/admin/components/admin-badge";
import { getErrorMessage } from "@/features/admin/utils";
import { formatPrice } from "@/lib/format";

const quickLinks = [
  { href: "/admin/products/new", label: "Add a product", detail: "Create a new piece" },
  { href: "/admin/collections", label: "Edit collections", detail: "Manage edits" },
  { href: "/admin/homepage", label: "Homepage", detail: "Hero and sections" },
  { href: "/admin/reviews", label: "Reviews", detail: "Moderate feedback" },
  { href: "/admin/settings", label: "Store settings", detail: "Contact and SEO" },
];

export function DashboardScreen() {
  const query = useQuery({
    queryKey: ["admin", "dashboard"],
    queryFn: getDashboardStats,
  });

  if (query.isPending) return <DashboardSkeleton />;

  if (query.isError) {
    return (
      <div className="space-y-6">
        <AdminPageHeader title="Dashboard" description="Store overview." />
        <AdminPanel padded>
          <div className="flex flex-col items-start gap-4">
            <p className="text-sm text-ink">{getErrorMessage(query.error)}</p>
            <button
              type="button"
              onClick={() => void query.refetch()}
              className="inline-flex h-11 items-center gap-2 rounded-lg border border-line px-4 text-sm font-medium text-ink transition-colors hover:bg-cream-deep focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ink"
            >
              <RotateCw className="size-4" aria-hidden="true" />
              Try again
            </button>
          </div>
        </AdminPanel>
      </div>
    );
  }

  const stats = query.data;

  return (
    <div className="space-y-8">
      <AdminPageHeader
        title="Dashboard"
        description="A quiet overview of the store: catalogue health, collections and recent pieces."
        actions={
          <Link
            href="/admin/products/new"
            className="inline-flex h-11 items-center gap-2 rounded-lg bg-ink px-4 text-sm font-medium text-cream transition-colors hover:bg-ink/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ink focus-visible:ring-offset-2"
          >
            <PackagePlus className="size-4" aria-hidden="true" />
            New product
          </Link>
        }
      />

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
        <StatCard label="Products" value={stats.products} href="/admin/products" hint="All catalogue entries" />
        <StatCard label="In stock" value={stats.inStock} href="/admin/products?stock=IN_STOCK" hint="Ready to sell" />
        <StatCard label="Out of stock" value={stats.outOfStock} href="/admin/products?stock=OUT_OF_STOCK" hint="Needs attention" />
        <StatCard label="Collections" value={stats.collections} href="/admin/collections" hint="Active edits" />
        <StatCard label="Reviews" value={stats.reviews} href="/admin/reviews" hint="Published feedback" />
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <AdminPanel className="lg:col-span-2">
          <div className="flex items-center justify-between gap-4 border-b border-line px-4 py-4 sm:px-6">
            <h2 className="text-base font-semibold text-ink">Recent products</h2>
            <Link
              href="/admin/products"
              className="inline-flex items-center gap-1 text-sm font-medium text-ink underline-offset-4 hover:underline"
            >
              View all
              <ArrowRight className="size-3.5" aria-hidden="true" />
            </Link>
          </div>
          {stats.recentProducts.length === 0 ? (
            <div className="p-4 sm:p-6">
              <AdminEmptyState
                title="No products yet"
                description="Create the first piece to populate the storefront."
                actionLabel="New product"
                actionHref="/admin/products/new"
              />
            </div>
          ) : (
            <ul className="divide-y divide-line">
              {stats.recentProducts.map((product) => (
                <li key={product._id}>
                  <Link
                    href={`/admin/products/${product.slug}/edit`}
                    className="flex items-center gap-4 px-4 py-3 transition-colors hover:bg-cream/40 sm:px-6"
                  >
                    <AdminThumb src={product.images[0]} alt={product.name} size={56} />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-medium text-ink">{product.name}</p>
                      <p className="mt-0.5 text-xs text-body">
                        {product.collections.map((collection) => collection.name).join(", ") ||
                          "No collection"}
                      </p>
                    </div>
                    <div className="hidden text-right sm:block">
                      <p className="text-sm font-medium text-ink">{formatPrice(product.price)}</p>
                      <div className="mt-1 flex justify-end">
                        <StockBadge status={product.stockStatus} />
                      </div>
                    </div>
                    <ArrowRight className="size-4 shrink-0 text-body" aria-hidden="true" />
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </AdminPanel>

        <AdminPanel className="p-4 sm:p-6">
          <h2 className="text-base font-semibold text-ink">Quick actions</h2>
          <p className="mt-1 text-sm text-body">The daily admin loop.</p>
          <ul className="mt-4 space-y-1">
            {quickLinks.map((link) => (
              <li key={link.href}>
                <Link
                  href={link.href}
                  className="flex h-14 items-center justify-between gap-3 rounded-lg px-3 transition-colors hover:bg-cream-deep focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ink"
                >
                  <span>
                    <span className="block text-sm font-medium text-ink">{link.label}</span>
                    <span className="block text-xs text-body">{link.detail}</span>
                  </span>
                  <ArrowRight className="size-4 shrink-0 text-body" aria-hidden="true" />
                </Link>
              </li>
            ))}
          </ul>
        </AdminPanel>
      </div>
    </div>
  );
}

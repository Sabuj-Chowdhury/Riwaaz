"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Pencil, PackagePlus, RotateCw, Search, Trash2 } from "lucide-react";
import toast from "react-hot-toast";
import type { ProductStatus, StockStatus } from "@/types/api";
import type { AdminProductListItem, Paginated } from "@/features/admin/types";
import { deleteProduct, listProducts } from "@/features/admin/api/products";
import { listCollections } from "@/features/admin/api/collections";
import {
  ADMIN_PAGE_SIZE,
  PRODUCT_SORT_OPTIONS,
  PRODUCT_STATUS_OPTIONS,
  STOCK_OPTIONS,
} from "@/features/admin/constants";
import { AdminPageHeader, AdminPanel } from "@/features/admin/components/admin-page-header";
import { AdminEmptyState } from "@/features/admin/components/admin-empty-state";
import { AdminTableSkeleton } from "@/features/admin/components/admin-skeletons";
import { AdminPagination } from "@/features/admin/components/admin-pagination";
import { AdminThumb } from "@/features/admin/components/admin-thumb";
import {
  AdminBadge,
  StatusBadge,
  StockBadge,
} from "@/features/admin/components/admin-badge";
import { ConfirmDialog } from "@/features/admin/components/confirm-dialog";
import { useDebouncedValue } from "@/features/admin/hooks/use-debounced-value";
import { getErrorMessage } from "@/features/admin/utils";
import { formatPrice } from "@/lib/format";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

type StockFilter = StockStatus | "ALL";
type StatusFilter = ProductStatus | "ALL";
type SortValue = (typeof PRODUCT_SORT_OPTIONS)[number]["value"];

interface ProductDeleteContext {
  previous?: [readonly unknown[], Paginated<AdminProductListItem> | undefined][];
}

export function ProductsScreen() {
  const searchParams = useSearchParams();
  const initialStock = searchParams.get("stock");
  const initialStatus = searchParams.get("status");
  const queryClient = useQueryClient();

  const [search, setSearch] = useState("");
  const [stock, setStock] = useState<StockFilter>(
    initialStock === "IN_STOCK" || initialStock === "OUT_OF_STOCK" ? initialStock : "ALL",
  );
  const [status, setStatus] = useState<StatusFilter>(
    initialStatus === "DRAFT" || initialStatus === "PUBLISHED"
      ? initialStatus
      : "ALL",
  );
  const [collection, setCollection] = useState("ALL");
  const [sort, setSort] = useState<SortValue>("newest");
  const [page, setPage] = useState(1);
  const [pendingDelete, setPendingDelete] = useState<AdminProductListItem | null>(null);
  const debouncedSearch = useDebouncedValue(search, 300);

  const params = useMemo(
    () => ({
      search: debouncedSearch.trim() || undefined,
      stockStatus: stock === "ALL" ? undefined : stock,
      status: status === "ALL" ? undefined : status,
      collection: collection === "ALL" ? undefined : collection,
      sort,
      page,
      limit: ADMIN_PAGE_SIZE,
    }),
    [debouncedSearch, stock, status, collection, sort, page],
  );

  const query = useQuery({
    queryKey: ["admin", "products", params],
    queryFn: () => listProducts(params),
    placeholderData: keepPreviousData,
  });

  const collectionsQuery = useQuery({
    queryKey: ["admin", "collections"],
    queryFn: listCollections,
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => deleteProduct(id),
    onMutate: async (id: string): Promise<ProductDeleteContext> => {
      await queryClient.cancelQueries({ queryKey: ["admin", "products"] });
      const previous = queryClient.getQueriesData<Paginated<AdminProductListItem>>({
        queryKey: ["admin", "products"],
      });
      queryClient.setQueriesData<Paginated<AdminProductListItem>>(
        { queryKey: ["admin", "products"] },
        (old) =>
          old
            ? {
                data: old.data.filter((product) => product._id !== id),
                meta: {
                  ...old.meta,
                  total: Math.max(0, old.meta.total - 1),
                },
              }
            : old,
      );
      return { previous };
    },
    onError: (error, _id, context) => {
      context?.previous?.forEach(([key, data]) => {
        queryClient.setQueryData(key, data);
      });
      toast.error(getErrorMessage(error));
    },
    onSuccess: () => {
      toast.success("Product deleted");
      void queryClient.invalidateQueries({ queryKey: ["admin", "dashboard"] });
    },
    onSettled: () => {
      void queryClient.invalidateQueries({ queryKey: ["admin", "products"] });
    },
  });

  const hasFilters =
    Boolean(debouncedSearch.trim()) ||
    stock !== "ALL" ||
    status !== "ALL" ||
    collection !== "ALL";

  function updateSearch(value: string) {
    setSearch(value);
    setPage(1);
  }

  function updateStock(value: StockFilter) {
    setStock(value);
    setPage(1);
  }

  function updateStatus(value: StatusFilter) {
    setStatus(value);
    setPage(1);
  }

  function updateCollection(value: string) {
    setCollection(value);
    setPage(1);
  }

  function updateSort(value: SortValue) {
    setSort(value);
    setPage(1);
  }

  const products = query.data?.data ?? [];
  const meta = query.data?.meta;

  useEffect(() => {
    if (!meta) return;
    if (meta.totalPage >= 1 && meta.page > meta.totalPage) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setPage(Math.max(1, meta.totalPage));
    }
  }, [meta]);

  const paginationMeta =
    meta && meta.totalPage >= 1 && meta.page > meta.totalPage
      ? { ...meta, page: Math.max(1, meta.totalPage) }
      : meta;

  return (
    <div className="space-y-6">
      <AdminPageHeader
        title="Products"
        description="Create, edit and retire pieces. Changes are reflected on the storefront immediately."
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

      <AdminPanel>
        <div className="flex flex-col gap-3 border-b border-line p-4 sm:p-5 lg:flex-row lg:items-center">
          <div className="relative flex-1">
            <Search
              className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-body"
              aria-hidden="true"
            />
            <label htmlFor="product-search" className="sr-only">
              Search products
            </label>
            <input
              id="product-search"
              type="search"
              value={search}
              onChange={(event) => updateSearch(event.target.value)}
              placeholder="Search by name, tag or description"
              className="h-11 w-full rounded-lg border border-line bg-white pr-3 pl-9 text-sm text-ink placeholder:text-body focus-visible:border-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ink/20"
            />
          </div>

          <div className="flex flex-col gap-2 sm:flex-row">
            <Select
              value={stock}
              onValueChange={(value) => updateStock(value as StockFilter)}
            >
              <SelectTrigger className="h-11 w-full min-w-40 rounded-lg" aria-label="Filter by stock">
                <SelectValue placeholder="Stock" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="ALL">All stock</SelectItem>
                {STOCK_OPTIONS.map((option) => (
                  <SelectItem key={option.value} value={option.value}>
                    {option.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            <Select
              value={status}
              onValueChange={(value) => updateStatus(value as StatusFilter)}
            >
              <SelectTrigger className="h-11 w-full min-w-36 rounded-lg" aria-label="Filter by status">
                <SelectValue placeholder="Status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="ALL">All statuses</SelectItem>
                {PRODUCT_STATUS_OPTIONS.map((option) => (
                  <SelectItem key={option.value} value={option.value}>
                    {option.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            <Select
              value={collection}
              onValueChange={updateCollection}
            >
              <SelectTrigger className="h-11 w-full min-w-44 rounded-lg" aria-label="Filter by collection">
                <SelectValue placeholder="Collection" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="ALL">All collections</SelectItem>
                {(collectionsQuery.data ?? []).map((option) => (
                  <SelectItem key={option._id} value={option.slug}>
                    {option.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            <Select
              value={sort}
              onValueChange={(value) => updateSort(value as SortValue)}
            >
              <SelectTrigger className="h-11 w-full min-w-44 rounded-lg" aria-label="Sort products">
                <SelectValue placeholder="Sort" />
              </SelectTrigger>
              <SelectContent>
                {PRODUCT_SORT_OPTIONS.map((option) => (
                  <SelectItem key={option.value} value={option.value}>
                    {option.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>

        {query.isPending ? (
          <AdminTableSkeleton rows={6} />
        ) : query.isError ? (
          <div className="flex flex-col items-start gap-4 p-4 sm:p-6">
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
        ) : products.length === 0 ? (
          <div className="p-4 sm:p-6">
            <AdminEmptyState
              title={hasFilters ? "No matching products" : "No products yet"}
              description={
                hasFilters
                  ? "Try a different search or clear the stock filter."
                  : "Create the first piece to start the catalogue."
              }
              actionLabel={hasFilters ? "Clear filters" : "New product"}
              onAction={
                hasFilters
                  ? () => {
                      setSearch("");
                      setStock("ALL");
                      setStatus("ALL");
                      setCollection("ALL");
                      setPage(1);
                    }
                  : undefined
              }
              actionHref={hasFilters ? undefined : "/admin/products/new"}
            />
          </div>
        ) : (
          <>
            <div className="hidden lg:block">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-line text-left text-xs font-medium uppercase tracking-wider text-body">
                    <th scope="col" className="px-6 py-3">Product</th>
                    <th scope="col" className="px-4 py-3">Price</th>
                    <th scope="col" className="px-4 py-3">Collections</th>
                    <th scope="col" className="px-4 py-3">Stock</th>
                    <th scope="col" className="px-4 py-3">Status</th>
                    <th scope="col" className="px-4 py-3">Featured</th>
                    <th scope="col" className="px-6 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {products.map((product) => (
                    <tr key={product._id} className="transition-colors hover:bg-cream/40">
                      <td className="px-6 py-3">
                        <div className="flex items-center gap-3">
                          <AdminThumb src={product.images[0]} alt={product.name} size={56} />
                          <div className="min-w-0">
                            <Link
                              href={`/admin/products/${product.slug}/edit`}
                              className="block truncate font-medium text-ink underline-offset-4 hover:underline"
                            >
                              {product.name}
                            </Link>
                            <p className="truncate text-xs text-body">/{product.slug}</p>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap">{formatPrice(product.price)}</td>
                      <td className="max-w-48 px-4 py-3">
                        <p className="truncate text-body">
                          {product.collections.map((collection) => collection.name).join(", ") || "—"}
                        </p>
                      </td>
                      <td className="px-4 py-3">
                        <StockBadge status={product.stockStatus} />
                      </td>
                      <td className="px-4 py-3">
                        <StatusBadge status={product.status} />
                      </td>
                      <td className="px-4 py-3">
                        {product.isFeatured ? <AdminBadge tone="ink">Featured</AdminBadge> : <span className="text-body">—</span>}
                      </td>
                      <td className="px-6 py-3">
                        <div className="flex items-center justify-end gap-1">
                          <Link
                            href={`/admin/products/${product.slug}/edit`}
                            aria-label={`Edit ${product.name}`}
                            className="inline-flex size-11 items-center justify-center rounded-lg text-body transition-colors hover:bg-cream-deep hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ink"
                          >
                            <Pencil className="size-4" aria-hidden="true" />
                          </Link>
                          <button
                            type="button"
                            onClick={() => setPendingDelete(product)}
                            aria-label={`Delete ${product.name}`}
                            className="inline-flex size-11 items-center justify-center rounded-lg text-body transition-colors hover:bg-cream-deep hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ink"
                          >
                            <Trash2 className="size-4" aria-hidden="true" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <ul className="divide-y divide-line lg:hidden">
              {products.map((product) => (
                <li key={product._id} className="p-4">
                  <div className="flex gap-3">
                    <AdminThumb src={product.images[0]} alt={product.name} size={72} />
                    <div className="min-w-0 flex-1">
                      <Link
                        href={`/admin/products/${product.slug}/edit`}
                        className="block truncate text-sm font-medium text-ink underline-offset-4 hover:underline"
                      >
                        {product.name}
                      </Link>
                      <p className="mt-0.5 truncate text-xs text-body">/{product.slug}</p>
                      <p className="mt-2 text-sm font-medium text-ink">{formatPrice(product.price)}</p>
                      <div className="mt-2 flex flex-wrap items-center gap-2">
                        <StockBadge status={product.stockStatus} />
                        <StatusBadge status={product.status} />
                        {product.isFeatured ? <AdminBadge tone="ink">Featured</AdminBadge> : null}
                      </div>
                    </div>
                  </div>
                  <div className="mt-3 flex items-center justify-end gap-2">
                    <Link
                      href={`/admin/products/${product.slug}/edit`}
                      className="inline-flex h-11 items-center gap-2 rounded-lg border border-line px-4 text-sm font-medium text-ink transition-colors hover:bg-cream-deep"
                    >
                      <Pencil className="size-4" aria-hidden="true" />
                      Edit
                    </Link>
                    <button
                      type="button"
                      onClick={() => setPendingDelete(product)}
                      className="inline-flex h-11 items-center gap-2 rounded-lg border border-line px-4 text-sm font-medium text-ink transition-colors hover:bg-cream-deep"
                    >
                      <Trash2 className="size-4" aria-hidden="true" />
                      Delete
                    </button>
                  </div>
                </li>
              ))}
            </ul>

            {paginationMeta ? (
              <AdminPagination
                meta={paginationMeta}
                onPageChange={setPage}
                busy={query.isFetching}
              />
            ) : null}
          </>
        )}
      </AdminPanel>

      <ConfirmDialog
        open={Boolean(pendingDelete)}
        onOpenChange={(open) => {
          if (!open) setPendingDelete(null);
        }}
        title="Delete product?"
        description={
          pendingDelete
            ? `${pendingDelete.name} and its images and reviews will be permanently removed.`
            : ""
        }
        confirmLabel="Delete product"
        onConfirm={() => {
          if (!pendingDelete) return;
          const id = pendingDelete._id;
          setPendingDelete(null);
          deleteMutation.mutate(id);
        }}
      />
    </div>
  );
}

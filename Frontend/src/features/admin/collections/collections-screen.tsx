"use client";

import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Pencil, Plus, RotateCw, Trash2 } from "lucide-react";
import toast from "react-hot-toast";
import type { Collection } from "@/types/api";
import { deleteCollection, listCollections } from "@/features/admin/api/collections";
import { AdminPageHeader, AdminPanel } from "@/features/admin/components/admin-page-header";
import { AdminEmptyState } from "@/features/admin/components/admin-empty-state";
import { AdminTableSkeleton } from "@/features/admin/components/admin-skeletons";
import { AdminBadge } from "@/features/admin/components/admin-badge";
import { AdminThumb } from "@/features/admin/components/admin-thumb";
import { ConfirmDialog } from "@/features/admin/components/confirm-dialog";
import { getErrorMessage } from "@/features/admin/utils";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { CollectionForm } from "./collection-form";

interface CollectionDeleteContext {
  previous?: Collection[];
}

export function CollectionsScreen() {
  const queryClient = useQueryClient();
  const [sheetOpen, setSheetOpen] = useState(false);
  const [editing, setEditing] = useState<Collection | null>(null);
  const [pendingDelete, setPendingDelete] = useState<Collection | null>(null);

  const query = useQuery({
    queryKey: ["admin", "collections"],
    queryFn: listCollections,
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => deleteCollection(id),
    onMutate: async (id: string): Promise<CollectionDeleteContext> => {
      await queryClient.cancelQueries({ queryKey: ["admin", "collections"] });
      const previous = queryClient.getQueryData<Collection[]>(["admin", "collections"]);
      queryClient.setQueryData<Collection[]>(["admin", "collections"], (old) =>
        old ? old.filter((collection) => collection._id !== id) : old,
      );
      return { previous };
    },
    onError: (error, _id, context) => {
      queryClient.setQueryData(["admin", "collections"], context?.previous);
      toast.error(getErrorMessage(error));
    },
    onSuccess: () => {
      toast.success("Collection deleted");
      void queryClient.invalidateQueries({ queryKey: ["admin", "homepage"] });
    },
    onSettled: () => {
      void queryClient.invalidateQueries({ queryKey: ["admin", "collections"] });
    },
  });

  function openCreate() {
    setEditing(null);
    setSheetOpen(true);
  }

  function openEdit(collection: Collection) {
    setEditing(collection);
    setSheetOpen(true);
  }

  const collections = query.data ?? [];

  return (
    <div className="space-y-6">
      <AdminPageHeader
        title="Collections"
        description="Edits, capsules and the groupings used by the homepage and product filters."
        actions={
          <button
            type="button"
            onClick={openCreate}
            className="inline-flex h-11 items-center gap-2 rounded-lg bg-ink px-4 text-sm font-medium text-cream transition-colors hover:bg-ink/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ink focus-visible:ring-offset-2"
          >
            <Plus className="size-4" aria-hidden="true" />
            New collection
          </button>
        }
      />

      <AdminPanel>
        {query.isPending ? (
          <AdminTableSkeleton rows={4} />
        ) : query.isError ? (
          <div className="flex flex-col items-start gap-4 p-4 sm:p-6">
            <p className="text-sm text-ink">{getErrorMessage(query.error)}</p>
            <button
              type="button"
              onClick={() => void query.refetch()}
              className="inline-flex h-11 items-center gap-2 rounded-lg border border-line px-4 text-sm font-medium text-ink transition-colors hover:bg-cream-deep"
            >
              <RotateCw className="size-4" aria-hidden="true" />
              Try again
            </button>
          </div>
        ) : collections.length === 0 ? (
          <div className="p-4 sm:p-6">
            <AdminEmptyState
              title="No collections yet"
              description="Create a collection to group products and power the homepage sections."
              actionLabel="New collection"
              onAction={openCreate}
            />
          </div>
        ) : (
          <>
            <div className="hidden lg:block">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-line text-left text-xs font-medium uppercase tracking-wider text-body">
                    <th scope="col" className="px-6 py-3">Collection</th>
                    <th scope="col" className="px-4 py-3">Order</th>
                    <th scope="col" className="px-4 py-3">Visibility</th>
                    <th scope="col" className="px-6 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {collections.map((collection) => (
                    <tr key={collection._id} className="transition-colors hover:bg-cream/40">
                      <td className="px-6 py-3">
                        <div className="flex items-center gap-3">
                          <AdminThumb src={collection.image} alt={collection.name} size={56} />
                          <div className="min-w-0">
                            <p className="truncate font-medium text-ink">{collection.name}</p>
                            <p className="truncate text-xs text-body">/{collection.slug}</p>
                            {collection.description ? (
                              <p className="mt-1 max-w-md truncate text-xs text-body">
                                {collection.description}
                              </p>
                            ) : null}
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3">{collection.displayOrder}</td>
                      <td className="px-4 py-3">
                        <AdminBadge tone={collection.isActive ? "outline" : "muted"}>
                          {collection.isActive ? "Active" : "Hidden"}
                        </AdminBadge>
                      </td>
                      <td className="px-6 py-3">
                        <div className="flex items-center justify-end gap-1">
                          <button
                            type="button"
                            onClick={() => openEdit(collection)}
                            aria-label={`Edit ${collection.name}`}
                            className="inline-flex size-11 items-center justify-center rounded-lg text-body transition-colors hover:bg-cream-deep hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ink"
                          >
                            <Pencil className="size-4" aria-hidden="true" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setPendingDelete(collection)}
                            aria-label={`Delete ${collection.name}`}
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
              {collections.map((collection) => (
                <li key={collection._id} className="p-4">
                  <div className="flex gap-3">
                    <AdminThumb src={collection.image} alt={collection.name} size={72} />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-medium text-ink">{collection.name}</p>
                      <p className="truncate text-xs text-body">/{collection.slug}</p>
                      <div className="mt-2 flex flex-wrap items-center gap-2">
                        <AdminBadge tone={collection.isActive ? "outline" : "muted"}>
                          {collection.isActive ? "Active" : "Hidden"}
                        </AdminBadge>
                        <span className="text-xs text-body">Order {collection.displayOrder}</span>
                      </div>
                    </div>
                  </div>
                  <div className="mt-3 flex items-center justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => openEdit(collection)}
                      className="inline-flex h-11 items-center gap-2 rounded-lg border border-line px-4 text-sm font-medium text-ink transition-colors hover:bg-cream-deep"
                    >
                      <Pencil className="size-4" aria-hidden="true" />
                      Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => setPendingDelete(collection)}
                      className="inline-flex h-11 items-center gap-2 rounded-lg border border-line px-4 text-sm font-medium text-ink transition-colors hover:bg-cream-deep"
                    >
                      <Trash2 className="size-4" aria-hidden="true" />
                      Delete
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          </>
        )}
      </AdminPanel>

      <Sheet open={sheetOpen} onOpenChange={setSheetOpen}>
        <SheetContent side="right" className="w-full bg-white p-0 sm:max-w-md">
          <SheetHeader className="border-b border-line px-4 py-4 sm:px-6">
            <SheetTitle>{editing ? "Edit collection" : "New collection"}</SheetTitle>
            <SheetDescription>
              {editing
                ? "Update the name, order or cover image. Products keep their references."
                : "Group products into an edit. The slug is generated from the name."}
            </SheetDescription>
          </SheetHeader>
          <CollectionForm
            key={editing?._id ?? "new"}
            collection={editing}
            onDone={() => setSheetOpen(false)}
          />
        </SheetContent>
      </Sheet>

      <ConfirmDialog
        open={Boolean(pendingDelete)}
        onOpenChange={(open) => {
          if (!open) setPendingDelete(null);
        }}
        title="Delete collection?"
        description={
          pendingDelete
            ? `${pendingDelete.name} can only be deleted when no products reference it.`
            : ""
        }
        confirmLabel="Delete collection"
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

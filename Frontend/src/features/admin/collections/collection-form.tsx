"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import toast from "react-hot-toast";
import { Loader2, Upload } from "lucide-react";
import type { Collection } from "@/types/api";
import { createCollection, updateCollection } from "@/features/admin/api/collections";
import { AdminField, AdminFormError } from "@/features/admin/components/admin-page-header";
import { getErrorMessage } from "@/features/admin/utils";
import { SheetFooter } from "@/components/ui/sheet";

const collectionSchema = z.object({
  name: z.string().trim().min(2, "Name must be at least 2 characters.").max(80, "Name is too long."),
  description: z.string().max(400, "Description is too long."),
  displayOrder: z
    .number({ error: "Enter a display order." })
    .int("Display order must be a whole number.")
    .min(0, "Display order cannot be negative."),
  isActive: z.boolean(),
});

type CollectionFormValues = z.infer<typeof collectionSchema>;

export function CollectionForm({
  collection,
  onDone,
}: {
  collection?: Collection | null;
  onDone: () => void;
}) {
  const queryClient = useQueryClient();
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(collection?.image ?? null);
  const [formError, setFormError] = useState<string | null>(null);
  const objectUrl = useRef<string | null>(null);

  useEffect(() => {
    return () => {
      if (objectUrl.current) URL.revokeObjectURL(objectUrl.current);
    };
  }, []);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<CollectionFormValues>({
    resolver: zodResolver(collectionSchema),
    defaultValues: {
      name: collection?.name ?? "",
      description: collection?.description ?? "",
      displayOrder: collection?.displayOrder ?? 1,
      isActive: collection?.isActive ?? true,
    },
  });

  const mutation = useMutation({
    mutationFn: async (values: CollectionFormValues) => {
      const payload = { input: { ...values, description: values.description.trim() }, file };
      if (collection) return updateCollection(collection._id, payload);
      return createCollection(payload);
    },
    onSuccess: () => {
      toast.success(collection ? "Collection updated" : "Collection created");
      void queryClient.invalidateQueries({ queryKey: ["admin", "collections"] });
      onDone();
    },
    onError: (error) => {
      const message = getErrorMessage(error, "Could not save the collection.");
      setFormError(message);
      toast.error(message);
    },
  });

  async function onSubmit(values: CollectionFormValues) {
    setFormError(null);
    await mutation.mutateAsync(values);
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="flex h-full flex-col" noValidate>
      <div className="flex-1 space-y-4 overflow-y-auto px-4 py-4 sm:px-6">
        <AdminFormError message={formError} />

        <AdminField label="Name" htmlFor="collection-name" error={errors.name?.message} required>
          <input
            id="collection-name"
            className="h-11 w-full rounded-lg border border-line bg-white px-3 text-sm text-ink placeholder:text-body focus-visible:border-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ink/20"
            placeholder="New Arrivals"
            aria-invalid={Boolean(errors.name)}
            {...register("name")}
          />
        </AdminField>

        {collection ? (
          <p className="text-xs text-body">
            Slug: <span className="font-medium text-ink">/{collection.slug}</span>
          </p>
        ) : null}

        <AdminField label="Description" htmlFor="collection-description" error={errors.description?.message}>
          <textarea
            id="collection-description"
            rows={3}
            className="w-full rounded-lg border border-line bg-white px-3 py-2 text-sm leading-6 text-ink placeholder:text-body focus-visible:border-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ink/20"
            placeholder="The latest cuts, quietly released."
            {...register("description")}
          />
        </AdminField>

        <AdminField
          label="Display order"
          htmlFor="collection-order"
          error={errors.displayOrder?.message}
          hint="Lower numbers appear first."
          required
        >
          <input
            id="collection-order"
            type="number"
            min={0}
            step={1}
            inputMode="numeric"
            className="h-11 w-full rounded-lg border border-line bg-white px-3 text-sm text-ink focus-visible:border-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ink/20"
            {...register("displayOrder", { valueAsNumber: true })}
          />
        </AdminField>

        <label className="flex min-h-11 cursor-pointer items-center gap-3 rounded-lg border border-line px-3">
          <input type="checkbox" className="size-5 accent-ink" {...register("isActive")} />
          <span className="text-sm font-medium text-ink">Active on storefront</span>
        </label>

        <div className="space-y-2">
          <p className="text-sm font-medium text-ink">Cover image</p>
          {preview ? (
            <div className="relative aspect-video overflow-hidden rounded-lg border border-line bg-cream-deep">
              <Image src={preview} alt="Collection cover preview" fill unoptimized sizes="(min-width: 640px) 24rem, 100vw" className="object-cover" />
            </div>
          ) : null}
          <label className="flex min-h-20 cursor-pointer flex-col items-center justify-center gap-1 rounded-lg border border-dashed border-line bg-cream/40 px-4 py-4 text-center transition-colors hover:border-ink/30 hover:bg-cream-deep">
            <Upload className="size-5 text-body" aria-hidden="true" />
            <span className="text-sm font-medium text-ink">
              {preview ? "Replace image" : "Upload image"}
            </span>
            <span className="text-xs text-body">JPG, PNG or WebP · up to 4MB</span>
            <input
              type="file"
              accept="image/*"
              className="sr-only"
              onChange={(event) => {
                const next = event.target.files?.[0] ?? null;
                event.target.value = "";
                if (!next) return;
                if (!next.type.startsWith("image/") || next.size > 4 * 1024 * 1024) {
                  toast.error("Use an image under 4MB.");
                  return;
                }
                if (objectUrl.current) URL.revokeObjectURL(objectUrl.current);
                const nextPreview = URL.createObjectURL(next);
                objectUrl.current = nextPreview;
                setFile(next);
                setPreview(nextPreview);
              }}
            />
          </label>
        </div>
      </div>

      <SheetFooter className="border-t border-line bg-white">
        <button
          type="submit"
          disabled={isSubmitting}
          className="inline-flex h-11 items-center justify-center gap-2 rounded-lg bg-ink px-5 text-sm font-medium text-cream transition-colors hover:bg-ink/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ink focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-60"
        >
          {isSubmitting ? (
            <>
              <Loader2 className="size-4 animate-spin" aria-hidden="true" />
              Saving…
            </>
          ) : collection ? (
            "Save collection"
          ) : (
            "Create collection"
          )}
        </button>
      </SheetFooter>
    </form>
  );
}

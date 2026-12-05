"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Controller, useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import toast from "react-hot-toast";
import {
  ArrowLeft,
  ChevronLeft,
  ChevronRight,
  Loader2,
  Save,
  Trash2,
  Upload,
} from "lucide-react";
import type { AdminProduct, ProductWritePayload } from "@/features/admin/types";
import type { Size } from "@/types/api";
import { createProduct, updateProduct } from "@/features/admin/api/products";
import { listCollections } from "@/features/admin/api/collections";
import { PRODUCT_STATUS_OPTIONS, STOCK_OPTIONS } from "@/features/admin/constants";
import { AdminField, AdminFormError, AdminPageHeader, AdminPanel } from "@/features/admin/components/admin-page-header";
import {
  applyFieldErrors,
  getErrorMessage,
  getFieldErrors,
  splitTags,
} from "@/features/admin/utils";
import { formatPrice } from "@/lib/format";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

const MAX_FILE_SIZE = 4 * 1024 * 1024;

const SIZE_OPTIONS: readonly Size[] = ["S", "M", "L"];

const MAX_TAG_COUNT = 20;
const MAX_TAG_LENGTH = 40;
const MAX_COLLECTIONS = 20;

function createProductSchema(allowEmptySizes: boolean) {
  return z.object({
    name: z
      .string()
      .trim()
      .min(2, "Name must be at least 2 characters.")
      .max(120, "Name must be 120 characters or fewer."),
    price: z
      .number({ error: "Enter a price." })
      .int("Price must be a whole number.")
      .positive("Price must be greater than zero."),
    description: z
      .string()
      .trim()
      .min(10, "Write at least a short description.")
      .max(2000, "Description is too long."),
    stockStatus: z.enum(["IN_STOCK", "OUT_OF_STOCK"]),
    status: z.enum(["DRAFT", "PUBLISHED"]),
    tagsText: z.string().superRefine((value, ctx) => {
      const tags = splitTags(value);
      if (tags.length > MAX_TAG_COUNT) {
        ctx.addIssue({
          code: "custom",
          message: `Use ${MAX_TAG_COUNT} tags or fewer.`,
        });
      }
      if (tags.some((tag) => tag.length > MAX_TAG_LENGTH)) {
        ctx.addIssue({
          code: "custom",
          message: `Keep each tag to ${MAX_TAG_LENGTH} characters or fewer.`,
        });
      }
    }),
    fabric: z.string().max(160, "Fabric note is too long."),
    careInstructions: z.string().max(500, "Care note is too long."),
    deliveryInfo: z.string().max(500, "Delivery note is too long."),
    returnPolicy: z.string().max(500, "Return policy is too long."),
    isFeatured: z.boolean(),
    displayOrder: z
      .number({ error: "Enter a display order." })
      .int("Display order must be a whole number.")
      .min(0, "Display order cannot be negative."),
    sizes: z
      .array(z.enum(["S", "M", "L"]))
      .min(allowEmptySizes ? 0 : 1, "Select at least one size.")
      .max(3, "Select up to 3 sizes.")
      .refine((values) => new Set(values).size === values.length, {
        message: "Each size can only be selected once.",
      }),
  });
}

type ProductFormValues = z.infer<ReturnType<typeof createProductSchema>>;

const SERVER_FIELD_PATHS = [
  "name",
  "price",
  "description",
  "stockStatus",
  "status",
  "tagsText",
  "fabric",
  "careInstructions",
  "deliveryInfo",
  "returnPolicy",
  "isFeatured",
  "displayOrder",
  "sizes",
] as const satisfies readonly (keyof ProductFormValues)[];

/**
 * Backend validation paths are top-level payload keys, while the form stores
 * tags as one comma-separated `tagsText` field. Map between the two shapes
 * before handing the response to `applyFieldErrors`.
 */
const BACKEND_TO_FORM_FIELD: Partial<
  Record<string, (typeof SERVER_FIELD_PATHS)[number]>
> = {
  name: "name",
  price: "price",
  description: "description",
  stockStatus: "stockStatus",
  status: "status",
  tags: "tagsText",
  fabric: "fabric",
  careInstructions: "careInstructions",
  deliveryInfo: "deliveryInfo",
  returnPolicy: "returnPolicy",
  isFeatured: "isFeatured",
  displayOrder: "displayOrder",
  sizes: "sizes",
};

function mapServerFieldErrors(error: unknown): unknown {
  const sources = getFieldErrors(error);
  if (sources.length === 0) return error;

  const mapped = sources.flatMap((source) => {
    const [root] = source.path.split(".");
    if (!root) return [];
    const field = BACKEND_TO_FORM_FIELD[root];
    return field ? [{ path: field, message: source.message }] : [];
  });

  return { response: { data: { errorSource: mapped } } };
}

function toggleSize(current: Size[], size: Size): Size[] {
  return current.includes(size)
    ? current.filter((value) => value !== size)
    : [...current, size];
}

type ImageItem =
  | { id: string; kind: "existing"; url: string }
  | { id: string; kind: "new"; file: File; preview: string };

function defaultsFor(product?: AdminProduct): ProductFormValues {
  return {
    name: product?.name ?? "",
    price: product?.price ?? 0,
    description: product?.description ?? "",
    stockStatus: product?.stockStatus ?? "IN_STOCK",
    status: product?.status ?? "PUBLISHED",
    tagsText: product?.tags?.join(", ") ?? "",
    fabric: product?.fabric ?? "",
    careInstructions: product?.careInstructions ?? "",
    deliveryInfo:
      product?.deliveryInfo ?? "Delivery across Bangladesh within 3–5 working days.",
    returnPolicy:
      product?.returnPolicy ??
      "Exchange within 3 days of purchase with the original bill. The piece must be unused.",
    isFeatured: product?.isFeatured ?? false,
    displayOrder: product?.displayOrder ?? 1,
    sizes: product ? [...(product.sizes ?? [])] : [...SIZE_OPTIONS],
  };
}

function initialImages(product?: AdminProduct): ImageItem[] {
  return (product?.images ?? []).map((url) => ({
    id: url,
    kind: "existing",
    url,
  }));
}

export function ProductForm({
  mode,
  product,
}: {
  mode: "create" | "edit";
  product?: AdminProduct;
}) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const objectUrls = useRef<string[]>([]);
  const [images, setImages] = useState<ImageItem[]>(() => initialImages(product));
  const [deletedImages, setDeletedImages] = useState<string[]>([]);
  const [selectedCollections, setSelectedCollections] = useState<string[]>(
    () => product?.collections.map((collection) => collection._id) ?? [],
  );
  const [imageError, setImageError] = useState<string | null>(null);
  const [collectionError, setCollectionError] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);

  const collectionsQuery = useQuery({
    queryKey: ["admin", "collections"],
    queryFn: listCollections,
  });

  // Legacy products saved before sizing existed can stay size-free.
  const allowEmptySizes =
    mode === "edit" && Boolean(product) && (product?.sizes?.length ?? 0) === 0;
  const productSchema = useMemo(
    () => createProductSchema(allowEmptySizes),
    [allowEmptySizes],
  );

  const {
    control,
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
    setError,
  } = useForm<ProductFormValues>({
    resolver: zodResolver(productSchema),
    defaultValues: defaultsFor(product),
  });

  const priceValue = useWatch({ control, name: "price" });
  const priceHint =
    typeof priceValue === "number" &&
    Number.isFinite(priceValue) &&
    Number.isInteger(priceValue) &&
    priceValue > 0
      ? `Shown as ${formatPrice(priceValue)} in the storefront.`
      : undefined;

  useEffect(() => {
    return () => {
      objectUrls.current.forEach((url) => URL.revokeObjectURL(url));
      objectUrls.current = [];
    };
  }, []);

  function addFiles(fileList: FileList | null) {
    if (!fileList || fileList.length === 0) return;
    const accepted: ImageItem[] = [];
    let rejected = false;

    Array.from(fileList).forEach((file) => {
      if (!file.type.startsWith("image/") || file.size > MAX_FILE_SIZE) {
        rejected = true;
        return;
      }
      const preview = URL.createObjectURL(file);
      objectUrls.current.push(preview);
      accepted.push({
        id: `new-${file.name}-${file.size}-${Date.now()}-${accepted.length}`,
        kind: "new",
        file,
        preview,
      });
    });

    if (rejected) {
      toast.error("Use image files under 4MB.");
    }

    if (accepted.length > 0) {
      setImageError(null);
      setImages((current) => [...current, ...accepted]);
    }
  }

  function removeImage(index: number) {
    setImages((current) => {
      const item = current[index];
      if (item?.kind === "existing") {
        setDeletedImages((deleted) => [...deleted, item.url]);
      }
      if (item?.kind === "new") {
        URL.revokeObjectURL(item.preview);
        objectUrls.current = objectUrls.current.filter((url) => url !== item.preview);
      }
      return current.filter((_, itemIndex) => itemIndex !== index);
    });
  }

  function moveImage(index: number, direction: -1 | 1) {
    setImages((current) => {
      const target = index + direction;
      if (target < 0 || target >= current.length) return current;
      const next = [...current];
      const [item] = next.splice(index, 1);
      next.splice(target, 0, item);
      return next;
    });
  }

  function toggleCollection(id: string) {
    setCollectionError(null);
    if (
      !selectedCollections.includes(id) &&
      selectedCollections.length >= MAX_COLLECTIONS
    ) {
      setCollectionError(`Select up to ${MAX_COLLECTIONS} collections.`);
      return;
    }
    setSelectedCollections((current) =>
      current.includes(id) ? current.filter((value) => value !== id) : [...current, id],
    );
  }

  async function saveProduct(payload: ProductWritePayload) {
    // Vercel caps a function request body at 4.5 MB, so only the first image
    // travels with the main request. The rest are appended one at a time.
    const [firstFile, ...remainingFiles] = payload.files;
    const initialPayload: ProductWritePayload = {
      ...payload,
      files: firstFile ? [firstFile] : [],
    };

    let saved =
      mode === "edit" && product
        ? await updateProduct(product._id, initialPayload)
        : await createProduct(initialPayload);

    for (const file of remainingFiles) {
      saved = await updateProduct(saved._id, {
        input: payload.input,
        files: [file],
        deleteImagesUrl: [],
        imagesOrder: [],
      });
    }

    return saved;
  }

  const mutation = useMutation({
    mutationFn: saveProduct,
    onSuccess: (saved) => {
      toast.success(mode === "edit" ? "Product updated" : "Product created");
      void queryClient.invalidateQueries({ queryKey: ["admin", "products"] });
      void queryClient.invalidateQueries({ queryKey: ["admin", "product", saved.slug] });
      void queryClient.invalidateQueries({ queryKey: ["admin", "dashboard"] });
      router.push("/admin/products");
    },
  });

  async function onSubmit(values: ProductFormValues) {
    setFormError(null);

    if (images.length === 0) {
      setImageError("Add at least one product image.");
      return;
    }
    if (selectedCollections.length === 0) {
      setCollectionError("Select at least one collection.");
      return;
    }
    if (selectedCollections.length > MAX_COLLECTIONS) {
      setCollectionError(`Select up to ${MAX_COLLECTIONS} collections.`);
      return;
    }

    const files = images
      .filter((item): item is Extract<ImageItem, { kind: "new" }> => item.kind === "new")
      .map((item) => item.file);
    const imagesOrder = images
      .filter((item): item is Extract<ImageItem, { kind: "existing" }> => item.kind === "existing")
      .map((item) => item.url);

    const payload: ProductWritePayload = {
      input: {
        name: values.name.trim(),
        description: values.description.trim(),
        price: values.price,
        collections: selectedCollections,
        stockStatus: values.stockStatus,
        status: values.status,
        tags: splitTags(values.tagsText),
        fabric: values.fabric.trim(),
        careInstructions: values.careInstructions.trim(),
        deliveryInfo: values.deliveryInfo.trim(),
        returnPolicy: values.returnPolicy.trim(),
        isFeatured: values.isFeatured,
        displayOrder: values.displayOrder,
        sizes: SIZE_OPTIONS.filter((size) => values.sizes.includes(size)),
      },
      files,
      deleteImagesUrl: deletedImages,
      imagesOrder,
    };

    await mutation.mutateAsync(payload).catch((error: unknown) => {
      const applied = applyFieldErrors(
        mapServerFieldErrors(error),
        setError,
        SERVER_FIELD_PATHS,
      );
      if (applied) {
        toast.error("Check the highlighted fields.");
        return;
      }

      const message = getErrorMessage(error, "Could not save the product.");
      setFormError(message);
      toast.error(message);
    });
  }

  return (
    <div className="space-y-6">
      <AdminPageHeader
        title={mode === "edit" ? `Edit ${product?.name ?? "product"}` : "New product"}
        description="Product details, imagery and collection placement."
        actions={
          <Link
            href="/admin/products"
            className="inline-flex h-11 items-center gap-2 rounded-lg border border-line px-4 text-sm font-medium text-ink transition-colors hover:bg-cream-deep focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ink"
          >
            <ArrowLeft className="size-4" aria-hidden="true" />
            Back to products
          </Link>
        }
      />

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-6" noValidate>
        <AdminFormError message={formError} />

        <div className="grid gap-6 xl:grid-cols-3">
          <div className="space-y-6 xl:col-span-2">
            <AdminPanel padded>
              <h2 className="text-base font-semibold text-ink">Basics</h2>
              <div className="mt-4 grid gap-4 sm:grid-cols-2">
                <AdminField
                  label="Name"
                  htmlFor="name"
                  error={errors.name?.message}
                  required
                  className="sm:col-span-2"
                >
                  <input
                    id="name"
                    className="h-11 w-full rounded-lg border border-line bg-white px-3 text-sm text-ink placeholder:text-body focus-visible:border-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ink/20"
                    placeholder="Aariz"
                    aria-invalid={Boolean(errors.name)}
                    {...register("name")}
                  />
                </AdminField>

                <AdminField
                  label="Price (BDT)"
                  htmlFor="price"
                  error={errors.price?.message}
                  hint={priceHint}
                  required
                >
                  <input
                    id="price"
                    type="number"
                    min={0}
                    step={1}
                    inputMode="numeric"
                    className="h-11 w-full rounded-lg border border-line bg-white px-3 text-sm text-ink focus-visible:border-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ink/20"
                    aria-invalid={Boolean(errors.price)}
                    {...register("price", { valueAsNumber: true })}
                  />
                </AdminField>

                <AdminField
                  label="Display order"
                  htmlFor="displayOrder"
                  error={errors.displayOrder?.message}
                  hint="Lower numbers appear first."
                  required
                >
                  <input
                    id="displayOrder"
                    type="number"
                    min={0}
                    step={1}
                    inputMode="numeric"
                    className="h-11 w-full rounded-lg border border-line bg-white px-3 text-sm text-ink focus-visible:border-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ink/20"
                    aria-invalid={Boolean(errors.displayOrder)}
                    {...register("displayOrder", { valueAsNumber: true })}
                  />
                </AdminField>

                <AdminField
                  label="Description"
                  htmlFor="description"
                  error={errors.description?.message}
                  required
                  className="sm:col-span-2"
                >
                  <textarea
                    id="description"
                    rows={4}
                    className="w-full rounded-lg border border-line bg-white px-3 py-2 text-sm leading-6 text-ink placeholder:text-body focus-visible:border-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ink/20"
                    placeholder="A quiet statement piece cut from hand-loomed cotton silk…"
                    aria-invalid={Boolean(errors.description)}
                    {...register("description")}
                  />
                </AdminField>
              </div>
            </AdminPanel>

            <AdminPanel padded>
              <h2 className="text-base font-semibold text-ink">Product details</h2>
              <div className="mt-4 grid gap-4 sm:grid-cols-2">
                <AdminField
                  label="Sizes"
                  htmlFor="sizes"
                  hint="Pick every size this piece is available in."
                  error={errors.sizes?.message}
                  required={!allowEmptySizes}
                  className="sm:col-span-2"
                >
                  <Controller
                    control={control}
                    name="sizes"
                    render={({ field }) => (
                      <div
                        id="sizes"
                        role="group"
                        aria-label="Available sizes"
                        className="flex flex-wrap gap-2"
                      >
                        {SIZE_OPTIONS.map((size) => (
                          <label
                            key={size}
                            className="flex min-h-11 cursor-pointer items-center gap-2 rounded-lg border border-line px-3 text-sm text-ink transition-colors has-[:checked]:border-ink has-[:checked]:bg-cream"
                          >
                            <input
                              type="checkbox"
                              className="size-5 accent-ink"
                              checked={field.value.includes(size)}
                              onChange={() =>
                                field.onChange(toggleSize(field.value, size))
                              }
                            />
                            <span>{size}</span>
                          </label>
                        ))}
                      </div>
                    )}
                  />
                </AdminField>

                <AdminField
                  label="Tags"
                  htmlFor="tagsText"
                  hint="Comma separated, for example: panjabi, festive."
                  error={errors.tagsText?.message}
                  className="sm:col-span-2"
                >
                  <input
                    id="tagsText"
                    className="h-11 w-full rounded-lg border border-line bg-white px-3 text-sm text-ink placeholder:text-body focus-visible:border-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ink/20"
                    placeholder="panjabi, festive"
                    {...register("tagsText")}
                  />
                </AdminField>

                <AdminField label="Fabric" htmlFor="fabric" error={errors.fabric?.message}>
                  <input
                    id="fabric"
                    className="h-11 w-full rounded-lg border border-line bg-white px-3 text-sm text-ink placeholder:text-body focus-visible:border-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ink/20"
                    placeholder="Hand-embroidered cotton silk"
                    {...register("fabric")}
                  />
                </AdminField>

                <AdminField
                  label="Care instructions"
                  htmlFor="careInstructions"
                  error={errors.careInstructions?.message}
                >
                  <input
                    id="careInstructions"
                    className="h-11 w-full rounded-lg border border-line bg-white px-3 text-sm text-ink placeholder:text-body focus-visible:border-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ink/20"
                    placeholder="Dry clean only."
                    {...register("careInstructions")}
                  />
                </AdminField>

                <AdminField
                  label="Delivery information"
                  htmlFor="deliveryInfo"
                  error={errors.deliveryInfo?.message}
                >
                  <textarea
                    id="deliveryInfo"
                    rows={3}
                    className="w-full rounded-lg border border-line bg-white px-3 py-2 text-sm leading-6 text-ink focus-visible:border-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ink/20"
                    {...register("deliveryInfo")}
                  />
                </AdminField>

                <AdminField
                  label="Return policy"
                  htmlFor="returnPolicy"
                  error={errors.returnPolicy?.message}
                >
                  <textarea
                    id="returnPolicy"
                    rows={3}
                    className="w-full rounded-lg border border-line bg-white px-3 py-2 text-sm leading-6 text-ink focus-visible:border-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ink/20"
                    {...register("returnPolicy")}
                  />
                </AdminField>
              </div>
            </AdminPanel>
          </div>

          <div className="space-y-6 xl:col-span-1">
            <AdminPanel padded>
              <h2 className="text-base font-semibold text-ink">Organisation</h2>
              <div className="mt-4 space-y-4">
                <AdminField label="Status" htmlFor="status">
                  <Controller
                    control={control}
                    name="status"
                    render={({ field }) => (
                      <Select value={field.value} onValueChange={field.onChange}>
                        <SelectTrigger id="status" className="h-11 w-full rounded-lg">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          {PRODUCT_STATUS_OPTIONS.map((option) => (
                            <SelectItem key={option.value} value={option.value}>
                              {option.label}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    )}
                  />
                </AdminField>

                <AdminField label="Stock" htmlFor="stockStatus">
                  <Controller
                    control={control}
                    name="stockStatus"
                    render={({ field }) => (
                      <Select value={field.value} onValueChange={field.onChange}>
                        <SelectTrigger id="stockStatus" className="h-11 w-full rounded-lg">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          {STOCK_OPTIONS.map((option) => (
                            <SelectItem key={option.value} value={option.value}>
                              {option.label}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    )}
                  />
                </AdminField>

                <label className="flex min-h-11 cursor-pointer items-center gap-3 rounded-lg border border-line px-3">
                  <input type="checkbox" className="size-5 accent-ink" {...register("isFeatured")} />
                  <span className="text-sm font-medium text-ink">Featured piece</span>
                </label>

                <div className="space-y-2">
                  <p className="text-sm font-medium text-ink">Collections</p>
                  {collectionsQuery.isPending ? (
                    <p className="text-sm text-body">Loading collections…</p>
                  ) : collectionsQuery.isError ? (
                    <div className="space-y-2">
                      <p className="text-sm text-ink">{getErrorMessage(collectionsQuery.error)}</p>
                      <button
                        type="button"
                        onClick={() => void collectionsQuery.refetch()}
                        className="text-sm font-medium text-ink underline underline-offset-4"
                      >
                        Try again
                      </button>
                    </div>
                  ) : collectionsQuery.data.length === 0 ? (
                    <p className="text-sm text-body">
                      No collections yet.{" "}
                      <Link href="/admin/collections" className="font-medium text-ink underline underline-offset-4">
                        Create one
                      </Link>
                      .
                    </p>
                  ) : (
                    <div className="space-y-1">
                      {collectionsQuery.data.map((collection) => (
                        <label
                          key={collection._id}
                          className="flex min-h-11 cursor-pointer items-center gap-3 rounded-lg px-1 text-sm text-ink"
                        >
                          <input
                            type="checkbox"
                            className="size-5 accent-ink"
                            checked={selectedCollections.includes(collection._id)}
                            onChange={() => toggleCollection(collection._id)}
                          />
                          <span>{collection.name}</span>
                        </label>
                      ))}
                    </div>
                  )}
                  {collectionError ? (
                    <p role="alert" className="text-xs font-medium text-ink">
                      {collectionError}
                    </p>
                  ) : null}
                </div>
              </div>
            </AdminPanel>

            <AdminPanel padded>
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h2 className="text-base font-semibold text-ink">Images</h2>
                  <p className="mt-1 text-xs leading-5 text-body">
                    First image is the card cover. Reorder with the arrows.
                  </p>
                </div>
                <span className="text-xs text-body">{images.length}</span>
              </div>

              <div className="mt-4">
                <label className="flex min-h-24 cursor-pointer flex-col items-center justify-center gap-2 rounded-lg border border-dashed border-line bg-cream/40 px-4 py-5 text-center transition-colors hover:border-ink/30 hover:bg-cream-deep">
                  <Upload className="size-5 text-body" aria-hidden="true" />
                  <span className="text-sm font-medium text-ink">Upload images</span>
                  <span className="text-xs text-body">JPG, PNG or WebP · up to 4MB</span>
                  <input
                    type="file"
                    accept="image/*"
                    multiple
                    className="sr-only"
                    onChange={(event) => {
                      addFiles(event.target.files);
                      event.target.value = "";
                    }}
                  />
                </label>
              </div>

              {imageError ? (
                <p role="alert" className="mt-2 text-xs font-medium text-ink">
                  {imageError}
                </p>
              ) : null}

              {images.length > 0 ? (
                <ul className="mt-4 grid grid-cols-2 gap-3">
                  {images.map((item, index) => (
                    <li key={item.id} className="group relative overflow-hidden rounded-lg border border-line bg-cream-deep">
                      <div className="relative aspect-square">
                        <Image
                          src={item.kind === "existing" ? item.url : item.preview}
                          alt={`Product image ${index + 1}`}
                          fill
                          unoptimized
                          sizes="(min-width: 1280px) 10rem, 9rem"
                          className="object-cover"
                        />
                        {index === 0 ? (
                          <span className="absolute top-1 left-1 rounded-full bg-ink px-2 py-0.5 text-xs font-medium uppercase tracking-wider text-cream">
                            Cover
                          </span>
                        ) : null}
                      </div>
                      <div className="flex items-center justify-between gap-1 border-t border-line bg-white p-1">
                        <button
                          type="button"
                          onClick={() => moveImage(index, -1)}
                          disabled={index === 0}
                          aria-label="Move image earlier"
                          className="inline-flex size-9 items-center justify-center rounded-md text-body transition-colors hover:bg-cream-deep hover:text-ink disabled:pointer-events-none disabled:opacity-30"
                        >
                          <ChevronLeft className="size-4" aria-hidden="true" />
                        </button>
                        <button
                          type="button"
                          onClick={() => removeImage(index)}
                          aria-label="Remove image"
                          className="inline-flex size-9 items-center justify-center rounded-md text-body transition-colors hover:bg-cream-deep hover:text-ink"
                        >
                          <Trash2 className="size-4" aria-hidden="true" />
                        </button>
                        <button
                          type="button"
                          onClick={() => moveImage(index, 1)}
                          disabled={index === images.length - 1}
                          aria-label="Move image later"
                          className="inline-flex size-9 items-center justify-center rounded-md text-body transition-colors hover:bg-cream-deep hover:text-ink disabled:pointer-events-none disabled:opacity-30"
                        >
                          <ChevronRight className="size-4" aria-hidden="true" />
                        </button>
                      </div>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="mt-4 text-xs text-body">No images selected yet.</p>
              )}
            </AdminPanel>
          </div>
        </div>

        <div className="sticky bottom-0 z-20 flex flex-col gap-2 rounded-xl border border-line bg-cream/95 p-3 backdrop-blur sm:flex-row sm:justify-end">
          <Link
            href="/admin/products"
            className="inline-flex h-11 items-center justify-center rounded-lg border border-line bg-white px-4 text-sm font-medium text-ink transition-colors hover:bg-cream-deep focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ink"
          >
            Cancel
          </Link>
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
            ) : (
              <>
                <Save className="size-4" aria-hidden="true" />
                {mode === "edit" ? "Save changes" : "Create product"}
              </>
            )}
          </button>
        </div>
      </form>
    </div>
  );
}

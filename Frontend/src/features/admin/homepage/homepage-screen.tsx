"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { Controller, useFieldArray, useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import toast from "react-hot-toast";
import { ExternalLink, Loader2, Plus, RotateCw, Trash2, Upload } from "lucide-react";
import type { Collection } from "@/types/api";
import type { AdminHomepage, HomepageWritePayload } from "@/features/admin/types";
import { getHomepage, updateHomepage } from "@/features/admin/api/homepage";
import { listCollections } from "@/features/admin/api/collections";
import { AdminField, AdminFormError, AdminPageHeader, AdminPanel } from "@/features/admin/components/admin-page-header";
import { AdminPageSkeleton } from "@/features/admin/components/admin-skeletons";
import {
  applyFieldErrors,
  getErrorMessage,
  getFieldErrors,
} from "@/features/admin/utils";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

const sectionSchema = z.object({
  title: z.string().trim().min(1, "Add a section title.").max(120, "Title is too long."),
  collection: z
    .string()
    .regex(/^[0-9a-fA-F]{24}$/, "Choose a collection."),
  slug: z.string(),
  limit: z
    .number({ error: "Enter a limit." })
    .int("Limit must be a whole number.")
    .min(1, "Show at least one product.")
    .max(24, "Show at most 24 products."),
  displayOrder: z
    .number({ error: "Enter an order." })
    .int("Order must be a whole number.")
    .min(0, "Order cannot be negative."),
  isActive: z.boolean(),
  showShopAll: z.boolean(),
});

const homepageSchema = z.object({
  hero: z.object({
    eyebrow: z.string().trim().min(1, "Add an eyebrow.").max(80, "Eyebrow is too long."),
    title: z.string().trim().min(1, "Add a hero title.").max(120, "Title is too long."),
    subtitle: z.string().trim().min(1, "Add a subtitle.").max(200, "Subtitle is too long."),
    ctaLabel: z.string().trim().min(1, "Add a button label.").max(80, "Label is too long."),
    ctaHref: z
      .string()
      .trim()
      .min(1, "Add a link.")
      .max(300, "Link is too long.")
      .refine(
        (value) => value.startsWith("/") && !value.startsWith("//"),
        "Use a relative path that starts with a single /.",
      ),
  }),
  sections: z
    .array(sectionSchema)
    .min(1, "Keep at least one section.")
    .max(20, "Keep at most 20 sections."),
});

type HomepageFormValues = z.infer<typeof homepageSchema>;

/** Field paths the form renders, so backend-only paths can be handled elsewhere. */
function homepageFieldPaths(sectionCount: number): string[] {
  return [
    "hero.eyebrow",
    "hero.title",
    "hero.subtitle",
    "hero.ctaLabel",
    "hero.ctaHref",
    ...Array.from({ length: sectionCount }, (_, index) => [
      `sections.${index}.title`,
      `sections.${index}.collection`,
      `sections.${index}.limit`,
      `sections.${index}.displayOrder`,
    ]).flat(),
  ];
}

function toFormValues(homepage: AdminHomepage): HomepageFormValues {
  return {
    hero: {
      eyebrow: homepage.hero.eyebrow,
      title: homepage.hero.title,
      subtitle: homepage.hero.subtitle,
      ctaLabel: homepage.hero.ctaLabel,
      ctaHref: homepage.hero.ctaHref,
    },
    sections: homepage.sections.map((section) => ({
      title: section.title,
      collection: section.collection,
      slug: section.slug,
      limit: section.limit,
      displayOrder: section.displayOrder,
      isActive: section.isActive,
      showShopAll: section.showShopAll,
    })),
  };
}

export function HomepageScreen() {
  const homepageQuery = useQuery({
    queryKey: ["admin", "homepage"],
    queryFn: getHomepage,
  });
  const collectionsQuery = useQuery({
    queryKey: ["admin", "collections"],
    queryFn: listCollections,
  });

  const resolvedHomepage = useMemo(() => {
    if (!homepageQuery.data || !collectionsQuery.data) return null;
    const collections = collectionsQuery.data;
    return {
      hero: homepageQuery.data.hero,
      sections: homepageQuery.data.sections.map((section) => {
        const match =
          collections.find((collection) => collection._id === section.collection) ??
          collections.find((collection) => collection.slug === section.slug);
        return { ...section, collection: match?._id ?? section.collection };
      }),
    } satisfies AdminHomepage;
  }, [homepageQuery.data, collectionsQuery.data]);

  if (homepageQuery.isPending || collectionsQuery.isPending) {
    return <AdminPageSkeleton rows={5} />;
  }

  if (homepageQuery.isError || collectionsQuery.isError) {
    const error = homepageQuery.error ?? collectionsQuery.error;
    return (
      <div className="space-y-6">
        <AdminPageHeader title="Homepage" description="Hero and collection sections." />
        <AdminPanel padded>
          <div className="flex flex-col items-start gap-4">
            <p className="text-sm text-ink">{getErrorMessage(error)}</p>
            <button
              type="button"
              onClick={() => {
                void homepageQuery.refetch();
                void collectionsQuery.refetch();
              }}
              className="inline-flex h-11 items-center gap-2 rounded-lg border border-line px-4 text-sm font-medium text-ink transition-colors hover:bg-cream-deep"
            >
              <RotateCw className="size-4" aria-hidden="true" />
              Try again
            </button>
          </div>
        </AdminPanel>
      </div>
    );
  }

  if (!resolvedHomepage) return <AdminPageSkeleton rows={5} />;

  return (
    <HomepageForm
      homepage={resolvedHomepage}
      collections={collectionsQuery.data}
    />
  );
}

function HomepageForm({
  homepage,
  collections,
}: {
  homepage: AdminHomepage;
  collections: Collection[];
}) {
  const queryClient = useQueryClient();
  const [heroFile, setHeroFile] = useState<File | null>(null);
  const [heroImage, setHeroImage] = useState(homepage.hero.image);
  const [heroPreview, setHeroPreview] = useState(homepage.hero.image);
  const [imageError, setImageError] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const heroObjectUrl = useRef<string | null>(null);

  useEffect(() => {
    return () => {
      if (heroObjectUrl.current) URL.revokeObjectURL(heroObjectUrl.current);
    };
  }, []);

  const {
    control,
    register,
    handleSubmit,
    setValue,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<HomepageFormValues>({
    resolver: zodResolver(homepageSchema),
    defaultValues: toFormValues(homepage),
  });

  const { fields, append, remove } = useFieldArray({
    control,
    name: "sections",
  });

  const mutation = useMutation({
    mutationFn: (payload: HomepageWritePayload) => updateHomepage(payload),
    onSuccess: (data) => {
      toast.success("Homepage updated");
      if (heroObjectUrl.current) {
        URL.revokeObjectURL(heroObjectUrl.current);
        heroObjectUrl.current = null;
      }
      setHeroImage(data.hero.image);
      setHeroPreview(data.hero.image);
      setHeroFile(null);
      queryClient.setQueryData(["admin", "homepage"], data);
      void queryClient.invalidateQueries({ queryKey: ["admin", "homepage"] });
    },
    onError: (error, variables) => {
      const imageIssue = getFieldErrors(error).find(
        (source) => source.path === "hero.image",
      );
      if (imageIssue) setImageError(imageIssue.message);

      const applied = applyFieldErrors(
        error,
        setError,
        homepageFieldPaths(variables.sections.length),
      );

      if (applied || imageIssue) {
        const message = "Check the highlighted fields.";
        setFormError(message);
        toast.error(message);
        return;
      }

      const message = getErrorMessage(error, "Could not save the homepage.");
      setFormError(message);
      toast.error(message);
    },
  });

  async function onSubmit(values: HomepageFormValues) {
    setFormError(null);
    if (!heroPreview) {
      setImageError("Add a hero image.");
      return;
    }
    setImageError(null);

    const sections = values.sections.map((section) => {
      const collection = collections.find((item) => item._id === section.collection);
      return {
        ...section,
        slug: collection?.slug ?? section.slug,
      };
    });

    const payload: HomepageWritePayload = {
      hero: { ...values.hero, image: heroImage },
      sections,
      file: heroFile,
    };

    await mutation.mutateAsync(payload);
  }

  const watchedSections = useWatch({ control, name: "sections" });

  return (
    <div className="space-y-6">
      <AdminPageHeader
        title="Homepage"
        description="The hero image and the three editorial sections shown on the storefront home."
        actions={
          <Link
            href="/"
            target="_blank"
            rel="noreferrer"
            className="inline-flex h-11 items-center gap-2 rounded-lg border border-line px-4 text-sm font-medium text-ink transition-colors hover:bg-cream-deep"
          >
            <ExternalLink className="size-4" aria-hidden="true" />
            View homepage
          </Link>
        }
      />

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-6" noValidate>
        <AdminFormError message={formError} />

        <AdminPanel padded>
          <h2 className="text-base font-semibold text-ink">Hero</h2>
          <p className="mt-1 text-sm text-body">The first screen of the storefront.</p>

          <div className="mt-4 grid gap-6 lg:grid-cols-5">
            <div className="space-y-3 lg:col-span-2">
              <div className="relative aspect-[4/5] overflow-hidden rounded-lg border border-line bg-cream-deep sm:aspect-video lg:aspect-[4/5]">
                {heroPreview ? (
                  <Image
                    src={heroPreview}
                    alt="Hero preview"
                    fill
                    unoptimized
                    loading="eager"
                    sizes="(min-width: 1024px) 28rem, 100vw"
                    className="object-cover"
                  />
                ) : (
                  <div className="flex h-full items-center justify-center text-sm text-body">
                    No hero image
                  </div>
                )}
              </div>
              <label className="flex min-h-20 cursor-pointer flex-col items-center justify-center gap-1 rounded-lg border border-dashed border-line bg-cream/40 px-4 py-4 text-center transition-colors hover:border-ink/30 hover:bg-cream-deep">
                <Upload className="size-5 text-body" aria-hidden="true" />
                <span className="text-sm font-medium text-ink">
                  {heroPreview ? "Replace hero image" : "Upload hero image"}
                </span>
                <span className="text-xs text-body">Wide crop · up to 4MB</span>
                <input
                  type="file"
                  accept="image/*"
                  className="sr-only"
                  onChange={(event) => {
                    const file = event.target.files?.[0] ?? null;
                    event.target.value = "";
                    if (!file) return;
                    if (!file.type.startsWith("image/") || file.size > 4 * 1024 * 1024) {
                      toast.error("Use an image under 4MB.");
                      return;
                    }
                    if (heroObjectUrl.current) URL.revokeObjectURL(heroObjectUrl.current);
                    const nextPreview = URL.createObjectURL(file);
                    heroObjectUrl.current = nextPreview;
                    setHeroFile(file);
                    setHeroPreview(nextPreview);
                    setImageError(null);
                  }}
                />
              </label>
              {imageError ? (
                <p role="alert" className="text-xs font-medium text-ink">
                  {imageError}
                </p>
              ) : null}
            </div>

            <div className="grid gap-4 sm:grid-cols-2 lg:col-span-3">
              <AdminField label="Eyebrow" htmlFor="hero-eyebrow" error={errors.hero?.eyebrow?.message}>
                <input
                  id="hero-eyebrow"
                  className="h-11 w-full rounded-lg border border-line bg-white px-3 text-sm text-ink"
                  {...register("hero.eyebrow")}
                />
              </AdminField>
              <AdminField label="Title" htmlFor="hero-title" error={errors.hero?.title?.message} required>
                <input
                  id="hero-title"
                  className="h-11 w-full rounded-lg border border-line bg-white px-3 text-sm text-ink"
                  {...register("hero.title")}
                />
              </AdminField>
              <AdminField
                label="Subtitle"
                htmlFor="hero-subtitle"
                error={errors.hero?.subtitle?.message}
                className="sm:col-span-2"
              >
                <input
                  id="hero-subtitle"
                  className="h-11 w-full rounded-lg border border-line bg-white px-3 text-sm text-ink"
                  {...register("hero.subtitle")}
                />
              </AdminField>
              <AdminField label="CTA label" htmlFor="hero-cta" error={errors.hero?.ctaLabel?.message} required>
                <input
                  id="hero-cta"
                  className="h-11 w-full rounded-lg border border-line bg-white px-3 text-sm text-ink"
                  {...register("hero.ctaLabel")}
                />
              </AdminField>
              <AdminField
                label="CTA link"
                htmlFor="hero-href"
                error={errors.hero?.ctaHref?.message}
                hint="For example /products."
                required
              >
                <input
                  id="hero-href"
                  className="h-11 w-full rounded-lg border border-line bg-white px-3 text-sm text-ink"
                  {...register("hero.ctaHref")}
                />
              </AdminField>
            </div>
          </div>
        </AdminPanel>

        <AdminPanel className="p-4 sm:p-6">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="text-base font-semibold text-ink">Sections</h2>
              <p className="mt-1 text-sm text-body">
                Each section pulls products from one collection, in display order.
              </p>
            </div>
            <button
              type="button"
              onClick={() =>
                append({
                  title: "",
                  collection: collections[0]?._id ?? "",
                  slug: "",
                  limit: 6,
                  displayOrder: fields.length + 1,
                  isActive: true,
                  showShopAll: true,
                })
              }
              className="inline-flex h-11 items-center justify-center gap-2 rounded-lg border border-line px-4 text-sm font-medium text-ink transition-colors hover:bg-cream-deep"
            >
              <Plus className="size-4" aria-hidden="true" />
              Add section
            </button>
          </div>

          {collections.length === 0 ? (
            <div className="mt-4 rounded-lg border border-dashed border-line bg-cream/40 p-4 text-sm text-body">
              Create a{" "}
              <Link href="/admin/collections" className="font-medium text-ink underline underline-offset-4">
                collection
              </Link>{" "}
              before adding sections.
            </div>
          ) : null}

          <div className="mt-4 space-y-4">
            {fields.map((field, index) => {
              const sectionErrors = errors.sections?.[index];
              const currentCollectionId = watchedSections?.[index]?.collection ?? "";
              const currentCollection = collections.find(
                (collection) => collection._id === currentCollectionId,
              );
              return (
                <div
                  key={field.id}
                  className="rounded-lg border border-line bg-cream/30 p-4"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <h3 className="text-sm font-semibold text-ink">
                        {watchedSections?.[index]?.title || `Section ${index + 1}`}
                      </h3>
                      <p className="mt-0.5 truncate text-xs text-body">
                        {currentCollection ? `/${currentCollection.slug}` : "No collection selected"}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => remove(index)}
                      disabled={fields.length === 1}
                      aria-label="Remove section"
                      className="inline-flex size-11 items-center justify-center rounded-lg text-body transition-colors hover:bg-white hover:text-ink disabled:pointer-events-none disabled:opacity-30"
                    >
                      <Trash2 className="size-4" aria-hidden="true" />
                    </button>
                  </div>

                  <div className="mt-3 grid gap-3 sm:grid-cols-2">
                    <AdminField
                      label="Title"
                      htmlFor={`section-title-${index}`}
                      error={sectionErrors?.title?.message}
                      required
                    >
                      <input
                        id={`section-title-${index}`}
                        className="h-11 w-full rounded-lg border border-line bg-white px-3 text-sm text-ink"
                        {...register(`sections.${index}.title`)}
                      />
                    </AdminField>

                    <AdminField
                      label="Collection"
                      htmlFor={`section-collection-${index}`}
                      error={sectionErrors?.collection?.message}
                      required
                    >
                      <Controller
                        control={control}
                        name={`sections.${index}.collection`}
                        render={({ field: selectField }) => (
                          <Select
                            value={selectField.value}
                            onValueChange={(value) => {
                              selectField.onChange(value);
                              const collection = collections.find((item) => item._id === value);
                              setValue(`sections.${index}.slug`, collection?.slug ?? "");
                            }}
                          >
                            <SelectTrigger
                              id={`section-collection-${index}`}
                              className="h-11 w-full rounded-lg"
                            >
                              <SelectValue placeholder="Choose collection" />
                            </SelectTrigger>
                            <SelectContent>
                              {collections.map((collection) => (
                                <SelectItem key={collection._id} value={collection._id}>
                                  {collection.name}
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        )}
                      />
                    </AdminField>

                    <AdminField
                      label="Product limit"
                      htmlFor={`section-limit-${index}`}
                      error={sectionErrors?.limit?.message}
                      required
                    >
                      <input
                        id={`section-limit-${index}`}
                        type="number"
                        min={1}
                        max={24}
                        step={1}
                        inputMode="numeric"
                        className="h-11 w-full rounded-lg border border-line bg-white px-3 text-sm text-ink"
                        {...register(`sections.${index}.limit`, { valueAsNumber: true })}
                      />
                    </AdminField>

                    <AdminField
                      label="Display order"
                      htmlFor={`section-order-${index}`}
                      error={sectionErrors?.displayOrder?.message}
                      required
                    >
                      <input
                        id={`section-order-${index}`}
                        type="number"
                        min={1}
                        step={1}
                        inputMode="numeric"
                        className="h-11 w-full rounded-lg border border-line bg-white px-3 text-sm text-ink"
                        {...register(`sections.${index}.displayOrder`, { valueAsNumber: true })}
                      />
                    </AdminField>
                  </div>

                  <div className="mt-3 flex flex-col gap-2 sm:flex-row">
                    <label className="flex min-h-11 flex-1 cursor-pointer items-center gap-3 rounded-lg border border-line bg-white px-3">
                      <input
                        type="checkbox"
                        className="size-5 accent-ink"
                        {...register(`sections.${index}.isActive`)}
                      />
                      <span className="text-sm text-ink">Active</span>
                    </label>
                    <label className="flex min-h-11 flex-1 cursor-pointer items-center gap-3 rounded-lg border border-line bg-white px-3">
                      <input
                        type="checkbox"
                        className="size-5 accent-ink"
                        {...register(`sections.${index}.showShopAll`)}
                      />
                      <span className="text-sm text-ink">Show “Shop all”</span>
                    </label>
                  </div>
                </div>
              );
            })}
          </div>
        </AdminPanel>

        <div className="sticky bottom-0 z-20 flex flex-col gap-2 rounded-xl border border-line bg-cream/95 p-3 backdrop-blur sm:flex-row sm:justify-end">
          <Link
            href="/admin"
            className="inline-flex h-11 items-center justify-center rounded-lg border border-line bg-white px-4 text-sm font-medium text-ink transition-colors hover:bg-cream-deep"
          >
            Cancel
          </Link>
          <button
            type="submit"
            disabled={isSubmitting || collections.length === 0}
            className="inline-flex h-11 items-center justify-center gap-2 rounded-lg bg-ink px-5 text-sm font-medium text-cream transition-colors hover:bg-ink/90 disabled:pointer-events-none disabled:opacity-60"
          >
            {isSubmitting ? (
              <>
                <Loader2 className="size-4 animate-spin" aria-hidden="true" />
                Saving…
              </>
            ) : (
              "Save homepage"
            )}
          </button>
        </div>
      </form>
    </div>
  );
}

"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import toast from "react-hot-toast";
import { Loader2, RotateCw, Upload } from "lucide-react";
import type { SiteSettings } from "@/types/api";
import type { SettingsWritePayload } from "@/features/admin/types";
import { getSettings, updateSettings, updateSettingsAsset } from "@/features/admin/api/settings";
import { AdminField, AdminFormError, AdminPageHeader, AdminPanel } from "@/features/admin/components/admin-page-header";
import { AdminPageSkeleton } from "@/features/admin/components/admin-skeletons";
import { applyFieldErrors, getErrorMessage, getFieldErrors } from "@/features/admin/utils";

type AssetKey = "logoLight" | "logoDark" | "favicon";

const httpsUrl = (label: string) =>
  z
    .string()
    .trim()
    .min(1, `Add the ${label} link.`)
    .max(200, `${label} link is too long.`)
    .url(`${label} link must be a valid URL.`)
    .refine(
      (value) => value.startsWith("https://"),
      `${label} link must use https.`,
    );

const settingsSchema = z.object({
  email: z
    .string()
    .trim()
    .email("Enter a valid email address.")
    .max(200, "Email is too long."),
  phonesText: z.string().superRefine((value, ctx) => {
    const phones = parsePhones(value);
    if (phones.length === 0) {
      ctx.addIssue({ code: "custom", message: "Add at least one phone number." });
      return;
    }
    if (phones.length > 10) {
      ctx.addIssue({ code: "custom", message: "Add at most 10 phone numbers." });
    }
    if (phones.some((phone) => phone.length < 6)) {
      ctx.addIssue({
        code: "custom",
        message: "Each phone number needs at least 6 characters.",
      });
    }
    if (phones.some((phone) => phone.length > 30)) {
      ctx.addIssue({
        code: "custom",
        message: "Each phone number can be at most 30 characters.",
      });
    }
  }),
  whatsapp: z
    .string()
    .trim()
    .min(6, "Enter a WhatsApp number with at least 6 characters.")
    .max(30, "WhatsApp number is too long."),
  messenger: httpsUrl("Messenger"),
  instagram: httpsUrl("Instagram"),
  facebook: httpsUrl("Facebook"),
  address: z
    .string()
    .trim()
    .min(1, "Add the store address.")
    .max(300, "Address is too long."),
  footerBlurb: z
    .string()
    .trim()
    .min(1, "Add a footer blurb.")
    .max(1000, "Footer blurb is too long."),
  seoTitle: z
    .string()
    .trim()
    .min(1, "Add an SEO title.")
    .max(120, "SEO title is too long."),
  seoDescription: z
    .string()
    .trim()
    .min(1, "Add an SEO description.")
    .max(300, "SEO description is too long."),
  copyright: z
    .string()
    .trim()
    .min(1, "Add the copyright line.")
    .max(200, "Copyright line is too long."),
});

type SettingsFormValues = z.infer<typeof settingsSchema>;

/** Field paths the form renders; `phones[].*` and asset paths are mapped below. */
const settingsFieldPaths = [
  "email",
  "phonesText",
  "whatsapp",
  "messenger",
  "instagram",
  "facebook",
  "address",
  "footerBlurb",
  "seoTitle",
  "seoDescription",
  "copyright",
] as const;

const phoneFieldPath = /^phones(?:\.\d+)?$/;

function defaults(settings: SiteSettings): SettingsFormValues {
  return {
    email: settings.email,
    phonesText: settings.phones.join("\n"),
    whatsapp: settings.whatsapp,
    messenger: settings.messenger,
    instagram: settings.instagram,
    facebook: settings.facebook,
    address: settings.address,
    footerBlurb: settings.footerBlurb,
    seoTitle: settings.seoTitle,
    seoDescription: settings.seoDescription,
    copyright: settings.copyright,
  };
}

function parsePhones(value: string): string[] {
  return value
    .split(/[\n,]/)
    .map((phone) => phone.trim())
    .filter(Boolean);
}

export function SettingsScreen() {
  const query = useQuery({
    queryKey: ["admin", "settings"],
    queryFn: getSettings,
  });

  if (query.isPending) return <AdminPageSkeleton rows={5} />;

  if (query.isError) {
    return (
      <div className="space-y-6">
        <AdminPageHeader title="Settings" description="Brand, contact and SEO settings." />
        <AdminPanel padded>
          <div className="flex flex-col items-start gap-4">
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
        </AdminPanel>
      </div>
    );
  }

  return <SettingsForm settings={query.data} />;
}

const assetLabels: Record<AssetKey, { label: string; hint: string; tone: "light" | "dark" }> = {
  logoLight: { label: "Logo (light)", hint: "Used on dark backgrounds.", tone: "dark" },
  logoDark: { label: "Logo (dark)", hint: "Used on cream and white.", tone: "light" },
  favicon: { label: "Favicon", hint: "Square mark for browser tabs.", tone: "light" },
};

function SettingsForm({ settings }: { settings: SiteSettings }) {
  const queryClient = useQueryClient();
  const objectUrls = useRef<string[]>([]);
  const [files, setFiles] = useState<Record<AssetKey, File | null>>({
    logoLight: null,
    logoDark: null,
    favicon: null,
  });
  const [previews, setPreviews] = useState<Record<AssetKey, string>>({
    logoLight: settings.logoLight,
    logoDark: settings.logoDark,
    favicon: settings.favicon,
  });
  const [formError, setFormError] = useState<string | null>(null);
  const [assetErrors, setAssetErrors] = useState<Partial<Record<AssetKey, string>>>({});

  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<SettingsFormValues>({
    resolver: zodResolver(settingsSchema),
    defaultValues: defaults(settings),
  });

  useEffect(() => {
    return () => {
      objectUrls.current.forEach((url) => URL.revokeObjectURL(url));
      objectUrls.current = [];
    };
  }, []);

  async function saveSettings(payload: SettingsWritePayload) {
    const entries = (
      Object.entries(payload.files) as Array<[AssetKey, File | null]>
    ).filter((entry): entry is [AssetKey, File] => entry[1] instanceof File);

    const [first, ...rest] = entries;
    const empty = { logoLight: null, logoDark: null, favicon: null };

    let data = await updateSettings({
      settings: payload.settings,
      files: first ? { ...empty, [first[0]]: first[1] } : empty,
    });

    // One image per request keeps every multipart body under Vercel's 4.5 MB cap.
    for (const [key, file] of rest) {
      data = await updateSettingsAsset(key, file);
    }

    return data;
  }

  const mutation = useMutation({
    mutationFn: saveSettings,
    onSuccess: (data) => {
      toast.success("Settings saved");
      setPreviews({
        logoLight: data.logoLight,
        logoDark: data.logoDark,
        favicon: data.favicon,
      });
      setFiles({ logoLight: null, logoDark: null, favicon: null });
      setAssetErrors({});
      queryClient.setQueryData(["admin", "settings"], data);
    },
    onError: (error) => {
      const sources = getFieldErrors(error);

      const nextAssetErrors: Partial<Record<AssetKey, string>> = {};
      for (const source of sources) {
        if ((Object.keys(assetLabels) as AssetKey[]).includes(source.path as AssetKey)) {
          nextAssetErrors[source.path as AssetKey] = source.message;
        }
      }
      setAssetErrors(nextAssetErrors);

      const applied = applyFieldErrors(error, setError, settingsFieldPaths);
      const phoneIssue = sources.find((source) => phoneFieldPath.test(source.path));
      if (phoneIssue) {
        setError("phonesText", { type: "server", message: phoneIssue.message });
      }

      if (applied || phoneIssue || Object.keys(nextAssetErrors).length > 0) {
        const message = "Check the highlighted fields.";
        setFormError(message);
        toast.error(message);
        return;
      }

      const message = getErrorMessage(error, "Could not save the settings.");
      setFormError(message);
      toast.error(message);
    },
  });

  async function onSubmit(values: SettingsFormValues) {
    setFormError(null);
    const payload: SettingsWritePayload = {
      settings: {
        logoLight: settings.logoLight,
        logoDark: settings.logoDark,
        favicon: settings.favicon,
        email: values.email,
        phones: parsePhones(values.phonesText),
        whatsapp: values.whatsapp,
        messenger: values.messenger,
        instagram: values.instagram,
        facebook: values.facebook,
        address: values.address,
        footerBlurb: values.footerBlurb,
        seoTitle: values.seoTitle,
        seoDescription: values.seoDescription,
        copyright: values.copyright,
      },
      files,
    };

    await mutation.mutateAsync(payload);
  }

  function pickAsset(key: AssetKey, file: File | null) {
    if (!file) return;
    if (!file.type.startsWith("image/") || file.size > 4 * 1024 * 1024) {
      toast.error("Use an image under 4MB.");
      return;
    }
    const preview = URL.createObjectURL(file);
    objectUrls.current.push(preview);
    setFiles((current) => ({ ...current, [key]: file }));
    setPreviews((current) => ({ ...current, [key]: preview }));
    setAssetErrors((current) => {
      if (!current[key]) return current;
      const next = { ...current };
      delete next[key];
      return next;
    });
  }

  return (
    <div className="space-y-6">
      <AdminPageHeader
        title="Settings"
        description="Brand marks, contact channels, footer copy and default metadata."
      />

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-6" noValidate>
        <AdminFormError message={formError} />

        <AdminPanel padded>
          <h2 className="text-base font-semibold text-ink">Brand assets</h2>
          <p className="mt-1 text-sm text-body">Upload the monochrome wordmarks and favicon.</p>

          <div className="mt-4 grid gap-4 sm:grid-cols-3">
            {(Object.keys(assetLabels) as AssetKey[]).map((key) => {
              const meta = assetLabels[key];
              return (
                <div key={key} className="rounded-lg border border-line p-3">
                  <div
                    className={
                      meta.tone === "dark"
                        ? "relative flex aspect-video items-center justify-center overflow-hidden rounded-md bg-ink p-4"
                        : "relative flex aspect-video items-center justify-center overflow-hidden rounded-md border border-line bg-cream p-4"
                    }
                  >
                    {previews[key] ? (
                      <Image
                        src={previews[key]}
                        alt={`${meta.label} preview`}
                        width={220}
                        height={90}
                        unoptimized
                        loading="eager"
                        sizes="(min-width: 640px) 14rem, 90vw"
                        className="h-auto max-h-full w-auto max-w-full object-contain"
                      />
                    ) : (
                      <span className="text-xs text-body">No asset</span>
                    )}
                  </div>
                  <p className="mt-2 text-sm font-medium text-ink">{meta.label}</p>
                  <p className="text-xs text-body">{meta.hint}</p>
                  {assetErrors[key] ? (
                    <p role="alert" className="mt-1 text-xs font-medium text-ink">
                      {assetErrors[key]}
                    </p>
                  ) : null}
                  <label className="mt-2 flex h-11 cursor-pointer items-center justify-center gap-2 rounded-lg border border-line text-sm font-medium text-ink transition-colors hover:bg-cream-deep">
                    <Upload className="size-4" aria-hidden="true" />
                    {files[key] ? "Replace" : "Upload"}
                    <input
                      type="file"
                      accept="image/*"
                      className="sr-only"
                      onChange={(event) => {
                        const file = event.target.files?.[0] ?? null;
                        event.target.value = "";
                        pickAsset(key, file);
                      }}
                    />
                  </label>
                </div>
              );
            })}
          </div>
        </AdminPanel>

        <div className="grid gap-6 lg:grid-cols-2">
          <AdminPanel padded>
            <h2 className="text-base font-semibold text-ink">Store details</h2>
            <div className="mt-4 space-y-4">
              <AdminField label="Email" htmlFor="email" error={errors.email?.message} required>
                <input
                  id="email"
                  type="email"
                  className="h-11 w-full rounded-lg border border-line bg-white px-3 text-sm text-ink"
                  {...register("email")}
                />
              </AdminField>
              <AdminField
                label="Phone numbers"
                htmlFor="phonesText"
                error={errors.phonesText?.message}
                hint="One number per line."
                required
              >
                <textarea
                  id="phonesText"
                  rows={2}
                  className="w-full rounded-lg border border-line bg-white px-3 py-2 text-sm leading-6 text-ink"
                  {...register("phonesText")}
                />
              </AdminField>
              <AdminField label="Address" htmlFor="address" error={errors.address?.message}>
                <input
                  id="address"
                  className="h-11 w-full rounded-lg border border-line bg-white px-3 text-sm text-ink"
                  {...register("address")}
                />
              </AdminField>
            </div>
          </AdminPanel>

          <AdminPanel padded>
            <h2 className="text-base font-semibold text-ink">Contact channels</h2>
            <div className="mt-4 space-y-4">
              <AdminField
                label="WhatsApp number"
                htmlFor="whatsapp"
                error={errors.whatsapp?.message}
                hint="Digits only, with country code."
              >
                <input
                  id="whatsapp"
                  className="h-11 w-full rounded-lg border border-line bg-white px-3 text-sm text-ink"
                  {...register("whatsapp")}
                />
              </AdminField>
              <AdminField label="Messenger URL" htmlFor="messenger" error={errors.messenger?.message}>
                <input
                  id="messenger"
                  className="h-11 w-full rounded-lg border border-line bg-white px-3 text-sm text-ink"
                  {...register("messenger")}
                />
              </AdminField>
              <AdminField label="Instagram URL" htmlFor="instagram" error={errors.instagram?.message}>
                <input
                  id="instagram"
                  className="h-11 w-full rounded-lg border border-line bg-white px-3 text-sm text-ink"
                  {...register("instagram")}
                />
              </AdminField>
              <AdminField label="Facebook URL" htmlFor="facebook" error={errors.facebook?.message}>
                <input
                  id="facebook"
                  className="h-11 w-full rounded-lg border border-line bg-white px-3 text-sm text-ink"
                  {...register("facebook")}
                />
              </AdminField>
            </div>
          </AdminPanel>
        </div>

        <AdminPanel padded>
          <h2 className="text-base font-semibold text-ink">Footer and SEO</h2>
          <div className="mt-4 grid gap-4 lg:grid-cols-2">
            <AdminField
              label="Footer blurb"
              htmlFor="footerBlurb"
              error={errors.footerBlurb?.message}
              className="lg:col-span-2"
            >
              <textarea
                id="footerBlurb"
                rows={3}
                className="w-full rounded-lg border border-line bg-white px-3 py-2 text-sm leading-6 text-ink"
                {...register("footerBlurb")}
              />
            </AdminField>
            <AdminField label="SEO title" htmlFor="seoTitle" error={errors.seoTitle?.message}>
              <input
                id="seoTitle"
                className="h-11 w-full rounded-lg border border-line bg-white px-3 text-sm text-ink"
                {...register("seoTitle")}
              />
            </AdminField>
            <AdminField label="Copyright" htmlFor="copyright" error={errors.copyright?.message}>
              <input
                id="copyright"
                className="h-11 w-full rounded-lg border border-line bg-white px-3 text-sm text-ink"
                {...register("copyright")}
              />
            </AdminField>
            <AdminField
              label="SEO description"
              htmlFor="seoDescription"
              error={errors.seoDescription?.message}
              className="lg:col-span-2"
            >
              <textarea
                id="seoDescription"
                rows={3}
                className="w-full rounded-lg border border-line bg-white px-3 py-2 text-sm leading-6 text-ink"
                {...register("seoDescription")}
              />
            </AdminField>
          </div>
        </AdminPanel>

        <div className="sticky bottom-0 z-20 flex flex-col gap-2 rounded-xl border border-line bg-cream/95 p-3 backdrop-blur sm:flex-row sm:justify-end">
          <button
            type="submit"
            disabled={isSubmitting}
            className="inline-flex h-11 items-center justify-center gap-2 rounded-lg bg-ink px-5 text-sm font-medium text-cream transition-colors hover:bg-ink/90 disabled:pointer-events-none disabled:opacity-60"
          >
            {isSubmitting ? (
              <>
                <Loader2 className="size-4 animate-spin" aria-hidden="true" />
                Saving…
              </>
            ) : (
              "Save settings"
            )}
          </button>
        </div>
      </form>
    </div>
  );
}

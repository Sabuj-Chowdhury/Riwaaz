import type { Metadata } from "next";
import { cacheLife, cacheTag } from "next/cache";
import { brandCopy, siteConfig } from "@/config/site";
import { getSettings } from "@/features/catalog/repository";
import type { SiteSettings } from "@/types/api";

const fallbackSettings: SiteSettings = {
  logoLight: "/images/brand/riwaaz-lockup-white.png",
  logoDark: "/images/brand/riwaaz-lockup-black.png",
  favicon: "/images/brand/favicon.png",
  email: siteConfig.email,
  phones: [...siteConfig.phones],
  whatsapp: siteConfig.whatsapp,
  messenger: siteConfig.messenger,
  instagram: siteConfig.instagram,
  facebook: siteConfig.facebook,
  address: siteConfig.address,
  footerBlurb: brandCopy.footerBlurb,
  seoTitle: siteConfig.name,
  seoDescription: siteConfig.description,
  copyright: brandCopy.copyright,
};

/**
 * The shell (contact details, social links, footer copy, brand marks and SEO)
 * should reflect the admin settings document. The static config is only a
 * last-resort fallback so the storefront still renders if the API is briefly
 * unavailable.
 *
 * Cached with the Next.js Cache Components `use cache` directive so the header
 * and footer settings are baked into the static shell instead of blocking the
 * first paint. The layout and `generateMetadata` share the same cache entry.
 *
 * `minutes` keeps the shell current within about a minute on the server while
 * letting the entry survive prerendering; admin settings edits can therefore
 * take up to the cache lifetime to appear. The `storefront-settings` tag is in
 * place for a future on-demand `revalidateTag` call from the admin app.
 */
export async function getStorefrontSettings(): Promise<SiteSettings> {
  "use cache";
  cacheLife("minutes");
  cacheTag("storefront-settings");

  try {
    return await getSettings();
  } catch {
    return fallbackSettings;
  }
}

/** Ignore blank settings and non-http(s)/non-local image values. */
function safeImageUrl(value: string | undefined | null): string | undefined {
  const url = value?.trim();

  if (!url) return undefined;
  if (url.startsWith("/") || /^https?:\/\//i.test(url)) return url;

  return undefined;
}

/**
 * Storefront-wide metadata from the settings document. `title.absolute` keeps
 * the admin-provided title exact for this segment, while `template` restores
 * the brand suffix for child pages (products, cart, product detail).
 */
export function buildStorefrontMetadata(settings: SiteSettings): Metadata {
  const title = settings.seoTitle?.trim() || siteConfig.name;
  const description = settings.seoDescription?.trim() || siteConfig.description;
  const icon = safeImageUrl(settings.favicon);

  return {
    title: { absolute: title, template: `%s — ${siteConfig.name}` },
    description,
    openGraph: {
      type: "website",
      locale: siteConfig.locale,
      siteName: siteConfig.name,
      url: siteConfig.url,
      title,
      description,
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
    },
    ...(icon ? { icons: { icon, apple: icon } } : {}),
  };
}

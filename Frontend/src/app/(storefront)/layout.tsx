import { Suspense } from "react";
import type { Metadata } from "next";
import { SiteFooter } from "@/components/layout/site-footer";
import { SiteHeader } from "@/components/layout/site-header";
import { SiteHeaderSkeleton } from "@/components/layout/site-header-skeleton";
import { ScrollToTop } from "@/components/layout/scroll-to-top";
import { SearchOverlayGate } from "@/features/search/search-overlay-gate";
import {
  buildStorefrontMetadata,
  getStorefrontSettings,
} from "@/lib/storefront-settings";

export const instant = false;

export async function generateMetadata(): Promise<Metadata> {
  const settings = await getStorefrontSettings();
  return buildStorefrontMetadata(settings);
}

export default async function StorefrontLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const settings = await getStorefrontSettings();

  return (
    <div className="relative flex min-h-dvh flex-col">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-4 focus:left-4 focus:z-60 focus:bg-white focus:px-4 focus:py-3 focus:text-sm focus:text-ink focus:shadow-md focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2"
      >
        Skip to content
      </a>
      <Suspense fallback={<SiteHeaderSkeleton />}>
        <SiteHeader settings={settings} />
      </Suspense>
      <main
        id="main-content"
        tabIndex={-1}
        className="flex-1 focus-visible:outline-none"
      >
        {children}
      </main>
      <SiteFooter settings={settings} />
      <ScrollToTop />
      <Suspense fallback={null}>
        <SearchOverlayGate />
      </Suspense>
    </div>
  );
}

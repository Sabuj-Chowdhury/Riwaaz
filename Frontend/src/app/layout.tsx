import type { Metadata, Viewport } from "next";
import "./globals.css";
import { homeLoader, homeLoaderMode } from "@/config/brand";
import { siteConfig } from "@/config/site";
import { instrumentSerif, switzer } from "@/lib/fonts";
import { AppProviders } from "@/providers/app-providers";

/**
 * Runs before the body paints so a first Home visit never flashes the
 * route-level skeleton underneath the branded preloader. The preloader adds
 * `riwaaz-loaded` when it finishes; the timeout is only a no-JS/JS-error
 * fallback. Reduced-motion visitors skip the overlay entirely.
 */
const homeBootScript = `(function(){try{
var root=document.documentElement;
if(location.pathname!=="/"){return;}
var mode=${JSON.stringify(homeLoaderMode)};
var reduced=window.matchMedia&&window.matchMedia("(prefers-reduced-motion: reduce)").matches;
if(mode==="never"||reduced){root.classList.add("riwaaz-loaded");return;}
var seen=false;
try{seen=sessionStorage.getItem(${JSON.stringify(homeLoader.sessionKey)})==="1";}catch(e){}
if(mode==="first-visit"&&seen){root.classList.add("riwaaz-loaded");return;}
root.classList.add("riwaaz-booting");
window.setTimeout(function(){root.classList.remove("riwaaz-booting");root.classList.add("riwaaz-loaded");},${homeLoader.maxDurationMs});
}catch(e){}})();`;

export const metadata: Metadata = {
  metadataBase: new URL(siteConfig.url),
  title: {
    default: siteConfig.name,
    template: `%s — ${siteConfig.name}`,
  },
  description: siteConfig.description,
  applicationName: siteConfig.name,
  openGraph: {
    type: "website",
    locale: siteConfig.locale,
    siteName: siteConfig.name,
    title: siteConfig.name,
    description: siteConfig.description,
    url: siteConfig.url,
  },
  twitter: {
    card: "summary_large_image",
    title: siteConfig.name,
    description: siteConfig.description,
  },
  icons: {
    icon: "/images/brand/favicon.png",
    apple: "/images/brand/favicon.png",
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#FBF7F0",
  colorScheme: "light",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html
      lang="en"
      className={`${instrumentSerif.variable} ${switzer.variable}`}
      suppressHydrationWarning
    >
      <body
        suppressHydrationWarning
        className="min-h-dvh bg-background font-sans text-foreground"
      >
        <script
          suppressHydrationWarning
          dangerouslySetInnerHTML={{ __html: homeBootScript }}
        />
        <AppProviders>{children}</AppProviders>
      </body>
    </html>
  );
}

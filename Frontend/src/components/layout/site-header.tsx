"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Menu, Search, X } from "lucide-react";
import { useEffect, useState } from "react";
import { RiwaazLogo } from "@/components/brand/riwaaz-logo";
import { CartLink } from "@/components/cart/cart-link";
import { mainNavigation } from "@/config/navigation";
import type { SiteSettings } from "@/types/api";
import { cn } from "@/lib/utils";
import {
  Sheet,
  SheetClose,
  SheetContent,
  SheetDescription,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";

const iconButton =
  "flex size-11 items-center justify-center transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2";

// Reference shadow once the bar turns solid.
const SOLID_HEADER = "bg-white shadow-[0_1px_3px_rgba(33,37,41,0.1)]";

function isActivePath(pathname: string, href: string) {
  return href === "/" ? pathname === "/" : pathname.startsWith(href);
}

// The bar stays pinned for the whole page: only the surface swaps from
// transparent (over the Home hero) to solid white after a small scroll.
const SCROLL_THRESHOLD = 32;

export function SiteHeader({ settings }: { settings: SiteSettings }) {
  const pathname = usePathname();
  const router = useRouter();
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);
  const isHome = pathname === "/";
  const solid = !isHome || scrolled;
  // logoLight is the white mark for the dark Home hero; logoDark is the black
  // mark for solid/cream backgrounds. RiwaazLogo falls back to the local
  // wordmark when either setting is empty.
  const logoSrc = solid ? settings.logoDark : settings.logoLight;

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > SCROLL_THRESHOLD);

    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, [pathname]);

  // Opens the shared search overlay in place: `?search=1` on the current path,
  // preserving the existing query so catalog filters are not lost.
  function openSearch() {
    setOpen(false);
    const params = new URLSearchParams(window.location.search);
    params.set("search", "1");
    router.push(`${pathname}?${params.toString()}`, { scroll: false });
  }

  return (
    <header
      className={cn(
        "sticky top-0 z-50 h-16 transition-[background-color,box-shadow] duration-300 ease-out lg:h-21",
        solid ? SOLID_HEADER : "bg-transparent",
      )}
    >
      <div className="mx-auto grid h-full max-w-[90rem] grid-cols-[1fr_auto_1fr] items-center px-4 sm:px-6 lg:px-12">
        <div className="flex items-center gap-7">
          <Sheet open={open} onOpenChange={setOpen}>
            <SheetTrigger asChild>
              <button
                type="button"
                aria-label="Open menu"
                className={cn(
                  iconButton,
                  "-ml-2.5 lg:hidden",
                  solid ? "text-ink" : "text-white",
                )}
              >
                <Menu className="size-5" />
              </button>
            </SheetTrigger>
            <SheetContent
              side="left"
              showCloseButton={false}
              className="w-80! max-w-full gap-0 overflow-y-auto border-r-0 bg-white p-0"
            >
              <SheetTitle className="sr-only">Menu</SheetTitle>
              <SheetDescription className="sr-only">
                Site navigation and search
              </SheetDescription>
              <div className="flex items-center justify-between px-4 py-3">
                <SheetClose asChild>
                  <button
                    type="button"
                    aria-label="Close menu"
                    className={cn(iconButton, "text-ink")}
                  >
                    <X className="size-6" strokeWidth={1.5} />
                  </button>
                </SheetClose>
                <button
                  type="button"
                  onClick={openSearch}
                  aria-label="Search products"
                  className={cn(iconButton, "text-ink")}
                >
                  <Search className="size-5" strokeWidth={1.6} />
                </button>
              </div>
              <div className="flex justify-center px-5 pb-6 pt-1">
                <SheetClose asChild>
                  <Link
                    href="/"
                    aria-label="Riwaaz home"
                    className="flex items-center justify-center rounded-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
                  >
                    <RiwaazLogo variant="lockup" width={120} />
                  </Link>
                </SheetClose>
              </div>
              <nav className="px-5" aria-label="Mobile navigation">
                {mainNavigation.map((item) => {
                  const active = isActivePath(pathname, item.href);

                  return (
                    <SheetClose asChild key={item.href}>
                      <Link
                        href={item.href}
                        aria-current={active ? "page" : undefined}
                        className="flex min-h-14 items-center border-b border-line text-2xl transition-opacity hover:opacity-60 focus-visible:outline-none focus-visible:underline focus-visible:underline-offset-4"
                      >
                        {item.label}
                      </Link>
                    </SheetClose>
                  );
                })}
              </nav>
            </SheetContent>
          </Sheet>

          <nav className="hidden items-center gap-7 lg:flex" aria-label="Main navigation">
            {mainNavigation.map((item) => {
              const active = isActivePath(pathname, item.href);

              return (
                <Link
                  key={item.href}
                  href={item.href}
                  aria-current={active ? "page" : undefined}
                  className={cn(
                    "text-base font-medium transition-opacity hover:opacity-60 focus-visible:outline-none focus-visible:underline focus-visible:underline-offset-4",
                    solid ? "text-ink" : "text-white",
                  )}
                >
                  {item.label}
                </Link>
              );
            })}
          </nav>
        </div>

        <Link
          href="/"
          aria-label="Riwaaz home"
          className="flex min-h-11 items-center justify-self-center rounded-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
        >
          <RiwaazLogo
            variant="lockup"
            tone={solid ? "dark" : "light"}
            src={logoSrc}
            width={100}
            widthClassName="w-20 lg:w-25"
            className="max-w-full"
          />
        </Link>

        <div className="flex items-center justify-end gap-0 sm:gap-2">
          <CartLink
            className={cn(
              iconButton,
              "relative hover:opacity-60",
              solid ? "text-ink" : "text-white",
            )}
          />
          <button
            type="button"
            onClick={openSearch}
            aria-label="Search products"
            className={cn(
              iconButton,
              "hover:opacity-60",
              solid ? "text-ink" : "text-white",
            )}
          >
            <Search className="size-5" strokeWidth={1.6} />
          </button>
        </div>
      </div>
    </header>
  );
}

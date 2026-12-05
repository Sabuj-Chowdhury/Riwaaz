"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { LogOut, Store } from "lucide-react";
import { RiwaazLogo } from "@/components/brand/riwaaz-logo";
import { ADMIN_NAV } from "@/features/admin/constants";
import { useAdminAuth } from "@/providers/admin-auth-provider";
import { cn } from "@/lib/utils";

function isActive(pathname: string, href: string, exact?: boolean): boolean {
  if (exact) return pathname === href;
  return pathname === href || pathname.startsWith(`${href}/`);
}

export function AdminNav({ onNavigate }: { onNavigate?: () => void }) {
  const pathname = usePathname();
  const { signOut } = useAdminAuth();

  return (
    <nav aria-label="Admin" className="flex h-full flex-col">
      <div className="flex h-20 items-center px-6">
        <RiwaazLogo variant="lockup" tone="light" width={100} priority />
      </div>

      <ul className="flex-1 space-y-1 px-3 py-2">
        {ADMIN_NAV.map((item) => {
          const active = isActive(pathname, item.href, "exact" in item && item.exact);
          return (
            <li key={item.href}>
              <Link
                href={item.href}
                onClick={onNavigate}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "flex h-11 items-center rounded-lg px-3 text-sm font-medium transition-colors",
                  active
                    ? "bg-cream text-ink"
                    : "text-cream/70 hover:bg-cream/10 hover:text-cream",
                )}
              >
                {item.label}
              </Link>
            </li>
          );
        })}
      </ul>

      <div className="space-y-1 border-t border-cream/15 p-3">
        <Link
          href="/"
          onClick={onNavigate}
          className="flex h-11 items-center gap-2 rounded-lg px-3 text-sm font-medium text-cream/70 transition-colors hover:bg-cream/10 hover:text-cream"
        >
          <Store className="size-4" aria-hidden="true" />
          View storefront
        </Link>
        <button
          type="button"
          onClick={() => {
            onNavigate?.();
            void signOut();
          }}
          className="flex h-11 w-full items-center gap-2 rounded-lg px-3 text-left text-sm font-medium text-cream/70 transition-colors hover:bg-cream/10 hover:text-cream focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cream"
        >
          <LogOut className="size-4" aria-hidden="true" />
          Sign out
        </button>
      </div>
    </nav>
  );
}

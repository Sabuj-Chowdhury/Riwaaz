"use client";

import { useState } from "react";
import { Menu } from "lucide-react";
import { RiwaazLogo } from "@/components/brand/riwaaz-logo";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { DeveloperCredit } from "@/components/shared/developer-credit";
import { AdminAccountMenu } from "./admin-account-menu";
import { AdminNav } from "./admin-nav";

export function AdminShell({ children }: { children: React.ReactNode }) {
  const [open, setOpen] = useState(false);

  return (
    <div className="riwaaz-admin min-h-dvh bg-cream text-ink">
      <aside className="fixed inset-y-0 left-0 z-40 hidden w-64 bg-ink text-cream lg:block">
        <AdminNav />
      </aside>

      <div className="lg:pl-64">
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-3 border-b border-line bg-cream/95 px-4 backdrop-blur lg:h-20 lg:px-8">
          <div className="flex items-center gap-2 lg:hidden">
            <Sheet open={open} onOpenChange={setOpen}>
              <SheetTrigger asChild>
                <button
                  type="button"
                  aria-label="Open navigation"
                  className="inline-flex size-11 items-center justify-center rounded-lg border border-line bg-white text-ink transition-colors hover:bg-cream-deep focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ink"
                >
                  <Menu className="size-5" aria-hidden="true" />
                </button>
              </SheetTrigger>
              <SheetContent
                side="left"
                className="w-72 border-none bg-ink p-0 text-cream [&>button]:text-cream [&>button]:hover:bg-cream/10"
              >
                <SheetHeader className="sr-only">
                  <SheetTitle>Admin navigation</SheetTitle>
                </SheetHeader>
                <AdminNav onNavigate={() => setOpen(false)} />
              </SheetContent>
            </Sheet>
            <RiwaazLogo variant="lockup" width={84} priority />
          </div>

          <p className="hidden text-xs font-medium uppercase tracking-widest text-body lg:block">
            Riwaaz admin
          </p>

          <AdminAccountMenu />
        </header>

        <main className="mx-auto w-full max-w-6xl px-4 py-6 sm:px-6 lg:px-8 lg:py-10">
          {children}
        </main>

        <footer className="mx-auto w-full max-w-6xl px-4 pb-8 sm:px-6 lg:px-8">
          <div className="border-t border-line pt-5 text-center text-xs text-body">
            <DeveloperCredit />
          </div>
        </footer>
      </div>
    </div>
  );
}

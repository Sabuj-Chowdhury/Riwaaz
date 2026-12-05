import { Suspense } from "react";
import { AdminGuard } from "@/features/admin/components/admin-guard";
import { AdminShell } from "@/features/admin/components/admin-shell";
import { AdminBootSkeleton } from "@/features/admin/components/admin-skeletons";

/**
 * Admin pages are a client-gated application: the server shell has no
 * meaningful content until the provider has restored the session. Opting out
 * of instant-navigation validation is the documented route for this case.
 */
export const instant = false;

export default function AdminProtectedLayout({ children }: { children: React.ReactNode }) {
  return (
    <Suspense fallback={<AdminBootSkeleton />}>
      <AdminGuard>
        <AdminShell>{children}</AdminShell>
      </AdminGuard>
    </Suspense>
  );
}

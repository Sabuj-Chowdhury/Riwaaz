"use client";

import { useEffect } from "react";
import { usePathname, useRouter } from "next/navigation";
import { useAdminAuth } from "@/providers/admin-auth-provider";
import { AdminBootSkeleton } from "./admin-skeletons";

/**
 * Client-side guard for /admin/*.
 * The Express API is the real authorization boundary; this guard only keeps
 * the admin UI hidden and sends signed-out visitors to the sign-in screen.
 */
export function AdminGuard({ children }: { children: React.ReactNode }) {
  const { status } = useAdminAuth();
  const pathname = usePathname();
  const router = useRouter();

  useEffect(() => {
    if (status !== "unauthenticated") return;
    const next = encodeURIComponent(pathname || "/admin");
    router.replace(`/admin/signin?next=${next}`);
  }, [status, pathname, router]);

  if (status !== "authenticated") {
    return <AdminBootSkeleton />;
  }

  return <>{children}</>;
}

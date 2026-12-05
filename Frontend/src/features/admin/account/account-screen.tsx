"use client";

import { AdminPageHeader, AdminPanel } from "@/features/admin/components/admin-page-header";
import { AdminBadge } from "@/features/admin/components/admin-badge";
import { initials } from "@/features/admin/utils";
import { formatDate } from "@/lib/format";
import { useAdminAuth } from "@/providers/admin-auth-provider";
import { ChangePasswordForm, SignOutButton } from "./change-password-form";

export function AccountScreen() {
  const { user } = useAdminAuth();

  return (
    <div className="space-y-6">
      <AdminPageHeader
        title="Account"
        description="Your admin identity and sign-in credentials."
        actions={<SignOutButton />}
      />

      <div className="grid gap-6 lg:grid-cols-2">
        <AdminPanel padded>
          <div className="flex items-center gap-4">
            <div
              aria-hidden="true"
              className="flex size-16 shrink-0 items-center justify-center rounded-full bg-ink text-lg font-semibold text-cream"
            >
              {user ? initials(user.name) : "RA"}
            </div>
            <div className="min-w-0">
              <h2 className="truncate text-lg font-semibold text-ink">{user?.name ?? "Admin"}</h2>
              <p className="truncate text-sm text-body">
                {user ? `@${user.username}` : "Signed in"}
              </p>
            </div>
          </div>

          <dl className="mt-6 space-y-3 border-t border-line pt-4 text-sm">
            <div className="flex items-center justify-between gap-4">
              <dt className="text-body">Role</dt>
              <dd>
                <AdminBadge tone="ink">{user?.role.replace("_", " ") ?? "ADMIN"}</AdminBadge>
              </dd>
            </div>
            <div className="flex items-center justify-between gap-4">
              <dt className="text-body">Status</dt>
              <dd className="font-medium text-ink">{user?.isActive ? "Active" : "Inactive"}</dd>
            </div>
            <div className="flex items-center justify-between gap-4">
              <dt className="text-body">Last sign-in</dt>
              <dd className="font-medium text-ink">
                {user?.lastLoginAt ? formatDate(user.lastLoginAt) : "—"}
              </dd>
            </div>
          </dl>

          <div className="mt-6 rounded-lg border border-line bg-cream/50 p-4 text-sm leading-6 text-body">
            Admin access is protected by a short-lived Bearer token. Signing out clears this browser
            only; other signed-in devices stay active until their token expires.
          </div>
        </AdminPanel>

        <AdminPanel padded>
          <h2 className="text-base font-semibold text-ink">Change password</h2>
          <p className="mt-1 text-sm text-body">
            Changing the password signs you out everywhere. You will sign in again with the new
            password.
          </p>
          <div className="mt-5">
            <ChangePasswordForm />
          </div>
        </AdminPanel>
      </div>
    </div>
  );
}

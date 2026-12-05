"use client";

import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import toast from "react-hot-toast";
import { Eye, EyeOff, Loader2, LogOut } from "lucide-react";
import { changeAdminPassword } from "@/features/admin/api/auth";
import { AdminField, AdminFormError } from "@/features/admin/components/admin-page-header";
import { getErrorMessage } from "@/features/admin/utils";
import { useAdminAuth } from "@/providers/admin-auth-provider";

const passwordSchema = z
  .object({
    oldPassword: z.string().min(1, "Enter your current password."),
    newPassword: z
      .string()
      .min(8, "Use at least 8 characters.")
      .max(72, "Password is too long."),
    confirmPassword: z.string().min(1, "Confirm the new password."),
  })
  .refine((values) => values.newPassword === values.confirmPassword, {
    message: "Passwords do not match.",
    path: ["confirmPassword"],
  });

type PasswordFormValues = z.infer<typeof passwordSchema>;

export function ChangePasswordForm() {
  const { endLocalSession } = useAdminAuth();
  const [reveal, setReveal] = useState(false);
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<PasswordFormValues>({
    resolver: zodResolver(passwordSchema),
    defaultValues: { oldPassword: "", newPassword: "", confirmPassword: "" },
  });

  async function onSubmit(values: PasswordFormValues) {
    try {
      await changeAdminPassword(values.oldPassword, values.newPassword);
      toast.success("Password changed. Sign in again.");
      endLocalSession();
    } catch (error) {
      const message = getErrorMessage(error, "Could not change the password.");
      setError("root", { message });
      toast.error(message);
    }
  }

  const inputType = reveal ? "text" : "password";

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
      <AdminFormError message={errors.root?.message} />

      <AdminField label="Current password" htmlFor="oldPassword" error={errors.oldPassword?.message} required>
        <input
          id="oldPassword"
          type={inputType}
          autoComplete="current-password"
          className="h-11 w-full rounded-lg border border-line bg-white px-3 text-sm text-ink"
          {...register("oldPassword")}
        />
      </AdminField>

      <AdminField
        label="New password"
        htmlFor="newPassword"
        error={errors.newPassword?.message}
        hint="At least 8 characters."
        required
      >
        <input
          id="newPassword"
          type={inputType}
          autoComplete="new-password"
          className="h-11 w-full rounded-lg border border-line bg-white px-3 text-sm text-ink"
          {...register("newPassword")}
        />
      </AdminField>

      <AdminField
        label="Confirm new password"
        htmlFor="confirmPassword"
        error={errors.confirmPassword?.message}
        required
      >
        <input
          id="confirmPassword"
          type={inputType}
          autoComplete="new-password"
          className="h-11 w-full rounded-lg border border-line bg-white px-3 text-sm text-ink"
          {...register("confirmPassword")}
        />
      </AdminField>

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <button
          type="button"
          onClick={() => setReveal((value) => !value)}
          className="inline-flex h-11 items-center gap-2 text-sm font-medium text-body transition-colors hover:text-ink"
        >
          {reveal ? (
            <EyeOff className="size-4" aria-hidden="true" />
          ) : (
            <Eye className="size-4" aria-hidden="true" />
          )}
          {reveal ? "Hide passwords" : "Show passwords"}
        </button>
        <button
          type="submit"
          disabled={isSubmitting}
          className="inline-flex h-11 items-center justify-center gap-2 rounded-lg bg-ink px-5 text-sm font-medium text-cream transition-colors hover:bg-ink/90 disabled:pointer-events-none disabled:opacity-60"
        >
          {isSubmitting ? (
            <>
              <Loader2 className="size-4 animate-spin" aria-hidden="true" />
              Updating…
            </>
          ) : (
            "Change password"
          )}
        </button>
      </div>
    </form>
  );
}

export function SignOutButton() {
  const { signOut } = useAdminAuth();
  return (
    <button
      type="button"
      onClick={() => void signOut()}
      className="inline-flex h-11 items-center justify-center gap-2 rounded-lg border border-line bg-white px-5 text-sm font-medium text-ink transition-colors hover:bg-cream-deep focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ink"
    >
      <LogOut className="size-4" aria-hidden="true" />
      Sign out
    </button>
  );
}

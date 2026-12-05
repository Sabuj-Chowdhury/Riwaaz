"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import toast from "react-hot-toast";
import { Eye, EyeOff, Loader2 } from "lucide-react";
import { RiwaazLogo } from "@/components/brand/riwaaz-logo";
import { Input } from "@/components/ui/input";
import { AdminField, AdminFormError } from "@/features/admin/components/admin-page-header";
import { getErrorMessage } from "@/features/admin/utils";
import { useAdminAuth } from "@/providers/admin-auth-provider";

const signinSchema = z.object({
  username: z.string().trim().min(1, "Enter your username."),
  password: z.string().min(1, "Enter your password."),
});

type SigninValues = z.infer<typeof signinSchema>;

export function SigninForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { signIn, status } = useAdminAuth();
  const [showPassword, setShowPassword] = useState(false);

  const nextParam = searchParams.get("next");
  const destination =
    nextParam && nextParam.startsWith("/admin") && !nextParam.startsWith("/admin/signin")
      ? nextParam
      : "/admin";

  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<SigninValues>({
    resolver: zodResolver(signinSchema),
    defaultValues: { username: "", password: "" },
  });

  useEffect(() => {
    if (status === "authenticated") {
      router.replace(destination);
    }
  }, [status, router, destination]);

  async function onSubmit(values: SigninValues) {
    try {
      await signIn(values.username, values.password);
      toast.success("Signed in");
      router.replace(destination);
    } catch (error) {
      const message = getErrorMessage(error, "Invalid username or password.");
      setError("root", { message });
      toast.error(message);
    }
  }

  return (
    <main className="flex min-h-dvh items-center justify-center bg-cream px-5 py-10 sm:py-16">
      <div className="w-full max-w-sm">
        <div className="flex flex-col items-center text-center">
          <RiwaazLogo variant="lockup" width={176} priority />
          <p className="mt-6 text-xs font-medium uppercase tracking-widest text-body">
            Admin access
          </p>
        </div>

        <div className="mt-8 rounded-xl border border-line bg-white p-6 shadow-sm sm:p-7">
          <h1 className="text-2xl tracking-tight text-ink">Sign in</h1>
          <p className="mt-2 text-sm leading-6 text-body">
            Use your Riwaaz admin credentials. Access is limited to the store team.
          </p>

          <form
            method="post"
            onSubmit={handleSubmit(onSubmit)}
            className="mt-6 space-y-4"
            noValidate
          >
            <AdminFormError message={errors.root?.message} />

            <AdminField label="Username" htmlFor="username" error={errors.username?.message} required>
              <Input
                id="username"
                autoComplete="username"
                autoCapitalize="none"
                spellCheck={false}
                placeholder="admin"
                className="h-11"
                aria-invalid={Boolean(errors.username)}
                {...register("username")}
              />
            </AdminField>

            <AdminField label="Password" htmlFor="password" error={errors.password?.message} required>
              <div className="relative">
                <Input
                  id="password"
                  type={showPassword ? "text" : "password"}
                  autoComplete="current-password"
                  placeholder="••••••••"
                  className="h-11 pr-12"
                  aria-invalid={Boolean(errors.password)}
                  {...register("password")}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((value) => !value)}
                  aria-label={showPassword ? "Hide password" : "Show password"}
                  className="absolute inset-y-0 right-0 flex w-11 items-center justify-center text-body transition-colors hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ink focus-visible:ring-inset"
                >
                  {showPassword ? (
                    <EyeOff className="size-4" aria-hidden="true" />
                  ) : (
                    <Eye className="size-4" aria-hidden="true" />
                  )}
                </button>
              </div>
            </AdminField>

            <button
              type="submit"
              disabled={isSubmitting}
              className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-lg bg-ink px-5 text-sm font-medium text-cream transition-colors hover:bg-ink/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ink focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-60"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="size-4 animate-spin" aria-hidden="true" />
                  Signing in…
                </>
              ) : (
                "Sign in"
              )}
            </button>
          </form>
        </div>

        <div className="mt-6 flex items-center justify-between gap-4 text-sm text-body">
          <Link href="/" className="underline underline-offset-4 hover:text-ink">
            Back to storefront
          </Link>
          <span className="text-xs">Authorised staff only</span>
        </div>
      </div>
    </main>
  );
}

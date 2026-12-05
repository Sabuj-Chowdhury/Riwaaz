import { Suspense } from "react";
import type { Metadata } from "next";
import { SigninForm } from "@/features/admin/auth/signin-form";
import { AdminBootSkeleton } from "@/features/admin/components/admin-skeletons";

export const metadata: Metadata = {
  title: "Admin sign in",
  robots: { index: false, follow: false },
};

export default function AdminSigninPage() {
  return (
    <Suspense fallback={<AdminBootSkeleton />}>
      <SigninForm />
    </Suspense>
  );
}

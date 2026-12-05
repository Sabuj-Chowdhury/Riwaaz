import { Suspense } from "react";
import type { Metadata } from "next";
import { ProductsScreen } from "@/features/admin/products/products-screen";
import { AdminPageSkeleton } from "@/features/admin/components/admin-skeletons";

export const instant = false;

export const metadata: Metadata = {
  title: "Products",
  robots: { index: false, follow: false },
};

export default function AdminProductsPage() {
  return (
    <Suspense fallback={<AdminPageSkeleton rows={6} />}>
      <ProductsScreen />
    </Suspense>
  );
}

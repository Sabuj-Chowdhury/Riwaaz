import type { Metadata } from "next";
import { ProductForm } from "@/features/admin/products/product-form";

export const instant = false;

export const metadata: Metadata = {
  title: "New product",
  robots: { index: false, follow: false },
};

export default function AdminNewProductPage() {
  return <ProductForm mode="create" />;
}

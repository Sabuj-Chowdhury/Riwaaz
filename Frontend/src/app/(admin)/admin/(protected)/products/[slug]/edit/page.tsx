import type { Metadata } from "next";
import { ProductEditScreen } from "@/features/admin/products/product-edit-screen";

export const instant = false;

export const metadata: Metadata = {
  title: "Edit product",
  robots: { index: false, follow: false },
};

export default async function AdminEditProductPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  return <ProductEditScreen slug={slug} />;
}

import type { Metadata } from "next";
import { CollectionsScreen } from "@/features/admin/collections/collections-screen";

export const instant = false;

export const metadata: Metadata = {
  title: "Collections",
  robots: { index: false, follow: false },
};

export default function AdminCollectionsPage() {
  return <CollectionsScreen />;
}

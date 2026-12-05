import type { Metadata } from "next";
import { HomepageScreen } from "@/features/admin/homepage/homepage-screen";

export const instant = false;

export const metadata: Metadata = {
  title: "Homepage",
  robots: { index: false, follow: false },
};

export default function AdminHomepagePage() {
  return <HomepageScreen />;
}

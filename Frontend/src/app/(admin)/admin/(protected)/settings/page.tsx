import type { Metadata } from "next";
import { SettingsScreen } from "@/features/admin/settings/settings-screen";

export const instant = false;

export const metadata: Metadata = {
  title: "Settings",
  robots: { index: false, follow: false },
};

export default function AdminSettingsPage() {
  return <SettingsScreen />;
}

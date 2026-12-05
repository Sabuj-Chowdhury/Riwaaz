import type { Metadata } from "next";
import { DashboardScreen } from "@/features/admin/dashboard/dashboard-screen";

export const instant = false;

export const metadata: Metadata = {
  title: "Dashboard",
  robots: { index: false, follow: false },
};

export default function AdminDashboardPage() {
  return <DashboardScreen />;
}

import type { Metadata } from "next";
import { AccountScreen } from "@/features/admin/account/account-screen";

export const instant = false;

export const metadata: Metadata = {
  title: "Account",
  robots: { index: false, follow: false },
};

export default function AdminAccountPage() {
  return <AccountScreen />;
}

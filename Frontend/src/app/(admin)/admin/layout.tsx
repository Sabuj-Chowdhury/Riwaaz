import "@/features/admin/admin.css";
import { AdminAuthProvider } from "@/providers/admin-auth-provider";

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="riwaaz-admin min-h-dvh bg-cream font-sans text-ink">
      <AdminAuthProvider>{children}</AdminAuthProvider>
    </div>
  );
}

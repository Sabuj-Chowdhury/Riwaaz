"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import { useRouter } from "next/navigation";
import type { AdminUser } from "@/types/api";
import { tokenStorage } from "@/lib/token-storage";
import {
  fetchCurrentAdmin,
  loginAdmin,
  logoutAdmin,
  restoreAdminSession,
} from "@/features/admin/api/auth";
import type { AdminSessionStatus } from "@/features/admin/types";

interface AdminAuthContextValue {
  user: AdminUser | null;
  status: AdminSessionStatus;
  signIn: (username: string, password: string) => Promise<AdminUser>;
  signOut: () => Promise<void>;
  endLocalSession: () => void;
}

const AdminAuthContext = createContext<AdminAuthContextValue | null>(null);

export function AdminAuthProvider({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const [user, setUser] = useState<AdminUser | null>(null);
  const [status, setStatus] = useState<AdminSessionStatus>("loading");

  useEffect(() => {
    let active = true;

    async function bootstrap() {
      const refreshToken = tokenStorage.getRefreshToken();

      if (!refreshToken) {
        if (active) {
          setUser(null);
          setStatus("unauthenticated");
        }
        return;
      }

      try {
        const admin = tokenStorage.hasFreshAccessToken()
          ? await fetchCurrentAdmin()
          : await restoreAdminSession();
        if (!active) return;
        tokenStorage.setUser(admin);
        setUser(admin);
        setStatus("authenticated");
      } catch {
        tokenStorage.clear();
        if (!active) return;
        setUser(null);
        setStatus("unauthenticated");
      }
    }

    void bootstrap();

    function onSessionExpired() {
      setUser(null);
      setStatus("unauthenticated");
    }

    window.addEventListener("riwaaz:admin:session-expired", onSessionExpired);
    return () => {
      active = false;
      window.removeEventListener("riwaaz:admin:session-expired", onSessionExpired);
    };
  }, []);

  const signIn = useCallback(async (username: string, password: string) => {
    const result = await loginAdmin(username, password);
    tokenStorage.setSession(result.tokens, result.user);
    setUser(result.user);
    setStatus("authenticated");
    return result.user;
  }, []);

  const endLocalSession = useCallback(() => {
    tokenStorage.clear();
    setUser(null);
    setStatus("unauthenticated");
    router.replace("/admin/signin");
  }, [router]);

  const signOut = useCallback(async () => {
    try {
      await logoutAdmin();
    } catch {
      // Local sign-out must still succeed when the API is unreachable.
    } finally {
      endLocalSession();
    }
  }, [endLocalSession]);

  const value = useMemo<AdminAuthContextValue>(
    () => ({ user, status, signIn, signOut, endLocalSession }),
    [user, status, signIn, signOut, endLocalSession],
  );

  return <AdminAuthContext.Provider value={value}>{children}</AdminAuthContext.Provider>;
}

export function useAdminAuth(): AdminAuthContextValue {
  const context = useContext(AdminAuthContext);
  if (!context) {
    throw new Error("useAdminAuth must be used inside AdminAuthProvider");
  }
  return context;
}

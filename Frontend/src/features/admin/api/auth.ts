import { apiClient } from "@/lib/axios";
import { refreshTokens } from "@/lib/refresh";
import { tokenStorage } from "@/lib/token-storage";
import type { AdminUser, ApiResponse } from "@/types/api";
import type { LoginResult } from "../types";
import { unwrap } from "./http";

interface LoginResponse {
  accessToken: string;
  refreshToken: string;
  user: AdminUser;
}

export async function loginAdmin(
  username: string,
  password: string,
): Promise<LoginResult> {
  const payload = await unwrap(
    apiClient.post<ApiResponse<LoginResponse>>("/auth/login", {
      username,
      password,
    }),
  );

  return {
    tokens: {
      accessToken: payload.accessToken,
      refreshToken: payload.refreshToken,
    },
    user: payload.user,
  };
}

export async function fetchCurrentAdmin(): Promise<AdminUser> {
  return unwrap(apiClient.get<ApiResponse<AdminUser>>("/auth/me"));
}

/**
 * Bootstraps the session from the stored refresh token. `refreshTokens` is
 * single-flight, then `/auth/me` returns the current admin.
 */
export async function restoreAdminSession(): Promise<AdminUser> {
  const storedRefreshToken = tokenStorage.getRefreshToken();
  if (!storedRefreshToken) {
    throw new Error("No refresh token available");
  }

  await refreshTokens();
  return fetchCurrentAdmin();
}

export async function logoutAdmin(): Promise<void> {
  await apiClient.post<ApiResponse<null>>("/auth/logout");
}

export async function changeAdminPassword(
  oldPassword: string,
  newPassword: string,
): Promise<void> {
  await apiClient.post<ApiResponse<null>>("/auth/change-password", {
    oldPassword,
    newPassword,
  });
}

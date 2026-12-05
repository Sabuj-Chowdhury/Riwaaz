import axios, { type AxiosError, type InternalAxiosRequestConfig } from "axios";
import { apiBaseUrl } from "@/lib/api";
import { refreshTokens } from "./refresh";
import { tokenStorage } from "./token-storage";

/**
 * Shared admin HTTP client.
 *
 * - Base URL always comes from NEXT_PUBLIC_API_URL (via lib/api).
 * - The request interceptor attaches the Bearer access token.
 * - A 401 triggers the single-flight refresh in lib/refresh.ts and replays
 *   the original request once. Concurrent 401s queue on that one promise.
 * - If the refresh fails, storage is cleared and the browser is sent back
 *   to /admin/signin.
 */

type RetriableRequestConfig = InternalAxiosRequestConfig & { _retry?: boolean };

const AUTH_PATHS = ["/auth/login", "/auth/refresh-token"];

function isAuthPath(url: string | undefined): boolean {
  if (!url) return false;
  return AUTH_PATHS.some((path) => url.includes(path));
}

export const apiClient = axios.create({
  baseURL: apiBaseUrl,
  headers: { Accept: "application/json" },
});

apiClient.interceptors.request.use((config) => {
  const accessToken = tokenStorage.getAccessToken();
  if (accessToken && !isAuthPath(config.url)) {
    config.headers.set("Authorization", `Bearer ${accessToken}`);
  }
  return config;
});

function expireSession(): void {
  tokenStorage.clear();

  if (typeof window === "undefined") return;

  // The provider listens for this, clears React state and lets AdminGuard
  // perform a client-side redirect to /admin/signin with the current path.
  window.dispatchEvent(new Event("riwaaz:admin:session-expired"));
}

apiClient.interceptors.response.use(
  (response) => response,
  async (error: AxiosError) => {
    const config = error.config as RetriableRequestConfig | undefined;

    if (!config || error.response?.status !== 401 || isAuthPath(config.url)) {
      return Promise.reject(error);
    }

    if (config._retry) {
      expireSession();
      return Promise.reject(error);
    }

    config._retry = true;

    try {
      const tokens = await refreshTokens();
      config.headers.set("Authorization", `Bearer ${tokens.accessToken}`);
      return await apiClient(config);
    } catch (refreshError) {
      expireSession();
      return Promise.reject(refreshError);
    }
  },
);

export default apiClient;

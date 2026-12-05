import axios from "axios";
import { apiBaseUrl } from "@/lib/api";
import type { ApiResponse, AuthTokens } from "@/types/api";
import { tokenStorage } from "./token-storage";

const REFRESH_PATH = "/auth/refresh-token";

/**
 * Single-flight refresh.
 *
 * Concurrent 401s (a dashboard issuing several requests, for example) all
 * await the same in-flight promise. Exactly one refresh request reaches the
 * API and every queued caller retries with the rotated access token.
 */
let inFlight: Promise<AuthTokens> | null = null;

export function refreshTokens(): Promise<AuthTokens> {
  if (inFlight) return inFlight;

  const refreshToken = tokenStorage.getRefreshToken();
  if (!refreshToken) {
    return Promise.reject(new Error("No refresh token available"));
  }

  inFlight = axios
    .post<ApiResponse<AuthTokens>>(
      `${apiBaseUrl}${REFRESH_PATH}`,
      { refreshToken },
      { headers: { "Content-Type": "application/json", Accept: "application/json" } },
    )
    .then((response) => {
      const tokens = response.data?.data;
      if (!tokens?.accessToken || !tokens?.refreshToken) {
        throw new Error("Invalid refresh response");
      }
      tokenStorage.setTokens(tokens);
      return tokens;
    })
    .finally(() => {
      inFlight = null;
    });

  return inFlight;
}

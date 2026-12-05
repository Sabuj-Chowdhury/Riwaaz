import type { AdminUser, AuthTokens } from "@/types/api";

/**
 * Single source of truth for admin session persistence.
 * Nothing outside this module may touch localStorage for auth data.
 * Every accessor is SSR-safe: on the server all reads return null and
 * all writes are ignored.
 */

const STORAGE_PREFIX = "riwaaz:admin:";

export const tokenStorageKeys = {
  accessToken: `${STORAGE_PREFIX}access-token`,
  refreshToken: `${STORAGE_PREFIX}refresh-token`,
  user: `${STORAGE_PREFIX}user`,
} as const;

function isBrowser(): boolean {
  return typeof window !== "undefined" && typeof window.localStorage !== "undefined";
}

function read(key: string): string | null {
  if (!isBrowser()) return null;
  try {
    return window.localStorage.getItem(key);
  } catch {
    return null;
  }
}

function write(key: string, value: string): void {
  if (!isBrowser()) return;
  try {
    window.localStorage.setItem(key, value);
  } catch {
    // Storage can be disabled (private mode, quota); the session simply
    // stays in memory for this page load.
  }
}

function remove(key: string): void {
  if (!isBrowser()) return;
  try {
    window.localStorage.removeItem(key);
  } catch {
    // ignore
  }
}

function readTokenExpiry(token: string): number | null {
  const encoded = token.split(".")[1];
  if (!encoded) return null;

  try {
    const normalized = encoded.replace(/-/g, "+").replace(/_/g, "/");
    const padded = normalized.padEnd(Math.ceil(normalized.length / 4) * 4, "=");
    const payload = JSON.parse(atob(padded)) as { exp?: unknown };
    return typeof payload.exp === "number" ? payload.exp * 1000 : null;
  } catch {
    return null;
  }
}

function parseUser(raw: string | null): AdminUser | null {  if (!raw) return null;
  try {
    const parsed: unknown = JSON.parse(raw);
    if (
      typeof parsed === "object" &&
      parsed !== null &&
      typeof (parsed as AdminUser)._id === "string" &&
      typeof (parsed as AdminUser).username === "string"
    ) {
      return parsed as AdminUser;
    }
    return null;
  } catch {
    return null;
  }
}

export const tokenStorage = {
  getAccessToken(): string | null {
    return read(tokenStorageKeys.accessToken);
  },

  getRefreshToken(): string | null {
    return read(tokenStorageKeys.refreshToken);
  },

  /**
   * True while the stored access token is still valid. The admin provider uses
   * this to avoid rotating tokens on every page load, which would revoke every
   * other signed-in device (token version is user-wide).
   */
  hasFreshAccessToken(skewSeconds = 30): boolean {
    const token = this.getAccessToken();
    if (!token) return false;

    const expiry = readTokenExpiry(token);
    return expiry !== null && expiry - skewSeconds * 1000 > Date.now();
  },

  getUser(): AdminUser | null {
    return parseUser(read(tokenStorageKeys.user));
  },

  setTokens(tokens: AuthTokens): void {
    write(tokenStorageKeys.accessToken, tokens.accessToken);
    write(tokenStorageKeys.refreshToken, tokens.refreshToken);
  },

  setUser(user: AdminUser): void {
    write(tokenStorageKeys.user, JSON.stringify(user));
  },

  setSession(tokens: AuthTokens, user: AdminUser): void {
    this.setTokens(tokens);
    this.setUser(user);
  },

  clear(): void {
    remove(tokenStorageKeys.accessToken);
    remove(tokenStorageKeys.refreshToken);
    remove(tokenStorageKeys.user);
  },
};

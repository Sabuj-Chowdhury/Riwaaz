import { stackUrls } from "./env";

export interface StackStatus {
  ok: boolean;
  reason?: string;
}

let cached: Promise<StackStatus> | null = null;

async function probe(): Promise<StackStatus> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 5_000);

  try {
    const [frontend, api] = await Promise.all([
      fetch(stackUrls.frontend, { signal: controller.signal }),
      fetch(`${stackUrls.api}/products?limit=1`, {
        signal: controller.signal,
        headers: { Accept: "application/json" },
      }),
    ]);

    if (!frontend.ok) {
      return {
        ok: false,
        reason: `Frontend at ${stackUrls.frontend} returned HTTP ${frontend.status}.`,
      };
    }

    const payload: unknown = await api.json().catch(() => null);
    const success =
      typeof payload === "object" &&
      payload !== null &&
      (payload as { success?: unknown }).success === true;

    if (!api.ok || !success) {
      return {
        ok: false,
        reason: `API at ${stackUrls.api} did not return a healthy product list (HTTP ${api.status}).`,
      };
    }

    return { ok: true };
  } catch (error) {
    const message = error instanceof Error ? error.message : "unknown error";
    return {
      ok: false,
      reason: `Could not reach the local stack (${message}). Start Frontend on :3000 and Backend on :5000.`,
    };
  } finally {
    clearTimeout(timer);
  }
}

/** One probe per worker; every test file reuses the result. */
export function getStackStatus(): Promise<StackStatus> {
  if (!cached) cached = probe();
  return cached;
}

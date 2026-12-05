import { apiClient } from "@/lib/axios";
import type { ApiResponse, SiteSettings } from "@/types/api";
import type { SettingsWritePayload } from "../types";
import { unwrap } from "./http";

export type SettingsAssetKey = "logoLight" | "logoDark" | "favicon";

export async function getSettings(): Promise<SiteSettings> {
  return unwrap(apiClient.get<ApiResponse<SiteSettings>>("/settings"));
}

export async function updateSettings(
  payload: SettingsWritePayload,
): Promise<SiteSettings> {
  const form = new FormData();
  form.append("data", JSON.stringify(payload.settings));
  if (payload.files.logoLight) form.append("logoLight", payload.files.logoLight);
  if (payload.files.logoDark) form.append("logoDark", payload.files.logoDark);
  if (payload.files.favicon) form.append("favicon", payload.files.favicon);

  return unwrap(apiClient.patch<ApiResponse<SiteSettings>>("/settings", form));
}

/**
 * Uploads a single brand asset with no settings fields. Used so multi-asset
 * saves stay under Vercel's request-body limit.
 */
export async function updateSettingsAsset(
  key: SettingsAssetKey,
  file: File,
): Promise<SiteSettings> {
  const form = new FormData();
  form.append("data", "{}");
  form.append(key, file);
  return unwrap(apiClient.patch<ApiResponse<SiteSettings>>("/settings", form));
}

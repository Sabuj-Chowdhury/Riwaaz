import axios from "axios";
import type { FieldValues, Path, UseFormSetError } from "react-hook-form";

export function getErrorStatus(error: unknown): number | undefined {
  if (axios.isAxiosError(error)) return error.response?.status;
  if (
    typeof error === "object" &&
    error !== null &&
    "status" in error &&
    typeof (error as { status?: unknown }).status === "number"
  ) {
    return (error as { status: number }).status;
  }
  return undefined;
}

function messageFromUnknownBody(body: unknown): string | null {
  if (typeof body !== "object" || body === null || !("message" in body)) return null;
  const message = (body as { message?: unknown }).message;
  return typeof message === "string" && message.trim() ? message : null;
}

export function getErrorMessage(error: unknown, fallback = "Something went wrong."): string {
  if (typeof error === "object" && error !== null && "response" in error) {
    const response = (error as { response?: { data?: unknown; status?: number } }).response;
    const message = messageFromUnknownBody(response?.data);
    if (message) return message;

    if (response?.status === 401) return "Your session has expired. Please sign in again.";
    if (response?.status === 403) return "You do not have permission to do that.";
    if (response?.status === 404) return "That item could not be found.";
    if (response?.status === 409) return "This item is still in use and cannot be deleted.";
    if (response?.status === 429) return "Too many attempts. Please wait a moment.";
    if (!response) return "Network error. Please check your connection and try again.";
  }

  if (error instanceof Error && error.message) return error.message;
  return fallback;
}

export function splitTags(value: string): string[] {
  return value
    .split(",")
    .map((tag) => tag.trim())
    .filter(Boolean);
}

export function initials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "R";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export interface FieldErrorSource {
  path: string;
  message: string;
}

/** Reads the backend `errorSource` array from a validation response. */
export function getFieldErrors(error: unknown): FieldErrorSource[] {
  if (typeof error !== "object" || error === null || !("response" in error)) {
    return [];
  }

  const response = (error as { response?: { data?: unknown } }).response;
  const data = response?.data;
  if (typeof data !== "object" || data === null || !("errorSource" in data)) {
    return [];
  }

  const sources = (data as { errorSource?: unknown }).errorSource;
  if (!Array.isArray(sources)) return [];

  return sources.flatMap((entry) => {
    if (typeof entry !== "object" || entry === null) return [];
    const path = "path" in entry && typeof entry.path === "string" ? entry.path : null;
    const message =
      "message" in entry && typeof entry.message === "string" ? entry.message : null;
    return path && message ? [{ path, message }] : [];
  });
}

/**
 * Copies backend `errorSource` entries onto react-hook-form fields.
 * Pass `fields` to ignore paths the form does not render.
 */
export function applyFieldErrors<T extends FieldValues>(
  error: unknown,
  setError: UseFormSetError<T>,
  fields?: readonly string[],
): boolean {
  let applied = false;

  for (const source of getFieldErrors(error)) {
    if (fields && !fields.includes(source.path)) continue;
    setError(source.path as Path<T>, { type: "server", message: source.message });
    applied = true;
  }

  return applied;
}

import { apiClient } from "@/lib/axios";
import type { ApiResponse, Collection } from "@/types/api";
import type { CollectionWritePayload } from "../types";
import { unwrap } from "./http";

function buildCollectionFormData(payload: CollectionWritePayload): FormData {
  const form = new FormData();
  form.append("data", JSON.stringify(payload.input));
  if (payload.file) form.append("file", payload.file);
  return form;
}

export async function listCollections(): Promise<Collection[]> {
  return unwrap(
    apiClient.get<ApiResponse<Collection[]>>("/collections/admin"),
  );
}

export async function createCollection(
  payload: CollectionWritePayload,
): Promise<Collection> {
  return unwrap(
    apiClient.post<ApiResponse<Collection>>(
      "/collections",
      buildCollectionFormData(payload),
    ),
  );
}

export async function updateCollection(
  id: string,
  payload: CollectionWritePayload,
): Promise<Collection> {
  return unwrap(
    apiClient.patch<ApiResponse<Collection>>(
      `/collections/${encodeURIComponent(id)}`,
      buildCollectionFormData(payload),
    ),
  );
}

export async function deleteCollection(id: string): Promise<void> {
  await apiClient.delete<ApiResponse<null>>(
    `/collections/${encodeURIComponent(id)}`,
  );
}

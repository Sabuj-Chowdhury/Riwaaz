import { apiClient } from "@/lib/axios";
import type { ApiResponse, Hero } from "@/types/api";
import type { AdminHomepage, HomepageWritePayload } from "../types";
import { unwrap } from "./http";

interface AdminHomepageResponse {
  _id?: string;
  hero: Hero;
  sections: Array<{
    title: string;
    collection: string;
    limit: number;
    displayOrder: number;
    isActive: boolean;
    showShopAll: boolean;
  }>;
}

function toAdminHomepage(data: AdminHomepageResponse): AdminHomepage {
  return {
    hero: data.hero,
    sections: data.sections.map((section) => ({
      title: section.title,
      collection:
        typeof section.collection === "string"
          ? section.collection
          : String(section.collection ?? ""),
      slug: "",
      limit: section.limit,
      displayOrder: section.displayOrder,
      isActive: section.isActive,
      showShopAll: section.showShopAll,
    })),
  };
}

export async function getHomepage(): Promise<AdminHomepage> {
  return toAdminHomepage(
    await unwrap(apiClient.get<ApiResponse<AdminHomepageResponse>>("/homepage/admin")),
  );
}

export async function updateHomepage(
  payload: HomepageWritePayload,
): Promise<AdminHomepage> {
  const form = new FormData();
  form.append(
    "data",
    JSON.stringify({ hero: payload.hero, sections: payload.sections }),
  );
  if (payload.file) form.append("file", payload.file);

  return toAdminHomepage(
    await unwrap(
      apiClient.patch<ApiResponse<AdminHomepageResponse>>("/homepage", form),
    ),
  );
}

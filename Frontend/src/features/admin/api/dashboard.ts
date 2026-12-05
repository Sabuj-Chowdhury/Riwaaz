import { apiClient } from "@/lib/axios";
import type { ApiResponse } from "@/types/api";
import type { DashboardStats } from "../types";
import { unwrap } from "./http";

export async function getDashboardStats(): Promise<DashboardStats> {
  return unwrap(apiClient.get<ApiResponse<DashboardStats>>("/dashboard/stats"));
}

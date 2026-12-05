import type { Request, Response } from "express";
import httpStatus from "http-status-codes";
import { sendResponse } from "../../utils/sendResponse";
import tryCatch from "../../utils/tryCatch";
import * as dashboardService from "./dashboard.service";

export const getStats = tryCatch(
  async (_req: Request, res: Response) => {
    const stats = await dashboardService.getDashboardStats();

    sendResponse(res, {
      statusCode: httpStatus.OK,
      success: true,
      message: "Dashboard stats retrieved",
      data: stats,
    });
  },
);

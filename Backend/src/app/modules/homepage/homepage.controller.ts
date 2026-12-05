import type { Request, Response } from "express";
import httpStatus from "http-status-codes";
import { sendResponse } from "../../utils/sendResponse";
import tryCatch from "../../utils/tryCatch";
import * as homepageService from "./homepage.service";
import type { UpdateHomepageInput } from "./homepage.validation";

export const getHomepage = tryCatch(
  async (_req: Request, res: Response) => {
    const homepage = await homepageService.getPublicHomepage();

    sendResponse(res, {
      statusCode: httpStatus.OK,
      success: true,
      message: "Homepage retrieved",
      data: homepage,
    });
  },
);

export const getAdminHomepage = tryCatch(
  async (_req: Request, res: Response) => {
    const homepage = await homepageService.getAdminHomepage();

    sendResponse(res, {
      statusCode: httpStatus.OK,
      success: true,
      message: "Homepage retrieved",
      data: homepage,
    });
  },
);

export const updateHomepage = tryCatch(
  async (req: Request, res: Response) => {
    const homepage = await homepageService.updateHomepage(
      req.body as UpdateHomepageInput,
      req.file,
    );

    sendResponse(res, {
      statusCode: httpStatus.OK,
      success: true,
      message: "Homepage updated",
      data: homepage,
    });
  },
);

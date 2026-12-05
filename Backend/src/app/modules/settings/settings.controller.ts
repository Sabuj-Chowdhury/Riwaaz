import type { Request, Response } from "express";
import httpStatus from "http-status-codes";
import { sendResponse } from "../../utils/sendResponse";
import tryCatch from "../../utils/tryCatch";
import type { SettingsFiles } from "./settings.interface";
import * as settingsService from "./settings.service";
import type { UpdateSettingsInput } from "./settings.validation";

const collectFiles = (req: Request): SettingsFiles => {
  const files = (req.files ?? {}) as Record<
    string,
    Express.Multer.File[] | undefined
  >;

  return {
    logoLight: files.logoLight?.[0],
    logoDark: files.logoDark?.[0],
    favicon: files.favicon?.[0],
  };
};

export const getSettings = tryCatch(
  async (_req: Request, res: Response) => {
    const settings = await settingsService.getPublicSettings();

    sendResponse(res, {
      statusCode: httpStatus.OK,
      success: true,
      message: "Settings retrieved",
      data: settings,
    });
  },
);

export const updateSettings = tryCatch(
  async (req: Request, res: Response) => {
    const settings = await settingsService.updateSettings(
      req.body as UpdateSettingsInput,
      collectFiles(req),
    );

    sendResponse(res, {
      statusCode: httpStatus.OK,
      success: true,
      message: "Settings updated",
      data: settings,
    });
  },
);

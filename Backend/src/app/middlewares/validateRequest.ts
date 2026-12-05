import type { NextFunction, Request, Response } from "express";
import httpStatus from "http-status-codes";
import type { z } from "zod";
import AppError from "../errorHelpers/AppError";

const parseBody = (body: Record<string, unknown> | undefined): unknown => {
  if (typeof body?.data !== "string") return body;

  try {
    return JSON.parse(body.data);
  } catch {
    throw new AppError(httpStatus.BAD_REQUEST, "Invalid data payload");
  }
};

export const validateRequest =
  (schema: z.ZodType) =>
  async (req: Request, _res: Response, next: NextFunction) => {
    try {
      req.body = await schema.parseAsync(parseBody(req.body));
      next();
    } catch (error) {
      next(error);
    }
  };

export const validateQuery =
  (schema: z.ZodType) =>
  async (req: Request, _res: Response, next: NextFunction) => {
    try {
      req.validatedQuery = await schema.parseAsync(req.query);
      next();
    } catch (error) {
      next(error);
    }
  };

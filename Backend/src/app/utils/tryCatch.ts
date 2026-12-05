import type { NextFunction, Request, Response } from "express";
import { env } from "../config/env";

type Handler = (
  req: Request,
  res: Response,
  next: NextFunction,
) => Promise<unknown>;

const tryCatch =
  (fn: Handler) => (req: Request, res: Response, next: NextFunction) => {
    Promise.resolve(fn(req, res, next)).catch((error: unknown) => {
      if (env.NODE_ENV === "development") {
        console.error(error);
      }
      next(error);
    });
  };

export default tryCatch;

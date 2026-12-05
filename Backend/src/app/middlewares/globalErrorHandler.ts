import type { NextFunction, Request, Response } from "express";
import type { z } from "zod";
import { env } from "../config/env";
import { redactSecrets } from "../config/redact";
import AppError from "../errorHelpers/AppError";
import { handleCastError } from "../helpers/handleCastError";
import { handleDuplicateError } from "../helpers/handleDuplicateError";
import { handleValidationError } from "../helpers/handleValidationError";
import { handleZodError } from "../helpers/handleZodError";
import type { IErrorSources } from "../interface/error.types";

interface ErrorLike {
  code?: number;
  name?: string;
  message?: string;
  issues?: unknown;
  /** body-parser / http-errors style status. */
  status?: number;
  /** body-parser error type, e.g. `entity.too.large`. */
  type?: string;
}

/**
 * Body parser failures are client errors, not internal ones. Map only the
 * known types so no raw parser message (which can echo request content) is
 * ever returned or logged.
 */
const BODY_PARSER_ERRORS: Record<string, { statusCode: number; message: string }> =
  {
    "entity.parse.failed": {
      statusCode: 400,
      message: "Invalid request body",
    },
    "entity.too.large": {
      statusCode: 413,
      message: "Request payload is too large",
    },
    "encoding.unsupported": {
      statusCode: 415,
      message: "Unsupported content encoding",
    },
    "charset.unsupported": {
      statusCode: 415,
      message: "Unsupported charset",
    },
  };

export const globalErrorHandler = (
  err: unknown,
  _req: Request,
  res: Response,
  _next: NextFunction,
) => {
  let statusCode = 500;
  let message = "Something went wrong";
  let errorSource: IErrorSources[] = [];

  const error = (err ?? {}) as ErrorLike;

  if (error.code === 11000) {
    const simplified = handleDuplicateError({
      message: error.message ?? "",
    });
    statusCode = simplified.statusCode;
    message = simplified.message;
  } else if (error.name === "CastError") {
    const simplified = handleCastError(err as never);
    statusCode = simplified.statusCode;
    message = simplified.message;
  } else if (error.name === "ValidationError") {
    const simplified = handleValidationError(err as never);
    statusCode = simplified.statusCode;
    message = simplified.message;
    errorSource = simplified.errorSource ?? [];
  } else if (error.name === "ZodError") {
    const simplified = handleZodError(err as z.ZodError);
    statusCode = simplified.statusCode;
    message = simplified.message;
    errorSource = simplified.errorSource ?? [];
  } else if (error.type && BODY_PARSER_ERRORS[error.type]) {
    const simplified = BODY_PARSER_ERRORS[error.type]!;
    statusCode = simplified.statusCode;
    message = simplified.message;
  } else if (err instanceof AppError) {
    statusCode = err.statusCode;
    message = err.message;
  } else if (err instanceof Error) {
    statusCode = 500;
    // Do not leak internal error messages in production.
    message = env.NODE_ENV === "production" ? "Something went wrong" : err.message;
  }

  const isProduction = env.NODE_ENV === "production";

  if (statusCode >= 500 && isProduction) {
    console.error(redactSecrets(err));
  }

  // The contract requires the same keys on every error response. `err` and
  // `stack` are populated outside production only; production always returns
  // `null` so internals never leak.
  res.status(statusCode).json({
    success: false,
    message,
    errorSource,
    err: isProduction ? null : (err ?? null),
    stack: isProduction ? null : (err instanceof Error ? (err.stack ?? null) : null),
  });
};

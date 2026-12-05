import type {
  NextFunction,
  Request,
  RequestHandler,
  Response,
} from "express";
import httpStatus from "http-status-codes";
import AppError from "../../errorHelpers/AppError";
import { checkAuth } from "../../middlewares/checkAuth";

const JWT_ERROR_NAMES = new Set([
  "JsonWebTokenError",
  "TokenExpiredError",
  "NotBeforeError",
]);

const toUnauthorized = (error: unknown): unknown =>
  error instanceof Error && JWT_ERROR_NAMES.has(error.name)
    ? new AppError(httpStatus.UNAUTHORIZED, "Invalid or expired session")
    : error;

/**
 * `checkAuth` is the shared auth middleware. It lets `jsonwebtoken` errors
 * (expired, malformed, bad signature) fall through to the global handler as
 * 500s, while the contract requires 401. This wrapper keeps `checkAuth` as the
 * single implementation and only normalizes those errors for auth routes.
 */
export const requireAuth = (): RequestHandler => {
  const authenticate = checkAuth();

  return (req: Request, res: Response, next: NextFunction) => {
    authenticate(req, res, (error?: unknown) => {
      next(error ? toUnauthorized(error) : undefined);
    });
  };
};

import type { NextFunction, Request, Response } from "express";
import httpStatus from "http-status-codes";
import {
  JsonWebTokenError,
  NotBeforeError,
  TokenExpiredError,
  type JwtPayload,
} from "jsonwebtoken";
import { isValidObjectId } from "mongoose";
import { env } from "../config/env";
import AppError from "../errorHelpers/AppError";
import { User } from "../modules/user/user.model";
import { verifyTokenFn } from "../utils/jwt";

type TokenPayload = JwtPayload & {
  userID?: string;
  username?: string;
  role?: string;
  tokenVersion?: number;
};

const INVALID_SESSION_MESSAGE = "Invalid or expired session";

const isJwtError = (error: unknown): boolean =>
  error instanceof JsonWebTokenError ||
  error instanceof TokenExpiredError ||
  error instanceof NotBeforeError ||
  (error instanceof Error &&
    (error.name === "JsonWebTokenError" ||
      error.name === "TokenExpiredError" ||
      error.name === "NotBeforeError"));

const extractBearerToken = (header: string): string | null => {
  const match = /^Bearer\s+(.+)$/i.exec(header.trim());
  return match?.[1] ?? null;
};

export const checkAuth =
  (...authRoles: string[]) =>
  async (req: Request, _res: Response, next: NextFunction) => {
    try {
      const header = req.headers.authorization;
      if (!header) {
        throw new AppError(httpStatus.UNAUTHORIZED, "Authentication required");
      }

      const token = extractBearerToken(header);
      if (!token) {
        throw new AppError(httpStatus.UNAUTHORIZED, INVALID_SESSION_MESSAGE);
      }

      let payload: TokenPayload;
      try {
        payload = verifyTokenFn(token, env.JWT_ACCESS_SECRET) as TokenPayload;
      } catch (error) {
        // Expired, malformed, tampered or wrongly signed tokens are all auth
        // failures. Never let a raw jsonwebtoken error reach the global
        // handler as a 500.
        if (isJwtError(error)) {
          throw new AppError(httpStatus.UNAUTHORIZED, INVALID_SESSION_MESSAGE);
        }
        throw error;
      }

      if (!payload.userID || !isValidObjectId(payload.userID)) {
        throw new AppError(httpStatus.UNAUTHORIZED, INVALID_SESSION_MESSAGE);
      }

      const user = await User.findById(payload.userID);
      if (!user || user.isDeleted || !user.isActive) {
        throw new AppError(httpStatus.UNAUTHORIZED, "Account is unavailable");
      }

      if ((payload.tokenVersion ?? -1) !== user.tokenVersion) {
        throw new AppError(httpStatus.UNAUTHORIZED, "Session has been revoked");
      }

      if (authRoles.length > 0 && !authRoles.includes(user.role)) {
        throw new AppError(
          httpStatus.FORBIDDEN,
          "You are not permitted to access this route",
        );
      }

      req.user = {
        ...payload,
        userID: user._id.toString(),
        username: user.username,
        role: user.role,
        tokenVersion: user.tokenVersion,
      };

      next();
    } catch (error) {
      next(error);
    }
  };

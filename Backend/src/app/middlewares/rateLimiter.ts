import rateLimit from "express-rate-limit";
import httpStatus from "http-status-codes";
import type { IErrorSources } from "../interface/error.types";

const RATE_LIMITED_MESSAGE = "Too many requests. Please try again shortly.";

interface LimiterOptions {
  windowMs: number;
  limit: number;
}

const errorSource: IErrorSources[] = [];

/**
 * Shared rate limiters. Every 429 uses the contract error envelope
 * (`success`, `message`, `errorSource`, `err`, `stack`). See
 * `contracts/API_CONTRACT.md` §1.
 */
const createLimiter = ({ windowMs, limit }: LimiterOptions) =>
  rateLimit({
    windowMs,
    limit,
    standardHeaders: "draft-8",
    legacyHeaders: false,
    handler: (_req, res) => {
      res.status(httpStatus.TOO_MANY_REQUESTS).json({
        success: false,
        message: RATE_LIMITED_MESSAGE,
        errorSource,
        err: null,
        stack: null,
      });
    },
  });

/** General auth-adjacent limit: 20 requests per IP per 15 minutes. */
export const authLimiter = createLimiter({
  windowMs: 15 * 60 * 1000,
  limit: 20,
});

/** Public write protection: 12 requests per IP per minute. */
export const publicWriteLimiter = createLimiter({
  windowMs: 60 * 1000,
  limit: 12,
});

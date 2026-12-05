import rateLimit from "express-rate-limit";
import httpStatus from "http-status-codes";

const WINDOW_MS = 15 * 60 * 1000;
const RATE_LIMITED_MESSAGE = "Too many requests. Please try again shortly.";

/**
 * Auth limits are tighter than the shared `authLimiter` and, unlike it, return
 * the contract error envelope on 429 (`success`, `message`, `errorSource`,
 * `err`, `stack`). See `contracts/API_CONTRACT.md` §1.
 */
const createAuthLimiter = (limit: number) =>
  rateLimit({
    windowMs: WINDOW_MS,
    limit,
    standardHeaders: "draft-8",
    legacyHeaders: false,
    handler: (_req, res) => {
      res.status(httpStatus.TOO_MANY_REQUESTS).json({
        success: false,
        message: RATE_LIMITED_MESSAGE,
        errorSource: [],
        err: null,
        stack: null,
      });
    },
  });

/** Login: 10 attempts per IP per 15 minutes. */
export const loginRateLimiter = createAuthLimiter(10);

/** Refresh: 30 rotations per IP per 15 minutes. */
export const refreshRateLimiter = createAuthLimiter(30);

import { Router } from "express";
import { validateRequest } from "../../middlewares/validateRequest";
import tryCatch from "../../utils/tryCatch";
import { requireAuth } from "./auth.middleware";
import {
  changePassword,
  login,
  logout,
  me,
  refreshToken,
} from "./auth.controller";
import { loginRateLimiter, refreshRateLimiter } from "./auth.rateLimit";
import {
  changePasswordSchema,
  loginSchema,
  refreshTokenSchema,
} from "./auth.validation";

export const authRouter = Router();

authRouter.post(
  "/login",
  loginRateLimiter,
  validateRequest(loginSchema),
  tryCatch(login),
);

authRouter.post(
  "/refresh-token",
  refreshRateLimiter,
  validateRequest(refreshTokenSchema),
  tryCatch(refreshToken),
);

authRouter.post("/logout", requireAuth(), tryCatch(logout));

authRouter.post(
  "/change-password",
  requireAuth(),
  validateRequest(changePasswordSchema),
  tryCatch(changePassword),
);

authRouter.get("/me", requireAuth(), tryCatch(me));

import { Router } from "express";
import { checkAuth } from "../../middlewares/checkAuth";
import * as dashboardController from "./dashboard.controller";

const ADMIN_ROLES = ["SUPER_ADMIN", "ADMIN"] as const;

export const dashboardRouter = Router();

dashboardRouter.get(
  "/stats",
  checkAuth(...ADMIN_ROLES),
  dashboardController.getStats,
);

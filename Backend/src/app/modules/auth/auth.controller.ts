import type { Request, Response } from "express";
import httpStatus from "http-status-codes";
import { sendResponse } from "../../utils/sendResponse";
import {
  changeUserPassword,
  getCurrentUser,
  loginUser,
  logoutUser,
  refreshUserTokens,
} from "./auth.service";
import type {
  ChangePasswordInput,
  LoginInput,
  RefreshTokenInput,
} from "./auth.validation";

export const login = async (req: Request, res: Response) => {
  const session = await loginUser(req.body as LoginInput);

  sendResponse(res, {
    statusCode: httpStatus.OK,
    success: true,
    message: "Logged in successfully",
    data: session,
  });
};

export const refreshToken = async (req: Request, res: Response) => {
  const { refreshToken: token } = req.body as RefreshTokenInput;
  const tokens = await refreshUserTokens(token);

  sendResponse(res, {
    statusCode: httpStatus.OK,
    success: true,
    message: "Token refreshed successfully",
    data: tokens,
  });
};

export const logout = async (req: Request, res: Response) => {
  await logoutUser(req.user.userID);

  sendResponse(res, {
    statusCode: httpStatus.OK,
    success: true,
    message: "Logged out successfully",
    data: null,
  });
};

export const changePassword = async (req: Request, res: Response) => {
  await changeUserPassword(req.user.userID, req.body as ChangePasswordInput);

  sendResponse(res, {
    statusCode: httpStatus.OK,
    success: true,
    message: "Password changed successfully",
    data: null,
  });
};

export const me = async (req: Request, res: Response) => {
  const user = await getCurrentUser(req.user.userID);

  sendResponse(res, {
    statusCode: httpStatus.OK,
    success: true,
    message: "Current user retrieved",
    data: user,
  });
};

import bcrypt from "bcryptjs";
import httpStatus from "http-status-codes";
import type { JwtPayload } from "jsonwebtoken";
import { isValidObjectId } from "mongoose";
import { env } from "../../config/env";
import AppError from "../../errorHelpers/AppError";
import { verifyTokenFn } from "../../utils/jwt";
import { createUserTokens } from "../../utils/userTokens";
import { toSafeAdminUser, type SafeAdminUser } from "../user/user.service";
import { User } from "../user/user.model";
import type { ChangePasswordInput, LoginInput } from "./auth.validation";

export const INVALID_CREDENTIALS_MESSAGE = "Invalid username or password";
export const INVALID_REFRESH_TOKEN_MESSAGE = "Invalid or expired refresh token";
const ACCOUNT_UNAVAILABLE_MESSAGE = "Account is unavailable";
const SESSION_REVOKED_MESSAGE = "Session has been revoked";

interface RefreshTokenPayload extends JwtPayload {
  userID?: string;
  tokenVersion?: number;
}

export interface AuthSession {
  accessToken: string;
  refreshToken: string;
  user: SafeAdminUser;
}

export interface AuthTokens {
  accessToken: string;
  refreshToken: string;
}

const decodeRefreshToken = (token: string): RefreshTokenPayload => {
  try {
    return verifyTokenFn(token, env.JWT_REFRESH_SECRET) as RefreshTokenPayload;
  } catch {
    // Expired, tampered, or signed with another secret: always generic.
    throw new AppError(httpStatus.UNAUTHORIZED, INVALID_REFRESH_TOKEN_MESSAGE);
  }
};

export const loginUser = async (input: LoginInput): Promise<AuthSession> => {
  const user = await User.findOne({ username: input.username }).select(
    "+password",
  );

  // Unknown user, deleted account, inactive account and wrong password all
  // return the exact same response so usernames cannot be enumerated.
  if (!user || user.isDeleted || !user.isActive || !user.password) {
    throw new AppError(httpStatus.UNAUTHORIZED, INVALID_CREDENTIALS_MESSAGE);
  }

  const passwordMatches = await bcrypt.compare(input.password, user.password);
  if (!passwordMatches) {
    throw new AppError(httpStatus.UNAUTHORIZED, INVALID_CREDENTIALS_MESSAGE);
  }

  const lastLoginAt = new Date();
  await User.updateOne({ _id: user._id }, { $set: { lastLoginAt } });

  const tokens = createUserTokens(user);
  const safeUser = toSafeAdminUser({
    _id: user._id,
    name: user.name,
    username: user.username,
    role: user.role,
    isActive: user.isActive,
    lastLoginAt,
  });

  return { ...tokens, user: safeUser };
};

export const refreshUserTokens = async (
  refreshToken: string,
): Promise<AuthTokens> => {
  const payload = decodeRefreshToken(refreshToken);

  if (
    !payload.userID ||
    !isValidObjectId(payload.userID) ||
    typeof payload.tokenVersion !== "number"
  ) {
    throw new AppError(httpStatus.UNAUTHORIZED, INVALID_REFRESH_TOKEN_MESSAGE);
  }

  // Compare-and-swap keeps concurrent refreshes safe: exactly one request
  // matches the presented tokenVersion and rotates. Every other request,
  // including any later replay of the same refresh token, sees a mismatch.
  const rotated = await User.findOneAndUpdate(
    {
      _id: payload.userID,
      tokenVersion: payload.tokenVersion,
      isActive: true,
      isDeleted: false,
    },
    { $inc: { tokenVersion: 1 } },
    { returnDocument: "after" },
  );

  if (!rotated) {
    throw new AppError(httpStatus.UNAUTHORIZED, INVALID_REFRESH_TOKEN_MESSAGE);
  }

  return createUserTokens(rotated);
};

export const logoutUser = async (userId: string): Promise<void> => {
  await User.updateOne({ _id: userId }, { $inc: { tokenVersion: 1 } });
};

export const changeUserPassword = async (
  userId: string,
  input: ChangePasswordInput,
): Promise<void> => {
  const user = await User.findById(userId).select("+password");

  if (!user || user.isDeleted || !user.isActive || !user.password) {
    throw new AppError(httpStatus.UNAUTHORIZED, ACCOUNT_UNAVAILABLE_MESSAGE);
  }

  const passwordMatches = await bcrypt.compare(
    input.oldPassword,
    user.password,
  );
  if (!passwordMatches) {
    throw new AppError(
      httpStatus.BAD_REQUEST,
      "Current password is incorrect",
    );
  }

  const passwordHash = await bcrypt.hash(
    input.newPassword,
    env.BCRYPT_SALT_ROUND,
  );

  const updated = await User.findOneAndUpdate(
    { _id: user._id, tokenVersion: user.tokenVersion },
    { $set: { password: passwordHash }, $inc: { tokenVersion: 1 } },
    { returnDocument: "after" },
  );

  if (!updated) {
    throw new AppError(httpStatus.UNAUTHORIZED, SESSION_REVOKED_MESSAGE);
  }
};

export const getCurrentUser = async (
  userId: string,
): Promise<SafeAdminUser> => {
  const user = await User.findOne({
    _id: userId,
    isActive: true,
    isDeleted: false,
  })
    .select("name username role isActive lastLoginAt")
    .lean();

  if (!user) {
    throw new AppError(httpStatus.UNAUTHORIZED, ACCOUNT_UNAVAILABLE_MESSAGE);
  }

  return toSafeAdminUser(user);
};

import { env } from "../config/env";
import type { IUser } from "../modules/user/user.interface";
import { generateToken } from "./jwt";

type TokenUser = Pick<IUser, "_id" | "username" | "role" | "tokenVersion">;

export const createUserTokens = (user: TokenUser) => {
  const payload = {
    userID: user._id?.toString() ?? "",
    username: user.username,
    role: user.role,
    tokenVersion: user.tokenVersion,
  };

  return {
    accessToken: generateToken(
      payload,
      env.JWT_ACCESS_SECRET,
      env.JWT_ACCESS_EXPIRES,
    ),
    refreshToken: generateToken(
      payload,
      env.JWT_REFRESH_SECRET,
      env.JWT_REFRESH_EXPIRES,
    ),
  };
};

import jwt, { type JwtPayload, type SignOptions } from "jsonwebtoken";

export const generateToken = (
  payload: JwtPayload,
  secret: string,
  expiresIn: string,
): string =>
  jwt.sign(payload, secret, {
    expiresIn,
  } as SignOptions);

export const verifyTokenFn = (token: string, secret: string) =>
  jwt.verify(token, secret);

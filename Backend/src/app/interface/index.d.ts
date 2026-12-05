import type { IAuthUser } from "./auth.types";

declare global {
  namespace Express {
    interface Request {
      user: IAuthUser;
      validatedQuery?: unknown;
    }
  }
}

export {};

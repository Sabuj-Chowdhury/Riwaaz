import type { JwtPayload } from "jsonwebtoken";
import type { Role } from "../modules/user/user.interface";

export interface IAuthUser extends JwtPayload {
  userID: string;
  username: string;
  role: Role;
  tokenVersion: number;
}

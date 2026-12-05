import bcrypt from "bcryptjs";
import { env } from "../../config/env";
import { Role, type IUser } from "./user.interface";
import { User } from "./user.model";

/**
 * Public-facing admin shape. Never includes the password hash, tokenVersion or
 * isDeleted. Mirrors `AdminUser` in `contracts/API_CONTRACT.md`.
 */
export interface SafeAdminUser {
  _id: string;
  name: string;
  username: string;
  role: Role;
  isActive: boolean;
  lastLoginAt?: Date;
}

type SafeUserSource = Pick<
  IUser,
  "name" | "username" | "role" | "isActive" | "lastLoginAt"
> & { _id?: IUser["_id"] | string };

export const toSafeAdminUser = (user: SafeUserSource): SafeAdminUser => ({
  _id: user._id ? String(user._id) : "",
  name: user.name,
  username: user.username,
  role: user.role,
  isActive: user.isActive,
  ...(user.lastLoginAt ? { lastLoginAt: user.lastLoginAt } : {}),
});

export interface EnsureSuperAdminResult {
  created: boolean;
  repaired: boolean;
  userId: string;
  username: string;
}

/**
 * Idempotently ensures the SUPER_ADMIN account described by
 * `SUPER_ADMIN_NAME`, `SUPER_ADMIN_USERNAME` and `SUPER_ADMIN_PASSWORD`
 * exists. Creates it with a hashed password when missing, and repairs
 * name/role/isActive/isDeleted on an existing account. It never deletes
 * anything and never resets an existing password.
 *
 * Safe to call from server startup on every boot.
 */
export const ensureSuperAdminUser = async (): Promise<EnsureSuperAdminResult> => {
  const username = env.SUPER_ADMIN_USERNAME.trim().toLowerCase();
  const existing = await User.findOne({ username }).select("+password");

  if (!existing) {
    const passwordHash = await bcrypt.hash(
      env.SUPER_ADMIN_PASSWORD,
      env.BCRYPT_SALT_ROUND,
    );

    const created = await User.create({
      name: env.SUPER_ADMIN_NAME,
      username,
      password: passwordHash,
      role: Role.SUPER_ADMIN,
      isActive: true,
      isDeleted: false,
      tokenVersion: 0,
    });

    console.log(`[ensureSuperAdminUser] created=${1} repaired=${0}`);
    return {
      created: true,
      repaired: false,
      userId: created._id.toString(),
      username,
    };
  }

  const repaired =
    existing.name !== env.SUPER_ADMIN_NAME ||
    existing.role !== Role.SUPER_ADMIN ||
    !existing.isActive ||
    existing.isDeleted;

  if (repaired) {
    existing.name = env.SUPER_ADMIN_NAME;
    existing.role = Role.SUPER_ADMIN;
    existing.isActive = true;
    existing.isDeleted = false;
    await existing.save();
  }

  console.log(`[ensureSuperAdminUser] created=${0} repaired=${repaired ? 1 : 0}`);
  return {
    created: false,
    repaired,
    userId: existing._id.toString(),
    username,
  };
};

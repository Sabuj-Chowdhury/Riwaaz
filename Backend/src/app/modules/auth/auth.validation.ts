import { z } from "zod";

const loginPasswordSchema = z
  .string()
  .min(1, "Password is required")
  .max(72, "Password must be at most 72 characters");

const newPasswordSchema = z
  .string()
  .min(6, "New password must be at least 6 characters")
  .max(72, "New password must be at most 72 characters");

export const loginSchema = z.object({
  username: z
    .string()
    .trim()
    .min(1, "Username is required")
    .max(64, "Username must be at most 64 characters")
    .toLowerCase(),
  password: loginPasswordSchema,
});

export const refreshTokenSchema = z.object({
  refreshToken: z.string().trim().min(1, "Refresh token is required"),
});

export const changePasswordSchema = z
  .object({
    oldPassword: z
      .string()
      .min(1, "Current password is required")
      .max(72, "Current password must be at most 72 characters"),
    newPassword: newPasswordSchema,
  })
  .refine((data) => data.newPassword !== data.oldPassword, {
    message: "New password must be different from the current password",
    path: ["newPassword"],
  });

export type LoginInput = z.infer<typeof loginSchema>;
export type RefreshTokenInput = z.infer<typeof refreshTokenSchema>;
export type ChangePasswordInput = z.infer<typeof changePasswordSchema>;

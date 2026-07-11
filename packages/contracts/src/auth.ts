import { z } from "zod";

// ---------------------------------------------------------------------------
// Account endpoints (added in 1.2.0)
//   POST /api/v1/auth/password — change own password
// ---------------------------------------------------------------------------

export const MIN_PASSWORD_LENGTH = 12;

/**
 * POST /api/v1/auth/password — the authenticated user changes their own
 * password (e.g. replacing the temporary password issued at provisioning).
 * The current password must be re-verified; failures return UNAUTHORIZED.
 */
export const ChangePasswordRequestSchema = z.object({
  currentPassword: z.string().min(1),
  newPassword: z
    .string()
    .min(MIN_PASSWORD_LENGTH, `New password must be at least ${MIN_PASSWORD_LENGTH} characters.`)
    .max(200),
});
export type ChangePasswordRequest = z.infer<typeof ChangePasswordRequestSchema>;

export const ChangePasswordResponseSchema = z.object({
  changed: z.literal(true),
});
export type ChangePasswordResponse = z.infer<typeof ChangePasswordResponseSchema>;

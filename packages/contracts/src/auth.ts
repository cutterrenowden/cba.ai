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

// ---------------------------------------------------------------------------
// Password reset (added in 1.3.0)
//   POST /api/v1/auth/password/forgot — request a reset link
//   POST /api/v1/auth/password/reset  — consume a reset token
// ---------------------------------------------------------------------------

/** How long an emailed password-reset link stays valid. */
export const PASSWORD_RESET_TTL_MINUTES = 60;

export const RequestPasswordResetSchema = z.object({
  email: z.string().email().max(320),
});
export type RequestPasswordReset = z.infer<typeof RequestPasswordResetSchema>;

/**
 * Always reports success, even for an unknown address: telling an anonymous
 * caller whether an email is registered would leak the customer's user list.
 */
export const RequestPasswordResetResponseSchema = z.object({
  requested: z.literal(true),
});
export type RequestPasswordResetResponse = z.infer<
  typeof RequestPasswordResetResponseSchema
>;

export const ResetPasswordSchema = z.object({
  token: z.string().min(1),
  newPassword: z
    .string()
    .min(MIN_PASSWORD_LENGTH, `New password must be at least ${MIN_PASSWORD_LENGTH} characters.`)
    .max(200),
});
export type ResetPassword = z.infer<typeof ResetPasswordSchema>;

export const ResetPasswordResponseSchema = z.object({
  reset: z.literal(true),
});
export type ResetPasswordResponse = z.infer<typeof ResetPasswordResponseSchema>;

// ---------------------------------------------------------------------------
// Teammate invitations (added in 1.3.0)
//   GET    /api/v1/invitations        — list this company's invitations
//   POST   /api/v1/invitations        — invite a teammate
//   DELETE /api/v1/invitations/{id}   — revoke a pending invitation
//   POST   /api/v1/invitations/accept — accept an invitation (unauthenticated)
// ---------------------------------------------------------------------------

/** How long an emailed invitation stays valid. */
export const INVITATION_TTL_DAYS = 7;

export const InvitableRoleSchema = z.enum([
  "manager",
  "finance_analyst",
  "reviewer",
  "admin",
]);
export type InvitableRole = z.infer<typeof InvitableRoleSchema>;

export const CreateInvitationSchema = z.object({
  email: z.string().email().max(320),
  name: z.string().min(1).max(200),
  role: InvitableRoleSchema,
});
export type CreateInvitation = z.infer<typeof CreateInvitationSchema>;

export const InvitationStatusSchema = z.enum([
  "pending",
  "accepted",
  "revoked",
  "expired",
]);
export type InvitationStatus = z.infer<typeof InvitationStatusSchema>;

export const InvitationSchema = z.object({
  id: z.string(),
  email: z.string(),
  name: z.string(),
  role: InvitableRoleSchema,
  status: InvitationStatusSchema,
  invitedByName: z.string(),
  createdAt: z.string(),
  expiresAt: z.string(),
});
export type Invitation = z.infer<typeof InvitationSchema>;

export const InvitationListResponseSchema = z.object({
  invitations: z.array(InvitationSchema),
});
export type InvitationListResponse = z.infer<typeof InvitationListResponseSchema>;

export const AcceptInvitationSchema = z.object({
  token: z.string().min(1),
  password: z
    .string()
    .min(MIN_PASSWORD_LENGTH, `Password must be at least ${MIN_PASSWORD_LENGTH} characters.`)
    .max(200),
});
export type AcceptInvitation = z.infer<typeof AcceptInvitationSchema>;

export const AcceptInvitationResponseSchema = z.object({
  accepted: z.literal(true),
});
export type AcceptInvitationResponse = z.infer<
  typeof AcceptInvitationResponseSchema
>;

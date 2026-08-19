/**
 * Shared password-hashing cost factor. Single source of truth so every
 * password-setting path (change, reset, invitation accept, provisioning)
 * uses the same work factor.
 *
 * 12 is current OWASP guidance for bcrypt (2024+). Existing hashes stored at
 * a lower cost keep verifying — bcrypt encodes the cost in the hash — and are
 * transparently upgraded the next time the user sets a password.
 */
export const PASSWORD_BCRYPT_COST = 12;

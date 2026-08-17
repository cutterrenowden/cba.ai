/**
 * Public schema version for everything exported from @cba/contracts.
 *
 * Semver semantics:
 * - major: breaking change to any public schema (field removed/renamed,
 *   type changed, required-ness tightened)
 * - minor: additive change (new optional field, new endpoint schema,
 *   new fixture)
 * - patch: documentation or fixture-content fix with no shape change
 *
 * Every API response envelope and every fixture embeds this value so the
 * frontend can detect drift at runtime.
 */
export const SCHEMA_VERSION = "1.15.0";

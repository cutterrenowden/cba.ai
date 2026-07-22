/**
 * Authoritative, schema-backed validation for the Plan Composer. This file
 * does a *value* import of `CreateAnalysisRequestSchema` from
 * `@cba/contracts`, so it must only ever be imported from server code
 * (currently: `actions.ts`'s `"use server"` action) - never from
 * `NewAnalysisForm.tsx` or any other "use client" component. See the
 * comment atop `./payload.ts` for why: `@cba/contracts`'s barrel also
 * exports a `node:fs`-based fixtures module, which breaks the browser
 * bundle if a client component pulls in any value from the package.
 */
import { CreateAnalysisRequestSchema, type CreateAnalysisRequest } from "@cba/contracts";

import { buildCreateAnalysisCandidate, fieldErrorsFromIssues, type ComposerFormValues, type FieldErrors } from "./payload";

export function parseCreateAnalysisCandidate(
  values: ComposerFormValues,
): ReturnType<typeof CreateAnalysisRequestSchema.safeParse> {
  return CreateAnalysisRequestSchema.safeParse(buildCreateAnalysisCandidate(values));
}

export function isValidCreateAnalysisRequest(
  values: ComposerFormValues,
): { ok: true; data: CreateAnalysisRequest } | { ok: false; errors: FieldErrors } {
  const parsed = parseCreateAnalysisCandidate(values);
  if (parsed.success) return { ok: true, data: parsed.data };
  return { ok: false, errors: fieldErrorsFromIssues(parsed.error.issues) };
}

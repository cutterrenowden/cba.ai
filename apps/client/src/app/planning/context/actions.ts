"use server";

import { can } from "@cba/api";
import { ContextImportSchema } from "@cba/contracts";
import { revalidatePath } from "next/cache";
import { requireUser } from "@/lib/auth";
import { dataSource } from "@/lib/planning-data-source";

import { aiCostProfileFromForm, contextImportWithAiCostProfile } from "./ai-cost-profile";

export type ImportContextApiError = {
  code: string;
  message: string;
  details?: unknown;
  retryable?: boolean;
};

export type ImportContextActionState = {
  status: "idle" | "success" | "error";
  apiError?: ImportContextApiError;
};

export type AiCostProfileActionState = {
  status: "idle" | "success" | "error";
  /** True on success when the customer cleared every field. */
  cleared?: boolean;
  apiError?: ImportContextApiError;
  fieldErrors?: Record<string, string>;
};

/**
 * `useActionState`-shaped server action backing `ContextImportForm`. Always
 * re-checks `manageAssumptions` server-side (the client hides/disables the
 * form for unpermitted users, but that's a UX nicety, not the enforcement
 * point) and re-validates the pasted JSON against `ContextImportSchema`
 * before ever calling `dataSource.importContext` - the client-side
 * `safeParse` in `ContextImportForm` is a fast-feedback duplicate of this
 * same check, not a substitute for it.
 */
export async function importContextAction(
  _prevState: ImportContextActionState,
  formData: FormData,
): Promise<ImportContextActionState> {
  const user = await requireUser();
  if (!can(user, "manageAssumptions")) {
    return {
      status: "error",
      apiError: {
        code: "FORBIDDEN",
        message: "Your role does not have permission to import context.",
        retryable: false,
      },
    };
  }

  const raw = String(formData.get("importJson") ?? "");
  let parsedJson: unknown;
  try {
    parsedJson = JSON.parse(raw);
  } catch {
    return {
      status: "error",
      apiError: {
        code: "VALIDATION_ERROR",
        message: "That text is not valid JSON. Check for missing commas or brackets and try again.",
        retryable: false,
      },
    };
  }

  const parsed = ContextImportSchema.safeParse(parsedJson);
  if (!parsed.success) {
    return {
      status: "error",
      apiError: {
        code: "VALIDATION_ERROR",
        message: "The JSON doesn't match the context import shape.",
        details: { issues: parsed.error.issues },
        retryable: false,
      },
    };
  }

  const result = await dataSource.importContext(parsed.data);
  if (!result.ok) {
    return { status: "error", apiError: result.error };
  }

  revalidatePath("/planning/context");
  return { status: "success" };
}

/**
 * Saves `org.aiCostProfile` — the AI cost rates the estimate on every
 * analysis tells the customer to enter here — by re-submitting the stored
 * context through the SAME import path, with only that one section changed.
 *
 * Why this route rather than a dedicated endpoint: `importCompanyContext`
 * is a whole-context upsert and there is no field-level context API. Going
 * through it keeps one write path, one `manageAssumptions` gate, one
 * `context.imported` audit event, and one provenance rule (every provided
 * value is company_provided) instead of introducing a second set of each.
 * The cost is that the current context must be read first and carried
 * through untouched — `contextImportWithAiCostProfile` does exactly that,
 * and the payload is re-validated against `ContextImportSchema` below
 * before anything is written.
 */
export async function saveAiCostProfileAction(
  _prevState: AiCostProfileActionState,
  formData: FormData,
): Promise<AiCostProfileActionState> {
  const user = await requireUser();
  if (!can(user, "manageAssumptions")) {
    return {
      status: "error",
      apiError: {
        code: "FORBIDDEN",
        message: "Your role does not have permission to change AI cost rates.",
        retryable: false,
      },
    };
  }

  const built = aiCostProfileFromForm(formData);
  if (!built.ok) {
    return { status: "error", fieldErrors: built.fieldErrors };
  }

  const current = await dataSource.getContext();
  if (!current.ok) {
    return {
      status: "error",
      apiError:
        current.error.code === "NOT_FOUND"
          ? {
              code: "NOT_FOUND",
              message:
                "Import company context first — AI cost rates are saved as part of it.",
              retryable: false,
            }
          : current.error,
    };
  }

  const payload = contextImportWithAiCostProfile(current.data, built.profile);
  const parsed = ContextImportSchema.safeParse(payload);
  if (!parsed.success) {
    return {
      status: "error",
      apiError: {
        code: "VALIDATION_ERROR",
        message:
          "The stored company context could not be re-saved with these rates. Re-import your context and try again.",
        details: { issues: parsed.error.issues },
        retryable: false,
      },
    };
  }

  const result = await dataSource.importContext(parsed.data);
  if (!result.ok) {
    return { status: "error", apiError: result.error };
  }

  revalidatePath("/planning/context");
  return { status: "success", cleared: built.profile === undefined };
}

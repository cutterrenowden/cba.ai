"use server";

import { can } from "@cba/api";
import { ContextImportSchema } from "@cba/contracts";
import { revalidatePath } from "next/cache";
import { requireUser } from "@/lib/auth";
import { dataSource } from "@/lib/planning-data-source";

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

export const initialImportContextState: ImportContextActionState = { status: "idle" };

/**
 * `useActionState`-shaped server action backing `ContextImportForm`. Always
 * re-checks `manageAssumptions` server-side (the client hides/disables the
 * form for unpermitted users, but that's a UX nicety, not the enforcement
 * point) and re-validates the pasted JSON against `ContextImportSchema`
 * before ever calling `dataSource.importContext` — the client-side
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

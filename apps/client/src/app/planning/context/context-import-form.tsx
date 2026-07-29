"use client";

import { useActionState, useState, type FormEvent } from "react";
import {
  Banner,
  Button,
  ErrorBanner,
  FormField,
  Textarea,
} from "@/components/planning/ui";
import { importContextAction, type ImportContextActionState } from "./actions";

// Idle form state lives here, not in `./actions`: a module-level `"use server"`
// file may only export async functions. Types are erased and remain importable.
const IDLE_STATE: ImportContextActionState = { status: "idle" };

/**
 * Deliberately hand-rolled instead of importing `ContextImportSchema` from
 * `@cba/contracts` here: that package's barrel (`src/index.ts`) re-exports
 * `fixtures.ts`, which imports `node:fs`/`node:path`/`node:url` - fine for
 * server code (this file's `actions.ts` imports the real schema safely,
 * since "use server" actions never ship their implementation to the
 * browser), but statically importing anything from that barrel in a
 * "use client" component pulls `node:fs` into the browser bundle and fails
 * `next build` ("UnhandledSchemeError: node:fs"). This mirrors
 * `ContextImportSchema`'s top-level shape (`schemaVersion` + object
 * sections - see packages/contracts/src/context.ts) closely enough to catch
 * the obvious mistakes instantly; it is fast client feedback only, never the
 * enforcement point - `importContextAction` re-validates with the real
 * schema server-side regardless of what this function returns.
 */
function validateImportJson(raw: string): string | null {
  let parsedJson: unknown;
  try {
    parsedJson = JSON.parse(raw);
  } catch {
    return "That text is not valid JSON. Check for missing commas or brackets and try again.";
  }
  if (typeof parsedJson !== "object" || parsedJson === null || Array.isArray(parsedJson)) {
    return 'Expected a JSON object with a "schemaVersion" field.';
  }
  const value = parsedJson as Record<string, unknown>;
  if (typeof value.schemaVersion !== "string" || value.schemaVersion.length === 0) {
    return 'schemaVersion: Required (expected a string, e.g. "1.3.0").';
  }
  for (const key of ["org", "team", "work", "history"] as const) {
    if (key in value) {
      const section = value[key];
      if (typeof section !== "object" || section === null || Array.isArray(section)) {
        return `${key}: expected an object.`;
      }
    }
  }
  return null;
}

export function ContextImportForm() {
  const [state, formAction, pending] = useActionState(importContextAction, IDLE_STATE);
  const [clientError, setClientError] = useState<string | null>(null);

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    const formData = new FormData(event.currentTarget);
    const raw = String(formData.get("importJson") ?? "");
    const error = validateImportJson(raw);
    if (error) {
      event.preventDefault();
      setClientError(error);
      return;
    }
    setClientError(null);
  }

  return (
    <form action={formAction} onSubmit={handleSubmit}>
      <FormField
        label="Context import JSON"
        htmlFor="importJson"
        hint="Paste JSON matching the context import schema, or start from the downloadable template above."
        error={clientError}
      >
        <Textarea
          id="importJson"
          name="importJson"
          rows={14}
          className="font-mono text-mono-data"
          placeholder='{"schemaVersion": "1.3.0", "org": { "goals": ["..."] }, "team": {}, "work": {}, "history": {}}'
          onChange={() => setClientError(null)}
        />
      </FormField>

      {state.status === "error" && state.apiError ? (
        <ErrorBanner error={state.apiError} />
      ) : null}
      {state.status === "success" ? (
        <Banner>Context imported successfully. The page reflects the updated context below.</Banner>
      ) : null}

      <div className="flex items-center gap-stack-sm">
        <Button type="submit" pending={pending}>
          Import context
        </Button>
      </div>
    </form>
  );
}

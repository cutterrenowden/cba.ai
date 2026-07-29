import type { ReactNode } from "react";
import type { ApiErrorCode } from "@cba/api";
import { Button } from "./form";
import { AlertIcon, InfoIcon } from "./icons";

export function Banner({ children }: { children?: ReactNode }) {
  if (!children) return null;

  return (
    <div
      role="note"
      className="mb-stack-md flex items-start gap-2 rounded-plan-lg border border-gold/50 bg-surface-container-low px-4 py-3 font-plan-sans text-body-sm text-on-surface"
    >
      <InfoIcon className="mt-0.5 h-4 w-4 shrink-0 text-gold" />
      <p>{children}</p>
    </div>
  );
}

/**
 * Rose-bordered warning list. Color is never the sole signal: an icon and
 * text label are always present alongside the rose accent.
 */
export function WarningList({ warnings }: { warnings: string[] }) {
  if (!warnings.length) return null;
  return (
    <ul className="mb-stack-md space-y-2 rounded-plan-lg border border-rose/50 bg-surface-container-low px-4 py-3 font-plan-sans text-body-sm text-on-surface">
      {warnings.map((warning) => (
        <li key={warning} className="flex items-start gap-2">
          <AlertIcon className="mt-0.5 h-4 w-4 shrink-0 text-rose" />
          <span>{warning}</span>
        </li>
      ))}
    </ul>
  );
}

type FriendlyError = {
  title: string;
  description: string;
};

/**
 * Friendly copy per ApiErrorCode (see @cba/contracts errors.ts for the
 * canonical union, HTTP mapping, and retryable set). Kept in sync with that
 * file's doc comment; update both together if a code is added/removed.
 */
const ERROR_COPY: Record<ApiErrorCode, FriendlyError> = {
  VALIDATION_ERROR: {
    title: "Some fields need attention",
    description: "One or more values did not pass validation.",
  },
  UNAUTHORIZED: {
    title: "Sign-in required",
    description: "Your session may have expired. Sign in again to continue.",
  },
  FORBIDDEN: {
    title: "Access restricted",
    description: "Your role does not have permission to perform this action.",
  },
  NOT_FOUND: {
    title: "Not found",
    description: "The item you're looking for doesn't exist or was removed.",
  },
  CONFLICT: {
    title: "Conflict",
    description: "This change conflicts with the current state of the data.",
  },
  CONTRADICTORY_CONTEXT: {
    title: "Contradictory context",
    description:
      "Company context has conflicting values for a fact this depends on. Resolve the contradiction in Context before retrying.",
  },
  NO_VIABLE_PLAN: {
    title: "No viable plan",
    description:
      "The planning engine could not produce a plan that satisfies the given constraints.",
  },
  MISSING_INFORMATION: {
    title: "Missing information",
    description:
      "Required company context is missing. Add the missing facts and try again.",
  },
  INTEGRATION_NOT_CONNECTED: {
    title: "Integration not connected",
    description: "Connect the required integration before running this action.",
  },
  INTEGRATION_AUTH_FAILED: {
    title: "Integration authentication failed",
    description:
      "The connected integration's credentials were rejected. Reconnect the integration.",
  },
  INTEGRATION_UNAVAILABLE: {
    title: "Integration unavailable",
    description: "The connected integration is temporarily unreachable.",
  },
  LLM_UNAVAILABLE: {
    title: "AI service unavailable",
    description: "The AI service is temporarily unreachable.",
  },
  LLM_INVALID_OUTPUT: {
    title: "Unexpected AI response",
    description: "The AI service returned an output that could not be used.",
  },
  PRICING_UNAVAILABLE: {
    title: "Pricing unavailable",
    description: "Current model pricing could not be retrieved.",
  },
  RATE_LIMITED: {
    title: "Rate limited",
    description: "Too many requests. Wait a moment and try again.",
  },
  USAGE_LIMIT_EXCEEDED: {
    title: "Usage limit reached",
    description: "This company has reached its plan's usage limit.",
  },
  TIMEOUT: {
    title: "Request timed out",
    description: "The request took too long to complete.",
  },
  INTERNAL: {
    title: "Something went wrong",
    description: "An unexpected error occurred on our end.",
  },
};

export type PlanningApiError = {
  code: string;
  message: string;
  details?: unknown;
  retryable?: boolean;
};

function isKnownErrorCode(code: string): code is ApiErrorCode {
  return code in ERROR_COPY;
}

/**
 * Renders any @cba/contracts ApiError with friendly copy, an icon (never
 * color alone), and optional retry/action affordances.
 *
 * When the caller knows the domain-specific situation behind a generic
 * code (e.g. the export gate's review-required CONFLICT), pass `title` /
 * `description` overrides: they replace the generic per-code copy AND the
 * raw server message, so users read one honest domain sentence instead of
 * "Conflict — this change conflicts with the current state of the data".
 */
export function ErrorBanner({
  error,
  onRetry,
  actionHref,
  actionLabel,
  title,
  description,
}: {
  error: PlanningApiError;
  onRetry?: () => void;
  /** e.g. link to /planning/usage for USAGE_LIMIT_EXCEEDED. */
  actionHref?: string;
  actionLabel?: string;
  /** Domain-specific headline replacing the generic per-code title. */
  title?: string;
  /** Domain-specific body replacing the generic description + raw message. */
  description?: string;
}) {
  const copy: FriendlyError = isKnownErrorCode(error.code)
    ? ERROR_COPY[error.code]
    : { title: "Something went wrong", description: error.message };
  const overridden = title !== undefined || description !== undefined;
  const shownTitle = title ?? copy.title;
  const shownDescription = description ?? copy.description;

  return (
    <div
      role="alert"
      className="mb-stack-md rounded-plan-lg border border-rose/60 bg-surface-container-low px-4 py-3 font-plan-sans text-on-surface"
    >
      <div className="flex items-start gap-2">
        <AlertIcon className="mt-0.5 h-4 w-4 shrink-0 text-rose" />
        <div className="min-w-0 flex-1">
          <p className="text-body-md font-semibold text-on-surface">{shownTitle}</p>
          <p className="mt-1 text-body-sm text-on-surface-variant">
            {shownDescription}
          </p>
          {!overridden && error.message && error.message !== copy.description ? (
            <p className="mt-1 text-body-sm text-on-surface-variant">
              {error.message}
            </p>
          ) : null}
          <div className="mt-3 flex items-center gap-3">
            {error.retryable && onRetry ? (
              <Button variant="secondary" onClick={onRetry} type="button">
                Retry
              </Button>
            ) : null}
            {actionHref && actionLabel ? (
              <a
                href={actionHref}
                className="font-plan-sans text-label-caps uppercase tracking-widest text-gold underline-offset-4 hover:underline"
              >
                {actionLabel}
              </a>
            ) : null}
          </div>
        </div>
      </div>
    </div>
  );
}

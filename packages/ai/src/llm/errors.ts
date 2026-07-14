/** Typed failures from the LLM layer, mapped to API error codes upstream. */

/** Provider unreachable, 5xx, or overloaded → API code LLM_UNAVAILABLE. */
export class LlmUnavailableError extends Error {
  constructor(message: string, readonly cause?: unknown) {
    super(message);
    this.name = "LlmUnavailableError";
  }
}

/** Output failed schema validation after the repair retry → LLM_INVALID_OUTPUT. */
export class LlmValidationError extends Error {
  constructor(message: string, readonly issues: unknown) {
    super(message);
    this.name = "LlmValidationError";
  }
}

/** Call exceeded its time budget → API code TIMEOUT. */
export class LlmTimeoutError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "LlmTimeoutError";
  }
}

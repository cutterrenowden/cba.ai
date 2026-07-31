export class ValidationError extends Error {
  constructor(
    message: string,
    public readonly code: string,
  ) {
    super(message);
    this.name = "ValidationError";
  }
}

export function assertNonNegative(value: number, field: string): void {
  if (value < 0) {
    throw new ValidationError(
      `${field} cannot be negative (${value})`,
      "negative_value",
    );
  }
}

export function assertProbability(value: number, field: string): void {
  if (value < 0 || value > 1) {
    throw new ValidationError(
      `${field} must be between 0 and 1 (got ${value})`,
      "invalid_probability",
    );
  }
}

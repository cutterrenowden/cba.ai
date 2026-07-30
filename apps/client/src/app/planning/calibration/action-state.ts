/**
 * Form state for the calibration parameter actions. Separate from
 * `./actions` because that module carries a module-level `"use server"`
 * directive and may only export async functions (see the analysis detail
 * pages' action-state module for the full rationale).
 */
import type { ApiError } from "@cba/contracts";

export type ParameterActionState = {
  status: "idle" | "success" | "error";
  formError?: ApiError;
  /** Short confirmation sentence shown after a successful action. */
  message?: string;
};

export const initialParameterActionState: ParameterActionState = { status: "idle" };

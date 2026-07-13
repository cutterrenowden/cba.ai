/**
 * Per-request context for backend API handlers, carried via AsyncLocalStorage
 * so helpers (session, error mapping) can enrich the single structured log
 * line emitted per request without threading arguments everywhere.
 */
import { AsyncLocalStorage } from "node:async_hooks";

export interface ApiRequestContext {
  requestId: string;
  companyId?: string;
  userId?: string;
  errorCode?: string;
}

export const apiRequestContext = new AsyncLocalStorage<ApiRequestContext>();

export function currentRequestContext(): ApiRequestContext | undefined {
  return apiRequestContext.getStore();
}

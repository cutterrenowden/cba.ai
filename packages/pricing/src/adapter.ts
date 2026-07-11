/**
 * Stable adapter between the docs-agents pricing snapshot and the planning
 * engine. The cost engine consumes PricingResult; it never reads the
 * docs-agents files directly, so the docs-agents tool can evolve without
 * touching engine code.
 *
 * Failure policy mirrors docs-agents' own graceful degradation: a missing or
 * invalid snapshot yields { available: false } and the caller falls back to
 * configured blended rates plus a PRICING_UNAVAILABLE-style warning.
 */
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

import { PricingSnapshotFileSchema, type PricingModel, type PricingResult } from "./types.js";

const DEFAULT_STALE_AFTER_DAYS = 14;

const defaultSnapshotPath = join(
  dirname(fileURLToPath(import.meta.url)),
  "..", "..", "..",
  "tools", "docs-agents", "data", "pricing-snapshot.json",
);

export interface LoadPricingOptions {
  /** Override the snapshot file location (or set PRICING_SNAPSHOT_PATH). */
  snapshotPath?: string;
  staleAfterDays?: number;
  /** Injected for deterministic staleness tests. */
  now?: Date;
}

export function loadPricingTable(options: LoadPricingOptions = {}): PricingResult {
  const path = options.snapshotPath ?? process.env.PRICING_SNAPSHOT_PATH ?? defaultSnapshotPath;
  const staleAfterDays = options.staleAfterDays ?? DEFAULT_STALE_AFTER_DAYS;
  const now = options.now ?? new Date();

  let raw: string;
  try {
    raw = readFileSync(path, "utf8");
  } catch (err) {
    return { available: false, reason: `Pricing snapshot not readable at ${path}: ${message(err)}` };
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch (err) {
    return { available: false, reason: `Pricing snapshot is not valid JSON: ${message(err)}` };
  }

  const snapshot = PricingSnapshotFileSchema.safeParse(parsed);
  if (!snapshot.success) {
    return { available: false, reason: `Pricing snapshot failed validation: ${snapshot.error.issues[0]?.message ?? "unknown issue"}` };
  }

  const models: PricingModel[] = [];
  for (const [provider, providerModels] of Object.entries(snapshot.data.providers)) {
    for (const model of providerModels) {
      models.push({
        id: model.id,
        name: model.name,
        provider,
        inputPer1M: model.inputPer1M,
        outputPer1M: model.outputPer1M,
        contextLength: model.contextLength,
      });
    }
  }

  const fetchedAtMs = Date.parse(snapshot.data.fetchedAt);
  const ageMs = Number.isNaN(fetchedAtMs) ? Number.POSITIVE_INFINITY : now.getTime() - fetchedAtMs;
  const isStale = ageMs > staleAfterDays * 24 * 60 * 60 * 1000;

  return {
    available: true,
    fetchedAt: snapshot.data.fetchedAt,
    source: snapshot.data.source,
    staleAfterDays,
    isStale,
    models,
  };
}

export function findModel(result: PricingResult, modelId: string): PricingModel | null {
  if (!result.available) return null;
  return result.models.find((m) => m.id === modelId) ?? null;
}

function message(err: unknown): string {
  return err instanceof Error ? err.message : String(err);
}

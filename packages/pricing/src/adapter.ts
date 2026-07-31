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
import { readFileSync, statSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

import { PricingSnapshotFileSchema, type PricingModel, type PricingResult } from "./types";
import type { z } from "zod";

type PricingSnapshotFile = z.infer<typeof PricingSnapshotFileSchema>;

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

/**
 * Parsed-snapshot memo, keyed by path and invalidated on file mtime change.
 * The read + JSON.parse + Zod validation ran synchronously on EVERY metered
 * LLM call (usage.ts) — a blocking event-loop disk read per profiled work
 * item (rescue RC6). Staleness is still computed per call from `now`.
 */
const snapshotCache = new Map<
  string,
  { mtimeMs: number; value: { data: PricingSnapshotFile } | { reason: string } }
>();

function readSnapshot(path: string): { data: PricingSnapshotFile } | { reason: string } {
  let mtimeMs: number;
  try {
    mtimeMs = statSync(path).mtimeMs;
  } catch (err) {
    return { reason: `Pricing snapshot not readable at ${path}: ${message(err)}` };
  }
  const cached = snapshotCache.get(path);
  if (cached && cached.mtimeMs === mtimeMs) return cached.value;

  let value: { data: PricingSnapshotFile } | { reason: string };
  try {
    const parsed = JSON.parse(readFileSync(path, "utf8"));
    const snapshot = PricingSnapshotFileSchema.safeParse(parsed);
    value = snapshot.success
      ? { data: snapshot.data }
      : { reason: `Pricing snapshot failed validation: ${snapshot.error.issues[0]?.message ?? "unknown issue"}` };
  } catch (err) {
    value =
      err instanceof SyntaxError
        ? { reason: `Pricing snapshot is not valid JSON: ${message(err)}` }
        : { reason: `Pricing snapshot not readable at ${path}: ${message(err)}` };
  }
  snapshotCache.set(path, { mtimeMs, value });
  return value;
}

export function loadPricingTable(options: LoadPricingOptions = {}): PricingResult {
  const path = options.snapshotPath ?? process.env.PRICING_SNAPSHOT_PATH ?? defaultSnapshotPath;
  const staleAfterDays = options.staleAfterDays ?? DEFAULT_STALE_AFTER_DAYS;
  const now = options.now ?? new Date();

  const loaded = readSnapshot(path);
  if ("reason" in loaded) {
    return { available: false, reason: loaded.reason };
  }
  const snapshot = { data: loaded.data };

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

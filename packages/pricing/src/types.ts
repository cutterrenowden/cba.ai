import { z } from "zod";

/**
 * Shape of tools/docs-agents/data/pricing-snapshot.json, produced by the
 * docs-agents pricing fetcher. The adapter validates rather than trusts it:
 * the file is written by a separate tool and may be absent or stale.
 */
export const SnapshotModelSchema = z.object({
  id: z.string(),
  name: z.string(),
  inputPer1M: z.number().nullable(),
  outputPer1M: z.number().nullable(),
  contextLength: z.number().nullable(),
  created: z.number(),
});

export const PricingSnapshotFileSchema = z.object({
  fetchedAt: z.string(),
  source: z.string(),
  providers: z.record(z.array(SnapshotModelSchema)),
  popular: z.array(SnapshotModelSchema).optional(),
});
export type PricingSnapshotFile = z.infer<typeof PricingSnapshotFileSchema>;

/** One model row in the normalized pricing table. Prices in USD per 1M tokens. */
export interface PricingModel {
  id: string;
  name: string;
  provider: string;
  inputPer1M: number | null;
  outputPer1M: number | null;
  contextLength: number | null;
}

export interface PricingTable {
  available: true;
  fetchedAt: string;
  source: string;
  /** Days after which the snapshot is considered stale. */
  staleAfterDays: number;
  isStale: boolean;
  models: PricingModel[];
}

export interface PricingUnavailable {
  available: false;
  reason: string;
}

export type PricingResult = PricingTable | PricingUnavailable;

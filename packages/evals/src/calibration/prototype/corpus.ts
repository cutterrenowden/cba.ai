/**
 * Corpus loader for the short-horizon prototype. Reads the immutable
 * calibration corpus (v2: finalized outputTokens column). Read-only.
 */
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

import type { CorpusObservation, CorpusRef } from "./short-horizon";

const HERE = dirname(fileURLToPath(import.meta.url));

export const CORPUS_V2_PATH = join(
  HERE,
  "..",
  "..",
  "..",
  "results",
  "calibration",
  "corpus-v2.json",
);

/** Corpus rows carry more fields than the model consumes; keep them. */
export type RawCorpusObservation = CorpusObservation & {
  repositoryLinesOfCode: number;
  repositoryPackages: number;
  monorepo: boolean;
  taskCompleted: boolean;
};

export interface RawCorpus extends CorpusRef {
  corpusVersion: string;
  observations: RawCorpusObservation[];
}

export function loadCorpusV2(path: string = CORPUS_V2_PATH): RawCorpus {
  const parsed = JSON.parse(readFileSync(path, "utf8")) as RawCorpus;
  if (!Array.isArray(parsed.observations) || parsed.observations.length === 0) {
    throw new Error(`corpus at ${path} has no observations`);
  }
  return parsed;
}

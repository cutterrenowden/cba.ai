/**
 * PUBLIC SOFTWARE-AGENT RUN DATA.
 *
 *   sources.ts   the registry, the verification gate, and the research plan
 *   adapters.ts  parsers that are written, tested, and gated shut
 *
 * NOTHING IS IMPORTED TODAY. Every source carries
 * `unverified_model_knowledge`, `sourceIsImportable` returns false for all of
 * them, and `importPublicRuns` refuses with the reason. See the header of
 * `sources.ts` for why that is the accurate state rather than an unfinished
 * one.
 */
export * from "./sources";
export * from "./adapters";

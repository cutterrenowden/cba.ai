/**
 * Layer 1's seven stages, and the vocabulary they record provenance in.
 *
 * `constants.ts` is deliberately NOT re-exported here: `MIN_AGENT_HOURS_PER_AI_ITEM`
 * is already public through `ai-usage.ts`, which `timeline.ts` imports it
 * from, and a package that `export *`s both modules would see the same name
 * twice. One public path, one definition.
 */
export * from "./provenance";
export * from "./project-classification";
export * from "./repository-classification";
export * from "./engineering-effort";
export * from "./ai-suitability";
export * from "./execution-plan";
export * from "./agent-intensity";
export * from "./token-burn";
export * from "./pipeline";

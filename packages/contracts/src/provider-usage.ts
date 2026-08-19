/**
 * PROVIDER-NEUTRAL EXECUTION RECORDS — the same task, run by different agents,
 * compared without pretending their numbers mean the same thing.
 *
 * ===========================================================================
 * THE PROBLEM THIS FILE EXISTS FOR
 * ===========================================================================
 *
 * ARCHITECT forecasts token consumption. To check a forecast against reality it
 * is not enough to run one agent — a single provider's number tells you what
 * that provider did, not whether the forecast describes agentic coding work. So
 * the same frozen task has to be runnable by Claude Code and by an OpenAI
 * coding agent, and their results have to land in one comparable shape.
 *
 * The trap is that "comparable shape" usually means "flatten everything into
 * input/output and move on", and that is wrong in a way that is invisible
 * afterwards. The two providers do not decompose usage the same way, and one of
 * the differences is not a naming difference but an ARITHMETIC one:
 *
 *   ANTHROPIC — the categories are DISJOINT. `input_tokens`,
 *   `cache_creation_input_tokens`, `cache_read_input_tokens` and
 *   `output_tokens` are four separate quantities and the total is their sum.
 *
 *   OPENAI — the details are NESTED. The total is `input_tokens +
 *   output_tokens`; `cached_tokens` is a SUBSET of `input_tokens` and
 *   `reasoning_tokens` is a SUBSET of `output_tokens`. Adding them to the total
 *   double counts.
 *
 * A schema that stored `cachedInputTokens` for both and summed the same way
 * would silently inflate every OpenAI total by its cache hits and its reasoning
 * tokens. That error is undetectable downstream: it produces a plausible number
 * that makes one provider look more expensive than it was. So `composition` is
 * a REQUIRED field, the arithmetic check below branches on it, and a record
 * that does not close under its own declared rule fails validation.
 *
 * ===========================================================================
 * WHAT IS COMPARABLE, AND WHAT IS ONLY ONE PROVIDER'S
 * ===========================================================================
 *
 * Three quantities are comparable across every provider, and they are the only
 * ones a chart may put side by side:
 *
 *   billedInputTokens   everything charged at an input rate
 *   billedOutputTokens  everything charged at an output rate
 *   totalTokens         their sum — the quantity a forecast is scored against
 *
 * Everything below that is a DETAIL, and details are optional per provider and
 * ABSENT rather than zero where a provider has no such concept:
 *
 *   uncachedInputTokens    both
 *   cachedInputReadTokens  both (Anthropic `cache_read_input_tokens`,
 *                          OpenAI `input_tokens_details.cached_tokens`)
 *   cacheWriteTokens       ANTHROPIC ONLY. OpenAI does not bill a cache write,
 *                          so the field is absent — a zero would read as "it
 *                          wrote no cache", which is a measurement, and nobody
 *                          measured that.
 *   reasoningTokens        OPENAI ONLY, and a SUBSET of output. Anthropic bills
 *                          extended thinking inside `output_tokens` with no
 *                          separate figure, so the field is absent rather than
 *                          zero for the same reason.
 *
 * `comparabilityNotes` carries those asymmetries in prose, on the record, so a
 * reader six months from now does not have to rediscover them.
 *
 * ===========================================================================
 * RAW IS KEPT VERBATIM
 * ===========================================================================
 *
 * `rawCategories` holds the provider's own key names and numbers, exactly as
 * they arrived. Normalisation is lossy by construction and this is the audit
 * trail: if the mapping above turns out to be wrong, every affected record can
 * be recomputed from what the provider actually said, instead of being thrown
 * away. There is no field here for a prompt, a completion, a header or a key.
 */
import { z } from "zod";

const tokenCount = z.number().int().nonnegative();
const usd = z.number().finite().nonnegative();

/** Relative slack when a usage block is checked against its own composition. */
export const PROVIDER_USAGE_SUM_TOLERANCE = 0.001;

// ---------------------------------------------------------------------------
// Who ran it
// ---------------------------------------------------------------------------

/**
 * Providers this harness can execute a benchmark task against.
 *
 * An enum rather than a free string: every provider needs a declared token
 * composition rule and a usage parser, and a provider nobody wrote those for
 * cannot produce a valid record. A new provider is a code change, deliberately.
 */
export const AgentProviderSchema = z.enum(["anthropic", "openai"]);
export type AgentProvider = z.infer<typeof AgentProviderSchema>;

/**
 * How a provider's usage numbers relate to each other.
 *
 * `disjoint` — every category is separate; the total is their sum.
 * `nested_details` — the total is input + output, and the detail fields are
 *   subsets of one of those two rather than additional to them.
 */
export const TokenCompositionSchema = z.enum(["disjoint", "nested_details"]);
export type TokenComposition = z.infer<typeof TokenCompositionSchema>;

/** The composition rule per provider. Stated once; nothing else may guess it. */
export const PROVIDER_TOKEN_COMPOSITION: Record<AgentProvider, TokenComposition> = {
  anthropic: "disjoint",
  openai: "nested_details",
};

/**
 * WHO executed, at what version.
 *
 * Model and framework are separate axes and both matter: the same model behind
 * two scaffolds produces different token totals, and a record that named only
 * one of them could not be reproduced. `modelVersion` is nullable because some
 * providers fold the version into the id (`claude-sonnet-5`) and others return
 * a dated snapshot id alongside a floating alias — null means the provider
 * published no separate version, NOT that nobody looked.
 */
export const AgentIdentitySchema = z
  .object({
    provider: AgentProviderSchema,
    /** The id as the caller REQUESTED it. */
    modelId: z.string().min(1).max(160),
    /**
     * The id the provider RESOLVED it to, when it reports one. A request for a
     * floating alias that served a dated snapshot is two different facts, and a
     * record carrying only the alias cannot be reproduced later.
     */
    resolvedModelId: z.string().min(1).max(160).nullable(),
    modelVersion: z.string().min(1).max(80).nullable(),
    /** The scaffold: `claude-code`, `openai-agents-sdk`, and so on. */
    agentFramework: z.string().min(1).max(120),
    agentFrameworkVersion: z.string().min(1).max(60),
  })
  .strict();
export type AgentIdentity = z.infer<typeof AgentIdentitySchema>;

// ---------------------------------------------------------------------------
// Usage
// ---------------------------------------------------------------------------

/** One category exactly as the provider named it. Never renamed, never merged. */
export const RawUsageCategorySchema = z
  .object({
    /** The provider's own key, verbatim (`cache_creation_input_tokens`). */
    providerKey: z.string().min(1).max(120),
    tokens: tokenCount,
    /**
     * Which normalised field this fed, or `unmapped` when the harness did not
     * recognise it. `unmapped` is expected as providers add categories, and it
     * is recorded rather than dropped so a later reader can see that something
     * arrived which this version did not understand.
     */
    mapsTo: z.enum([
      "uncached_input",
      "cached_input_read",
      "cache_write",
      "output",
      "reasoning",
      "total",
      "unmapped",
    ]),
    /**
     * True when this category is a SUBSET of another rather than an addend.
     * The reason an OpenAI total does not double count its cache hits.
     */
    isSubsetOfAnother: z.boolean(),
  })
  .strict();
export type RawUsageCategory = z.infer<typeof RawUsageCategorySchema>;

export const ProviderTokenUsageSchema = z
  .object({
    provider: AgentProviderSchema,
    composition: TokenCompositionSchema,

    // ---- comparable across providers; the only figures a chart may align ----
    /** Everything billed at an input rate, however the provider subdivides it. */
    billedInputTokens: tokenCount,
    /** Everything billed at an output rate, reasoning included where it exists. */
    billedOutputTokens: tokenCount,
    /** billedInput + billedOutput. What a forecast is scored against. */
    totalTokens: tokenCount,

    // ---- details; absent where a provider has no such concept --------------
    uncachedInputTokens: tokenCount.optional(),
    cachedInputReadTokens: tokenCount.optional(),
    /** Anthropic only. Absent for providers that do not bill a cache write. */
    cacheWriteTokens: tokenCount.optional(),
    /** OpenAI only, and a subset of `billedOutputTokens`. */
    reasoningTokens: tokenCount.optional(),

    /** The provider's own categories, verbatim. */
    rawCategories: z.array(RawUsageCategorySchema).max(40),
    /**
     * Asymmetries a reader must know before comparing this with another
     * provider's row. Required to be non-empty for any provider whose detail
     * set differs from another's — which, today, is all of them.
     */
    comparabilityNotes: z.array(z.string().min(1).max(600)).max(20),
  })
  .strict()
  .superRefine((value, ctx) => {
    const issue = (path: (string | number)[], message: string) =>
      ctx.addIssue({ code: z.ZodIssueCode.custom, path, message });
    const slack = Math.max(1, value.totalTokens * PROVIDER_USAGE_SUM_TOLERANCE);

    if (value.composition !== PROVIDER_TOKEN_COMPOSITION[value.provider]) {
      issue(
        ["composition"],
        `provider "${value.provider}" composes usage as "${PROVIDER_TOKEN_COMPOSITION[value.provider]}" but this record says "${value.composition}"; the composition rule is a property of the provider, not a choice`,
      );
    }

    if (Math.abs(value.billedInputTokens + value.billedOutputTokens - value.totalTokens) > slack) {
      issue(
        ["totalTokens"],
        `billedInputTokens ${value.billedInputTokens} + billedOutputTokens ${value.billedOutputTokens} does not equal totalTokens ${value.totalTokens}`,
      );
    }

    // The detail fields, checked under the DECLARED rule. This branch is the
    // whole reason `composition` is stored rather than assumed.
    const inputParts = [
      value.uncachedInputTokens,
      value.cachedInputReadTokens,
      value.cacheWriteTokens,
    ].filter((n): n is number => typeof n === "number");

    if (value.composition === "disjoint") {
      if (inputParts.length > 0) {
        const sum = inputParts.reduce((a, b) => a + b, 0);
        // A partial breakdown may fall short; it may never exceed.
        if (sum > value.billedInputTokens + slack) {
          issue(
            ["uncachedInputTokens"],
            `the input details sum to ${sum}, more than billedInputTokens ${value.billedInputTokens}; under a disjoint composition they are addends and cannot exceed their total`,
          );
        }
      }
      if (value.reasoningTokens !== undefined) {
        issue(
          ["reasoningTokens"],
          "a disjoint-composition provider reports no separate reasoning figure; extended thinking is billed inside output_tokens, and recording a number here would invent a measurement nobody took",
        );
      }
    } else {
      // Nested: each detail is a subset of its parent, never an addend.
      if (
        value.cachedInputReadTokens !== undefined &&
        value.cachedInputReadTokens > value.billedInputTokens + slack
      ) {
        issue(
          ["cachedInputReadTokens"],
          `cachedInputReadTokens ${value.cachedInputReadTokens} exceeds billedInputTokens ${value.billedInputTokens}, but under a nested composition it is a subset of it`,
        );
      }
      if (
        value.reasoningTokens !== undefined &&
        value.reasoningTokens > value.billedOutputTokens + slack
      ) {
        issue(
          ["reasoningTokens"],
          `reasoningTokens ${value.reasoningTokens} exceeds billedOutputTokens ${value.billedOutputTokens}, but under a nested composition it is a subset of it`,
        );
      }
      if (value.cacheWriteTokens !== undefined) {
        issue(
          ["cacheWriteTokens"],
          "this provider does not bill a separate cache write, so there is no such quantity to record; absent is the honest value, and zero would read as a measured nothing",
        );
      }
      if (
        value.uncachedInputTokens !== undefined &&
        value.cachedInputReadTokens !== undefined &&
        Math.abs(value.uncachedInputTokens + value.cachedInputReadTokens - value.billedInputTokens) >
          slack
      ) {
        issue(
          ["uncachedInputTokens"],
          `uncachedInputTokens + cachedInputReadTokens does not reconstruct billedInputTokens ${value.billedInputTokens}; under a nested composition the cached figure is carved OUT of the input total, not added to it`,
        );
      }
    }

    // Raw categories that are subsets must not be counted as addends.
    const addends = value.rawCategories.filter(
      (row) => !row.isSubsetOfAnother && row.mapsTo !== "total" && row.mapsTo !== "unmapped",
    );
    if (addends.length > 0) {
      const sum = addends.reduce((a, row) => a + row.tokens, 0);
      if (sum > value.totalTokens + slack) {
        issue(
          ["rawCategories"],
          `the raw categories marked as addends sum to ${sum}, more than totalTokens ${value.totalTokens}; a category that is a subset of another must be marked isSubsetOfAnother`,
        );
      }
    }

    if (value.comparabilityNotes.length === 0) {
      issue(
        ["comparabilityNotes"],
        "no comparability notes are recorded; every provider's detail set differs from every other's, and a record that states none is asserting an equivalence it has not checked",
      );
    }
  });
export type ProviderTokenUsage = z.infer<typeof ProviderTokenUsageSchema>;

// ---------------------------------------------------------------------------
// Cost
// ---------------------------------------------------------------------------

/**
 * What a run cost, and where the number came from.
 *
 * `snapshotId` is required whenever a rate was applied, because a cost computed
 * from a rate card is a CALCULATION whose inputs change without notice. A
 * record that says "$4.50" and cannot say which rate card produced it is not
 * reproducible, and re-deriving it a year later would silently use today's
 * prices for last year's run.
 */
export const ProviderCostSchema = z
  .object({
    /**
     * Null when no rate card covered this model. Absent cost is a supported
     * outcome; an invented one is not.
     */
    amountUsd: usd.nullable(),
    basis: z.enum([
      /** The provider's own reported cost for the session. */
      "provider_reported",
      /** Computed here, from a pinned rate snapshot. */
      "rate_snapshot",
      /** An invoice. Supersedes everything else. */
      "provider_invoice",
      /** No rate covered this model; nothing was computed. */
      "unpriced",
    ]),
    /** Identifies the rate card. Required when `basis` is `rate_snapshot`. */
    snapshotId: z.string().min(1).max(120).nullable(),
    /** When those rates were captured. */
    snapshotCapturedAt: z.string().min(4).max(40).nullable(),
    notes: z.array(z.string().max(600)).max(10).optional(),
  })
  .strict()
  .superRefine((value, ctx) => {
    if (value.basis === "rate_snapshot" && (value.snapshotId === null || value.amountUsd === null)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["snapshotId"],
        message:
          "a cost claiming to come from a rate snapshot must name the snapshot and carry an amount; a rate-derived figure whose rate card is unknown cannot be reproduced or corrected",
      });
    }
    if (value.basis === "unpriced" && value.amountUsd !== null) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["amountUsd"],
        message: "basis is `unpriced` but an amount is recorded; one of the two is wrong",
      });
    }
  });
export type ProviderCost = z.infer<typeof ProviderCostSchema>;

// ---------------------------------------------------------------------------
// One execution
// ---------------------------------------------------------------------------

/**
 * ONE PROVIDER'S EXECUTION OF ONE FROZEN TASK.
 *
 * Everything needed to compare it with another provider's execution of the same
 * task, and everything needed to refuse the comparison when the two were not
 * really run the same way. `configurationDifferences` is the second of those:
 * where the providers could not be given identical tooling, the difference is
 * NAMED here rather than smoothed over, so a reader can decide whether the
 * comparison survives it.
 */
export const ProviderExecutionSchema = z
  .object({
    runId: z.string().min(1).max(120),
    taskId: z.string().min(1).max(120),
    repositoryId: z.string().min(1).max(120),
    /** The commit both providers started from. Identical or it is not a comparison. */
    startingCommitSha: z.string().min(7).max(40),
    /** Which repetition of this task, for this provider. 1-based. */
    repetitionIndex: z.number().int().min(1).max(100),

    identity: AgentIdentitySchema,
    usage: ProviderTokenUsageSchema,
    cost: ProviderCostSchema,

    /** Wall clock, start to finish. */
    elapsedHours: z.number().finite().nonnegative(),
    /** Time an agent was actually running, which is smaller under concurrency. */
    activeAgentHours: z.number().finite().nonnegative(),

    /** Did the deterministic acceptance commands pass? Null when none ran. */
    acceptancePassed: z.boolean().nullable(),
    /** 0-1, from the merged deterministic and independent verdicts. */
    completedScopeFraction: z.number().finite().min(0).max(1),
    /** The independent evaluator's verdict. Null when it produced none. */
    evaluatorTaskCompleted: z.boolean().nullable(),

    /** How many model responses were counted, and by what mechanism. */
    measuredRequestCount: z.number().int().nonnegative(),
    measurementSource: z.literal("direct_api_response"),

    /**
     * Where this provider's setup could NOT match the others, stated rather
     * than elided. Empty is a claim of full equivalence and is allowed only
     * when it is true.
     */
    configurationDifferences: z.array(z.string().min(1).max(600)).max(20),
  })
  .strict();
export type ProviderExecution = z.infer<typeof ProviderExecutionSchema>;

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

/**
 * May these two executions be compared?
 *
 * Same repository, same commit, same task. Anything else is two different
 * experiments, and the interesting failure is comparing a run of the task at
 * commit A with a run at commit B and reading the difference as a model
 * difference.
 */
export function executionsAreComparable(
  a: ProviderExecution,
  b: ProviderExecution,
): { comparable: boolean; reasons: string[] } {
  const reasons: string[] = [];
  if (a.taskId !== b.taskId) reasons.push(`different tasks: ${a.taskId} vs ${b.taskId}`);
  if (a.repositoryId !== b.repositoryId) {
    reasons.push(`different repositories: ${a.repositoryId} vs ${b.repositoryId}`);
  }
  if (a.startingCommitSha !== b.startingCommitSha) {
    reasons.push(
      `different starting commits: ${a.startingCommitSha.slice(0, 12)} vs ${b.startingCommitSha.slice(0, 12)} — a token difference between two commits is not a model difference`,
    );
  }
  return { comparable: reasons.length === 0, reasons };
}

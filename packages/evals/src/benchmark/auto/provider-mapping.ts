/**
 * MAPPING EACH PROVIDER'S USAGE INTO THE COMPARABLE SHAPE.
 *
 * `@cba/contracts`'s `ProviderTokenUsage` says what the comparable shape IS and
 * refuses one whose arithmetic does not close. This module is the other half:
 * how each provider's own numbers get there, and what is lost on the way.
 *
 * ===========================================================================
 * THE ONE THING THAT MUST NOT BE GOT WRONG
 * ===========================================================================
 *
 * The two providers do not decompose usage the same way, and the difference is
 * arithmetic rather than cosmetic:
 *
 *   ANTHROPIC   input_tokens, cache_creation_input_tokens,
 *               cache_read_input_tokens and output_tokens are DISJOINT.
 *               total = all four added.
 *
 *   OPENAI      total = input_tokens + output_tokens.
 *               input_tokens_details.cached_tokens is INSIDE input_tokens.
 *               output_tokens_details.reasoning_tokens is INSIDE output_tokens.
 *
 * Treating OpenAI's details as addends inflates its total by its cache hits and
 * its reasoning tokens — silently, plausibly, and in the direction that makes
 * one provider look more expensive than it was. Every mapper here therefore
 * declares its composition, and the contract re-checks it.
 *
 * ===========================================================================
 * WHAT IS LOST IS WRITTEN DOWN
 * ===========================================================================
 *
 * Two categories exist on exactly one side:
 *
 *   cache WRITE      Anthropic bills it; OpenAI does not have the concept.
 *   reasoning tokens OpenAI reports them; Anthropic bills extended thinking
 *                    inside output_tokens with no separate figure.
 *
 * Neither is zero-filled on the side that lacks it. A zero is a measurement,
 * and nobody measured it. They are absent, and `comparabilityNotes` says so on
 * every record so the asymmetry survives being read a year later.
 */
import {
  PROVIDER_TOKEN_COMPOSITION,
  type AgentProvider,
  type ProviderTokenUsage,
  type RawUsageCategory,
} from "@cba/contracts";

/** Anthropic's four disjoint categories, as the stream reports them. */
export interface AnthropicUsageInput {
  uncachedInputTokens: number;
  cacheCreationInputTokens: number;
  cacheReadInputTokens: number;
  outputTokens: number;
}

/**
 * OpenAI's usage block, as the Responses API reports it.
 *
 * Field names match the wire format deliberately. A mapper whose input is
 * already renamed cannot be checked against the API documentation by reading
 * it, and this is the file where that check matters most.
 */
export interface OpenAiUsageInput {
  input_tokens: number;
  output_tokens: number;
  total_tokens?: number;
  input_tokens_details?: { cached_tokens?: number };
  output_tokens_details?: { reasoning_tokens?: number };
}

const ANTHROPIC_NOTES = [
  "Anthropic reports four DISJOINT token categories; the total is their sum.",
  "`cacheWriteTokens` is Anthropic-only. Providers that do not bill a cache write leave the field absent rather than zero, so a comparison cannot read a structural gap as a measured nothing.",
  "No separate reasoning figure exists: extended thinking is billed inside `output_tokens`, so a per-provider reasoning comparison against OpenAI is not available in either direction.",
];

const OPENAI_NOTES = [
  "OpenAI reports NESTED details: the total is input + output, `cached_tokens` is a subset of input, and `reasoning_tokens` is a subset of output. They are not added to the total.",
  "`reasoningTokens` is OpenAI-only and is already inside `billedOutputTokens`. Anthropic publishes no equivalent, so this column is present for one provider and absent for the other by construction.",
  "No cache-write category exists: OpenAI's prompt caching is automatic and not billed as a separate write, so `cacheWriteTokens` is absent rather than zero.",
];

/** Map Anthropic's disjoint categories into the comparable shape. */
export function anthropicTokenUsage(input: AnthropicUsageInput): ProviderTokenUsage {
  const billedInputTokens =
    input.uncachedInputTokens + input.cacheCreationInputTokens + input.cacheReadInputTokens;
  const rawCategories: RawUsageCategory[] = [
    { providerKey: "input_tokens", tokens: input.uncachedInputTokens, mapsTo: "uncached_input", isSubsetOfAnother: false },
    { providerKey: "cache_creation_input_tokens", tokens: input.cacheCreationInputTokens, mapsTo: "cache_write", isSubsetOfAnother: false },
    { providerKey: "cache_read_input_tokens", tokens: input.cacheReadInputTokens, mapsTo: "cached_input_read", isSubsetOfAnother: false },
    { providerKey: "output_tokens", tokens: input.outputTokens, mapsTo: "output", isSubsetOfAnother: false },
  ];

  return {
    provider: "anthropic",
    composition: PROVIDER_TOKEN_COMPOSITION.anthropic,
    billedInputTokens,
    billedOutputTokens: input.outputTokens,
    totalTokens: billedInputTokens + input.outputTokens,
    uncachedInputTokens: input.uncachedInputTokens,
    cachedInputReadTokens: input.cacheReadInputTokens,
    cacheWriteTokens: input.cacheCreationInputTokens,
    // reasoningTokens deliberately absent — see ANTHROPIC_NOTES.
    rawCategories,
    comparabilityNotes: ANTHROPIC_NOTES,
  };
}

/**
 * Map OpenAI's nested block into the comparable shape.
 *
 * `uncachedInputTokens` is DERIVED (`input_tokens - cached_tokens`) rather than
 * read, because OpenAI does not publish it and the alternative — leaving it
 * absent — would make the one field both providers can fill unusable for
 * comparison. The derivation is safe precisely because the composition is
 * nested, and it is refused below when the numbers say otherwise.
 */
export function openAiTokenUsage(input: OpenAiUsageInput): {
  usage: ProviderTokenUsage;
  problems: string[];
} {
  const problems: string[] = [];
  const cached = input.input_tokens_details?.cached_tokens;
  const reasoning = input.output_tokens_details?.reasoning_tokens;

  if (typeof cached === "number" && cached > input.input_tokens) {
    problems.push(
      `cached_tokens ${cached} exceeds input_tokens ${input.input_tokens}; under OpenAI's nested composition the cached figure is carved out of the input total, so one of the two is wrong and neither was adjusted to fit`,
    );
  }
  if (typeof reasoning === "number" && reasoning > input.output_tokens) {
    problems.push(
      `reasoning_tokens ${reasoning} exceeds output_tokens ${input.output_tokens}; reasoning is a subset of output and cannot be larger than it`,
    );
  }

  const total = input.input_tokens + input.output_tokens;
  if (typeof input.total_tokens === "number" && input.total_tokens !== total) {
    problems.push(
      `the provider reported total_tokens ${input.total_tokens} while input + output is ${total}; the composed figure was taken and the provider's own is recorded raw, because a total that disagrees with its parts is a fact about the response, not a rounding to smooth over`,
    );
  }

  const rawCategories: RawUsageCategory[] = [
    { providerKey: "input_tokens", tokens: input.input_tokens, mapsTo: "uncached_input", isSubsetOfAnother: false },
    { providerKey: "output_tokens", tokens: input.output_tokens, mapsTo: "output", isSubsetOfAnother: false },
  ];
  if (typeof cached === "number") {
    rawCategories.push({
      providerKey: "input_tokens_details.cached_tokens",
      tokens: cached,
      mapsTo: "cached_input_read",
      // The flag that stops this being added to the total.
      isSubsetOfAnother: true,
    });
  }
  if (typeof reasoning === "number") {
    rawCategories.push({
      providerKey: "output_tokens_details.reasoning_tokens",
      tokens: reasoning,
      mapsTo: "reasoning",
      isSubsetOfAnother: true,
    });
  }
  if (typeof input.total_tokens === "number") {
    rawCategories.push({
      providerKey: "total_tokens",
      tokens: input.total_tokens,
      mapsTo: "total",
      isSubsetOfAnother: true,
    });
  }

  const safeCached = typeof cached === "number" ? Math.min(cached, input.input_tokens) : undefined;

  return {
    problems,
    usage: {
      provider: "openai",
      composition: PROVIDER_TOKEN_COMPOSITION.openai,
      billedInputTokens: input.input_tokens,
      billedOutputTokens: input.output_tokens,
      totalTokens: total,
      ...(safeCached !== undefined
        ? {
            uncachedInputTokens: input.input_tokens - safeCached,
            cachedInputReadTokens: safeCached,
          }
        : { uncachedInputTokens: input.input_tokens }),
      ...(typeof reasoning === "number"
        ? { reasoningTokens: Math.min(reasoning, input.output_tokens) }
        : {}),
      // cacheWriteTokens deliberately absent — see OPENAI_NOTES.
      rawCategories,
      comparabilityNotes: OPENAI_NOTES,
    },
  };
}

/**
 * Differences between two providers' setups that a comparison must carry.
 *
 * Returned as sentences for `ProviderExecution.configurationDifferences`, whose
 * emptiness is a claim of full equivalence. The frozen task, the commit, the
 * acceptance commands and the scoring are identical by construction — what
 * cannot be identical is the scaffold, and this is where that is said.
 */
export function scaffoldDifferences(provider: AgentProvider): string[] {
  if (provider === "anthropic") return [];
  return [
    "Tooling is not identical: Claude Code exposes Read/Edit/Write/Bash/Grep/Glob through its own CLI, and an OpenAI agent reaches the same repository through a different tool surface. The task, repository, commit, acceptance commands and scoring are identical; the mechanism by which files are read and written is not.",
    "Turn accounting differs: `--max-turns` bounds a Claude Code session, and an OpenAI agent loop is bounded by its own iteration limit. Both are recorded, and neither is a like-for-like unit.",
    "Prompt caching is automatic and provider-controlled on both sides and is enforced by neither, so cache hit rates are an observation about the run rather than a configured condition of it.",
  ];
}

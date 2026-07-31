import type { ZodTypeAny, infer as ZodInfer } from "zod";

import { assertImplemented, type LlmDeploymentConfig } from "./deployment";
import { LlmValidationError } from "./errors";
import { createAnthropicProvider } from "./providers/anthropic";
import { createMockProvider, type MockResponder } from "./providers/mock";

export type { MockResponder } from "./providers/mock";

export interface LlmUsage {
  inputTokens: number;
  outputTokens: number;
}

export interface CompleteRequest<S extends ZodTypeAny> {
  system: string;
  user: string;
  /** Output contract; the raw response must parse against it. */
  schema: S;
  maxTokens?: number;
  temperature?: number;
  /** Milliseconds before the call is aborted. Default 60s. */
  timeoutMs?: number;
}

export interface CompleteResult<S extends ZodTypeAny> {
  parsed: ZodInfer<S>;
  raw: string;
  usage: LlmUsage;
  model: string;
  provider: string;
}

/**
 * Raw provider transport: returns text for a prompt. Providers implement
 * only this; schema validation and the repair retry live in LlmClient so
 * they behave identically across providers.
 */
export interface LlmProvider {
  readonly id: string;
  readonly model: string;
  generate(req: {
    system: string;
    user: string;
    maxTokens: number;
    temperature: number;
    timeoutMs: number;
  }): Promise<{ text: string; usage: LlmUsage }>;
}

export interface LlmClient {
  readonly config: LlmDeploymentConfig;
  complete<S extends ZodTypeAny>(req: CompleteRequest<S>): Promise<CompleteResult<S>>;
}

export interface CreateLlmClientOptions {
  /** Test hook: scripted responses for the mock provider. */
  mockResponder?: MockResponder;
  /** Test hook: inject a fetch implementation. */
  fetchImpl?: typeof fetch;
}

const DEFAULT_TIMEOUT_MS = 60_000;
const DEFAULT_MAX_TOKENS = 4096;

export function createLlmClient(
  config: LlmDeploymentConfig,
  options: CreateLlmClientOptions = {},
): LlmClient {
  assertImplemented(config);

  const provider: LlmProvider =
    config.provider === "mock"
      ? createMockProvider(config.model, options.mockResponder)
      : createAnthropicProvider(config, options.fetchImpl);

  return {
    config,
    async complete(req) {
      const generate = (user: string) =>
        provider.generate({
          system: req.system,
          user,
          maxTokens: req.maxTokens ?? DEFAULT_MAX_TOKENS,
          temperature: req.temperature ?? 0,
          timeoutMs: req.timeoutMs ?? DEFAULT_TIMEOUT_MS,
        });

      const first = await generate(req.user);
      const firstAttempt = tryParse(req.schema, first.text);
      if (firstAttempt.ok) {
        return {
          parsed: firstAttempt.value,
          raw: first.text,
          usage: first.usage,
          model: provider.model,
          provider: provider.id,
        };
      }

      // One repair retry: feed the validation errors back so the model can
      // correct its output. A second failure is a typed error, never a guess.
      const repairPrompt = [
        req.user,
        "",
        "Your previous response failed validation. Respond again with ONLY valid JSON matching the required schema.",
        `Previous response: ${truncate(first.text, 2000)}`,
        `Validation errors: ${truncate(JSON.stringify(firstAttempt.issues), 2000)}`,
      ].join("\n");

      const second = await generate(repairPrompt);
      const secondAttempt = tryParse(req.schema, second.text);
      const usage: LlmUsage = {
        inputTokens: first.usage.inputTokens + second.usage.inputTokens,
        outputTokens: first.usage.outputTokens + second.usage.outputTokens,
      };
      if (secondAttempt.ok) {
        return {
          parsed: secondAttempt.value,
          raw: second.text,
          usage,
          model: provider.model,
          provider: provider.id,
        };
      }

      throw new LlmValidationError(
        `LLM output failed schema validation after repair retry (provider ${provider.id}, model ${provider.model})`,
        secondAttempt.issues,
      );
    },
  };
}

type ParseAttempt<S extends ZodTypeAny> =
  | { ok: true; value: ZodInfer<S> }
  | { ok: false; issues: unknown };

function tryParse<S extends ZodTypeAny>(schema: S, text: string): ParseAttempt<S> {
  let json: unknown;
  try {
    json = JSON.parse(extractJson(text));
  } catch (err) {
    return { ok: false, issues: [{ message: `Response is not valid JSON: ${err instanceof Error ? err.message : String(err)}` }] };
  }
  const parsed = schema.safeParse(json);
  if (parsed.success) return { ok: true, value: parsed.data };
  return { ok: false, issues: parsed.error.issues };
}

/** Tolerate markdown code fences around otherwise-valid JSON. */
function extractJson(text: string): string {
  const trimmed = text.trim();
  const fenced = /^```(?:json)?\s*([\s\S]*?)\s*```$/m.exec(trimmed);
  return fenced ? fenced[1] : trimmed;
}

function truncate(text: string, max: number): string {
  return text.length <= max ? text : `${text.slice(0, max)}…`;
}

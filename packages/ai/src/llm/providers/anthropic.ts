import type { LlmProvider, LlmUsage } from "../client";
import type { LlmDeploymentConfig } from "../deployment";
import { LlmTimeoutError, LlmUnavailableError } from "../errors";

/**
 * Anthropic Messages API provider (managed mode: platform credentials from
 * a server-side environment variable, usage billed to our account).
 *
 * Plain fetch, no vendor SDK. The API key is resolved at call time from the
 * environment variable named by config.credentialsRef and is never logged
 * or echoed in errors.
 */
const ANTHROPIC_URL = "https://api.anthropic.com/v1/messages";
const ANTHROPIC_VERSION = "2023-06-01";

interface AnthropicResponse {
  content: Array<{ type: string; text?: string }>;
  usage?: { input_tokens?: number; output_tokens?: number };
}

/** Statuses worth one short retry: rate limit, overloaded, transient 5xx. */
const RETRYABLE_STATUSES = new Set([429, 500, 502, 503, 504, 529]);
const MAX_TRANSIENT_RETRIES = 2;
const RETRY_BASE_DELAY_MS = 1_000;

function retryDelayMs(response: Response, attempt: number): number {
  const retryAfter = Number(response.headers.get("retry-after"));
  if (Number.isFinite(retryAfter) && retryAfter > 0) {
    return Math.min(retryAfter * 1_000, 20_000);
  }
  return RETRY_BASE_DELAY_MS * 4 ** attempt;
}

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

export function createAnthropicProvider(
  config: LlmDeploymentConfig,
  fetchImpl: typeof fetch = fetch,
): LlmProvider {
  return {
    id: "anthropic",
    model: config.model,
    async generate(req) {
      const apiKey = process.env[config.credentialsRef];
      if (!apiKey) {
        throw new LlmUnavailableError(
          `Anthropic API key is not configured (expected env var ${config.credentialsRef})`,
        );
      }

      // Transient failures (429 rate limit, 529 overloaded, 5xx) get a
      // short bounded retry with backoff before surfacing: without it a
      // single blip mid-backlog failed an entire multi-minute analysis
      // (rescue RC6). Non-retryable statuses (400, 401...) throw at once.
      for (let attempt = 0; ; attempt += 1) {
        const controller = new AbortController();
        const timer = setTimeout(() => controller.abort(), req.timeoutMs);

        let response: Response;
        try {
          response = await fetchImpl(ANTHROPIC_URL, {
            method: "POST",
            signal: controller.signal,
            headers: {
              "content-type": "application/json",
              "x-api-key": apiKey,
              "anthropic-version": ANTHROPIC_VERSION,
            },
            body: JSON.stringify({
              model: config.model,
              max_tokens: req.maxTokens,
              temperature: req.temperature,
              system: req.system,
              messages: [{ role: "user", content: req.user }],
            }),
          });
        } catch (err) {
          if (err instanceof Error && err.name === "AbortError") {
            throw new LlmTimeoutError(`Anthropic call exceeded ${req.timeoutMs}ms`);
          }
          if (attempt < MAX_TRANSIENT_RETRIES) {
            await sleep(RETRY_BASE_DELAY_MS * 4 ** attempt);
            continue;
          }
          throw new LlmUnavailableError("Anthropic request failed", err);
        } finally {
          clearTimeout(timer);
        }

        if (!response.ok) {
          if (RETRYABLE_STATUSES.has(response.status) && attempt < MAX_TRANSIENT_RETRIES) {
            await response.body?.cancel().catch(() => undefined);
            await sleep(retryDelayMs(response, attempt));
            continue;
          }
          // Body may contain useful error type but never the key; keep it short.
          const body = truncate(await safeText(response), 500);
          throw new LlmUnavailableError(
            `Anthropic returned ${response.status}: ${body}`,
          );
        }

        const json = (await response.json()) as AnthropicResponse;
        const text = (json.content ?? [])
          .filter((block) => block.type === "text" && typeof block.text === "string")
          .map((block) => block.text)
          .join("");

        const usage: LlmUsage = {
          inputTokens: json.usage?.input_tokens ?? 0,
          outputTokens: json.usage?.output_tokens ?? 0,
        };

        return { text, usage };
      }
    },
  };
}

async function safeText(response: Response): Promise<string> {
  try {
    return await response.text();
  } catch {
    return "(unreadable body)";
  }
}

function truncate(text: string, max: number): string {
  return text.length <= max ? text : `${text.slice(0, max)}…`;
}

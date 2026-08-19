import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { z } from "zod";

import { createLlmClient } from "../client";
import type { LlmDeploymentConfig } from "../deployment";
import { LlmUnavailableError } from "../errors";

const config: LlmDeploymentConfig = {
  mode: "managed",
  provider: "anthropic",
  model: "claude-sonnet-4-5",
  credentialsRef: "ANTHROPIC_API_KEY_TEST",
};

const OutputSchema = z.object({ answer: z.string() });

function anthropicResponse(text: string) {
  return new Response(
    JSON.stringify({
      content: [{ type: "text", text }],
      usage: { input_tokens: 12, output_tokens: 7 },
    }),
    { status: 200, headers: { "content-type": "application/json" } },
  );
}

describe("anthropic provider (injected fetch, no real key or network)", () => {
  beforeEach(() => {
    process.env.ANTHROPIC_API_KEY_TEST = "test-key-not-real";
  });
  afterEach(() => {
    delete process.env.ANTHROPIC_API_KEY_TEST;
  });

  it("sends the Messages API shape and returns validated output with usage", async () => {
    const fetchImpl = vi.fn(async (_url: string | URL, init?: RequestInit) => {
      const body = JSON.parse(String(init?.body));
      expect(body.model).toBe("claude-sonnet-4-5");
      expect(body.system).toBe("system prompt");
      expect(body.messages[0]).toEqual({ role: "user", content: "user prompt" });
      const headers = init?.headers as Record<string, string>;
      expect(headers["x-api-key"]).toBe("test-key-not-real");
      return anthropicResponse(JSON.stringify({ answer: "hi" }));
    });

    const client = createLlmClient(config, { fetchImpl: fetchImpl as unknown as typeof fetch });
    const result = await client.complete({ system: "system prompt", user: "user prompt", schema: OutputSchema });
    expect(result.parsed).toEqual({ answer: "hi" });
    expect(result.usage).toEqual({ inputTokens: 12, outputTokens: 7 });
    expect(result.provider).toBe("anthropic");
  });

  it("maps non-retryable non-2xx to LlmUnavailableError without echoing the key", async () => {
    const fetchImpl = vi.fn(async () => new Response("bad request", { status: 400 }));
    const client = createLlmClient(config, { fetchImpl: fetchImpl as unknown as typeof fetch });
    const error = await client
      .complete({ system: "s", user: "u", schema: OutputSchema })
      .catch((e: unknown) => e);
    expect(error).toBeInstanceOf(LlmUnavailableError);
    expect((error as Error).message).not.toContain("test-key-not-real");
    expect(fetchImpl).toHaveBeenCalledTimes(1);
  });

  it("retries transient 529/429 with backoff and succeeds", async () => {
    let calls = 0;
    const fetchImpl = vi.fn(async () => {
      calls += 1;
      if (calls === 1) {
        return new Response("overloaded", { status: 529, headers: { "retry-after": "0" } });
      }
      return anthropicResponse(JSON.stringify({ answer: "recovered" }));
    });
    const client = createLlmClient(config, { fetchImpl: fetchImpl as unknown as typeof fetch });
    const result = await client.complete({ system: "s", user: "u", schema: OutputSchema });
    expect(result.parsed).toEqual({ answer: "recovered" });
    expect(fetchImpl).toHaveBeenCalledTimes(2);
  }, 15_000);

  it("fails with LlmUnavailableError when the key env var is missing", async () => {
    delete process.env.ANTHROPIC_API_KEY_TEST;
    const fetchImpl = vi.fn();
    const client = createLlmClient(config, { fetchImpl: fetchImpl as unknown as typeof fetch });
    await expect(
      client.complete({ system: "s", user: "u", schema: OutputSchema }),
    ).rejects.toBeInstanceOf(LlmUnavailableError);
    expect(fetchImpl).not.toHaveBeenCalled();
  });
});

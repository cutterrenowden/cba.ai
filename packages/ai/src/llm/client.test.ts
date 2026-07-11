import { describe, expect, it } from "vitest";
import { z } from "zod";

import { createLlmClient } from "./client.js";
import { assertImplemented, deploymentConfigFromEnv, LlmConfigError, type LlmDeploymentConfig } from "./deployment.js";
import { LlmValidationError } from "./errors.js";

const mockConfig: LlmDeploymentConfig = {
  mode: "managed",
  provider: "mock",
  model: "mock-model",
  credentialsRef: "none",
};

const OutputSchema = z.object({ answer: z.string(), score: z.number() });

describe("createLlmClient with mock provider", () => {
  it("returns Zod-validated output on the first attempt", async () => {
    const client = createLlmClient(mockConfig, {
      mockResponder: () => JSON.stringify({ answer: "ok", score: 0.9 }),
    });
    const result = await client.complete({ system: "sys", user: "hello", schema: OutputSchema });
    expect(result.parsed).toEqual({ answer: "ok", score: 0.9 });
    expect(result.provider).toBe("mock");
    expect(result.usage.inputTokens).toBeGreaterThan(0);
  });

  it("tolerates markdown code fences", async () => {
    const client = createLlmClient(mockConfig, {
      mockResponder: () => '```json\n{"answer":"fenced","score":1}\n```',
    });
    const result = await client.complete({ system: "s", user: "u", schema: OutputSchema });
    expect(result.parsed.answer).toBe("fenced");
  });

  it("repairs invalid output on the second attempt with validation feedback", async () => {
    const prompts: string[] = [];
    const client = createLlmClient(mockConfig, {
      mockResponder: ({ user, callIndex }) => {
        prompts.push(user);
        return callIndex === 0
          ? JSON.stringify({ answer: "missing score" })
          : JSON.stringify({ answer: "fixed", score: 0.5 });
      },
    });
    const result = await client.complete({ system: "s", user: "original", schema: OutputSchema });
    expect(result.parsed).toEqual({ answer: "fixed", score: 0.5 });
    expect(prompts[1]).toContain("failed validation");
    expect(prompts[1]).toContain("original");
    // Usage from both attempts is accumulated (both calls are billed).
    expect(result.usage.outputTokens).toBeGreaterThan(0);
  });

  it("throws LlmValidationError after the repair retry fails", async () => {
    const client = createLlmClient(mockConfig, {
      mockResponder: () => "not json at all",
    });
    await expect(
      client.complete({ system: "s", user: "u", schema: OutputSchema }),
    ).rejects.toBeInstanceOf(LlmValidationError);
  });
});

describe("deployment config", () => {
  it("rejects unimplemented modes with a typed error", () => {
    expect(() =>
      assertImplemented({ mode: "byok", provider: "anthropic", model: "m", credentialsRef: "x" }),
    ).toThrow(LlmConfigError);
    expect(() =>
      assertImplemented({ mode: "private", provider: "internal", model: "m", credentialsRef: "x" }),
    ).toThrow(LlmConfigError);
  });

  it("falls back to the mock provider when no key is configured", () => {
    const config = deploymentConfigFromEnv({} as NodeJS.ProcessEnv);
    expect(config.provider).toBe("mock");
    expect(config.mode).toBe("managed");
  });

  it("selects anthropic when ANTHROPIC_API_KEY is present", () => {
    const config = deploymentConfigFromEnv({ ANTHROPIC_API_KEY: "set" } as NodeJS.ProcessEnv);
    expect(config.provider).toBe("anthropic");
    expect(config.credentialsRef).toBe("ANTHROPIC_API_KEY");
  });
});

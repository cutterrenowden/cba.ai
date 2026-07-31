import type { LlmProvider, LlmUsage } from "../client";

/**
 * Scripted responder for tests and keyless local dev. Given the prompt,
 * returns the next response text. Tests can assert on received prompts.
 */
export type MockResponder = (req: { system: string; user: string; callIndex: number }) => string;

const defaultResponder: MockResponder = () =>
  JSON.stringify({ error: "mock provider has no scripted response" });

export function createMockProvider(model: string, responder?: MockResponder): LlmProvider {
  const respond = responder ?? defaultResponder;
  let callIndex = 0;

  return {
    id: "mock",
    model,
    async generate(req) {
      // Test-only pacing: lets browser tests observe the staged progress UI
      // (the mock provider never serves real deployments with a key set).
      const delayMs = Number(process.env.LLM_MOCK_DELAY_MS ?? 0);
      if (Number.isFinite(delayMs) && delayMs > 0) {
        await new Promise((resolve) => setTimeout(resolve, delayMs));
      }
      const text = respond({ system: req.system, user: req.user, callIndex: callIndex++ });
      const usage: LlmUsage = {
        inputTokens: Math.ceil((req.system.length + req.user.length) / 4),
        outputTokens: Math.ceil(text.length / 4),
      };
      return { text, usage };
    },
  };
}

import type { LlmProvider } from "../client.js";
import type { LlmDeploymentConfig } from "../deployment.js";
import { LlmUnavailableError } from "../errors.js";

/** Placeholder: implemented in the Anthropic managed-mode commit. */
export function createAnthropicProvider(
  config: LlmDeploymentConfig,
  _fetchImpl?: typeof fetch,
): LlmProvider {
  return {
    id: "anthropic",
    model: config.model,
    async generate() {
      throw new LlmUnavailableError("Anthropic provider not yet implemented");
    },
  };
}

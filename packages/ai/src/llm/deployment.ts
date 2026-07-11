/**
 * LLM deployment configuration.
 *
 * MVP implements "managed" mode with the Anthropic provider (platform
 * credentials, usage billed to our account) plus the hermetic "mock"
 * provider for tests and keyless local dev.
 *
 * "byok" (customer-provided key) and "private" (customer-cloud or internal
 * model) are typed here so per-org routing and credential resolution are
 * settled now, but their factories throw NotImplemented until explicitly
 * approved. BYOK is never mandatory for normal customers.
 */

export type LlmMode = "managed" | "byok" | "private";

export type LlmProviderId =
  | "anthropic"
  | "openai"
  | "bedrock"
  | "vertex"
  | "internal"
  | "mock";

export interface LlmDeploymentConfig {
  mode: LlmMode;
  provider: LlmProviderId;
  /** Provider model id, e.g. "claude-sonnet-4-5". */
  model: string;
  /**
   * Where credentials come from. For managed mode this is the name of a
   * server-side environment variable (e.g. "ANTHROPIC_API_KEY"). For byok it
   * will reference encrypted per-org credential storage. Never a raw key.
   */
  credentialsRef: string;
}

export class LlmConfigError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "LlmConfigError";
  }
}

/** Implemented (mode, provider) combinations in the MVP. */
const IMPLEMENTED: ReadonlyArray<`${LlmMode}:${LlmProviderId}`> = [
  "managed:anthropic",
  "managed:mock",
];

export function assertImplemented(config: LlmDeploymentConfig): void {
  const key = `${config.mode}:${config.provider}` as const;
  if (IMPLEMENTED.includes(key)) return;
  if (config.mode === "byok" || config.mode === "private") {
    throw new LlmConfigError(
      `Deployment mode "${config.mode}" is a typed interface only in the MVP and is not implemented. ` +
        `Use managed mode.`,
    );
  }
  throw new LlmConfigError(
    `Provider "${config.provider}" is not implemented for mode "${config.mode}". ` +
      `Implemented: ${IMPLEMENTED.join(", ")}.`,
  );
}

/**
 * Read deployment config from the environment. Falls back to the mock
 * provider when no provider key is configured, so local dev and CI never
 * require a real Anthropic key.
 */
export function deploymentConfigFromEnv(env: NodeJS.ProcessEnv = process.env): LlmDeploymentConfig {
  const mode = (env.LLM_MODE ?? "managed") as LlmMode;
  const explicitProvider = env.LLM_PROVIDER as LlmProviderId | undefined;
  const hasAnthropicKey = Boolean(env.ANTHROPIC_API_KEY);

  const provider: LlmProviderId = explicitProvider ?? (hasAnthropicKey ? "anthropic" : "mock");
  const model = env.LLM_MODEL ?? (provider === "anthropic" ? "claude-sonnet-4-5" : "mock-model");

  return {
    mode,
    provider,
    model,
    credentialsRef: provider === "anthropic" ? "ANTHROPIC_API_KEY" : "none",
  };
}

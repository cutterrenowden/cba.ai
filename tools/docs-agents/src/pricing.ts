/**
 * Deterministic model-pricing fetcher/normalizer.
 *
 * Pulls the OpenRouter public models API (the only structured pricing source
 * covering all major providers), normalizes prices to USD per 1M tokens, and
 * groups models by tracked provider. The snapshot is injected into the
 * model-pricing agent's prompt as its authoritative baseline, so the LLM
 * edits markdown instead of scraping prices from HTML pages.
 */

const MODELS_URL = "https://openrouter.ai/api/v1/models";

/** OpenRouter id prefix -> display name used as section heading in the doc. */
const TRACKED_PROVIDERS: Record<string, string> = {
  openai: "OpenAI",
  anthropic: "Anthropic",
  google: "Google (Gemini)",
  "meta-llama": "Meta (Llama)",
  mistralai: "Mistral",
};

const MAX_MODELS_PER_PROVIDER = 20;
const POPULAR_COUNT = 12;

export interface NormalizedModel {
  /** OpenRouter model id, e.g. "openai/gpt-5.6-sol". */
  id: string;
  name: string;
  /** USD per 1M tokens; null when the API reports no price. */
  inputPer1M: number | null;
  outputPer1M: number | null;
  contextLength: number | null;
  /** Unix seconds the model was listed; used to sort newest-first. */
  created: number;
}

export interface PricingSnapshot {
  fetchedAt: string;
  source: string;
  /** Provider display name -> models, newest first. */
  providers: Record<string, NormalizedModel[]>;
  /** Most popular models across all providers, per OpenRouter's sort. */
  popular: NormalizedModel[];
}

interface RawModel {
  id: string;
  name: string;
  created: number;
  context_length: number | null;
  pricing?: { prompt?: string; completion?: string };
  architecture?: { input_modalities?: string[]; output_modalities?: string[] };
}

/**
 * The doc covers text-generation models only, meaning text-only output.
 * Input modalities don't matter: multimodal-input models (Gemini takes
 * audio/video, GPT/Claude take images) are still text-generation models.
 */
function isTextGeneration(raw: RawModel): boolean {
  const outputs = raw.architecture?.output_modalities ?? ["text"];
  return outputs.length === 1 && outputs[0] === "text";
}

function perMillion(perToken: string | undefined): number | null {
  if (perToken === undefined) return null;
  const value = Number(perToken);
  if (!Number.isFinite(value)) return null;
  return Math.round(value * 1e6 * 10000) / 10000;
}

function normalize(raw: RawModel): NormalizedModel {
  return {
    id: raw.id,
    name: raw.name,
    inputPer1M: perMillion(raw.pricing?.prompt),
    outputPer1M: perMillion(raw.pricing?.completion),
    contextLength: raw.context_length ?? null,
    created: raw.created,
  };
}

/** Free/routing variants and unpriced entries are noise for a pricing doc. */
function isPriced(model: NormalizedModel): boolean {
  if (model.id.includes(":free") || model.id.startsWith("~")) return false;
  return (model.inputPer1M ?? 0) > 0 || (model.outputPer1M ?? 0) > 0;
}

async function fetchModels(url: string): Promise<RawModel[]> {
  const response = await fetch(url);
  if (!response.ok) {
    throw new Error(`OpenRouter API returned ${response.status} for ${url}`);
  }
  const body = (await response.json()) as { data: RawModel[] };
  return body.data;
}

export async function fetchPricingSnapshot(): Promise<PricingSnapshot> {
  const [all, popularSorted] = await Promise.all([
    fetchModels(MODELS_URL),
    fetchModels(`${MODELS_URL}?sort=most-popular`),
  ]);

  const providers: Record<string, NormalizedModel[]> = {};
  for (const [prefix, displayName] of Object.entries(TRACKED_PROVIDERS)) {
    providers[displayName] = all
      .filter((raw) => raw.id.startsWith(`${prefix}/`) && isTextGeneration(raw))
      .map(normalize)
      .filter(isPriced)
      .sort((a, b) => b.created - a.created)
      .slice(0, MAX_MODELS_PER_PROVIDER);
  }

  const popular = popularSorted
    .filter(isTextGeneration)
    .map(normalize)
    .filter(isPriced)
    .slice(0, POPULAR_COUNT);

  return {
    fetchedAt: new Date().toISOString(),
    source: MODELS_URL,
    providers,
    popular,
  };
}

function renderModel(model: NormalizedModel): string {
  const price = (value: number | null) => (value === null ? "n/a" : `$${value}`);
  const context = model.contextLength === null ? "n/a" : String(model.contextLength);
  return `- ${model.id} (${model.name}): input ${price(model.inputPer1M)}/1M, output ${price(model.outputPer1M)}/1M, context ${context}`;
}

/** Compact text block for injection into the agent prompt. */
export function renderSnapshotForPrompt(snapshot: PricingSnapshot): string {
  const sections = Object.entries(snapshot.providers).map(
    ([provider, models]) =>
      `## ${provider}\n${models.length > 0 ? models.map(renderModel).join("\n") : "(no models listed)"}`,
  );
  sections.push(`## OpenRouter most popular (top ${snapshot.popular.length})\n${snapshot.popular.map(renderModel).join("\n")}`);

  return [
    "# Normalized pricing snapshot (deterministic, fetched this run)",
    `Fetched at ${snapshot.fetchedAt} from ${snapshot.source}. Prices in USD per 1M tokens, models newest-first.`,
    ...sections,
  ].join("\n\n");
}

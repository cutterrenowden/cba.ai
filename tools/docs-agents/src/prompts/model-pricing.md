# Task: update LLM model pricing

Owned files: `docs/model-pricing.md`

Keep `docs/model-pricing.md` up to date with current per-token API pricing for
the major LLM providers. Consumers of this doc use it for cost estimates, so
accuracy beats completeness.

## What to do

1. Read `docs/model-pricing.md` in full.
2. For each provider section, fetch the official pricing source (listed below
   and in the doc's frontmatter) using web search / page fetches.
3. Compare against the tables and update only rows that changed. Prices are in
   USD per 1M tokens unless the provider publishes otherwise (then convert and
   note the original unit).
4. Add rows for newly released flagship or widely used models. Ignore
   fine-tuning, embeddings, image, and audio pricing — this doc covers text
   generation models only.
5. For the OpenRouter section, list the ~10 currently most popular models on
   https://openrouter.ai/models with their OpenRouter pricing, which also serves
   as a cross-check for the other providers.
6. Mark deprecated or delisted models with strikethrough and a dated note; do
   not delete rows.
7. Update the frontmatter (`last_updated`, `next_review` = +7 days, `sources`,
   `confidence`).

## Providers and sources

| Provider | Source |
|---|---|
| OpenAI | https://openai.com/api/pricing/ |
| Anthropic | https://www.anthropic.com/pricing |
| Google (Gemini) | https://ai.google.dev/gemini-api/docs/pricing |
| Meta (Llama) | via hosted providers; use OpenRouter listings and note the host |
| Mistral | https://mistral.ai/pricing |
| OpenRouter | https://openrouter.ai/models |

## Table format (keep exactly this shape)

| Model | Input $/1M | Output $/1M | Context | Notes |
|---|---|---|---|---|

## Accuracy rules

- Only record prices you saw on a source page this run. If a provider's page
  is unreachable or ambiguous, keep the old values, set `confidence: low`, and
  add a `<!-- note: <source> unreachable on <date> -->` comment above that
  provider's table.
- If a provider has tiered pricing (e.g. long-context surcharge), record the
  base tier and mention the tier boundary in Notes.
- Meta/Llama models have no first-party API; always name the host whose price
  you recorded in the Notes column.

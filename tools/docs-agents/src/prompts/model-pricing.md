# Task: update LLM model pricing

Owned files: `docs/model-pricing.md`

Keep `docs/model-pricing.md` up to date with current per-token API pricing for
the major LLM providers. Consumers of this doc use it for cost estimates, so
accuracy beats completeness.

## Your primary data: the normalized pricing snapshot

Your run context ends with a "Normalized pricing snapshot" block — pricing
fetched deterministically from the OpenRouter API this run, already in USD per
1M tokens. Treat it as your baseline:

- For the **OpenRouter** and **Meta (Llama)** sections, the snapshot is
  authoritative; do not scrape pages for those.
- For **OpenAI, Anthropic, Google, Mistral**, the snapshot reflects OpenRouter
  passthrough pricing, which normally matches first-party pricing. Spot-check
  a few models against the official pricing pages listed below; if an official
  page contradicts the snapshot, prefer the official page and say so in Notes.
- If the run context says the snapshot fetch failed, fall back to the official
  pages for everything and lower `confidence` accordingly.

## What to do

1. Read `docs/model-pricing.md` in full.
2. Update each provider section from the snapshot (plus official-page
   spot-checks as described above). Prices are in USD per 1M tokens unless the
   provider publishes otherwise (then convert and note the original unit).
3. Update only rows that changed; leave accurate rows untouched.
4. Add rows for newly released flagship or widely used models. Ignore
   fine-tuning, embeddings, image, and audio pricing — this doc covers text
   generation models only.
5. For the OpenRouter section, use the snapshot's "most popular" list as-is
   (it is sorted by OpenRouter's own popularity ranking).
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

- Only record prices that came from this run's snapshot or a source page you
  fetched this run. If neither is available for a provider, keep the old
  values, set `confidence: low`, and add a
  `<!-- note: <source> unreachable on <date> -->` comment above that
  provider's table.
- If a provider has tiered pricing (e.g. long-context surcharge), record the
  base tier and mention the tier boundary in Notes.
- Meta/Llama models have no first-party API; always name the host whose price
  you recorded in the Notes column.

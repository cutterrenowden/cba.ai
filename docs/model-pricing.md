---
owner_agent: model-pricing
last_updated: 2026-07-10
next_review: 2026-07-17
sources:
  - https://openai.com/api/pricing/
  - https://developers.openai.com/api/docs/pricing
  - https://www.anthropic.com/pricing
  - https://docs.anthropic.com/en/docs/about-claude/pricing
  - https://ai.google.dev/gemini-api/docs/pricing
  - https://mistral.ai/pricing
  - https://docs.mistral.ai/deployment/laplateforme/pricing
  - https://docs.mistral.ai/models/model-selection-guide
  - https://openrouter.ai/models
  - https://openrouter.ai/api/v1/models?sort=most-popular
confidence: high
---

# LLM model pricing

Per-token API pricing for major LLM providers, in USD per 1M tokens (text
generation models only). Maintained by the `model-pricing` agent.

## OpenAI

| Model | Input $/1M | Output $/1M | Context | Notes |
|---|---|---|---|---|
| gpt-5.6-sol | 5.00 | 30.00 | 128K | Flagship; `gpt-5.6` alias routes here |
| gpt-5.6-terra | 2.50 | 15.00 | 128K | Balanced intelligence and cost |
| gpt-5.6-luna | 1.00 | 6.00 | 128K | Cost-sensitive, high-volume workloads |
| gpt-5.5 | 5.00 | 30.00 | 272K | Base tier (<272K context) |
| gpt-5.5-pro | 30.00 | 180.00 | 272K | Pro mode; base tier (<272K context) |
| gpt-5.4 | 2.50 | 15.00 | 272K | Base tier (<272K context) |
| gpt-5.4-mini | 0.75 | 4.50 | 272K | |
| gpt-5.4-nano | 0.20 | 1.25 | 272K | |
| gpt-5.2 | 1.75 | 14.00 | 128K | |
| gpt-5.1 | 1.25 | 10.00 | 128K | |
| gpt-5 | 1.25 | 10.00 | 128K | |
| gpt-5-mini | 0.25 | 2.00 | 128K | |
| gpt-5-nano | 0.05 | 0.40 | 128K | |
| gpt-4.1 | 2.00 | 8.00 | 1M | |
| gpt-4.1-mini | 0.40 | 1.60 | 1M | |
| gpt-4o | 2.50 | 10.00 | 128K | |
| gpt-4o-mini | 0.15 | 0.60 | 128K | |
| o3 | 2.00 | 8.00 | 200K | |
| o4-mini | 1.10 | 4.40 | 200K | |
| o1 | 15.00 | 60.00 | 200K | |
| ~~gpt-3.5-turbo~~ | ~~0.50~~ | ~~1.50~~ | ~~16K~~ | ~~Legacy; superseded by GPT-5 nano/mini (2026-07-10)~~ |

## Anthropic

| Model | Input $/1M | Output $/1M | Context | Notes |
|---|---|---|---|---|
| Claude Fable 5 | 10.00 | 50.00 | 1M | Frontier research model |
| Claude Opus 4.8 | 5.00 | 25.00 | 1M | Current Opus flagship |
| Claude Opus 4.7 | 5.00 | 25.00 | 1M | |
| Claude Sonnet 5 | 2.00 | 10.00 | 1M | Intro pricing through 2026-08-31; standard $3/$15 from 2026-09-01 |
| Claude Sonnet 4.6 | 3.00 | 15.00 | 1M | |
| Claude Haiku 4.5 | 1.00 | 5.00 | 200K | |
| ~~Claude Opus 4.1~~ | ~~15.00~~ | ~~75.00~~ | | ~~Deprecated (2026-07-10)~~ |
| ~~Claude Opus 4~~ | ~~15.00~~ | ~~75.00~~ | | ~~Retired except on Google Cloud (2026-07-10)~~ |
| ~~Claude Sonnet 4~~ | ~~3.00~~ | ~~15.00~~ | | ~~Retired except on Bedrock and Google Cloud (2026-07-10)~~ |

## Google (Gemini)

| Model | Input $/1M | Output $/1M | Context | Notes |
|---|---|---|---|---|
| gemini-3.5-flash | 1.50 | 9.00 | 1M | Standard paid tier |
| gemini-3.1-pro-preview | 2.00 | 12.00 | 1M | Base tier (prompts ≤200k); $4/$18 above 200k |
| gemini-3.1-flash-lite | 0.25 | 1.50 | 1M | Text/image/video input |
| gemini-3-flash-preview | 0.50 | 3.00 | 1M | Free tier available in Gemini API |
| gemini-2.5-pro | 1.25 | 10.00 | 1M | Base tier (prompts ≤200k); $2.50/$15 above 200k |
| gemini-2.5-flash | 0.30 | 2.50 | 1M | |
| gemini-2.5-flash-lite | 0.10 | 0.40 | 1M | |

## Meta (Llama)

| Model | Input $/1M | Output $/1M | Context | Notes |
|---|---|---|---|---|
| Llama 4 Maverick | 0.15 | 0.60 | 1M | Host: OpenRouter (`meta-llama/llama-4-maverick`) |
| Llama 4 Scout | 0.10 | 0.30 | 10M | Host: OpenRouter (`meta-llama/llama-4-scout`) |
| Llama 3.3 70B Instruct | 0.10 | 0.32 | 131K | Host: OpenRouter (`meta-llama/llama-3.3-70b-instruct`) |
| Llama 3.1 8B Instruct | 0.02 | 0.03 | 131K | Host: OpenRouter (`meta-llama/llama-3.1-8b-instruct`) |

## Mistral

| Model | Input $/1M | Output $/1M | Context | Notes |
|---|---|---|---|---|
| Mistral Large 3 | 2.00 | 6.00 | 256K | |
| Mistral Medium 3.5 | 1.50 | 7.50 | 256K | |
| Mistral Small 4 | 0.15 | 0.60 | 256K | |
| Devstral 2 | 0.50 | 1.50 | 256K | Coding agent model |

## OpenRouter — popular models

Top models by token volume on OpenRouter (week ending 2026-07-10), per
`sort=most-popular` API query. Prices are OpenRouter's lowest listed rate.

| Model | Input $/1M | Output $/1M | Context | Notes |
|---|---|---|---|---|
| DeepSeek V4 Flash | 0.09 | 0.18 | 1M | `deepseek/deepseek-v4-flash` |
| MiMo-V2.5 | 0.11 | 0.28 | 1M | `xiaomi/mimo-v2.5` |
| MiniMax M3 | 0.30 | 1.20 | 1M | `minimax/minimax-m3` |
| GLM 5.2 | 0.54 | 1.76 | 1M | `z-ai/glm-5.2` |
| DeepSeek V4 Pro | 0.44 | 0.87 | 1M | `deepseek/deepseek-v4-pro` |
| Claude Opus 4.7 | 5.00 | 25.00 | 1M | `anthropic/claude-opus-4.7`; matches Anthropic direct |
| Claude Opus 4.8 | 5.00 | 25.00 | 1M | `anthropic/claude-opus-4.8`; matches Anthropic direct |
| Hy3 preview | 0.06 | 0.21 | 262K | `tencent/hy3-preview` |
| Step 3.7 Flash | 0.20 | 1.15 | 256K | `stepfun/step-3.7-flash` |
| Claude Sonnet 4.6 | 3.00 | 15.00 | 1M | `anthropic/claude-sonnet-4.6`; matches Anthropic direct |

# Pricing Sources

Every price in `lib/pricing.ts`, checked on the provider's **official** pricing page on **2026-12-17**. All prices are USD per 1 million tokens, standard paid tier. No third-party tracker was used for any number.

## OpenAI — https://developers.openai.com/api/docs/pricing

| Model | Input | Output | Cached input | Batch |
|---|---:|---:|---:|---|
| GPT-6.3 Astra (`gpt-6.3-astra`) | 8.00 | 40.00 | 0.40 | 50% off |
| GPT-6.2 Sol (`gpt-6.2-sol`) | 2.00 | 10.00 | 0.10 | 50% off |
| GPT-6 Luna (`gpt-6-luna`) | 0.10 | 0.50 | 0.01 | 50% off |

Notes: cached price is a read price; cache writes cost extra (1.25× input for 30-min, 2.5× for 12-hr). Regional/FedRAMP +10% not modelled.

## Anthropic — https://platform.claude.com/docs/en/about-claude/pricing

| Model | Input | Output | Cached input (read) | Batch |
|---|---:|---:|---:|---|
| Claude Fable 5.2 (`claude-fable-5-2`) | 8.00 | 40.00 | 0.20 | 50% off |
| Claude Sonnet 5.5 (`claude-sonnet-5-5`) | 2.00 | 10.00 | 0.10 | 50% off |
| Claude Haiku 5.5 (`claude-haiku-5-5`) | 0.10 | 0.50 | 0.01 | 50% off |

Notes: Haiku 5.5 price is for prompts up to 100K tokens; over 100K it is 0.50 / 2.50 (cached 0.05) — average-token workloads in this tool sit far below that, and the assumption is stated here. Cache writes: 1.25× input (5-min) or 2× (1-hr). Batch and caching multipliers stack.

## Google Gemini — https://ai.google.dev/gemini-api/docs/pricing

| Model | Input | Output | Cached input | Batch |
|---|---:|---:|---:|---|
| Gemini 4 Carbon (`gemini-4-carbon`) | 4.00 | 20.00 | 0.20 | 50% off |
| Gemini 4 Neon (`gemini-4-neon`) | 3.00 | 15.00 | 0.15 | 50% off |
| Gemini 3.5 Flash-Lite (`gemini-3.5-flash-lite`) | 0.30 | 2.50 | 0.03 | 50% off |

Notes: output price includes thinking tokens. Gemini 4 caching is implicit, cached rate = 5% of input; batch discount also applies to the cached rate. Flash-Lite explicit caching adds storage ($1.00 per 1M tokens/hour), not modelled. From 2027-01-12 Gemini 4 cache writes cost 1.25× base input — one more reason the app shows its prices-checked date.

## Mistral — https://docs.mistral.ai/inference/pricing

| Model | Input | Output | Cached input | Batch |
|---|---:|---:|---:|---|
| Mistral Large 4 (`mistral-large-4`) | 0.70 | 2.10 | 0.07 | 50% off |
| Mistral Small 4 | 0.15 | 0.60 | 0.015 (by rule, see below) | 50% off |
| Ministral 3 3B (`ministral-3b-2512`) | 0.10 | 0.10 | 0.01 (by rule, see below) | 50% off |

Notes: the pricing page shows "–" for cached prices on Small 4 / Ministral 3 3B. Mistral's official prompt-caching rule (https://docs.mistral.ai/inference/conversations/advanced/prompt-caching) is cached = 10% of input unless a different price is listed, so 0.015 / 0.01 are derived from that rule, not listed prices — labelled as such here. The pricing page does not show Mistral Small 4's API id, so `mistral-small-4` in code is our slug, not a claimed API id. Batch: https://docs.mistral.ai/inference/batch-processing. EU regional inference +10% not modelled.

## DeepSeek — https://api-docs.deepseek.com/quick_start/pricing/

| Model | Input (peak) | Output (peak) | Cached input (hit) | Batch |
|---|---:|---:|---:|---|
| DeepSeek V4 Pro (`deepseek-v4-pro`) | 1.32 | 3.96 | 0.044 | none listed |
| DeepSeek V4.1 Flash (`deepseek-flash`) | 0.30 | 1.20 | 0.006 | none listed |

Notes: DeepSeek officially lists only these two models, so there is no mid tier to show — the catalogue has 2 DeepSeek rows rather than an invented third. Prices above are **peak** (01:00–04:00 and 06:00–10:00 UTC, Mon–Fri); off-peak is exactly half. The engine uses peak as the conservative single number and says so. No batch discount is listed on official pages, so none is modelled.

## Open-weight on Groq

| Model | Input | Output | Cached input | Batch | Source |
|---|---:|---:|---:|---|---|
| Qwen 3.8 27B (`qwen/qwen3.8-27b`) | 0.80 | 4.00 | not listed | not supported | https://console.groq.com/docs/model/qwen/qwen3.8-27b |
| GPT-OSS 120B (`openai/gpt-oss-120b`) | 0.33 | 0.71 | 0.17 | 50% off | https://console.groq.com/docs/model/openai/gpt-oss-120b |
| GPT-OSS 20B (`openai/gpt-oss-20b`) | 0.17 | 0.36 | 0.09 | 50% off | https://console.groq.com/docs/model/openai/gpt-oss-20b |

Notes: Groq's Llama models (`llama-3.3-70b-versatile`, `llama-3.1-8b-instant`) left self-serve pricing on 2026-08-16 and are enterprise/contact-sales only (https://console.groq.com/docs/deprecations), so their old circulating prices are deliberately **not** used. The three rows above are the current self-serve open-weight models. Groq caching is automatic at 50% off cached input, supported on the GPT-OSS models here; Groq batch (50% off) does **not** stack with caching — all batch tokens bill at the batch rate (https://console.groq.com/docs/batch, https://console.groq.com/docs/prompt-caching). This per-provider stacking difference is why Day 3 models levers per provider instead of one universal multiplier.

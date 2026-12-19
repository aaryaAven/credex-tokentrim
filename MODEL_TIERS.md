# Model Tiers

How TokenTrim groups models, and which models it is willing to recommend for which task. Prices and sources: `PRICING_SOURCES.md` (checked 2026-12-17).

## The three tiers

Tier = the model's position in its own provider's line-up, not a cross-provider quality score. Every provider sells a best (flagship), a balanced (mid) and a cheapest (small) model; the catalogue takes those three per provider so a visitor can always see "same provider, one step down" and "another provider, same level" options.

| Provider | Flagship | Mid | Small |
|---|---|---|---|
| OpenAI | GPT-6.3 Astra | GPT-6.2 Sol | GPT-6 Luna |
| Anthropic | Claude Fable 5.2 | Claude Sonnet 5.5 | Claude Haiku 5.5 |
| Google (Gemini) | Gemini 4 Carbon | Gemini 4 Neon | Gemini 3.5 Flash-Lite |
| Mistral | Mistral Large 4 | Mistral Small 4 | Ministral 3 3B |
| DeepSeek | DeepSeek V4 Pro | — (only 2 models listed) | DeepSeek V4.1 Flash |
| Open-weight (Groq) | Qwen 3.8 27B | GPT-OSS 120B | GPT-OSS 20B |

## Which tiers may be recommended (visitor's quality choice)

- **Must stay frontier** → flagship models only. A cheaper flagship from another provider is still offered; dropping a tier is not.
- **Good enough is fine** → flagship + mid.
- **Cheapest that works** → all three tiers.

## Which tasks each tier may be recommended for

- **Flagship:** all six task types (chat, classification/extraction, summarisation, code generation, RAG/Q&A, agentic/multi-step).
- **Mid:** all except agentic/multi-step. Multi-step agent loops compound small quality drops across steps, so a mid model is not recommended there without the visitor seeing frontier options first.
- **Small:** chat, classification/extraction, summarisation only. These are the high-volume, easily-checked tasks where small models are routinely production-proven; code generation, RAG answer quality and agentic work are excluded.

## Judgment notes (honest limits)

- Tier is a provider-relative label. Mistral Large 4 (flagship, $0.70/$2.10) costs less than Gemini 4 Neon (mid, $3.00/$15.00); the engine never claims a flagship is "better" than another provider's mid, only that it is that provider's top model. The results page shows price and tier side by side so the visitor judges.
- Suitability above is a conservative default, not a benchmark claim. No benchmark numbers are quoted because per-task public benchmarks for these exact model versions were not verified during the build window; inventing scores would be worse than a stated rule. A visitor who has evals for their own workload should trust those over this table — the quality-requirement control exists for exactly that.
- DeepSeek has no mid row because its official pricing page lists two models. Groq's open-weight rows use Qwen/GPT-OSS because Groq's Llama models left self-serve pricing in Aug 2026 (see PRICING_SOURCES.md).
- Every recommendation shows a one-sentence reason in the results, and options that save nothing are never shown.

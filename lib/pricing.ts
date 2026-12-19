// ---------------------------------------------------------------------------
// The priced model catalogue: 6 providers, flagship + mid + smallest each
// (DeepSeek officially lists only 2 models, so it has 2 rows — see
// PRICING_SOURCES.md). Every price was checked on the provider's official
// pricing page on 2026-12-17. PRICING_SOURCES.md holds the URL for each row;
// if a number here ever disagrees with that file, the official page wins.
//
// Prices are US dollars per 1 million tokens, standard paid tier.
// DeepSeek prices are its PEAK prices (off-peak is exactly half) — using
// peak is the conservative choice, stated openly in PRICING_SOURCES.md.
// ---------------------------------------------------------------------------

import type { PricedModel } from "./costEngine";
import type { TaskType } from "./workload";

// Task suitability by tier (reasoning in MODEL_TIERS.md):
// flagship models are offered for every task; mid models for everything
// except multi-step agentic work; small models only for lighter tasks.
const ALL_TASKS: TaskType[] = [
  "chat",
  "classification-extraction",
  "summarisation",
  "code-generation",
  "rag-qa",
  "agentic-multi-step",
];
const MID_TASKS: TaskType[] = [
  "chat",
  "classification-extraction",
  "summarisation",
  "code-generation",
  "rag-qa",
];
const SMALL_TASKS: TaskType[] = [
  "chat",
  "classification-extraction",
  "summarisation",
];

export const MODEL_CATALOGUE: PricedModel[] = [
  // --- OpenAI -------------------------------------------------------------
  {
    id: "gpt-6.3-astra",
    displayName: "GPT-6.3 Astra",
    provider: "OpenAI",
    tier: "flagship",
    inputPricePerMillion: 8.0,
    outputPricePerMillion: 40.0,
    cachedInputPricePerMillion: 0.4,
    batchDiscountPercent: 50,
    suitableFor: ALL_TASKS,
  },
  {
    id: "gpt-6.2-sol",
    displayName: "GPT-6.2 Sol",
    provider: "OpenAI",
    tier: "mid",
    inputPricePerMillion: 2.0,
    outputPricePerMillion: 10.0,
    cachedInputPricePerMillion: 0.1,
    batchDiscountPercent: 50,
    suitableFor: MID_TASKS,
  },
  {
    id: "gpt-6-luna",
    displayName: "GPT-6 Luna",
    provider: "OpenAI",
    tier: "small",
    inputPricePerMillion: 0.1,
    outputPricePerMillion: 0.5,
    cachedInputPricePerMillion: 0.01,
    batchDiscountPercent: 50,
    suitableFor: SMALL_TASKS,
  },

  // --- Anthropic ----------------------------------------------------------
  {
    id: "claude-fable-5-2",
    displayName: "Claude Fable 5.2",
    provider: "Anthropic",
    tier: "flagship",
    inputPricePerMillion: 8.0,
    outputPricePerMillion: 40.0,
    cachedInputPricePerMillion: 0.2,
    batchDiscountPercent: 50,
    suitableFor: ALL_TASKS,
  },
  {
    id: "claude-sonnet-5-5",
    displayName: "Claude Sonnet 5.5",
    provider: "Anthropic",
    tier: "mid",
    inputPricePerMillion: 2.0,
    outputPricePerMillion: 10.0,
    cachedInputPricePerMillion: 0.1,
    batchDiscountPercent: 50,
    suitableFor: MID_TASKS,
  },
  {
    // Price shown is for prompts up to 100K tokens; longer prompts cost
    // more (see PRICING_SOURCES.md). Average workloads sit well below that.
    id: "claude-haiku-5-5",
    displayName: "Claude Haiku 5.5",
    provider: "Anthropic",
    tier: "small",
    inputPricePerMillion: 0.1,
    outputPricePerMillion: 0.5,
    cachedInputPricePerMillion: 0.01,
    batchDiscountPercent: 50,
    suitableFor: SMALL_TASKS,
  },

  // --- Google (Gemini) ------------------------------------------------------
  {
    id: "gemini-4-carbon",
    displayName: "Gemini 4 Carbon",
    provider: "Google (Gemini)",
    tier: "flagship",
    inputPricePerMillion: 4.0,
    outputPricePerMillion: 20.0,
    cachedInputPricePerMillion: 0.2,
    batchDiscountPercent: 50,
    suitableFor: ALL_TASKS,
  },
  {
    id: "gemini-4-neon",
    displayName: "Gemini 4 Neon",
    provider: "Google (Gemini)",
    tier: "mid",
    inputPricePerMillion: 3.0,
    outputPricePerMillion: 15.0,
    cachedInputPricePerMillion: 0.15,
    batchDiscountPercent: 50,
    suitableFor: MID_TASKS,
  },
  {
    id: "gemini-3.5-flash-lite",
    displayName: "Gemini 3.5 Flash-Lite",
    provider: "Google (Gemini)",
    tier: "small",
    inputPricePerMillion: 0.3,
    outputPricePerMillion: 2.5,
    cachedInputPricePerMillion: 0.03,
    batchDiscountPercent: 50,
    suitableFor: SMALL_TASKS,
  },

  // --- Mistral --------------------------------------------------------------
  {
    id: "mistral-large-4",
    displayName: "Mistral Large 4",
    provider: "Mistral",
    tier: "flagship",
    inputPricePerMillion: 0.7,
    outputPricePerMillion: 2.1,
    cachedInputPricePerMillion: 0.07,
    batchDiscountPercent: 50,
    suitableFor: ALL_TASKS,
  },
  {
    // Official pricing page names this model but does not show its API id,
    // so the id here is our own slug, not a claimed API id.
    id: "mistral-small-4",
    displayName: "Mistral Small 4",
    provider: "Mistral",
    tier: "mid",
    inputPricePerMillion: 0.15,
    outputPricePerMillion: 0.6,
    // No cached price listed; Mistral's caching rule is 10% of input.
    cachedInputPricePerMillion: 0.015,
    batchDiscountPercent: 50,
    suitableFor: MID_TASKS,
  },
  {
    id: "ministral-3b-2512",
    displayName: "Ministral 3 3B",
    provider: "Mistral",
    tier: "small",
    inputPricePerMillion: 0.1,
    outputPricePerMillion: 0.1,
    cachedInputPricePerMillion: 0.01,
    batchDiscountPercent: 50,
    suitableFor: SMALL_TASKS,
  },

  // --- DeepSeek (peak prices; off-peak is half; no batch discount listed) --
  {
    id: "deepseek-v4-pro",
    displayName: "DeepSeek V4 Pro",
    provider: "DeepSeek",
    tier: "flagship",
    inputPricePerMillion: 1.32,
    outputPricePerMillion: 3.96,
    cachedInputPricePerMillion: 0.044,
    suitableFor: ALL_TASKS,
  },
  {
    id: "deepseek-flash",
    displayName: "DeepSeek V4.1 Flash",
    provider: "DeepSeek",
    tier: "small",
    inputPricePerMillion: 0.3,
    outputPricePerMillion: 1.2,
    cachedInputPricePerMillion: 0.006,
    suitableFor: SMALL_TASKS,
  },

  // --- Open-weight on Groq --------------------------------------------------
  // Groq's Llama models left self-serve pricing in Aug 2026; these are the
  // open-weight models Groq itself points users to now.
  {
    id: "qwen/qwen3.8-27b",
    displayName: "Qwen 3.8 27B (Groq)",
    provider: "Open-weight (Groq / Together)",
    tier: "flagship",
    inputPricePerMillion: 0.8,
    outputPricePerMillion: 4.0,
    // No cached price and no batch support listed for this model on Groq.
    suitableFor: ALL_TASKS,
  },
  {
    id: "openai/gpt-oss-120b",
    displayName: "GPT-OSS 120B (Groq)",
    provider: "Open-weight (Groq / Together)",
    tier: "mid",
    inputPricePerMillion: 0.33,
    outputPricePerMillion: 0.71,
    cachedInputPricePerMillion: 0.17,
    batchDiscountPercent: 50,
    suitableFor: MID_TASKS,
  },
  {
    id: "openai/gpt-oss-20b",
    displayName: "GPT-OSS 20B (Groq)",
    provider: "Open-weight (Groq / Together)",
    tier: "small",
    inputPricePerMillion: 0.17,
    outputPricePerMillion: 0.36,
    cachedInputPricePerMillion: 0.09,
    batchDiscountPercent: 50,
    suitableFor: SMALL_TASKS,
  },
];

// The date every price above was checked, shown to visitors so the numbers
// never pretend to be live.
export const PRICES_CHECKED_ON = "2026-12-17";

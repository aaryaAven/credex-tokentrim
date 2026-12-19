// ---------------------------------------------------------------------------
// The cost engine: plain maths, no AI.
//
// Money rules for the whole app live here so they can be tested on their own:
//   monthly cost = requests x (input tokens x input price
//                              + output tokens x output price) / 1,000,000
// Prices are always US dollars per 1 million tokens, the way every provider
// publishes them. Day 2 covered current cost + cheaper-model downgrade.
// Day 3 adds the savings levers (routing, caching, batch, Meterline),
// applied in the stated order at the bottom of this file so savings are
// never double-counted.
// ---------------------------------------------------------------------------

import type { QualityRequirement, TaskType, WorkloadLine } from "./workload";

// How strong a model is, in plain words.
// flagship = the provider's best, mid = the balanced one, small = cheapest.
export type ModelTier = "flagship" | "mid" | "small";

// One model we know the price of. Prices come from lib/pricing.ts, where
// every number traces to an official pricing page (PRICING_SOURCES.md).
export interface PricedModel {
  // Stable id used in code, for example "openai-gpt-5".
  id: string;
  // Name shown to the visitor, for example "GPT-5".
  displayName: string;
  provider: string;
  tier: ModelTier;
  // US dollars per 1 million input tokens.
  inputPricePerMillion: number;
  // US dollars per 1 million output tokens.
  outputPricePerMillion: number;
  // Task types this model is a sensible choice for (see MODEL_TIERS.md).
  suitableFor: TaskType[];
  // Price for repeated (cached) input tokens, when the provider lists one.
  // Used by the caching lever on Day 3. Undefined = not listed, never guessed.
  cachedInputPricePerMillion?: number;
  // Batch API discount in percent (50 means half price), when the provider
  // officially offers one for this model. Used on Day 3.
  batchDiscountPercent?: number;
}

// Monthly token volumes for one workload line.
export interface TokenVolumes {
  inputTokensPerMonth: number;
  outputTokensPerMonth: number;
}

// Turn "requests x average size" into monthly token totals.
export function monthlyTokenVolumes(line: WorkloadLine): TokenVolumes {
  return {
    inputTokensPerMonth: line.requestsPerMonth * line.averageInputTokens,
    outputTokensPerMonth: line.requestsPerMonth * line.averageOutputTokens,
  };
}

// The one money formula. Everything else in the engine builds on this.
export function monthlyCostUsd(
  volumes: TokenVolumes,
  model: PricedModel,
): number {
  const inputCost =
    (volumes.inputTokensPerMonth / 1_000_000) * model.inputPricePerMillion;
  const outputCost =
    (volumes.outputTokensPerMonth / 1_000_000) * model.outputPricePerMillion;
  return inputCost + outputCost;
}

// Which tiers the visitor allows us to recommend, from their quality choice.
// "Must stay frontier" still allows a cheaper flagship from another provider.
export function allowedTiers(quality: QualityRequirement): ModelTier[] {
  if (quality === "must-stay-frontier") return ["flagship"];
  if (quality === "good-enough-is-fine") return ["flagship", "mid"];
  return ["flagship", "mid", "small"];
}

// One cheaper-model option for a workload line.
export interface DowngradeOption {
  model: PricedModel;
  monthlyCostUsd: number;
  // How much less per month than the current model. Always more than 0 here,
  // because options that save nothing are filtered out.
  monthlySavingUsd: number;
  // One plain sentence explaining why this option is shown.
  reason: string;
}

// The full Day 2 answer for one workload line.
export interface LineCostResult {
  lineId: string;
  currentModel: PricedModel;
  currentMonthlyCostUsd: number;
  // Cheapest first, at most 3, never including the current model itself.
  cheaperOptions: DowngradeOption[];
}

// Find the model a line refers to. The form stores the model id in
// line.model once the dropdown lands; matching is case-insensitive and also
// accepts the display name so older saved form state still resolves.
export function findModel(
  line: WorkloadLine,
  catalogue: PricedModel[],
): PricedModel | undefined {
  const wanted = line.model.trim().toLowerCase();
  return catalogue.find(
    (model) =>
      model.id.toLowerCase() === wanted ||
      model.displayName.toLowerCase() === wanted,
  );
}

// Work out current cost and up to 3 cheaper options for one line.
// Returns undefined when the line's model is not in the catalogue, so the
// caller can say "we do not have a sourced price for that model yet"
// instead of inventing a number.
export function analyseLine(
  line: WorkloadLine,
  catalogue: PricedModel[],
): LineCostResult | undefined {
  const currentModel = findModel(line, catalogue);
  if (!currentModel) return undefined;

  const volumes = monthlyTokenVolumes(line);
  const currentMonthlyCostUsd = monthlyCostUsd(volumes, currentModel);
  const tiers = allowedTiers(line.qualityRequirement);

  const cheaperOptions = catalogue
    .filter((model) => model.id !== currentModel.id)
    .filter((model) => tiers.includes(model.tier))
    .filter((model) => model.suitableFor.includes(line.taskType))
    .map((model) => {
      const cost = monthlyCostUsd(volumes, model);
      return {
        model,
        monthlyCostUsd: cost,
        monthlySavingUsd: currentMonthlyCostUsd - cost,
        reason:
          model.tier === currentModel.tier
            ? `${model.displayName} is a ${model.tier} model like your current one, at a lower price for this workload.`
            : `${model.displayName} is a ${model.tier} model that still fits this task type, at a lower price.`,
      };
    })
    .filter((option) => option.monthlySavingUsd > 0)
    .sort((a, b) => a.monthlyCostUsd - b.monthlyCostUsd)
    .slice(0, 3);

  return {
    lineId: line.id,
    currentModel,
    currentMonthlyCostUsd,
    cheaperOptions,
  };
}

// Totals across all lines that could be priced. Lines with unknown models
// are counted separately so the results page can be honest about coverage.
export interface WorkloadTotals {
  pricedLineCount: number;
  unpricedLineCount: number;
  currentMonthlyCostUsd: number;
  // Current cost minus the best cheaper option on every priced line.
  // Lines with no cheaper option keep their current cost.
  optimisedMonthlyCostUsd: number;
  monthlySavingUsd: number;
  annualSavingUsd: number;
}

export function analyseWorkload(
  lines: WorkloadLine[],
  catalogue: PricedModel[],
): WorkloadTotals {
  let pricedLineCount = 0;
  let currentMonthlyCostUsd = 0;
  let optimisedMonthlyCostUsd = 0;

  for (const line of lines) {
    const result = analyseLine(line, catalogue);
    if (!result) continue;
    pricedLineCount += 1;
    currentMonthlyCostUsd += result.currentMonthlyCostUsd;
    const best = result.cheaperOptions[0];
    optimisedMonthlyCostUsd += best
      ? best.monthlyCostUsd
      : result.currentMonthlyCostUsd;
  }

  const monthlySavingUsd = currentMonthlyCostUsd - optimisedMonthlyCostUsd;
  return {
    pricedLineCount,
    unpricedLineCount: lines.length - pricedLineCount,
    currentMonthlyCostUsd,
    optimisedMonthlyCostUsd,
    monthlySavingUsd,
    annualSavingUsd: monthlySavingUsd * 12,
  };
}

// ---------------------------------------------------------------------------
// Day 3: the savings levers, applied in ONE stated order.
//
// Order (the same order the results page shows to the visitor):
//   1. Downgrade  - move the whole line to the best cheaper model the
//                   visitor's quality choice allows (or stay put).
//   2. Routing    - send an assumed 30% of requests (the easy ones) to the
//                   cheapest suitable small model, when allowed (below).
//   3. Caching    - repeated-prefix input tokens pay the model's listed
//                   cached price instead of the normal input price.
//   4. Batch      - the share that can wait 24 hours pays the model's
//                   listed batch discount.
//   5. Meterline  - an assumed 20% committed-capacity discount, last, on
//                   whatever cost is left.
//
// Why this order stops double-counting: each lever is measured as
// "cost just before this lever minus cost just after it", on the already-
// reduced cost. So the five lever savings always add up to exactly the
// total saving (a test proves this), and no dollar is saved twice.
//
// Provider rules are encoded per model, never assumed: a model with no
// listed cached price gets no caching saving, and a model with no listed
// batch discount gets no batch saving. That is how real provider rules
// are respected - for example Groq does not stack caching with batch and
// lists no cached price for some models, and DeepSeek lists no batch
// discount. When a model lists BOTH (Anthropic, Google and OpenAI allow
// stacking), both are applied, caching first, then batch on the result.
// ---------------------------------------------------------------------------

// Assumed share of requests that are "easy" and can go to a small model.
// 30% is a stated assumption, shown on the results page, not a promise:
// most chat/classification/summarisation traffic has a long easy tail,
// and keeping 70% on the chosen model protects quality.
export const ROUTED_SHARE_PERCENT = 30;

// Meterline's assumed committed-capacity discount from the brief.
export const METERLINE_DISCOUNT_PERCENT = 20;

// Task types where routing easy requests to a small model is defensible.
// Code generation, RAG/Q&A and agentic work are never routed: a small
// model failing there costs more than it saves.
export const ROUTABLE_TASK_TYPES: TaskType[] = [
  "chat",
  "classification-extraction",
  "summarisation",
];

// The five levers, in pipeline order.
export type LeverId =
  | "downgrade"
  | "routing"
  | "caching"
  | "batch"
  | "meterline";

// One lever's contribution for one line (or summed across lines).
export interface LeverSaving {
  id: LeverId;
  // Short name shown to the visitor.
  label: string;
  // Dollars saved per month by this lever alone. Never negative.
  monthlySavingUsd: number;
  // One plain sentence saying what was assumed.
  explanation: string;
}

// Keep a percent inside 0-100, whatever the form sent us.
function clampPercent(value: number): number {
  if (!Number.isFinite(value)) return 0;
  return Math.min(100, Math.max(0, value));
}

// One slice of a line after routing: a share of the traffic on one model.
// Before routing there is one slice with share 1 (100%).
interface TrafficSlice {
  model: PricedModel;
  // Share of the line's requests, 0 to 1.
  share: number;
}

// Cost of one slice, with caching and/or batch switched on or off.
// Switching them on one at a time is how each lever is measured alone.
function sliceCostUsd(
  volumes: TokenVolumes,
  slice: TrafficSlice,
  repeatedPrefixPercent: number,
  canWaitPercent: number,
  useCaching: boolean,
  useBatch: boolean,
): number {
  // This slice's share of the monthly tokens.
  const inputTokens = volumes.inputTokensPerMonth * slice.share;
  const outputTokens = volumes.outputTokensPerMonth * slice.share;

  // Input cost. With caching on, only the repeated-prefix share of the
  // input pays the cached price; the rest pays the normal price.
  // No listed cached price (undefined) means no caching saving, ever -
  // we never guess a provider's cache price. A cached price that is not
  // actually cheaper is also ignored, so caching can never raise cost.
  let inputCost: number;
  const cachedPrice = slice.model.cachedInputPricePerMillion;
  if (
    useCaching &&
    cachedPrice !== undefined &&
    cachedPrice < slice.model.inputPricePerMillion
  ) {
    const repeatedTokens = inputTokens * (repeatedPrefixPercent / 100);
    const freshTokens = inputTokens - repeatedTokens;
    inputCost =
      (freshTokens / 1_000_000) * slice.model.inputPricePerMillion +
      (repeatedTokens / 1_000_000) * cachedPrice;
  } else {
    inputCost = (inputTokens / 1_000_000) * slice.model.inputPricePerMillion;
  }

  // Output tokens are never cached; they always pay the output price.
  const outputCost =
    (outputTokens / 1_000_000) * slice.model.outputPricePerMillion;

  let total = inputCost + outputCost;

  // Batch: only the share that can wait gets the discount; the urgent
  // share pays full price. No listed discount means no batch saving.
  // Batch is applied to the after-caching total, which is the stacking
  // order providers that allow both use.
  const batchDiscount = slice.model.batchDiscountPercent;
  if (useBatch && batchDiscount !== undefined) {
    const waitingShare = canWaitPercent / 100;
    const discountShare = clampPercent(batchDiscount) / 100;
    total = total * (1 - waitingShare * discountShare);
  }

  return total;
}

// Cost of all slices together at one stage of the pipeline.
function slicesCostUsd(
  volumes: TokenVolumes,
  slices: TrafficSlice[],
  repeatedPrefixPercent: number,
  canWaitPercent: number,
  useCaching: boolean,
  useBatch: boolean,
): number {
  return slices.reduce(
    (sum, slice) =>
      sum +
      sliceCostUsd(
        volumes,
        slice,
        repeatedPrefixPercent,
        canWaitPercent,
        useCaching,
        useBatch,
      ),
    0,
  );
}

// The full Day 3 answer for one workload line.
export interface LineOptimisationResult {
  lineId: string;
  currentModel: PricedModel;
  // Model after the downgrade lever (the current model if none is cheaper).
  chosenModel: PricedModel;
  // Small model the easy share is routed to, when routing applies.
  routedModel?: PricedModel;
  // Share routed to the small model, in percent (0 when not routed).
  routedSharePercent: number;
  currentMonthlyCostUsd: number;
  optimisedMonthlyCostUsd: number;
  monthlySavingUsd: number;
  // Top-3 cheaper options from Day 2, cheapest first.
  cheaperOptions: DowngradeOption[];
  // The five levers in pipeline order. Their savings sum to the total.
  levers: LeverSaving[];
  // One plain sentence explaining the recommendation for this line.
  reason: string;
}

// Run one line through all five levers.
// Returns undefined when the line's model has no sourced price, exactly
// like analyseLine: no sourced price means no invented number.
export function optimiseLine(
  line: WorkloadLine,
  catalogue: PricedModel[],
): LineOptimisationResult | undefined {
  const base = analyseLine(line, catalogue);
  if (!base) return undefined;

  const volumes = monthlyTokenVolumes(line);
  const repeatedPrefixPercent = clampPercent(line.repeatedPrefixPercent);
  const canWaitPercent = clampPercent(line.canWaitPercent);
  const currentMonthlyCostUsd = base.currentMonthlyCostUsd;

  // --- Lever 1: downgrade to the best cheaper option, or stay. ---------
  const chosenModel = base.cheaperOptions[0]?.model ?? base.currentModel;
  let slices: TrafficSlice[] = [{ model: chosenModel, share: 1 }];
  const costAfterDowngrade = slicesCostUsd(
    volumes, slices, repeatedPrefixPercent, canWaitPercent, false, false,
  );

  // --- Lever 2: routing the easy share to a small model. ---------------
  // Allowed only when ALL of these are true:
  //   - quality is not "must stay frontier",
  //   - the task type is one where a small model can do the easy tail,
  //   - the chosen model is not already a small model,
  //   - a cheaper small model suitable for this task exists.
  let routedModel: PricedModel | undefined;
  if (
    line.qualityRequirement !== "must-stay-frontier" &&
    ROUTABLE_TASK_TYPES.includes(line.taskType) &&
    chosenModel.tier !== "small"
  ) {
    const chosenCost = monthlyCostUsd(volumes, chosenModel);
    const smallCandidates = catalogue
      .filter((model) => model.tier === "small")
      .filter((model) => model.id !== chosenModel.id)
      .filter((model) => model.suitableFor.includes(line.taskType))
      .map((model) => ({ model, cost: monthlyCostUsd(volumes, model) }))
      .filter((candidate) => candidate.cost < chosenCost)
      .sort((a, b) => a.cost - b.cost);
    routedModel = smallCandidates[0]?.model;
  }

  if (routedModel) {
    const routedShare = ROUTED_SHARE_PERCENT / 100;
    slices = [
      { model: chosenModel, share: 1 - routedShare },
      { model: routedModel, share: routedShare },
    ];
  }
  const costAfterRouting = slicesCostUsd(
    volumes, slices, repeatedPrefixPercent, canWaitPercent, false, false,
  );

  // --- Lever 3: prompt caching on the repeated-prefix share. -----------
  const costAfterCaching = slicesCostUsd(
    volumes, slices, repeatedPrefixPercent, canWaitPercent, true, false,
  );

  // --- Lever 4: batch discount on the share that can wait. -------------
  const costAfterBatch = slicesCostUsd(
    volumes, slices, repeatedPrefixPercent, canWaitPercent, true, true,
  );

  // --- Lever 5: Meterline 20%, last, on what is left. ------------------
  const optimisedMonthlyCostUsd =
    costAfterBatch * (1 - METERLINE_DISCOUNT_PERCENT / 100);

  // Each lever's saving is the drop at its own step. Because the steps
  // chain (each starts where the last ended), the five savings add up
  // to current minus optimised exactly - nothing is counted twice.
  const levers: LeverSaving[] = [
    {
      id: "downgrade",
      label: "Cheaper model",
      monthlySavingUsd: currentMonthlyCostUsd - costAfterDowngrade,
      explanation:
        chosenModel.id === base.currentModel.id
          ? `${base.currentModel.displayName} is already the cheapest model that fits your quality choice, so this lever saves nothing.`
          : `Move this line from ${base.currentModel.displayName} to ${chosenModel.displayName}, the cheapest model that fits your quality choice.`,
    },
    {
      id: "routing",
      label: "Routing easy requests",
      monthlySavingUsd: costAfterDowngrade - costAfterRouting,
      explanation: routedModel
        ? `Assumes ${ROUTED_SHARE_PERCENT}% of requests are easy and go to ${routedModel.displayName}; the other ${100 - ROUTED_SHARE_PERCENT}% stay on ${chosenModel.displayName}.`
        : "Not applied here: routing needs a routable task type, quality below must-stay-frontier, and a cheaper small model.",
    },
    {
      id: "caching",
      label: "Prompt caching",
      monthlySavingUsd: costAfterRouting - costAfterCaching,
      explanation:
        repeatedPrefixPercent > 0
          ? `The repeated ${repeatedPrefixPercent}% of input pays each model's listed cached price; models with no listed cached price get no caching saving.`
          : "No repeated prefix was entered, so there is nothing to cache.",
    },
    {
      id: "batch",
      label: "Batch pricing",
      monthlySavingUsd: costAfterCaching - costAfterBatch,
      explanation:
        canWaitPercent > 0
          ? `The ${canWaitPercent}% that can wait 24 hours pays each model's listed batch discount; models with no listed batch discount get none.`
          : "Nothing on this line can wait 24 hours, so batch pricing does not apply.",
    },
    {
      id: "meterline",
      label: "Meterline committed capacity",
      monthlySavingUsd: costAfterBatch - optimisedMonthlyCostUsd,
      explanation: `Meterline's assumed ${METERLINE_DISCOUNT_PERCENT}% committed-capacity discount, applied last to the cost left after every other lever.`,
    },
  ];

  // One-sentence reason for the whole line.
  const reason =
    chosenModel.id !== base.currentModel.id
      ? `${chosenModel.displayName} fits this task at your quality level for less than ${base.currentModel.displayName}${routedModel ? `, and the easy ${ROUTED_SHARE_PERCENT}% can go to ${routedModel.displayName}` : ""}.`
      : routedModel
        ? `${base.currentModel.displayName} is already the right main model, but the easy ${ROUTED_SHARE_PERCENT}% of requests can go to ${routedModel.displayName}.`
        : `${base.currentModel.displayName} is already the cheapest model that fits your quality choice for this line.`;

  return {
    lineId: line.id,
    currentModel: base.currentModel,
    chosenModel,
    routedModel,
    routedSharePercent: routedModel ? ROUTED_SHARE_PERCENT : 0,
    currentMonthlyCostUsd,
    optimisedMonthlyCostUsd,
    monthlySavingUsd: currentMonthlyCostUsd - optimisedMonthlyCostUsd,
    cheaperOptions: base.cheaperOptions,
    levers,
    reason,
  };
}

// A line we could not price, named honestly for the results page.
export interface UnpricedLine {
  lineId: string;
  // What the visitor typed or picked, shown back to them as-is.
  modelName: string;
}

// Totals across all lines, with every lever summed across lines.
export interface WorkloadOptimisation {
  pricedLineCount: number;
  unpricedLines: UnpricedLine[];
  currentMonthlyCostUsd: number;
  optimisedMonthlyCostUsd: number;
  monthlySavingUsd: number;
  annualSavingUsd: number;
  // Per-line results, in the order the visitor entered them.
  lines: LineOptimisationResult[];
  // The five levers summed across priced lines, in pipeline order.
  // Their savings sum to monthlySavingUsd exactly.
  levers: LeverSaving[];
}

// Run every line through the levers and add the results up.
// Unpriced lines are named and excluded from every total.
export function optimiseWorkload(
  lines: WorkloadLine[],
  catalogue: PricedModel[],
): WorkloadOptimisation {
  const results: LineOptimisationResult[] = [];
  const unpricedLines: UnpricedLine[] = [];

  for (const line of lines) {
    const result = optimiseLine(line, catalogue);
    if (result) {
      results.push(result);
    } else {
      unpricedLines.push({
        lineId: line.id,
        modelName: line.model.trim() || "(no model chosen)",
      });
    }
  }

  const currentMonthlyCostUsd = results.reduce(
    (sum, result) => sum + result.currentMonthlyCostUsd, 0,
  );
  const optimisedMonthlyCostUsd = results.reduce(
    (sum, result) => sum + result.optimisedMonthlyCostUsd, 0,
  );
  const monthlySavingUsd = currentMonthlyCostUsd - optimisedMonthlyCostUsd;

  // Sum each lever across lines, keeping pipeline order and labels.
  const leverOrder: LeverId[] = [
    "downgrade", "routing", "caching", "batch", "meterline",
  ];
  const levers = leverOrder.map((id) => {
    const parts = results
      .map((result) => result.levers.find((lever) => lever.id === id))
      .filter((lever): lever is LeverSaving => lever !== undefined);
    return {
      id,
      label: parts[0]?.label ?? id,
      monthlySavingUsd: parts.reduce(
        (sum, lever) => sum + lever.monthlySavingUsd, 0,
      ),
      // The per-line explanations carry the detail; this is the summary.
      explanation:
        id === "meterline"
          ? `Assumed ${METERLINE_DISCOUNT_PERCENT}% committed-capacity discount, applied last.`
          : "See each workload line below for what was assumed.",
    };
  });

  return {
    pricedLineCount: results.length,
    unpricedLines,
    currentMonthlyCostUsd,
    optimisedMonthlyCostUsd,
    monthlySavingUsd,
    annualSavingUsd: monthlySavingUsd * 12,
    lines: results,
    levers,
  };
}

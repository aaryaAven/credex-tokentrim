import { describe, expect, it } from "vitest";
import {
  analyseLine,
  analyseWorkload,
  monthlyCostUsd,
  monthlyTokenVolumes,
  optimiseLine,
  optimiseWorkload,
  type PricedModel,
} from "./costEngine";
import { createEmptyWorkloadLine, type WorkloadLine } from "./workload";

// Small fake catalogue with round numbers, so every expected value below can
// be checked by hand. Real sourced prices live in lib/pricing.ts and are
// deliberately not used here: tests must not break when a provider changes
// its price list.
const flagship: PricedModel = {
  id: "fake-flagship",
  displayName: "Fake Flagship",
  provider: "FakeCo",
  tier: "flagship",
  inputPricePerMillion: 10,
  outputPricePerMillion: 30,
  suitableFor: ["chat", "code-generation", "agentic-multi-step"],
};

const cheaperFlagship: PricedModel = {
  id: "fake-flagship-2",
  displayName: "Fake Flagship 2",
  provider: "OtherCo",
  tier: "flagship",
  inputPricePerMillion: 5,
  outputPricePerMillion: 15,
  suitableFor: ["chat", "code-generation", "agentic-multi-step"],
};

const mid: PricedModel = {
  id: "fake-mid",
  displayName: "Fake Mid",
  provider: "FakeCo",
  tier: "mid",
  inputPricePerMillion: 2,
  outputPricePerMillion: 6,
  suitableFor: ["chat", "summarisation", "rag-qa"],
};

const small: PricedModel = {
  id: "fake-small",
  displayName: "Fake Small",
  provider: "FakeCo",
  tier: "small",
  inputPricePerMillion: 0.5,
  outputPricePerMillion: 1.5,
  suitableFor: ["chat", "classification-extraction"],
};

const catalogue = [flagship, cheaperFlagship, mid, small];

// A line with easy numbers: 10,000 requests, 1,000 input + 500 output tokens
// each = 10M input tokens and 5M output tokens per month.
function makeLine(overrides: Partial<WorkloadLine> = {}): WorkloadLine {
  return {
    ...createEmptyWorkloadLine("line-1"),
    model: "fake-flagship",
    requestsPerMonth: 10_000,
    averageInputTokens: 1_000,
    averageOutputTokens: 500,
    taskType: "chat",
    qualityRequirement: "good-enough-is-fine",
    ...overrides,
  };
}

describe("monthlyTokenVolumes", () => {
  it("multiplies requests by average token sizes", () => {
    expect(monthlyTokenVolumes(makeLine())).toEqual({
      inputTokensPerMonth: 10_000_000,
      outputTokensPerMonth: 5_000_000,
    });
  });
});

describe("monthlyCostUsd", () => {
  it("charges input and output at their own per-million prices", () => {
    // 10M input x $10 + 5M output x $30 = $100 + $150 = $250.
    expect(monthlyCostUsd(monthlyTokenVolumes(makeLine()), flagship)).toBe(
      250,
    );
  });

  it("is zero when there are no tokens", () => {
    const line = makeLine({ averageInputTokens: 0, averageOutputTokens: 0 });
    expect(monthlyCostUsd(monthlyTokenVolumes(line), flagship)).toBe(0);
  });
});

describe("analyseLine", () => {
  it("finds cheaper options, cheapest first, with savings", () => {
    const result = analyseLine(makeLine(), catalogue);
    expect(result?.currentMonthlyCostUsd).toBe(250);
    // Good-enough allows flagship + mid: Fake Mid $50, then Flagship 2 $125.
    expect(result?.cheaperOptions.map((option) => option.model.id)).toEqual([
      "fake-mid",
      "fake-flagship-2",
    ]);
    expect(result?.cheaperOptions[0].monthlySavingUsd).toBe(200);
  });

  it("never recommends below the visitor's quality requirement", () => {
    const result = analyseLine(
      makeLine({ qualityRequirement: "must-stay-frontier" }),
      catalogue,
    );
    expect(result?.cheaperOptions.map((option) => option.model.id)).toEqual([
      "fake-flagship-2",
    ]);
  });

  it("allows the small tier only for cheapest-that-works", () => {
    const result = analyseLine(
      makeLine({ qualityRequirement: "cheapest-that-works" }),
      catalogue,
    );
    expect(result?.cheaperOptions[0].model.id).toBe("fake-small");
  });

  it("does not recommend models unsuitable for the task type", () => {
    // Mid and small are not listed for agentic work, so only the other
    // flagship can be offered even at cheapest-that-works.
    const result = analyseLine(
      makeLine({
        taskType: "agentic-multi-step",
        qualityRequirement: "cheapest-that-works",
      }),
      catalogue,
    );
    expect(result?.cheaperOptions.map((option) => option.model.id)).toEqual([
      "fake-flagship-2",
    ]);
  });

  it("returns undefined for a model with no sourced price", () => {
    expect(analyseLine(makeLine({ model: "unknown-model" }), catalogue)).toBe(
      undefined,
    );
  });

  it("matches the current model by display name, any case", () => {
    const result = analyseLine(makeLine({ model: "fake flagship" }), catalogue);
    expect(result?.currentModel.id).toBe("fake-flagship");
  });
});

describe("analyseWorkload", () => {
  it("totals current vs optimised across lines and counts unpriced lines", () => {
    const totals = analyseWorkload(
      [makeLine(), makeLine({ id: "line-2", model: "unknown-model" })],
      catalogue,
    );
    expect(totals.pricedLineCount).toBe(1);
    expect(totals.unpricedLineCount).toBe(1);
    expect(totals.currentMonthlyCostUsd).toBe(250);
    expect(totals.optimisedMonthlyCostUsd).toBe(50);
    expect(totals.monthlySavingUsd).toBe(200);
    expect(totals.annualSavingUsd).toBe(2400);
  });
});

// ---------------------------------------------------------------------------
// Day 3 lever tests. Same fake round numbers, now with listed cached
// prices (10% of input) and a 50% batch discount, so every expected
// value can still be checked by hand.
// Line volumes stay 10M input + 5M output tokens per month.
// ---------------------------------------------------------------------------

const flagshipWithLevers: PricedModel = {
  ...flagship,
  cachedInputPricePerMillion: 1,
  batchDiscountPercent: 50,
  suitableFor: ["chat", "code-generation", "agentic-multi-step"],
};
const midWithLevers: PricedModel = {
  ...mid,
  cachedInputPricePerMillion: 0.2,
  batchDiscountPercent: 50,
};
const smallWithLevers: PricedModel = {
  ...small,
  cachedInputPricePerMillion: 0.05,
  batchDiscountPercent: 50,
};
const leverCatalogue = [flagshipWithLevers, midWithLevers, smallWithLevers];

// Helper: one lever's saving from a result, by id.
function leverSaving(
  result: ReturnType<typeof optimiseLine>,
  id: string,
): number {
  return (
    result?.levers.find((lever) => lever.id === id)?.monthlySavingUsd ?? -1
  );
}

describe("optimiseLine levers", () => {
  it("applies all five levers in order with hand-checked amounts", () => {
    // Good-enough chat, 50% repeated prefix, 40% can wait.
    // Current (flagship): 10M x $10 + 5M x $30 = $250.
    // 1 Downgrade to mid: 10M x $2 + 5M x $6 = $50. Saving $200.
    // 2 Routing 30% to small ($12.50 full-line): 0.7x50 + 0.3x12.5
    //   = $38.75. Saving $11.25.
    // 3 Caching: mid slice $28.70 + small slice $3.075 = $31.775.
    //   Saving $6.975.
    // 4 Batch: 40% waits at 50% off, factor 0.8: $25.42. Saving $6.355.
    // 5 Meterline 20% last: $20.336. Saving $5.084.
    const result = optimiseLine(
      makeLine({ repeatedPrefixPercent: 50, canWaitPercent: 40 }),
      leverCatalogue,
    );
    expect(result?.currentMonthlyCostUsd).toBeCloseTo(250);
    expect(result?.chosenModel.id).toBe("fake-mid");
    expect(result?.routedModel?.id).toBe("fake-small");
    expect(result?.routedSharePercent).toBe(30);
    expect(leverSaving(result, "downgrade")).toBeCloseTo(200);
    expect(leverSaving(result, "routing")).toBeCloseTo(11.25);
    expect(leverSaving(result, "caching")).toBeCloseTo(6.975);
    expect(leverSaving(result, "batch")).toBeCloseTo(6.355);
    expect(leverSaving(result, "meterline")).toBeCloseTo(5.084);
    expect(result?.optimisedMonthlyCostUsd).toBeCloseTo(20.336);
  });

  it("never double-counts: lever savings sum to the total saving", () => {
    const result = optimiseLine(
      makeLine({ repeatedPrefixPercent: 50, canWaitPercent: 40 }),
      leverCatalogue,
    );
    const leverSum = result?.levers.reduce(
      (sum, lever) => sum + lever.monthlySavingUsd,
      0,
    );
    expect(leverSum).toBeCloseTo(result?.monthlySavingUsd ?? -1);
    expect(result?.monthlySavingUsd).toBeCloseTo(
      (result?.currentMonthlyCostUsd ?? 0) -
        (result?.optimisedMonthlyCostUsd ?? 0),
    );
    // No lever may save a negative amount, and cost never goes below 0.
    for (const lever of result?.levers ?? []) {
      expect(lever.monthlySavingUsd).toBeGreaterThanOrEqual(0);
    }
    expect(result?.optimisedMonthlyCostUsd).toBeGreaterThanOrEqual(0);
  });

  it("caching applies only to the repeated share of input", () => {
    // Frontier-only, flagship alone: no downgrade, no routing.
    // 50% repeated: input = 5M x $10 + 5M x $1 = $55, output $150.
    // Caching saving is $45, not half the whole bill.
    const result = optimiseLine(
      makeLine({
        qualityRequirement: "must-stay-frontier",
        repeatedPrefixPercent: 50,
      }),
      [flagshipWithLevers],
    );
    expect(leverSaving(result, "caching")).toBeCloseTo(45);
    // 0% repeated means nothing to cache.
    const none = optimiseLine(
      makeLine({
        qualityRequirement: "must-stay-frontier",
        repeatedPrefixPercent: 0,
      }),
      [flagshipWithLevers],
    );
    expect(leverSaving(none, "caching")).toBe(0);
  });

  it("gives no caching saving when no cached price is listed", () => {
    // The plain fake flagship has no cachedInputPricePerMillion, so
    // even 100% repeated prefix must save nothing - never guessed.
    const result = optimiseLine(
      makeLine({
        qualityRequirement: "must-stay-frontier",
        repeatedPrefixPercent: 100,
      }),
      [flagship],
    );
    expect(leverSaving(result, "caching")).toBe(0);
  });

  it("batch applies only to the share that can wait", () => {
    // 40% waits at 50% off on a $250 line: saving 250 x 0.4 x 0.5 = $50.
    const result = optimiseLine(
      makeLine({
        qualityRequirement: "must-stay-frontier",
        canWaitPercent: 40,
      }),
      [flagshipWithLevers],
    );
    expect(leverSaving(result, "batch")).toBeCloseTo(50);
    // Nothing can wait: no batch saving.
    const none = optimiseLine(
      makeLine({ qualityRequirement: "must-stay-frontier", canWaitPercent: 0 }),
      [flagshipWithLevers],
    );
    expect(leverSaving(none, "batch")).toBe(0);
    // No listed batch discount: no batch saving, however long it can wait.
    const unlisted = optimiseLine(
      makeLine({
        qualityRequirement: "must-stay-frontier",
        canWaitPercent: 100,
      }),
      [flagship],
    );
    expect(leverSaving(unlisted, "batch")).toBe(0);
  });

  it("applies the Meterline 20% last, on the reduced cost", () => {
    // After batch the line above costs $200, so Meterline saves
    // 20% of $200 = $40 (not 20% of the original $250 = $50),
    // leaving an optimised cost of $160.
    const result = optimiseLine(
      makeLine({
        qualityRequirement: "must-stay-frontier",
        canWaitPercent: 40,
      }),
      [flagshipWithLevers],
    );
    expect(leverSaving(result, "meterline")).toBeCloseTo(40);
    expect(result?.optimisedMonthlyCostUsd).toBeCloseTo(160);
  });

  it("routes only when quality, task type and models allow it", () => {
    // Must-stay-frontier: never routed.
    const frontier = optimiseLine(
      makeLine({ qualityRequirement: "must-stay-frontier" }),
      leverCatalogue,
    );
    expect(frontier?.routedModel).toBeUndefined();
    expect(leverSaving(frontier, "routing")).toBe(0);

    // Code generation is not a routable task type.
    const code = optimiseLine(
      makeLine({ taskType: "code-generation" }),
      [
        flagshipWithLevers,
        { ...midWithLevers, suitableFor: ["code-generation"] },
        { ...smallWithLevers, suitableFor: ["code-generation"] },
      ],
    );
    expect(code?.routedModel).toBeUndefined();
    expect(leverSaving(code, "routing")).toBe(0);

    // Cheapest-that-works already downgrades to the small model,
    // so there is nothing left to route.
    const cheapest = optimiseLine(
      makeLine({ qualityRequirement: "cheapest-that-works" }),
      leverCatalogue,
    );
    expect(cheapest?.chosenModel.id).toBe("fake-small");
    expect(cheapest?.routedModel).toBeUndefined();
    expect(leverSaving(cheapest, "routing")).toBe(0);
  });

  it("returns undefined for a model with no sourced price", () => {
    expect(
      optimiseLine(makeLine({ model: "unknown-model" }), leverCatalogue),
    ).toBeUndefined();
  });
});

describe("optimiseWorkload", () => {
  it("sums levers across lines and names unpriced lines honestly", () => {
    const totals = optimiseWorkload(
      [
        makeLine({ repeatedPrefixPercent: 50, canWaitPercent: 40 }),
        makeLine({ id: "line-2", model: "unknown-model" }),
      ],
      leverCatalogue,
    );
    expect(totals.pricedLineCount).toBe(1);
    expect(totals.unpricedLines).toEqual([
      { lineId: "line-2", modelName: "unknown-model" },
    ]);
    expect(totals.currentMonthlyCostUsd).toBeCloseTo(250);
    expect(totals.optimisedMonthlyCostUsd).toBeCloseTo(20.336);
    expect(totals.annualSavingUsd).toBeCloseTo(totals.monthlySavingUsd * 12);
    // Aggregated levers also sum to the total: still no double-counting.
    const leverSum = totals.levers.reduce(
      (sum, lever) => sum + lever.monthlySavingUsd,
      0,
    );
    expect(leverSum).toBeCloseTo(totals.monthlySavingUsd);
  });
});

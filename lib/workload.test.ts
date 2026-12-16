import { describe, expect, it } from "vitest";
import { createEmptyWorkloadLine, validateWorkloadLine } from "./workload";

// Day 1 smoke tests: the form's data helpers behave as expected.
// Cost-engine tests arrive with the engine on Day 2-3.

describe("createEmptyWorkloadLine", () => {
  it("creates a line with the given id and usable defaults", () => {
    const line = createEmptyWorkloadLine("line-1");

    expect(line.id).toBe("line-1");
    expect(line.requestsPerMonth).toBeGreaterThan(0);
    expect(line.repeatedPrefixPercent).toBe(0);
    expect(line.canWaitPercent).toBe(0);
  });
});

describe("validateWorkloadLine", () => {
  it("accepts a complete line", () => {
    const line = createEmptyWorkloadLine("line-1");
    line.model = "example-model";

    expect(validateWorkloadLine(line)).toEqual([]);
  });

  it("reports a missing model and impossible percentages", () => {
    const line = createEmptyWorkloadLine("line-1");
    line.repeatedPrefixPercent = 140;

    const problems = validateWorkloadLine(line);

    expect(problems).toContain("Model name is missing.");
    expect(problems).toContain(
      "Repeated prefix share must be between 0% and 100%.",
    );
  });
});

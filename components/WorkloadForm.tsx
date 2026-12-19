"use client";

import { useEffect, useState } from "react";
import {
  WORKLOAD_STORAGE_KEY,
  createEmptyWorkloadLine,
  validateWorkloadLine,
  type WorkloadLine,
} from "../lib/workload";
import WorkloadLineFields from "./WorkloadLineFields";
import {
  optimiseWorkload,
  type WorkloadOptimisation,
} from "../lib/costEngine";
import { MODEL_CATALOGUE, PRICES_CHECKED_ON } from "../lib/pricing";
import ResultsPanel from "./ResultsPanel";

// The manual workload form. It owns the list of workload lines and remembers
// them in localStorage, so a page reload does not lose the user's typing.
// Day 2 wired in the cost engine; Day 3 adds the savings levers and the
// results panel shown after submitting.

// Make a unique id for a new line. The fallback covers older browsers.
function makeLineId(): string {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) {
    return crypto.randomUUID();
  }
  return `line-${Date.now()}-${Math.floor(Math.random() * 100000)}`;
}

export default function WorkloadForm() {
  // Start with one blank line. Saved lines replace it after the page loads,
  // because localStorage only exists in the browser, not on the server.
  const [lines, setLines] = useState<WorkloadLine[]>([
    createEmptyWorkloadLine("first-line"),
  ]);
  const [hasLoadedSavedLines, setHasLoadedSavedLines] = useState(false);
  const [message, setMessage] = useState<string>("");
  // The last submitted result. Cleared whenever the form changes, so
  // stale numbers are never shown next to edited inputs.
  const [result, setResult] = useState<WorkloadOptimisation | null>(null);

  // Load saved lines once, when the component first appears in the browser.
  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(WORKLOAD_STORAGE_KEY);
      if (saved) {
        const parsed: unknown = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) {
          setLines(parsed as WorkloadLine[]);
        }
      }
    } catch {
      // Broken saved data should never break the form; start fresh instead.
    }
    setHasLoadedSavedLines(true);
  }, []);

  // Save on every change, but only after loading, so the blank starting
  // line never overwrites the user's saved lines.
  useEffect(() => {
    if (!hasLoadedSavedLines) return;
    try {
      window.localStorage.setItem(WORKLOAD_STORAGE_KEY, JSON.stringify(lines));
    } catch {
      // Storage can be full or blocked; the form still works without it.
    }
  }, [lines, hasLoadedSavedLines]);

  // Replace one line with its updated version.
  function updateLine(updatedLine: WorkloadLine) {
    setResult(null);
    setLines((currentLines) =>
      currentLines.map((line) =>
        line.id === updatedLine.id ? updatedLine : line,
      ),
    );
  }

  // Add a new blank line at the end.
  function addLine() {
    setResult(null);
    setLines((currentLines) => [
      ...currentLines,
      createEmptyWorkloadLine(makeLineId()),
    ]);
  }

  // Remove one line, but always keep at least one.
  function removeLine(lineId: string) {
    setResult(null);
    setLines((currentLines) =>
      currentLines.length > 1
        ? currentLines.filter((line) => line.id !== lineId)
        : currentLines,
    );
  }

  // Submit: validate, then run the cost engine on the priced lines.
  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const problems = lines.flatMap((line, index) =>
      validateWorkloadLine(line).map(
        (problem) => `Workload ${index + 1}: ${problem}`,
      ),
    );

    if (problems.length > 0) {
      setResult(null);
      setMessage(problems.join(" "));
      return;
    }

    // Run every line through the savings levers (lib/costEngine.ts).
    // Lines whose model has no sourced price are named honestly in
    // the results panel instead of being given an invented number.
    const optimisation = optimiseWorkload(lines, MODEL_CATALOGUE);
    if (optimisation.pricedLineCount === 0) {
      setResult(null);
      setMessage(
        "We do not have a sourced price for that model yet, so no number is shown rather than an invented one. Pick a listed model to see your estimate.",
      );
      return;
    }
    setMessage("");
    setResult(optimisation);
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-6" noValidate>
      {lines.map((line, index) => (
        <WorkloadLineFields
          key={line.id}
          line={line}
          lineNumber={index + 1}
          canRemove={lines.length > 1}
          onChange={updateLine}
          onRemove={removeLine}
        />
      ))}

      <div className="flex flex-wrap gap-3">
        <button
          type="button"
          onClick={addLine}
          className="rounded-lg border border-slate-300 bg-white px-5 py-2 font-semibold text-slate-900 transition hover:bg-slate-100 focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500"
        >
          Add another workload
        </button>

        <button
          type="submit"
          className="rounded-lg bg-emerald-600 px-6 py-2 font-semibold text-white transition hover:bg-emerald-500 focus:outline-none focus-visible:ring-4 focus-visible:ring-emerald-300"
        >
          Check my LLM bill
        </button>
      </div>

      {/* Status message, announced politely to screen readers. */}
      {message && (
        <p
          role="status"
          aria-live="polite"
          className="rounded-lg border border-emerald-200 bg-emerald-50 px-5 py-4 text-slate-800"
        >
          {message}
        </p>
      )}

      {/* Results panel: headline numbers, lever bars, per-line detail. */}
      {result && (
        <ResultsPanel result={result} pricesCheckedOn={PRICES_CHECKED_ON} />
      )}
    </form>
  );
}

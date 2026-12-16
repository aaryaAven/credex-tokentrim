"use client";

import { useEffect, useState } from "react";
import {
  WORKLOAD_STORAGE_KEY,
  createEmptyWorkloadLine,
  validateWorkloadLine,
  type WorkloadLine,
} from "../lib/workload";
import WorkloadLineFields from "./WorkloadLineFields";

// The manual workload form. It owns the list of workload lines and remembers
// them in localStorage, so a page reload does not lose the user's typing.
// Day 1 stops at collecting and validating input; the cost engine that turns
// this into a savings report arrives on Day 2-3.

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
    setLines((currentLines) =>
      currentLines.map((line) =>
        line.id === updatedLine.id ? updatedLine : line,
      ),
    );
  }

  // Add a new blank line at the end.
  function addLine() {
    setLines((currentLines) => [
      ...currentLines,
      createEmptyWorkloadLine(makeLineId()),
    ]);
  }

  // Remove one line, but always keep at least one.
  function removeLine(lineId: string) {
    setLines((currentLines) =>
      currentLines.length > 1
        ? currentLines.filter((line) => line.id !== lineId)
        : currentLines,
    );
  }

  // Day 1 submit: validate and explain honestly that results come next.
  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const problems = lines.flatMap((line, index) =>
      validateWorkloadLine(line).map(
        (problem) => `Workload ${index + 1}: ${problem}`,
      ),
    );

    if (problems.length > 0) {
      setMessage(problems.join(" "));
      return;
    }

    setMessage(
      "Your workload is saved in this browser. The savings calculation arrives on Day 2-3 of the build — no numbers are shown until real, sourced prices are in place.",
    );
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
    </form>
  );
}

// ---------------------------------------------------------------------------
// Workload types and small helpers.
//
// A "workload line" is one job the user runs on an LLM, for example
// "support chat bot" or "nightly ticket tagging". A user can have many lines.
// Day 1 only collects this input. Prices and cost maths arrive on Day 2-3,
// so nothing in this file mentions money yet.
// ---------------------------------------------------------------------------

// Providers named in the assignment brief. Model names are typed by the user
// for now; the real model list comes with sourced pricing data on Day 2.
export const PROVIDERS = [
  "OpenAI",
  "Anthropic",
  "Google (Gemini)",
  "Mistral",
  "DeepSeek",
  "Open-weight (Groq / Together)",
  "Other",
] as const;

export type Provider = (typeof PROVIDERS)[number];

// The six task types from the brief.
export const TASK_TYPES = [
  { value: "chat", label: "Chat" },
  { value: "classification-extraction", label: "Classification / extraction" },
  { value: "summarisation", label: "Summarisation" },
  { value: "code-generation", label: "Code generation" },
  { value: "rag-qa", label: "RAG / Q&A" },
  { value: "agentic-multi-step", label: "Agentic / multi-step" },
] as const;

export type TaskType = (typeof TASK_TYPES)[number]["value"];

// How much quality the user is willing to trade for a lower bill.
export const QUALITY_REQUIREMENTS = [
  { value: "must-stay-frontier", label: "Must stay frontier" },
  { value: "good-enough-is-fine", label: "Good enough is fine" },
  { value: "cheapest-that-works", label: "Cheapest that works" },
] as const;

export type QualityRequirement =
  (typeof QUALITY_REQUIREMENTS)[number]["value"];

// One workload line, exactly as the form collects it.
// Numbers are kept as numbers so the cost engine can use them directly later.
export interface WorkloadLine {
  id: string;
  provider: Provider;
  model: string;
  requestsPerMonth: number;
  averageInputTokens: number;
  averageOutputTokens: number;
  taskType: TaskType;
  qualityRequirement: QualityRequirement;
  // Share of the input that is the same repeated prefix (system prompt,
  // shared context). Needed for prompt-caching maths later. 0 to 100.
  repeatedPrefixPercent: number;
  // Share of requests that can wait up to 24 hours.
  // Needed for batch-pricing maths later. 0 to 100.
  canWaitPercent: number;
}

// Create a blank line with sensible starting values.
// The id is passed in so tests can use a fixed id and stay predictable.
export function createEmptyWorkloadLine(id: string): WorkloadLine {
  return {
    id,
    provider: "OpenAI",
    model: "",
    requestsPerMonth: 10000,
    averageInputTokens: 1000,
    averageOutputTokens: 500,
    taskType: "chat",
    qualityRequirement: "good-enough-is-fine",
    repeatedPrefixPercent: 0,
    canWaitPercent: 0,
  };
}

// Check one line and return plain-English problems. An empty list means valid.
// This only checks the shape of the input; it does not judge the values.
export function validateWorkloadLine(line: WorkloadLine): string[] {
  const problems: string[] = [];

  if (line.model.trim() === "") {
    problems.push("Model name is missing.");
  }
  if (!Number.isFinite(line.requestsPerMonth) || line.requestsPerMonth <= 0) {
    problems.push("Requests per month must be more than 0.");
  }
  if (!Number.isFinite(line.averageInputTokens) || line.averageInputTokens < 0) {
    problems.push("Average input tokens cannot be negative.");
  }
  if (
    !Number.isFinite(line.averageOutputTokens) ||
    line.averageOutputTokens < 0
  ) {
    problems.push("Average output tokens cannot be negative.");
  }
  if (line.repeatedPrefixPercent < 0 || line.repeatedPrefixPercent > 100) {
    problems.push("Repeated prefix share must be between 0% and 100%.");
  }
  if (line.canWaitPercent < 0 || line.canWaitPercent > 100) {
    problems.push("Share that can wait must be between 0% and 100%.");
  }

  return problems;
}

// The localStorage key the form uses to remember input across page reloads.
export const WORKLOAD_STORAGE_KEY = "tokentrim-workload-lines";

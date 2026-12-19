import {
  PROVIDERS,
  QUALITY_REQUIREMENTS,
  TASK_TYPES,
  type Provider,
  type QualityRequirement,
  type TaskType,
  type WorkloadLine,
} from "../lib/workload";
import { MODEL_CATALOGUE } from "../lib/pricing";

// Fields for ONE workload line. The parent form owns the list of lines;
// this component only shows one line and reports changes upward.

interface WorkloadLineFieldsProps {
  line: WorkloadLine;
  lineNumber: number;
  canRemove: boolean;
  onChange: (updatedLine: WorkloadLine) => void;
  onRemove: (lineId: string) => void;
}

// Shared styling so every input looks and focuses the same way.
const inputClassName =
  "mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-slate-900 focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500";
const labelClassName = "block font-medium text-slate-900";

export default function WorkloadLineFields({
  line,
  lineNumber,
  canRemove,
  onChange,
  onRemove,
}: WorkloadLineFieldsProps) {
  // Small helpers: each one changes a single field and sends the whole
  // updated line back to the parent form.
  function updateText(field: "model", value: string) {
    onChange({ ...line, [field]: value });
  }

  function updateNumber(
    field:
      | "requestsPerMonth"
      | "averageInputTokens"
      | "averageOutputTokens"
      | "repeatedPrefixPercent"
      | "canWaitPercent",
    value: string,
  ) {
    // An empty box means 0 for now; validation will flag it if that is wrong.
    onChange({ ...line, [field]: value === "" ? 0 : Number(value) });
  }

  // Unique ids per line, so every label points at its own input.
  const idPrefix = `line-${line.id}`;

  return (
    <fieldset className="rounded-xl border border-slate-200 bg-white p-6">
      <legend className="px-2 text-lg font-semibold text-slate-900">
        Workload {lineNumber}
      </legend>

      <div className="grid gap-5 sm:grid-cols-2">
        {/* Provider */}
        <div>
          <label htmlFor={`${idPrefix}-provider`} className={labelClassName}>
            Current provider
          </label>
          <select
            id={`${idPrefix}-provider`}
            value={line.provider}
            onChange={(event) =>
              onChange({ ...line, provider: event.target.value as Provider, model: "" })
            }
            className={inputClassName}
          >
            {PROVIDERS.map((provider) => (
              <option key={provider} value={provider}>
                {provider}
              </option>
            ))}
          </select>
        </div>

        {/* Model: dropdown of models with sourced prices (Day 2). The
            stored value is the model id the cost engine looks up. "Other"
            provider keeps free text; those lines are reported as unpriced
            rather than given an invented price. */}
        <div>
          <label htmlFor={`${idPrefix}-model`} className={labelClassName}>
            Current model
          </label>
          {line.provider === "Other" ? (
            <input
              id={`${idPrefix}-model`}
              type="text"
              value={line.model}
              onChange={(event) => updateText("model", event.target.value)}
              placeholder="Type your model name"
              autoComplete="off"
              className={inputClassName}
            />
          ) : (
            <select
              id={`${idPrefix}-model`}
              value={line.model}
              onChange={(event) => updateText("model", event.target.value)}
              className={inputClassName}
            >
              <option value="">Choose your model</option>
              {MODEL_CATALOGUE.filter(
                (model) => model.provider === line.provider,
              ).map((model) => (
                <option key={model.id} value={model.id}>
                  {model.displayName} ({model.tier})
                </option>
              ))}
            </select>
          )}
        </div>

        {/* Volume */}
        <div>
          <label htmlFor={`${idPrefix}-requests`} className={labelClassName}>
            Requests per month
          </label>
          <input
            id={`${idPrefix}-requests`}
            type="number"
            min={0}
            value={line.requestsPerMonth}
            onChange={(event) =>
              updateNumber("requestsPerMonth", event.target.value)
            }
            className={inputClassName}
          />
        </div>

        {/* Task type */}
        <div>
          <label htmlFor={`${idPrefix}-task`} className={labelClassName}>
            Task type
          </label>
          <select
            id={`${idPrefix}-task`}
            value={line.taskType}
            onChange={(event) =>
              onChange({ ...line, taskType: event.target.value as TaskType })
            }
            className={inputClassName}
          >
            {TASK_TYPES.map((task) => (
              <option key={task.value} value={task.value}>
                {task.label}
              </option>
            ))}
          </select>
        </div>

        {/* Token sizes */}
        <div>
          <label htmlFor={`${idPrefix}-input-tokens`} className={labelClassName}>
            Average input tokens per request
          </label>
          <input
            id={`${idPrefix}-input-tokens`}
            type="number"
            min={0}
            value={line.averageInputTokens}
            onChange={(event) =>
              updateNumber("averageInputTokens", event.target.value)
            }
            className={inputClassName}
          />
        </div>

        <div>
          <label htmlFor={`${idPrefix}-output-tokens`} className={labelClassName}>
            Average output tokens per request
          </label>
          <input
            id={`${idPrefix}-output-tokens`}
            type="number"
            min={0}
            value={line.averageOutputTokens}
            onChange={(event) =>
              updateNumber("averageOutputTokens", event.target.value)
            }
            className={inputClassName}
          />
        </div>

        {/* Quality requirement */}
        <div>
          <label htmlFor={`${idPrefix}-quality`} className={labelClassName}>
            Quality requirement
          </label>
          <select
            id={`${idPrefix}-quality`}
            value={line.qualityRequirement}
            onChange={(event) =>
              onChange({
                ...line,
                qualityRequirement: event.target.value as QualityRequirement,
              })
            }
            className={inputClassName}
          >
            {QUALITY_REQUIREMENTS.map((quality) => (
              <option key={quality.value} value={quality.value}>
                {quality.label}
              </option>
            ))}
          </select>
        </div>

        {/* Repeated prefix share: needed for prompt-caching maths. */}
        <div>
          <label htmlFor={`${idPrefix}-prefix`} className={labelClassName}>
            Repeated prefix share of input (%)
          </label>
          <input
            id={`${idPrefix}-prefix`}
            type="number"
            min={0}
            max={100}
            value={line.repeatedPrefixPercent}
            onChange={(event) =>
              updateNumber("repeatedPrefixPercent", event.target.value)
            }
            aria-describedby={`${idPrefix}-prefix-help`}
            className={inputClassName}
          />
          <p id={`${idPrefix}-prefix-help`} className="mt-1 text-sm text-slate-600">
            How much of each input is the same system prompt or shared context?
          </p>
        </div>

        {/* Batch share: needed for batch-pricing maths. */}
        <div>
          <label htmlFor={`${idPrefix}-can-wait`} className={labelClassName}>
            Share that can wait up to 24 hours (%)
          </label>
          <input
            id={`${idPrefix}-can-wait`}
            type="number"
            min={0}
            max={100}
            value={line.canWaitPercent}
            onChange={(event) =>
              updateNumber("canWaitPercent", event.target.value)
            }
            aria-describedby={`${idPrefix}-can-wait-help`}
            className={inputClassName}
          />
          <p id={`${idPrefix}-can-wait-help`} className="mt-1 text-sm text-slate-600">
            Nightly jobs and other non-urgent work can use batch pricing.
          </p>
        </div>
      </div>

      {/* Remove button: hidden when only one line remains. */}
      {canRemove && (
        <button
          type="button"
          onClick={() => onRemove(line.id)}
          className="mt-6 rounded-lg border border-red-300 px-4 py-2 font-medium text-red-700 transition hover:bg-red-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-red-500"
        >
          Remove workload {lineNumber}
        </button>
      )}
    </fieldset>
  );
}

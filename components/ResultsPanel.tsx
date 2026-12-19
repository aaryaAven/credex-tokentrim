"use client";

import { useEffect, useRef } from "react";
import {
  METERLINE_DISCOUNT_PERCENT,
  ROUTED_SHARE_PERCENT,
  type WorkloadOptimisation,
} from "../lib/costEngine";

// The results panel shown after the visitor submits the workload form.
// Everything here is display only: all maths lives in lib/costEngine.ts.
// Headline numbers first, then where the saving comes from (lever bars),
// then the per-line detail. Honest states are part of the design:
// big saving -> talk to Meterline; tiny saving -> say so plainly.

interface ResultsPanelProps {
  result: WorkloadOptimisation;
  // Date prices were checked, shown so numbers never pretend to be live.
  pricesCheckedOn: string;
}

// Format dollars the same way everywhere: $1,234.56.
function money(value: number): string {
  return value.toLocaleString("en-US", {
    style: "currency",
    currency: "USD",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

export default function ResultsPanel({
  result,
  pricesCheckedOn,
}: ResultsPanelProps) {
  // Move keyboard/screen-reader focus to the results heading when the
  // panel appears, so submitting the form does not leave focus behind.
  const headingRef = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    headingRef.current?.focus();
  }, []);

  const savingPercent =
    result.currentMonthlyCostUsd > 0
      ? (result.monthlySavingUsd / result.currentMonthlyCostUsd) * 100
      : 0;

  // Bars are sized against the biggest lever, so the largest saving
  // fills its bar and the rest are honestly to scale.
  const biggestLeverSaving = Math.max(
    ...result.levers.map((lever) => lever.monthlySavingUsd),
    0,
  );

  // Honest-state thresholds from the brief.
  const isBigSaving = result.monthlySavingUsd > 1000;
  const isSmallSaving = result.monthlySavingUsd < 50;

  return (
    <section
      aria-labelledby="results-heading"
      className="rounded-xl border border-emerald-200 bg-white p-6 shadow-sm sm:p-8"
    >
      <h3
        id="results-heading"
        ref={headingRef}
        tabIndex={-1}
        className="text-2xl font-bold text-slate-900 focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500"
      >
        Your estimated saving
      </h3>
      <p className="mt-2 text-slate-700">
        Based on published provider prices checked {pricesCheckedOn}. This is
        an estimate, not a guarantee — your real bill depends on your actual
        token sizes.
      </p>

      {/* Headline numbers: current, optimised, monthly + annual saving. */}
      <dl className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-lg bg-slate-50 p-4">
          <dt className="text-sm font-medium text-slate-600">
            You spend now
          </dt>
          <dd className="mt-1 text-2xl font-bold text-slate-900">
            {money(result.currentMonthlyCostUsd)}
            <span className="text-base font-medium text-slate-600">
              /month
            </span>
          </dd>
        </div>
        <div className="rounded-lg bg-emerald-50 p-4">
          <dt className="text-sm font-medium text-slate-600">
            Optimised spend
          </dt>
          <dd className="mt-1 text-2xl font-bold text-emerald-800">
            {money(result.optimisedMonthlyCostUsd)}
            <span className="text-base font-medium text-slate-600">
              /month
            </span>
          </dd>
        </div>
        <div className="rounded-lg bg-emerald-50 p-4">
          <dt className="text-sm font-medium text-slate-600">
            Monthly saving
          </dt>
          <dd className="mt-1 text-2xl font-bold text-emerald-800">
            {money(result.monthlySavingUsd)}
            <span className="text-base font-medium text-slate-600">
              /month
            </span>
          </dd>
          <dd className="text-sm text-slate-600">
            {savingPercent.toFixed(0)}% lower than today
          </dd>
        </div>
        <div className="rounded-lg bg-emerald-50 p-4">
          <dt className="text-sm font-medium text-slate-600">
            Annual saving
          </dt>
          <dd className="mt-1 text-2xl font-bold text-emerald-800">
            {money(result.annualSavingUsd)}
            <span className="text-base font-medium text-slate-600">
              /year
            </span>
          </dd>
        </div>
      </dl>

      {/* Honest states: what to do next depends on the size of saving. */}
      {isBigSaving && (
        <p className="mt-6 rounded-lg border border-emerald-300 bg-emerald-50 px-5 py-4 font-medium text-emerald-900">
          You are leaving over $1,000 a month on the table. Book a Meterline
          call and we will help you make these changes without dropping
          quality.
        </p>
      )}
      {isSmallSaving && (
        <p className="mt-6 rounded-lg border border-slate-300 bg-slate-50 px-5 py-4 text-slate-800">
          Honestly, your setup is already efficient — the saving here is under
          $50 a month, so a big migration is not worth it. A better use of
          your time: price-drop alerts, so you hear about it when a cheaper
          model that fits your workload is released.
        </p>
      )}

      {/* Lines we could not price are named, never silently dropped. */}
      {result.unpricedLines.length > 0 && (
        <p
          role="note"
          className="mt-6 rounded-lg border border-amber-300 bg-amber-50 px-5 py-4 text-amber-900"
        >
          Not included above:{" "}
          {result.unpricedLines.map((line) => line.modelName).join(", ")} — we
          do not have a sourced price for{" "}
          {result.unpricedLines.length === 1 ? "that model" : "those models"}{" "}
          yet, so no number is shown rather than an invented one.
        </p>
      )}

      {/* Lever contribution bars, in the order the levers are applied.
          Plain divs, no chart library; each bar has a text label with
          the dollar amount, so nothing depends on seeing the bar. */}
      <h4 className="mt-8 text-lg font-semibold text-slate-900">
        Where the saving comes from
      </h4>
      <p className="mt-1 text-sm text-slate-600">
        Levers are applied in this order, each on the cost left by the one
        before, so no saving is counted twice. Routing assumes{" "}
        {ROUTED_SHARE_PERCENT}% of requests are easy; Meterline&apos;s{" "}
        {METERLINE_DISCOUNT_PERCENT}% committed-capacity discount is applied
        last.
      </p>
      <ul className="mt-4 space-y-4">
        {result.levers.map((lever) => {
          const widthPercent =
            biggestLeverSaving > 0
              ? (lever.monthlySavingUsd / biggestLeverSaving) * 100
              : 0;
          return (
            <li key={lever.id}>
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <span className="font-medium text-slate-900">
                  {lever.label}
                </span>
                <span className="font-semibold text-emerald-800">
                  {money(lever.monthlySavingUsd)}/month
                </span>
              </div>
              <div
                role="img"
                aria-label={`${lever.label} saves ${money(lever.monthlySavingUsd)} per month`}
                className="mt-1 h-3 w-full overflow-hidden rounded-full bg-slate-100"
              >
                <div
                  className="h-full rounded-full bg-emerald-500"
                  style={{ width: `${widthPercent}%` }}
                />
              </div>
            </li>
          );
        })}
      </ul>

      {/* Per-line breakdown: recommendation, one-sentence reason, and
          the top-3 cheaper options for that line. */}
      <h4 className="mt-8 text-lg font-semibold text-slate-900">
        Line by line
      </h4>
      <div className="mt-4 space-y-6">
        {result.lines.map((line, index) => (
          <article
            key={line.lineId}
            aria-labelledby={`result-line-${line.lineId}-heading`}
            className="rounded-lg border border-slate-200 p-5"
          >
            <h5
              id={`result-line-${line.lineId}-heading`}
              className="font-semibold text-slate-900"
            >
              Workload {index + 1}: {line.currentModel.displayName} →{" "}
              {line.chosenModel.displayName}
              {line.routedModel &&
                `, with ${line.routedSharePercent}% routed to ${line.routedModel.displayName}`}
            </h5>
            <p className="mt-2 text-slate-700">{line.reason}</p>
            <p className="mt-2 text-slate-700">
              {money(line.currentMonthlyCostUsd)}/month now →{" "}
              <span className="font-semibold text-emerald-800">
                {money(line.optimisedMonthlyCostUsd)}/month optimised
              </span>{" "}
              (saving {money(line.monthlySavingUsd)}/month).
            </p>

            {line.cheaperOptions.length > 0 ? (
              <>
                <h6 className="mt-4 font-medium text-slate-900">
                  Cheaper model options for this line
                </h6>
                <ul className="mt-2 space-y-2">
                  {line.cheaperOptions.map((option) => (
                    <li key={option.model.id} className="text-slate-700">
                      <span className="font-medium text-slate-900">
                        {option.model.displayName}
                      </span>{" "}
                      ({option.model.provider}, {option.model.tier}) —{" "}
                      {money(option.monthlyCostUsd)}/month before caching,
                      batch and routing, saving{" "}
                      {money(option.monthlySavingUsd)}/month. {option.reason}
                    </li>
                  ))}
                </ul>
              </>
            ) : (
              <p className="mt-4 text-slate-700">
                No cheaper model fits your quality choice for this line —
                savings above come from caching, batch, routing and
                Meterline only.
              </p>
            )}

            {/* This line's lever split, for anyone checking the maths. */}
            <h6 className="mt-4 font-medium text-slate-900">
              How this line&apos;s saving is built
            </h6>
            <ul className="mt-2 space-y-1 text-sm text-slate-700">
              {line.levers.map((lever) => (
                <li key={lever.id}>
                  <span className="font-medium text-slate-900">
                    {lever.label}: {money(lever.monthlySavingUsd)}/month.
                  </span>{" "}
                  {lever.explanation}
                </li>
              ))}
            </ul>
          </article>
        ))}
      </div>
    </section>
  );
}

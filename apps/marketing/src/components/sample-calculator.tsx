"use client";

import { useMemo, useState } from "react";
import {
  runSampleAnalysis,
  type DeadlineUrgency,
  type SampleAnalysisOutput,
} from "@/lib/sample-analysis";

const defaultInput = {
  title: "Build internal KPI dashboard",
  taskType: "software_engineering",
  businessValue: 12000,
  deadlineUrgency: "medium" as DeadlineUrgency,
  complexity: 0.65,
};

function formatMoney(value: number): string {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 0,
  }).format(value);
}

function Results({ result }: { result: SampleAnalysisOutput }) {
  return (
    <div className="relative overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 flex items-center justify-center"
      >
        <div className="rotate-[-18deg] text-5xl font-black uppercase tracking-[0.2em] text-slate-200/80 sm:text-6xl">
          Sample only
        </div>
      </div>

      <div className="relative space-y-5 p-5 sm:p-6">
        <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-950">
          <strong>Illustrative sample — not a real recommendation.</strong>{" "}
          {result.disclaimer}
        </div>

        <div className="grid gap-3 sm:grid-cols-3">
          <div className="rounded-xl bg-slate-50 p-4">
            <div className="text-xs font-semibold uppercase tracking-wide text-slate-500">
              Top illustrative option
            </div>
            <div className="mt-1 text-lg font-semibold text-slate-900">
              {result.recommendedLabel ?? "No viable option"}
            </div>
          </div>
          <div className="rounded-xl bg-slate-50 p-4">
            <div className="text-xs font-semibold uppercase tracking-wide text-slate-500">
              Confidence
            </div>
            <div className="mt-1 text-lg font-semibold text-slate-900">
              {result.confidence.toFixed(2)}
            </div>
          </div>
          <div className="rounded-xl bg-slate-50 p-4">
            <div className="text-xs font-semibold uppercase tracking-wide text-slate-500">
              Human review
            </div>
            <div className="mt-1 text-lg font-semibold text-slate-900">
              Required in product
            </div>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="min-w-full text-left text-sm">
            <thead className="border-b border-slate-200 text-xs uppercase tracking-wide text-slate-500">
              <tr>
                <th className="px-2 py-2 font-semibold">Option</th>
                <th className="px-2 py-2 font-semibold">Cost</th>
                <th className="px-2 py-2 font-semibold">Net value</th>
                <th className="px-2 py-2 font-semibold">ROI</th>
                <th className="px-2 py-2 font-semibold">Time (h)</th>
                <th className="px-2 py-2 font-semibold">Quality</th>
                <th className="px-2 py-2 font-semibold">Risk</th>
                <th className="px-2 py-2 font-semibold">Status</th>
              </tr>
            </thead>
            <tbody>
              {result.rows.map((row) => (
                <tr key={row.optionType} className="border-b border-slate-100">
                  <td className="px-2 py-3 font-medium text-slate-900">
                    {row.label}
                  </td>
                  <td className="px-2 py-3">{formatMoney(row.expectedTotalCost)}</td>
                  <td className="px-2 py-3">{formatMoney(row.expectedNetValue)}</td>
                  <td className="px-2 py-3">
                    {row.roi == null ? "n/a" : row.roi.toFixed(2)}
                  </td>
                  <td className="px-2 py-3">{row.expectedTimeHours}</td>
                  <td className="px-2 py-3">{row.expectedQuality.toFixed(2)}</td>
                  <td className="px-2 py-3">{row.riskScore.toFixed(2)}</td>
                  <td className="px-2 py-3 text-slate-600">
                    {row.excluded
                      ? `Excluded: ${row.exclusionReason ?? "gate"}`
                      : row.optionType === result.recommendedOption
                        ? "Top in sample"
                        : "Alternative"}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="grid gap-4 md:grid-cols-2">
          <div>
            <h3 className="text-sm font-semibold text-slate-900">
              Placeholder assumptions used
            </h3>
            <ul className="mt-2 space-y-1 text-sm text-slate-600">
              <li>Intern wage: ${result.assumptions.internHourlyWage}/hour</li>
              <li>
                Payroll burden:{" "}
                {(result.assumptions.payrollBurdenRate * 100).toFixed(0)}%
              </li>
              <li>
                Supervisor / reviewer: $
                {result.assumptions.supervisorHourlyCost}/hour
              </li>
              <li>
                Employee: ${result.assumptions.employeeHourlyCost}/hour
              </li>
              <li>
                Contractor: ${result.assumptions.contractorHourlyRate}/hour
              </li>
              <li>
                Quality threshold: {result.assumptions.qualityThreshold}
              </li>
            </ul>
          </div>
          <div>
            <h3 className="text-sm font-semibold text-slate-900">Warnings</h3>
            <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-slate-600">
              {result.warnings.map((warning) => (
                <li key={warning}>{warning}</li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
}

export function SampleCalculator() {
  const [title, setTitle] = useState(defaultInput.title);
  const [taskType, setTaskType] = useState(defaultInput.taskType);
  const [businessValue, setBusinessValue] = useState(
    String(defaultInput.businessValue),
  );
  const [deadlineUrgency, setDeadlineUrgency] = useState<DeadlineUrgency>(
    defaultInput.deadlineUrgency,
  );
  const [complexity, setComplexity] = useState(defaultInput.complexity);
  const [submitted, setSubmitted] = useState(defaultInput);

  const result = useMemo(() => runSampleAnalysis(submitted), [submitted]);

  function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSubmitted({
      title: title.trim() || "Untitled sample task",
      taskType: taskType.trim() || "general",
      businessValue: Number(businessValue) || 0,
      deadlineUrgency,
      complexity,
    });
  }

  return (
    <div className="grid gap-8 lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)]">
      <form
        onSubmit={onSubmit}
        className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6"
      >
        <h2 className="text-lg font-semibold text-slate-900">Sample inputs</h2>
        <p className="mt-1 text-sm text-slate-600">
          Nothing is stored. No LLM is called. Calculations use deterministic
          placeholder assumptions from the product blueprint.
        </p>

        <div className="mt-5 space-y-4">
          <div>
            <label htmlFor="title" className="mb-1 block text-sm font-medium">
              Task title
            </label>
            <input
              id="title"
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
            />
          </div>
          <div>
            <label htmlFor="taskType" className="mb-1 block text-sm font-medium">
              Task type
            </label>
            <input
              id="taskType"
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              value={taskType}
              onChange={(e) => setTaskType(e.target.value)}
            />
          </div>
          <div>
            <label
              htmlFor="businessValue"
              className="mb-1 block text-sm font-medium"
            >
              Rough business value (USD)
            </label>
            <input
              id="businessValue"
              type="number"
              min={0}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              value={businessValue}
              onChange={(e) => setBusinessValue(e.target.value)}
            />
          </div>
          <div>
            <label
              htmlFor="deadlineUrgency"
              className="mb-1 block text-sm font-medium"
            >
              Deadline urgency
            </label>
            <select
              id="deadlineUrgency"
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              value={deadlineUrgency}
              onChange={(e) =>
                setDeadlineUrgency(e.target.value as DeadlineUrgency)
              }
            >
              <option value="low">Low</option>
              <option value="medium">Medium</option>
              <option value="high">High</option>
            </select>
          </div>
          <div>
            <label
              htmlFor="complexity"
              className="mb-1 block text-sm font-medium"
            >
              Estimated complexity: {complexity.toFixed(2)}
            </label>
            <input
              id="complexity"
              type="range"
              min={0}
              max={1}
              step={0.05}
              value={complexity}
              onChange={(e) => setComplexity(Number(e.target.value))}
              className="w-full"
            />
          </div>
          <button
            type="submit"
            className="inline-flex w-full items-center justify-center rounded-lg bg-brand-700 px-4 py-2.5 text-sm font-semibold text-white hover:bg-brand-800"
          >
            Run sample comparison
          </button>
        </div>
      </form>

      <Results result={result} />
    </div>
  );
}

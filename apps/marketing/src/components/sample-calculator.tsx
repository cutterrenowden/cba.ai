"use client";

import { useMemo, useState } from "react";
import { Button } from "@/components/marketing/button";
import { Card } from "@/components/marketing/card";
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
    <Card className="relative overflow-hidden">
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 flex items-center justify-center"
      >
        <div className="rotate-[-18deg] font-sans text-5xl font-black uppercase tracking-[0.2em] text-outline-variant/40 sm:text-6xl">
          Sample only
        </div>
      </div>

      <div className="relative space-y-5">
        <div className="border border-gold/40 px-4 py-3 font-sans text-body-sm text-on-surface-variant">
          <strong className="text-white">
            Illustrative sample — not a real recommendation.
          </strong>{" "}
          {result.disclaimer}
        </div>

        <div className="grid gap-3 sm:grid-cols-3">
          <div className="border border-outline-variant p-4">
            <div className="font-sans text-label-caps uppercase tracking-widest text-on-surface-variant">
              Top illustrative option
            </div>
            <div className="mt-1 font-display text-headline-md text-white">
              {result.recommendedLabel ?? "No viable option"}
            </div>
          </div>
          <div className="border border-outline-variant p-4">
            <div className="font-sans text-label-caps uppercase tracking-widest text-on-surface-variant">
              Confidence
            </div>
            <div className="mt-1 font-display text-headline-md text-gold">
              {result.confidence.toFixed(2)}
            </div>
          </div>
          <div className="border border-outline-variant p-4">
            <div className="font-sans text-label-caps uppercase tracking-widest text-on-surface-variant">
              Human review
            </div>
            <div className="mt-1 font-display text-headline-md text-white">
              Required in product
            </div>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="min-w-full text-left font-sans text-body-sm">
            <thead className="border-b border-outline-variant font-sans text-label-caps uppercase tracking-widest text-on-surface-variant">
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
                <tr
                  key={row.optionType}
                  className="border-b border-outline-variant"
                >
                  <td className="px-2 py-3 font-medium text-white">
                    {row.label}
                  </td>
                  <td className="px-2 py-3 text-on-surface-variant">
                    {formatMoney(row.expectedTotalCost)}
                  </td>
                  <td className="px-2 py-3 text-on-surface-variant">
                    {formatMoney(row.expectedNetValue)}
                  </td>
                  <td className="px-2 py-3 text-on-surface-variant">
                    {row.roi == null ? "n/a" : row.roi.toFixed(2)}
                  </td>
                  <td className="px-2 py-3 text-on-surface-variant">
                    {row.expectedTimeHours}
                  </td>
                  <td className="px-2 py-3 text-on-surface-variant">
                    {row.expectedQuality.toFixed(2)}
                  </td>
                  <td className="px-2 py-3 text-on-surface-variant">
                    {row.riskScore.toFixed(2)}
                  </td>
                  <td className="px-2 py-3 text-on-surface-variant">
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
            <h3 className="font-sans text-body-sm font-semibold text-white">
              Placeholder assumptions used
            </h3>
            <ul className="mt-2 space-y-1 font-sans text-body-sm text-on-surface-variant">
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
            <h3 className="font-sans text-body-sm font-semibold text-white">
              Warnings
            </h3>
            <ul className="mt-2 list-disc space-y-1 pl-5 font-sans text-body-sm text-on-surface-variant">
              {result.warnings.map((warning) => (
                <li key={warning}>{warning}</li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </Card>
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
      <Card>
        <form onSubmit={onSubmit}>
          <h2 className="font-display text-headline-md text-white">
            Sample inputs
          </h2>
          <p className="mt-1 font-sans text-body-sm text-on-surface-variant">
            Nothing is stored. No LLM is called. Calculations use deterministic
            placeholder assumptions from the product blueprint.
          </p>

          <div className="mt-5 space-y-4">
            <div>
              <label htmlFor="title" className="mb-1 block font-sans text-body-sm">
                Task title
              </label>
              <input
                id="title"
                className="input-field"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
              />
            </div>
            <div>
              <label
                htmlFor="taskType"
                className="mb-1 block font-sans text-body-sm"
              >
                Task type
              </label>
              <input
                id="taskType"
                className="input-field"
                value={taskType}
                onChange={(e) => setTaskType(e.target.value)}
              />
            </div>
            <div>
              <label
                htmlFor="businessValue"
                className="mb-1 block font-sans text-body-sm"
              >
                Rough business value (USD)
              </label>
              <input
                id="businessValue"
                type="number"
                min={0}
                className="input-field"
                value={businessValue}
                onChange={(e) => setBusinessValue(e.target.value)}
              />
            </div>
            <div>
              <label
                htmlFor="deadlineUrgency"
                className="mb-1 block font-sans text-body-sm"
              >
                Deadline urgency
              </label>
              <select
                id="deadlineUrgency"
                className="input-field"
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
                className="mb-1 block font-sans text-body-sm"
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
                className="w-full accent-gold"
              />
            </div>
            <Button type="submit" className="w-full">
              Run sample comparison
            </Button>
          </div>
        </form>
      </Card>

      <Results result={result} />
    </div>
  );
}

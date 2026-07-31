"use client";

import { useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import type { PlanningQuestion, QuestionAnswer } from "@cba/contracts";

import { Button, FormField, Input, Panel, RadioGroup, Textarea } from "@/components/planning/ui";
import { CheckCircleIcon } from "@/components/planning/ui/icons";

import { saveAnswersAction, updateAnalysisFromAnswersAction } from "./questions-actions";

/**
 * Answerable planning questions (rescue RC2): the triaged, deduplicated
 * question list with per-question answer / use-default / mark-unknown
 * controls. Answers save without recomputing; the explicit "Update
 * analysis" action re-runs the deterministic engines with them.
 *
 * The `answers` prop (server state) is the single source of answered-ness;
 * local state holds only drafts and which answered cards are reopened.
 */

const PRIMARY_QUESTION_COUNT = 5;
const VISIBLE_ITEM_ROWS = 8;

interface Props {
  analysisId: string;
  questions: PlanningQuestion[];
  answers: QuestionAnswer[];
  canAnswer: boolean;
}

export function PlanningQuestionsPanel({ analysisId, questions, answers, canAnswer }: Props) {
  const answersById = useMemo(
    () => new Map(answers.map((answer) => [answer.questionId, answer])),
    [answers],
  );
  const answeredCount = questions.filter((q) => answersById.has(q.id)).length;
  const [footerError, setFooterError] = useState<string | null>(null);
  const [isUpdating, startUpdate] = useTransition();

  const primary = questions.slice(0, PRIMARY_QUESTION_COUNT);
  const rest = questions.slice(PRIMARY_QUESTION_COUNT);

  return (
    <div id="planning-questions" className="scroll-mt-4">
      <Panel title="Planning questions">
        <p className="mb-stack-sm font-plan-sans text-body-sm text-on-surface-variant">
          Answers sharpen the plan — nothing blocks on them. Each question shows
          what&rsquo;s assumed meanwhile.
        </p>
        {!canAnswer && questions.length > 0 ? (
          <p className="mb-stack-sm font-plan-sans text-body-sm text-on-surface-variant">
            Your role can view but not answer planning questions.
          </p>
        ) : null}

        {questions.length === 0 ? (
          <p className="font-plan-sans text-body-sm text-on-surface-variant">
            No open questions — the backlog gave the planner what it needed.
          </p>
        ) : (
          <>
            <ul className="flex flex-col gap-stack-sm">
              {primary.map((question) => (
                <QuestionCard
                  key={question.id}
                  analysisId={analysisId}
                  question={question}
                  saved={answersById.get(question.id)}
                  canAnswer={canAnswer}
                />
              ))}
            </ul>
            {rest.length > 0 ? (
              <details className="mt-stack-sm">
                <summary className="inline-flex cursor-pointer rounded-plan font-plan-sans text-body-sm text-on-surface-variant hover:text-on-surface focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold focus-visible:ring-offset-2 focus-visible:ring-offset-surface">
                  More questions ({rest.length})
                </summary>
                <ul className="mt-stack-sm flex flex-col gap-stack-sm">
                  {rest.map((question) => (
                    <QuestionCard
                      key={question.id}
                      analysisId={analysisId}
                      question={question}
                      saved={answersById.get(question.id)}
                      canAnswer={canAnswer}
                    />
                  ))}
                </ul>
              </details>
            ) : null}

            <div className="mt-stack-md flex flex-col gap-2 border-t border-outline-variant/60 pt-stack-sm">
              <div className="flex flex-wrap items-center gap-stack-sm">
                <p className="font-plan-sans text-body-sm text-on-surface">
                  {answeredCount} of {questions.length} answered
                </p>
                {canAnswer ? (
                  <Button
                    variant="primary"
                    disabled={answeredCount === 0}
                    pending={isUpdating}
                    onClick={() => {
                      setFooterError(null);
                      startUpdate(async () => {
                        const result = await updateAnalysisFromAnswersAction(analysisId);
                        if (result && !result.ok) setFooterError(result.message);
                      });
                    }}
                  >
                    Update analysis with these answers
                  </Button>
                ) : null}
              </div>
              {footerError ? (
                <p role="alert" className="font-plan-sans text-body-sm text-rose">
                  {footerError}
                </p>
              ) : null}
              {canAnswer ? (
                <p className="font-plan-sans text-body-sm text-on-surface-variant">
                  Re-runs the deterministic engines with your answers — takes
                  seconds and never re-reads the backlog with AI. Creates a new
                  version; this one is kept.
                </p>
              ) : null}
            </div>
          </>
        )}
      </Panel>
    </div>
  );
}

// ---------------------------------------------------------------------------
// One question
// ---------------------------------------------------------------------------

function answerSummary(question: PlanningQuestion, answer: QuestionAnswer): string {
  if (answer.response === "use_default") {
    return question.recommendedDefault ? `Using default — ${question.recommendedDefault}` : "Using default";
  }
  if (answer.response === "unknown") return "Marked unknown";
  if (question.answerType === "hours_per_item" && answer.itemValues) {
    const parts = Object.values(answer.itemValues).map((hours) => `${hours}h`);
    return parts.length > 3 ? `${parts.slice(0, 3).join(", ")}, …` : parts.join(", ");
  }
  if (question.answerType === "hours_per_week" && typeof answer.value === "number") {
    return `${answer.value} h/week`;
  }
  if (question.answerType === "confirm_dependency") {
    return answer.confirmed ? "Yes" : "No";
  }
  if (typeof answer.value === "string") {
    return answer.value.length > 60 ? `${answer.value.slice(0, 60)}…` : answer.value;
  }
  return "Answered";
}

function QuestionCard({
  analysisId,
  question,
  saved,
  canAnswer,
}: {
  analysisId: string;
  question: PlanningQuestion;
  saved: QuestionAnswer | undefined;
  canAnswer: boolean;
}) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [editing, setEditing] = useState(false);

  // Drafts (kept even while collapsed so "Edit" restores what was typed).
  const [itemHours, setItemHours] = useState<Record<string, string>>(() => {
    const initial: Record<string, string> = {};
    if (saved?.itemValues) {
      for (const [key, hours] of Object.entries(saved.itemValues)) initial[key] = String(hours);
    }
    return initial;
  });
  const [weekHours, setWeekHours] = useState<string>(
    saved && typeof saved.value === "number" ? String(saved.value) : "",
  );
  const [text, setText] = useState<string>(
    saved && typeof saved.value === "string" ? saved.value : "",
  );
  const [depChoice, setDepChoice] = useState<string>(
    saved?.confirmed === true ? "yes" : saved?.confirmed === false ? "no" : "",
  );

  const submit = (answer: QuestionAnswer) => {
    setError(null);
    startTransition(async () => {
      const result = await saveAnswersAction(analysisId, [answer]);
      if (!result.ok) {
        setError(result.message);
        return;
      }
      setEditing(false);
      router.refresh();
    });
  };

  const draftAnswer = (): QuestionAnswer | null => {
    if (question.answerType === "hours_per_item") {
      const itemValues: Record<string, number> = {};
      for (const item of question.relatedItems) {
        const raw = itemHours[item.key]?.trim();
        if (!raw) continue;
        const hours = Number(raw);
        if (Number.isFinite(hours) && hours > 0) itemValues[item.key] = hours;
      }
      if (Object.keys(itemValues).length === 0) return null;
      return { questionId: question.id, response: "answered", itemValues };
    }
    if (question.answerType === "hours_per_week") {
      const raw = weekHours.trim();
      if (raw === "") return null;
      const hours = Number(raw);
      if (!Number.isFinite(hours) || hours < 0) return null;
      return { questionId: question.id, response: "answered", value: hours };
    }
    if (question.answerType === "confirm_dependency") {
      if (depChoice !== "yes" && depChoice !== "no") return null;
      return { questionId: question.id, response: "answered", confirmed: depChoice === "yes" };
    }
    const trimmed = text.trim();
    if (trimmed === "") return null;
    return { questionId: question.id, response: "answered", value: trimmed };
  };

  const draft = draftAnswer();
  const unchanged =
    saved !== undefined && draft !== null && JSON.stringify(draft) === JSON.stringify(saved);

  // Collapsed single-line state for an answered question.
  if (saved && !editing) {
    return (
      <li className="rounded-plan-lg border border-outline-variant bg-surface-container-low p-stack-sm">
        <div className="flex flex-wrap items-center gap-2">
          <CheckCircleIcon className="h-4 w-4 shrink-0 text-gold" />
          <span className="min-w-0 flex-1 font-plan-sans text-body-sm text-on-surface">
            {question.question}
          </span>
          <span className="font-plan-sans text-body-sm text-on-surface-variant">
            {answerSummary(question, saved)}
          </span>
          {canAnswer ? (
            <Button variant="secondary" className="px-3 py-1" onClick={() => setEditing(true)}>
              Edit
            </Button>
          ) : null}
        </div>
      </li>
    );
  }

  return (
    <li className="rounded-plan-lg border border-outline-variant bg-surface-container-low p-stack-sm">
      <p className="font-plan-sans text-body-md text-on-surface">{question.question}</p>
      <p className="mt-1 font-plan-sans text-body-sm text-on-surface-variant">
        Why it matters: {question.why}
      </p>
      {question.currentAssumption ? (
        <p className="mt-1 font-plan-sans text-body-sm text-on-surface-variant">
          Assumed for now: {question.currentAssumption}
        </p>
      ) : null}

      {canAnswer ? (
        <div className="mt-stack-sm flex flex-col gap-stack-sm">
          {question.answerType === "hours_per_item" ? (
            <div
              className={
                question.relatedItems.length > VISIBLE_ITEM_ROWS
                  ? "max-h-80 overflow-y-auto pr-1"
                  : undefined
              }
            >
              <ul className="flex flex-col gap-2">
                {question.relatedItems.map((item) => {
                  const inputId = `q-${question.id}-item-${item.key}`;
                  return (
                    <li key={item.key} className="flex items-center gap-stack-sm">
                      <label
                        htmlFor={inputId}
                        className="min-w-0 flex-1 truncate font-plan-sans text-body-sm text-on-surface"
                        title={item.title}
                      >
                        {item.title}
                      </label>
                      <div className="w-28 shrink-0">
                        <Input
                          id={inputId}
                          type="number"
                          min={0}
                          step="1"
                          placeholder="Hours"
                          value={itemHours[item.key] ?? ""}
                          onChange={(event) =>
                            setItemHours((prev) => ({ ...prev, [item.key]: event.target.value }))
                          }
                        />
                      </div>
                    </li>
                  );
                })}
              </ul>
            </div>
          ) : null}

          {question.answerType === "hours_per_week" ? (
            <FormField label="Hours per week" htmlFor={`q-${question.id}-hours`} className="mb-0">
              <div className="w-40">
                <Input
                  id={`q-${question.id}-hours`}
                  type="number"
                  min={0}
                  step="1"
                  placeholder="e.g. 12"
                  value={weekHours}
                  onChange={(event) => setWeekHours(event.target.value)}
                />
              </div>
            </FormField>
          ) : null}

          {question.answerType === "confirm_dependency" ? (
            <RadioGroup
              name={`q-${question.id}-dep`}
              legend="Does this dependency exist?"
              options={[
                { value: "yes", label: "Yes" },
                { value: "no", label: "No" },
              ]}
              value={depChoice}
              onChange={setDepChoice}
            />
          ) : null}

          {question.answerType === "text" ? (
            <FormField label="Your answer" htmlFor={`q-${question.id}-text`} className="mb-0">
              <Textarea
                id={`q-${question.id}-text`}
                rows={2}
                value={text}
                onChange={(event) => setText(event.target.value)}
              />
            </FormField>
          ) : null}

          {error ? (
            <p role="alert" className="font-plan-sans text-body-sm text-rose">
              {error}
            </p>
          ) : null}

          <div className="flex flex-wrap items-center gap-2">
            <Button
              variant="primary"
              className="px-4 py-1.5"
              disabled={draft === null || unchanged}
              pending={isPending}
              onClick={() => {
                if (draft) submit(draft);
              }}
            >
              Save answer
            </Button>
            {question.recommendedDefault ? (
              <Button
                variant="secondary"
                className="px-4 py-1.5"
                pending={isPending}
                onClick={() => submit({ questionId: question.id, response: "use_default" })}
              >
                Use suggested default
              </Button>
            ) : null}
            <Button
              variant="secondary"
              className="px-4 py-1.5"
              pending={isPending}
              onClick={() => submit({ questionId: question.id, response: "unknown" })}
            >
              Mark unknown
            </Button>
            {saved && editing ? (
              <Button variant="secondary" className="px-4 py-1.5" onClick={() => setEditing(false)}>
                Cancel
              </Button>
            ) : null}
          </div>
        </div>
      ) : saved ? (
        <p className="mt-stack-sm font-plan-sans text-body-sm text-on-surface-variant">
          Answered: {answerSummary(question, saved)}
        </p>
      ) : null}
    </li>
  );
}

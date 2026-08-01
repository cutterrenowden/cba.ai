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
  /** True when newer recomputed versions of this analysis exist. */
  superseded?: boolean;
}

export function PlanningQuestionsPanel({
  analysisId,
  questions,
  answers,
  canAnswer,
  superseded = false,
}: Props) {
  const answersById = useMemo(
    () => new Map(answers.map((answer) => [answer.questionId, answer])),
    [answers],
  );
  // Optimistic answered-ness: server props stay the source of truth, but a
  // saved answer counts immediately — the refresh that delivers new props
  // can take seconds, and a silent save read as a lost save (panel P2).
  const [optimisticAnswered, setOptimisticAnswered] = useState<Set<string>>(() => new Set());
  const [announcement, setAnnouncement] = useState("");
  const answeredCount = questions.filter(
    (q) => answersById.has(q.id) || optimisticAnswered.has(q.id),
  ).length;
  const handleSaved = (questionId: string) => {
    setOptimisticAnswered((prev) => {
      const next = new Set(prev);
      next.add(questionId);
      const answered = questions.filter((q) => answersById.has(q.id) || next.has(q.id)).length;
      setAnnouncement(`Answer saved. ${answered} of ${questions.length} answered.`);
      return next;
    });
  };
  const [footerError, setFooterError] = useState<string | null>(null);
  const [isUpdating, startUpdate] = useTransition();
  // In-flight save count: "Update analysis" must wait for every save to
  // land, not merely for one answer to exist — with one answer saved and a
  // second save in flight, the update raced the save (iteration-2 repro:
  // the counter resolved 154ms AFTER the update click).
  const [pendingSaves, setPendingSaves] = useState(0);
  const handleSavePending = (delta: number) =>
    setPendingSaves((count) => Math.max(0, count + delta));

  const primary = questions.slice(0, PRIMARY_QUESTION_COUNT);
  const rest = questions.slice(PRIMARY_QUESTION_COUNT);

  return (
    <div id="planning-questions" className="scroll-mt-4">
      <Panel title="Planning questions">
        <p className="mb-stack-sm font-plan-sans text-body-sm text-on-surface-variant">
          Answers sharpen the plan — nothing blocks on them. Each question shows
          what&rsquo;s assumed meanwhile.
        </p>
        {/* One polite announcer for save feedback (panel finding: saves were
            silent while the refresh round-tripped). */}
        <p aria-live="polite" className="sr-only">
          {announcement}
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
                  onSaved={handleSaved}
                  onSavePending={handleSavePending}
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
                      onSaved={handleSaved}
                      onSavePending={handleSavePending}
                    />
                  ))}
                </ul>
              </details>
            ) : null}

            <div className="mt-stack-md flex flex-col gap-2 border-t border-outline-variant/60 pt-stack-sm">
              {superseded ? (
                <p className="font-plan-sans text-body-sm text-on-surface-variant">
                  Newer versions exist — updating from this page creates another
                  branch from THIS version.
                </p>
              ) : null}
              <div className="flex flex-wrap items-center gap-stack-sm">
                <p className="font-plan-sans text-body-sm text-on-surface">
                  {answeredCount} of {questions.length} answered
                </p>
                {canAnswer ? (
                  <Button
                    variant="primary"
                    disabled={answeredCount === 0 || pendingSaves > 0}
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
              {pendingSaves > 0 ? (
                <p className="font-plan-sans text-body-sm text-on-surface-variant">
                  Waiting for answers to finish saving…
                </p>
              ) : null}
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
  onSaved,
  onSavePending,
}: {
  analysisId: string;
  question: PlanningQuestion;
  saved: QuestionAnswer | undefined;
  canAnswer: boolean;
  onSaved?: (questionId: string) => void;
  /** +1 when a save starts, -1 when it settles (success or error). */
  onSavePending?: (delta: number) => void;
}) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [editing, setEditing] = useState(false);
  // Local copy of a just-saved answer so the card collapses to its answered
  // state IMMEDIATELY; the server-prop `saved` takes over after refresh.
  const [localSaved, setLocalSaved] = useState<QuestionAnswer | null>(null);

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
    onSavePending?.(1);
    startTransition(async () => {
      try {
        const result = await saveAnswersAction(analysisId, [answer]);
        if (!result.ok) {
          setError(result.message);
          return;
        }
        setLocalSaved(answer);
        setEditing(false);
        onSaved?.(question.id);
        router.refresh();
      } finally {
        onSavePending?.(-1);
      }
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
  const effectiveSaved = saved ?? localSaved ?? undefined;
  const unchanged =
    effectiveSaved !== undefined &&
    draft !== null &&
    JSON.stringify(draft) === JSON.stringify(effectiveSaved);

  // Collapsed single-line state for an answered question.
  if (effectiveSaved && !editing) {
    return (
      <li className="rounded-plan-lg border border-outline-variant bg-surface-container-low p-stack-sm">
        <div className="flex flex-wrap items-center gap-2">
          <CheckCircleIcon className="h-4 w-4 shrink-0 text-gold" />
          <span className="min-w-0 flex-1 font-plan-sans text-body-sm text-on-surface">
            {question.question}
          </span>
          <span className="font-plan-sans text-body-sm text-on-surface-variant">
            {answerSummary(question, effectiveSaved)}
            {localSaved && !saved ? " — Saved ✓" : ""}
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
      <h3 className="font-plan-sans text-body-md text-on-surface">{question.question}</h3>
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
              <p className="mt-1 font-plan-sans text-body-sm text-on-surface-variant">
                Recorded for reviewers and the audit trail — free-text answers
                do not reschedule the plan.
              </p>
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
            {effectiveSaved && editing ? (
              <Button variant="secondary" className="px-4 py-1.5" onClick={() => setEditing(false)}>
                Cancel
              </Button>
            ) : null}
            {isPending ? (
              <span className="font-plan-sans text-body-sm text-on-surface-variant">Saving…</span>
            ) : null}
          </div>
        </div>
      ) : effectiveSaved ? (
        <p className="mt-stack-sm font-plan-sans text-body-sm text-on-surface-variant">
          Answered: {answerSummary(question, effectiveSaved)}
        </p>
      ) : null}
    </li>
  );
}

/**
 * Planning-question triage: turns the pipeline's raw information gaps into
 * a short, deduplicated, materiality-ranked list of ANSWERABLE questions.
 *
 * Rules (rescue RC2 — the flat clarification list reached 210 entries):
 * - One project-level question per gap FAMILY (missing estimates across 16
 *   items = 1 question listing the items), never one per item.
 * - Implementation-preference gaps (library choice, wording, formats,
 *   docs style) are dropped: a reasonable default beats a question.
 * - Every question says why it matters and what is assumed meanwhile, so
 *   the analysis never blocks on an answer.
 * - Deterministic: same signals in, same questions out (stable ids/order).
 *
 * The raw clarification list remains stored untouched as the audit trail.
 */
import type {
  PlanningQuestion,
  QuestionAnswer,
  RecomputeOverrides,
} from "@cba/contracts";

import { DEFAULT_EFFORT_HOURS } from "./packets";
import { friendlyFactName } from "./evidence";

export interface QuestionSignals {
  /** Items that had neither hours nor story points. */
  missingEstimates: Array<{ key: string; title: string }>;
  /** Per-item profiler gaps (missingInformation), verbatim. */
  profilerGaps: Array<{ key: string; title: string; gap: string }>;
  /** Per-item profiler dependency hints. */
  dependencyHints: Array<{ key: string; title: string; dependsOn: string }>;
  /** Project-level questions from the backlog normalizer. */
  normalizerClarifications: string[];
  /** Dotted paths of missing company-context facts. */
  missingContextFacts: string[];
  /** True when no weekly review capacity is declared anywhere. */
  reviewCapacityUndeclared: boolean;
  /** Dependencies on things OUTSIDE the backlog (external deliverables). */
  externalDependencies?: Array<{ key: string; title: string; dependsOn: string }>;
  /** Per-item evidence for sensitivity raises (populated by profiling). */
  sensitivityFindings?: Array<{
    key: string;
    title: string;
    declared: string;
    assessed: string;
    evidence: string[];
    rationale: string;
  }>;
}

/**
 * Gap texts matching these patterns are implementation preferences a
 * planner can safely default — asking the customer is noise (rescue
 * baseline: "which charting library", "CSV delimiter", "Snowflake or
 * Redshift"). They are dropped from questions (the audit trail keeps the
 * raw gap).
 */
const LOW_VALUE_GAP_PATTERNS: RegExp[] = [
  /\b(chart|charting|graph)\w*\s+(library|framework|tool)/i,
  /\b(library|framework|package|sdk)\b.*\b(prefer|choice|choose|select|which|specific)\b/i,
  /\b(which|what|specific)\b.*\b(library|framework|package|sdk|tool(?:ing)?|technology|platform|vendor|provider|database engine)\b/i,
  /\b(wording|copy|text|label|message|phrasing|tone)\b/i,
  /\b(csv|delimiter|file format|export format|date format|storage format|encoding)\b/i,
  /\b(documentation|docs?)\s+(style|format|template)\b/i,
  /\b(color|theme|font|icon|styling)\b/i,
  /\bnaming\b.*\b(convention|scheme)\b/i,
  /\bempty[- ]state\b/i,
  /\berror[- ]message\b.*\b(wording|copy|text|prefer)/i,
  // Execution-level refinements a delivery team settles while building —
  // they do not move cost/duration/staffing at planning granularity
  // (question audit: a 29-entry tail of these buried the material asks).
  /\b(delivery|notification)\s+(mechanism|channel)s?\b.*\(/i,
  /\b(breakpoints?|screen sizes?|resolutions?|target (mobile )?devices)\b/i,
  /\bnavigation (structure|hierarchy|pattern)\b/i,
  /\bnumber of (onboarding |menu )?(steps|items|levels)\b/i,
  /\bdefinition (and calculation method|of ['"]\w+['"])/i,
  /\binteractivity features\b/i,
];

/**
 * Share of `a`'s word stems (first len-2 chars, min 4) present in `b`.
 * Cheap fuzzy match for dedupe: "delivering" ~ "delivery", "enriched" ~
 * "enrichment". Direction matters — callers pass the CANDIDATE first.
 */
export function stemOverlap(a: string, b: string): number {
  const aStems = [...new Set(a.split(/[^a-z0-9]+/).filter((t) => t.length > 2))].map((t) =>
    t.slice(0, Math.max(4, t.length - 2)),
  );
  if (aStems.length === 0) return 0;
  const hits = aStems.filter((stem) => b.includes(stem)).length;
  return hits / aStems.length;
}

export function isLowValueGap(gap: string): boolean {
  return LOW_VALUE_GAP_PATTERNS.some((p) => p.test(gap));
}

/**
 * Gap families for cross-item deduplication. First match wins; families
 * are ordered so the more decision-relevant classification is chosen when
 * a gap text mentions several concerns.
 */
const GAP_FAMILIES: Array<{
  id: string;
  test: RegExp;
  question: string;
  why: string;
  weight: number;
}> = [
  {
    id: "acceptance-criteria",
    test: /\bacceptance criteria|definition of done|success criteria\b/i,
    question: "Several items have no acceptance criteria. What does “done” look like for them?",
    why: "Without acceptance criteria, effort and review estimates carry wide ranges and rework risk is assumed high.",
    weight: 8,
  },
  {
    id: "scope-split",
    test: /\bsplit\b.*\b(smaller|work items?|tasks?)|too (big|large|vague)\b/i,
    question: "Some items look too large or vague to plan as a single unit. Should they be split before committing to this plan?",
    why: "Oversized items dominate the timeline's uncertainty; splitting them tightens every estimate.",
    weight: 7,
  },
  {
    id: "external-dependency",
    test: /\b(third[- ]party|external|another team|other team|api availability|delivery date|when will|timeline for)\b/i,
    question: "Some items depend on external teams or services whose timing is not stated. When will those be available?",
    why: "External delivery dates gate the schedule directly; the plan assumes they arrive when the depending work is reached.",
    weight: 7,
  },
  {
    id: "performance-target",
    test: /\b(performance|latency|load|throughput|scale|volume|concurren|1m\+|response time)\b/i,
    question: "What are the concrete performance and data-volume targets?",
    why: "Performance targets change architecture-level effort; the plan assumes the targets stated in the backlog and nothing stricter.",
    weight: 5,
  },
  {
    id: "security-compliance",
    test: /\b(security|compliance|audit|access control|permission|role|pii|privacy|encryption)\b/i,
    question: "Are there security, access-control, or compliance requirements beyond what the backlog states?",
    why: "Security-sensitive work is gated by company policy (AI assignment, review depth); unstated requirements change who can do the work.",
    weight: 6,
  },
  {
    id: "environment-integration",
    test: /\b(environment|infrastructure|deploy|hosting|integration detail|credential|endpoint|schema|data source)\b/i,
    question: "Which environments, integrations, or data sources should the plan assume?",
    why: "Integration unknowns widen effort ranges; the plan assumes the systems named in the backlog are reachable and documented.",
    weight: 4,
  },
  {
    id: "design-readiness",
    test: /\b(design|mockup|wireframe|ux|spec)\b/i,
    question: "Are designs/specs ready for the UI-facing items, or does design work precede them?",
    why: "Missing designs add lead time ahead of implementation that the plan does not currently include.",
    weight: 4,
  },
];

const FAMILY_BY_ID = new Map(GAP_FAMILIES.map((f) => [f.id, f]));

interface GapGroup {
  familyId: string | null;
  /** Representative text (first-seen) for singleton groups. */
  text: string;
  items: Array<{ key: string; title: string }>;
}

function normalizeGap(gap: string): string {
  return gap
    .toLowerCase()
    .replace(/["'“”‘’]/g, "")
    .replace(/\([^)]*\)/g, "")
    .replace(/\s+/g, " ")
    .replace(/[.?!\s]+$/g, "")
    .trim();
}

function groupProfilerGaps(gaps: QuestionSignals["profilerGaps"]): GapGroup[] {
  const byFamily = new Map<string, GapGroup>();
  const byText = new Map<string, GapGroup>();
  const order: GapGroup[] = [];
  for (const { key, title, gap } of gaps) {
    if (isLowValueGap(gap)) continue;
    const family = GAP_FAMILIES.find((f) => f.test.test(gap));
    if (family) {
      let group = byFamily.get(family.id);
      if (!group) {
        group = { familyId: family.id, text: gap, items: [] };
        byFamily.set(family.id, group);
        order.push(group);
      }
      if (!group.items.some((i) => i.key === key)) group.items.push({ key, title });
      continue;
    }
    const normalized = normalizeGap(gap);
    let group = byText.get(normalized);
    if (!group) {
      group = { familyId: null, text: gap, items: [] };
      byText.set(normalized, group);
      order.push(group);
    }
    if (!group.items.some((i) => i.key === key)) group.items.push({ key, title });
  }
  return order;
}

/** Stable slug for ungrouped gap questions. */
function gapSlug(text: string): string {
  const words = normalizeGap(text).replace(/[^a-z0-9 ]/g, "").split(" ").slice(0, 6);
  return words.join("-") || "gap";
}

export function buildPlanningQuestions(signals: QuestionSignals): PlanningQuestion[] {
  const questions: PlanningQuestion[] = [];

  if (signals.missingEstimates.length > 0) {
    const n = signals.missingEstimates.length;
    questions.push({
      id: "estimates",
      kind: "estimates",
      question:
        n === 1
          ? `How many hours do you expect “${signals.missingEstimates[0].title}” to take?`
          : `${n} work items have no effort estimate. Roughly how many hours is each?`,
      why: "Effort estimates drive cost and timeline directly; they are the single most decision-relevant input.",
      currentAssumption: `Each unestimated item is assumed at ${DEFAULT_EFFORT_HOURS} hours expected with a widened range.`,
      recommendedDefault: `Keep the ${DEFAULT_EFFORT_HOURS}-hour default range`,
      impact: ["cost", "timeline", "ranking"],
      priority: 100,
      relatedItems: signals.missingEstimates,
      answerType: "hours_per_item",
    });
  }

  if (signals.reviewCapacityUndeclared) {
    questions.push({
      id: "review-capacity",
      kind: "review_capacity",
      question: "How many hours per week can your team spend reviewing finished work?",
      why: "Review capacity decides how much AI-assisted output the team can absorb and whether reviewer-bound plans are feasible.",
      currentAssumption: "Reviews are assumed to consume general engineering time; the reviewer-capacity check is disabled.",
      impact: ["feasibility", "review_capacity", "timeline"],
      priority: 90,
      relatedItems: [],
      answerType: "hours_per_week",
    });
  }

  for (const group of groupProfilerGaps(signals.profilerGaps)) {
    const family = group.familyId ? FAMILY_BY_ID.get(group.familyId) : undefined;
    const size = group.items.length;
    if (family) {
      questions.push({
        id: `gap-${family.id}`,
        kind: "item_gap",
        question: size === 1 ? group.text : family.question,
        why: family.why,
        currentAssumption:
          "The plan proceeds from the backlog as written; unstated details use conservative defaults.",
        impact: ["cost", "timeline"],
        priority: 10 * size + family.weight,
        relatedItems: group.items,
        answerType: "text",
      });
    } else {
      questions.push({
        id: `gap-${gapSlug(group.text)}`,
        kind: "item_gap",
        question: group.text,
        why: "The task profiler flagged this as materially affecting the item's effort or risk.",
        currentAssumption:
          "The plan proceeds from the backlog as written; a conservative default is assumed.",
        impact: ["cost", "timeline"],
        priority: 10 * size,
        relatedItems: group.items,
        answerType: "text",
      });
    }
  }

  // External deliverables: grouped per unique reference (several items can
  // wait on the same thing), asked as a timing question — the schedule
  // gates on the answer, but planning proceeds on the availability
  // assumption instead of failing structurally.
  const externalByRef = new Map<string, { dependsOn: string; items: Array<{ key: string; title: string }> }>();
  for (const ref of signals.externalDependencies ?? []) {
    const norm = ref.dependsOn.toLowerCase();
    const group = externalByRef.get(norm) ?? { dependsOn: ref.dependsOn, items: [] };
    if (!group.items.some((i) => i.key === ref.key)) group.items.push({ key: ref.key, title: ref.title });
    externalByRef.set(norm, group);
  }
  for (const group of externalByRef.values()) {
    questions.push({
      id: `ext-${group.dependsOn.toLowerCase().replace(/[^a-z0-9]+/g, "-").slice(0, 40)}`,
      kind: "dependency",
      question: `When will “${group.dependsOn}” be ready? ${group.items.length === 1 ? `“${group.items[0].title}” depends` : `${group.items.length} items depend`} on it.`,
      why: "This is a dependency on something outside this backlog; its arrival date gates when the depending work can start.",
      currentAssumption: "Assumed available by the time the depending work is scheduled to start.",
      impact: ["timeline", "dependencies", "feasibility"],
      priority: 55,
      relatedItems: group.items,
      answerType: "text",
    });
  }

  const seenDeps = new Set<string>();
  const externalRefs = [...externalByRef.keys()];
  for (const hint of signals.dependencyHints) {
    // A hint that names an external deliverable already covered by an
    // external-dependency timing question is a duplicate ask — matched by
    // containment OR word-stem overlap ("churn model team delivering
    // their API" vs "churn model team API" shares its content stems).
    const hintNorm = hint.dependsOn.toLowerCase();
    if (
      externalRefs.some(
        (ref) =>
          hintNorm.includes(ref) || ref.includes(hintNorm) || stemOverlap(hintNorm, ref) >= 0.6,
      )
    ) {
      continue;
    }
    const slug = `dep-${hint.key}--${hint.dependsOn.toLowerCase().replace(/[^a-z0-9]+/g, "-").slice(0, 40)}`;
    if (seenDeps.has(slug)) continue;
    seenDeps.add(slug);
    questions.push({
      id: slug,
      kind: "dependency",
      question: `Does “${hint.title}” depend on “${hint.dependsOn}”?`,
      why: "Confirmed dependencies change the task order and can lengthen the critical path.",
      currentAssumption: "Not treated as a dependency until you confirm it.",
      recommendedDefault: "No dependency",
      impact: ["dependencies", "timeline"],
      priority: 40,
      relatedItems: [{ key: hint.key, title: hint.title }],
      answerType: "confirm_dependency",
      dependency: { itemKey: hint.key, dependsOnKey: hint.dependsOn },
    });
  }

  // Cross-source dedupe: the normalizer's project-level question wins over
  // a per-item profiler gap asking the same thing ("Which WCAG level?"
  // appeared from both sources in the audit run).
  const normalizerTexts = signals.normalizerClarifications.filter((t) => !isLowValueGap(t));
  const overlapsNormalizer = (text: string) =>
    normalizerTexts.some((n) => stemOverlap(text.toLowerCase(), n.toLowerCase()) >= 0.6);
  for (let i = questions.length - 1; i >= 0; i -= 1) {
    if (questions[i].kind === "item_gap" && overlapsNormalizer(questions[i].question)) {
      questions.splice(i, 1);
    }
  }

  signals.normalizerClarifications.forEach((text, index) => {
    if (isLowValueGap(text)) return;
    questions.push({
      id: `norm-${index}`,
      kind: "normalizer",
      question: text,
      why: "Reading the backlog left this genuinely ambiguous at the project level.",
      currentAssumption: "The most conservative reading of the backlog text is used.",
      impact: ["scope", "timeline"],
      priority: 50,
      relatedItems: [],
      answerType: "text",
    });
  });

  for (const path of signals.missingContextFacts) {
    questions.push({
      id: `fact-${path.replace(/[^a-z0-9.]+/gi, "-")}`,
      kind: "context_fact",
      question: `Add ${friendlyFactName(path)} to your company context.`,
      why: "Missing workspace context lowers estimate confidence; it is defaulted, never invented.",
      currentAssumption: "A configured default stands in for this fact.",
      impact: ["cost", "ranking"],
      priority: 15,
      relatedItems: [],
      answerType: "text",
    });
  }

  return questions.sort((a, b) => b.priority - a.priority || a.id.localeCompare(b.id));
}

/**
 * Deterministic mapping from saved answers to recompute overrides. Only
 * numeric/structural answers change the computation; free-text answers are
 * provenance for the human reader (they never feed a formula).
 */
/**
 * An answer is COMPUTATIONAL when it can change the engines' inputs
 * (numeric estimates, review capacity, confirmed dependency edges).
 * Free-text answers are reviewer context: recorded, never computed.
 */
export function isComputationalAnswer(
  questions: PlanningQuestion[],
  answer: QuestionAnswer,
): boolean {
  const question = questions.find((q) => q.id === answer.questionId);
  if (!question || answer.response !== "answered") return false;
  if (question.kind === "estimates") return answer.itemValues !== undefined && Object.keys(answer.itemValues).length > 0;
  if (question.kind === "review_capacity") return typeof answer.value === "number";
  if (question.kind === "dependency" && question.dependency) return answer.confirmed === true;
  return false;
}

export function overridesFromAnswers(
  questions: PlanningQuestion[],
  answers: QuestionAnswer[],
): RecomputeOverrides {
  const byId = new Map(questions.map((q) => [q.id, q]));
  const overrides: RecomputeOverrides = {};
  const itemEffortHours: Record<string, number> = {};
  const addDependencies: Array<{ itemKey: string; dependsOnKey: string }> = [];

  for (const answer of answers) {
    const question = byId.get(answer.questionId);
    if (!question) continue;
    if (question.kind === "estimates" && answer.response === "answered" && answer.itemValues) {
      const validKeys = new Set(question.relatedItems.map((i) => i.key));
      for (const [key, hours] of Object.entries(answer.itemValues)) {
        if (validKeys.has(key) && Number.isFinite(hours) && hours > 0) {
          itemEffortHours[key] = hours;
        }
      }
    }
    if (
      question.kind === "review_capacity" &&
      answer.response === "answered" &&
      typeof answer.value === "number" &&
      Number.isFinite(answer.value) &&
      answer.value >= 0
    ) {
      overrides.reviewCapacityHoursPerWeek = answer.value;
    }
    if (
      question.kind === "dependency" &&
      answer.response === "answered" &&
      answer.confirmed === true &&
      question.dependency
    ) {
      addDependencies.push({
        itemKey: question.dependency.itemKey,
        dependsOnKey: question.dependency.dependsOnKey,
      });
    }
  }

  if (Object.keys(itemEffortHours).length > 0) overrides.itemEffortHours = itemEffortHours;
  if (addDependencies.length > 0) overrides.addDependencies = addDependencies;
  return overrides;
}

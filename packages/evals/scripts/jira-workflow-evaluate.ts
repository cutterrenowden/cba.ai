/**
 * Synthetic-Jira workflow evaluation — EVALUATOR step.
 *
 * Independent simulated reviewers (a VP of Engineering and an Engineering
 * Manager) each review a planning output blind — no implementation
 * reasoning, no expected answers, no benchmark labels, no before/after
 * framing, no sight of each other — followed by a separate synthesis call
 * that compares the two reviews.
 *
 * These are SIMULATED evaluators. Their output is directional product
 * feedback, not customer research and not validation.
 *
 * Usage:
 *   pnpm --filter @cba/evals run jira:evaluate -- --run=results/jira-workflow/<runId>
 *     [--workspaces=id1,id2] [--packet=jira|backlog] [--tag=cycle1]
 *
 * Requires ANTHROPIC_API_KEY (refuses to run mocked).
 */
import { existsSync, readFileSync, readdirSync } from "node:fs";
import path from "node:path";

import { createLlmClient, deploymentConfigFromEnv, type LlmClient } from "@cba/ai";
import { z } from "zod";

import { writeJson, writeText } from "./jira-workflow-lib";

const ReviewSchema = z.object({
  verdict: z.enum(["would_use", "would_use_with_changes", "would_not_use"]),
  verdict_reason: z.string(),
  /** The reviewer's own priorities — not a prescribed checklist. */
  issues: z
    .array(
      z.object({
        title: z.string(),
        severity: z.enum(["blocker", "major", "minor"]),
        explanation: z.string(),
        /** Verbatim quote from the reviewed document that triggered this. */
        evidence: z.string(),
      }),
    )
    .max(10),
  what_i_trust: z.array(z.string()).max(6),
  what_i_do_not_trust: z.array(z.string()).max(6),
  missing_for_decision: z.array(z.string()).max(8),
  /** Reading experience, judged as the busy reader of this document. */
  presentation: z.object({
    too_verbose: z.boolean(),
    visually_or_conceptually_noisy: z.boolean(),
    easy_to_scan: z.boolean(),
    decision_immediately_clear: z.boolean(),
    /** What you would cut or lead with, in one or two sentences. */
    notes: z.string(),
  }),
  one_sentence_summary: z.string(),
});
export type EvaluatorReview = z.infer<typeof ReviewSchema>;

const SynthesisSchema = z.object({
  objective_defects: z.array(z.object({ finding: z.string(), agreed_by_both: z.boolean(), evidence: z.string() })).max(10),
  unsupported_assumptions: z.array(z.string()).max(8),
  missing_information: z.array(z.string()).max(8),
  planning_or_ranking_problems: z.array(z.string()).max(8),
  explanation_or_ux_problems: z.array(z.string()).max(8),
  subjective_preferences: z.array(z.string()).max(8),
  reviewer_disagreements: z.array(z.string()).max(6),
  /** Best-guess layer per top finding; advisory only. */
  layer_attribution: z
    .array(
      z.object({
        finding: z.string(),
        layer: z.enum([
          "jira_normalization",
          "ai_profiling",
          "missing_info_handling",
          "deterministic_planning",
          "constraints_policies",
          "scenario_ranking",
          "calibration",
          "explanation",
          "product_presentation",
          "not_a_product_issue",
        ]),
      }),
    )
    .max(10),
  highest_confidence_actions: z.array(z.string()).max(5),
});
export type EvaluatorSynthesis = z.infer<typeof SynthesisSchema>;

const VP_SYSTEM = `You are a VP of Engineering at a software company. A planning tool your team evaluates has produced the attached quarterly staffing analysis for your organization. You are deciding whether you would actually take this output into your planning meeting and defend it to your CEO and CFO.

Judge it the way you would judge a document a staff engineer handed you: check whether the numbers hang together, whether the recommendation is defensible, whether anything important is missing, and whether you could answer hard questions about it. Decide for yourself what matters most — there is no checklist. Quote the document verbatim in your evidence fields. Be specific and unsparing; politeness helps nobody.

As you read, test whether the document itself lets you answer: Where did this recommendation come from? Which inputs are measured, confirmed, inferred, defaulted, or missing? Why is it trustworthy or provisional? What does the displayed uncertainty mean? What is included in the cost? How would model choice change cost? What work is included or deferred? What must be confirmed before approval? Treat any of these you cannot answer from the document as a finding.

Separately judge the reading experience: you have three minutes before the meeting. Is the document too verbose? Visually or conceptually noisy? Easy to scan? Is the most important decision immediately clear, or buried? Report these honestly in the presentation fields — say what you would cut or lead with.`;

const EM_SYSTEM = `You are an Engineering Manager. The attached quarterly staffing analysis covers the team you run — you would have to actually execute whichever plan gets picked. You are deciding whether you would rely on this output when committing your team.

Judge it as the person accountable for delivery: are the workload and review assumptions realistic, do the dependencies and sequencing make sense, would your senior engineers accept the review load, do the open questions block you. Decide for yourself what matters most — there is no checklist. Quote the document verbatim in your evidence fields. Be specific and unsparing.

As you read, test whether the document itself lets you answer: Where did this recommendation come from? Which inputs are measured, confirmed, inferred, defaulted, or missing? Why is it trustworthy or provisional? What does the displayed uncertainty mean? What is included in the cost? What work is included or deferred? What must be confirmed before approval? Treat any of these you cannot answer from the document as a finding.

Separately judge the reading experience: you are reading this between standups. Is it too verbose? Visually or conceptually noisy? Easy to scan? Is the most important decision immediately clear, or buried? Report these honestly in the presentation fields — say what you would cut or lead with.`;

const SYNTHESIS_SYSTEM = `You are synthesizing two independent expert reviews of the same planning document. You did not write the document and have no stake in it. Separate what is objectively wrong (both say it, or one shows verbatim evidence) from unsupported assumptions, missing information, planning/ranking problems, explanation/presentation problems, and pure taste. Record where the reviewers disagree rather than resolving the disagreement. For each substantive finding, guess which system layer most likely caused it. Do not invent findings neither reviewer made.`;

const REVIEW_SHAPE = [
  "Return ONLY a JSON object with exactly this shape:",
  "{",
  '  "verdict": "would_use" | "would_use_with_changes" | "would_not_use",',
  '  "verdict_reason": string,',
  '  "issues": [{"title": string, "severity": "blocker" | "major" | "minor", "explanation": string, "evidence": string (verbatim quote)}]  (max 10),',
  '  "what_i_trust": [string] (max 6),',
  '  "what_i_do_not_trust": [string] (max 6),',
  '  "missing_for_decision": [string] (max 8),',
  '  "presentation": {"too_verbose": boolean, "visually_or_conceptually_noisy": boolean, "easy_to_scan": boolean, "decision_immediately_clear": boolean, "notes": string},',
  '  "one_sentence_summary": string',
  "}",
].join("\n");

async function reviewOnce(
  client: LlmClient,
  system: string,
  packet: string,
): Promise<{ review: EvaluatorReview; usage: { inputTokens: number; outputTokens: number }; model: string }> {
  const result = await client.complete({
    system,
    user:
      "Here is the planning analysis document, exactly as the product exported it:\n\n" +
      "-----BEGIN DOCUMENT-----\n" +
      packet +
      "\n-----END DOCUMENT-----\n\n" +
      REVIEW_SHAPE,
    schema: ReviewSchema,
    maxTokens: 3000,
    timeoutMs: 120_000,
  });
  return { review: result.parsed, usage: result.usage, model: result.model };
}

async function synthesize(
  client: LlmClient,
  packet: string,
  vp: EvaluatorReview,
  em: EvaluatorReview,
): Promise<{ synthesis: EvaluatorSynthesis; usage: { inputTokens: number; outputTokens: number } }> {
  const result = await client.complete({
    system: SYNTHESIS_SYSTEM,
    user:
      "Document under review:\n-----BEGIN DOCUMENT-----\n" +
      packet +
      "\n-----END DOCUMENT-----\n\n" +
      "Reviewer A (organizational-decision perspective):\n" +
      JSON.stringify(vp, null, 2) +
      "\n\nReviewer B (delivery-execution perspective):\n" +
      JSON.stringify(em, null, 2) +
      "\n\nReturn ONLY a JSON object with exactly this shape:\n" +
      "{\n" +
      '  "objective_defects": [{"finding": string, "agreed_by_both": boolean, "evidence": string}] (max 10),\n' +
      '  "unsupported_assumptions": [string] (max 8),\n' +
      '  "missing_information": [string] (max 8),\n' +
      '  "planning_or_ranking_problems": [string] (max 8),\n' +
      '  "explanation_or_ux_problems": [string] (max 8),\n' +
      '  "subjective_preferences": [string] (max 8),\n' +
      '  "reviewer_disagreements": [string] (max 6),\n' +
      '  "layer_attribution": [{"finding": string, "layer": "jira_normalization" | "ai_profiling" | "missing_info_handling" | "deterministic_planning" | "constraints_policies" | "scenario_ranking" | "calibration" | "explanation" | "product_presentation" | "not_a_product_issue"}] (max 10),\n' +
      '  "highest_confidence_actions": [string] (max 5)\n' +
      "}",
    schema: SynthesisSchema,
    maxTokens: 3500,
    timeoutMs: 120_000,
  });
  return { synthesis: result.parsed, usage: result.usage };
}

interface Args {
  run: string;
  workspaces: string[] | null;
  packet: "jira" | "backlog";
  tag: string;
}

function parseArgs(argv: string[]): Args {
  const args: Args = { run: "", workspaces: null, packet: "jira", tag: "eval" };
  for (const arg of argv) {
    if (arg.startsWith("--run=")) args.run = arg.slice(6);
    else if (arg.startsWith("--workspaces=")) args.workspaces = arg.slice(13).split(",").filter(Boolean);
    else if (arg.startsWith("--packet=")) args.packet = arg.slice(9) as Args["packet"];
    else if (arg.startsWith("--tag=")) args.tag = arg.slice(6);
    else if (arg !== "--") throw new Error(`Unknown argument: ${arg}`);
  }
  if (!args.run) throw new Error("--run=<run dir> is required");
  return args;
}

async function main() {
  const args = parseArgs(process.argv.slice(2));

  const config = deploymentConfigFromEnv();
  if (config.provider !== "anthropic") {
    throw new Error(
      "Evaluator agents require a real model and refuse to run mocked.\n" +
        "Set ANTHROPIC_API_KEY in the shell env for this command (never commit it).",
    );
  }
  const client = createLlmClient(config);

  const packetName = args.packet === "jira" ? "evaluator-packet.md" : "evaluator-packet-backlog.md";
  const workspaceDirs = readdirSync(args.run, { withFileTypes: true })
    .filter((entry) => entry.isDirectory())
    .map((entry) => entry.name)
    .filter((name) => (args.workspaces ? args.workspaces.includes(name) : true))
    .filter((name) => existsSync(path.join(args.run, name, packetName)));

  if (workspaceDirs.length === 0) throw new Error(`No workspaces with ${packetName} under ${args.run}`);
  console.log(`[evaluate] ${workspaceDirs.length} workspaces, packet=${args.packet}, model=${config.model}, tag=${args.tag}`);

  const rollup: Record<string, unknown>[] = [];
  let totalTokens = 0;

  for (const workspaceId of workspaceDirs) {
    const dir = path.join(args.run, workspaceId);
    const outDir = path.join(dir, `review-${args.tag}-${args.packet}`);
    const packet = readFileSync(path.join(dir, packetName), "utf8");
    console.log(`\n[${workspaceId}]`);

    const started = Date.now();
    // Independent: both see only the packet; neither sees the other.
    const [vp, em] = await Promise.all([
      reviewOnce(client, VP_SYSTEM, packet),
      reviewOnce(client, EM_SYSTEM, packet),
    ]);
    const synthesis = await synthesize(client, packet, vp.review, em.review);
    const durationMs = Date.now() - started;

    const tokens =
      vp.usage.inputTokens + vp.usage.outputTokens +
      em.usage.inputTokens + em.usage.outputTokens +
      synthesis.usage.inputTokens + synthesis.usage.outputTokens;
    totalTokens += tokens;

    writeJson(outDir, "vp-review.json", vp.review);
    writeJson(outDir, "em-review.json", em.review);
    writeJson(outDir, "synthesis.json", synthesis.synthesis);
    writeJson(outDir, "meta.json", {
      model: vp.model,
      packet: args.packet,
      tag: args.tag,
      durationMs,
      tokens,
      generatedAt: new Date().toISOString(),
      note: "Simulated reviewers; directional product feedback only.",
    });
    writeText(
      outDir,
      "REVIEWS.md",
      [
        `# Simulated reviews — ${workspaceId} (${args.tag}, ${args.packet} packet)`,
        "",
        `Model: ${vp.model} · tokens ${tokens} · simulated reviewers, not customers`,
        "",
        `## VP of Engineering — ${vp.review.verdict}`,
        vp.review.one_sentence_summary,
        "",
        `Reading experience: verbose=${vp.review.presentation.too_verbose} noisy=${vp.review.presentation.visually_or_conceptually_noisy} scannable=${vp.review.presentation.easy_to_scan} decision-clear=${vp.review.presentation.decision_immediately_clear} — ${vp.review.presentation.notes}`,
        "",
        ...vp.review.issues.map((issue) => `- **${issue.severity}** ${issue.title} — ${issue.explanation}`),
        "",
        `## Engineering Manager — ${em.review.verdict}`,
        em.review.one_sentence_summary,
        "",
        `Reading experience: verbose=${em.review.presentation.too_verbose} noisy=${em.review.presentation.visually_or_conceptually_noisy} scannable=${em.review.presentation.easy_to_scan} decision-clear=${em.review.presentation.decision_immediately_clear} — ${em.review.presentation.notes}`,
        "",
        ...em.review.issues.map((issue) => `- **${issue.severity}** ${issue.title} — ${issue.explanation}`),
        "",
        "## Synthesis — highest-confidence actions",
        ...synthesis.synthesis.highest_confidence_actions.map((action) => `- ${action}`),
        "",
        "## Synthesis — reviewer disagreements",
        ...(synthesis.synthesis.reviewer_disagreements.length
          ? synthesis.synthesis.reviewer_disagreements.map((d) => `- ${d}`)
          : ["(none recorded)"]),
      ].join("\n"),
    );

    console.log(`  VP: ${vp.review.verdict} — ${vp.review.one_sentence_summary.slice(0, 110)}`);
    console.log(`  EM: ${em.review.verdict} — ${em.review.one_sentence_summary.slice(0, 110)}`);
    console.log(`  synthesis: ${synthesis.synthesis.highest_confidence_actions.length} actions, ${tokens} tokens, ${durationMs}ms`);

    rollup.push({
      workspaceId,
      vpVerdict: vp.review.verdict,
      emVerdict: em.review.verdict,
      blockers: [...vp.review.issues, ...em.review.issues].filter((i) => i.severity === "blocker").length,
      majors: [...vp.review.issues, ...em.review.issues].filter((i) => i.severity === "major").length,
      presentation: {
        vp: vp.review.presentation,
        em: em.review.presentation,
      },
      actions: synthesis.synthesis.highest_confidence_actions,
      disagreements: synthesis.synthesis.reviewer_disagreements,
      tokens,
    });
  }

  writeJson(args.run, `reviews-${args.tag}-${args.packet}.json`, {
    tag: args.tag,
    packet: args.packet,
    model: config.model,
    totalTokens,
    generatedAt: new Date().toISOString(),
    note: "Simulated reviewers; directional product feedback only.",
    workspaces: rollup,
  });
  console.log(`\n[evaluate] complete — ${totalTokens} tokens → ${path.join(args.run, `reviews-${args.tag}-${args.packet}.json`)}`);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});

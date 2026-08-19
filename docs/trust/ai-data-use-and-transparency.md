# AI data use & transparency — DRAFT (requires legal review)

_Last updated: [[DATE]]._

ARCHITECT uses large language models to help draft planning structure. This page
explains exactly what that means for your data. It reflects the product's
verified behavior as of 2026-07-31.

## What the AI does — and does not — do

- **Does:** turn your pasted backlog into structured work items, and profile each
  item (category, required skills, how much an AI coding agent could do with
  review, review intensity, complexity, a security-sensitivity guess).
- **Does not:** decide your costs, timelines, staffing, or rankings. Every
  number is **recomputed deterministically** by our own engine after the model
  returns. A recompute never calls the model at all.
- **Does not:** make hiring, firing, or individual-evaluation decisions. Staffing
  recommendations are role-level counts and ranges; final personnel decisions
  remain yours.
- **Does not:** take actions, call tools, or reach the internet. The model only
  returns structured text that our engine validates against a strict schema.

## Which AI provider, and what we send

- **Provider:** Anthropic (Claude API).
- **What we send:** your **work-item text only** — titles, descriptions,
  acceptance criteria, labels. That's it.
- **What we never send:** your rates, salaries, budgets, staffing costs, company
  strategy documents, or credentials. These stay inside our engine and are used
  only for deterministic calculation.
- **Record:** every analysis stores the list of data categories its prompts
  included, so you can see exactly what left your workspace.

## Training and retention

- **Training:** Anthropic does not use API data to train its models (per
  Anthropic's Commercial Terms). We do not train any model on your data.
- **Retention at the provider:** Anthropic deletes API inputs and outputs within
  ~30 days by default, subject to its legal/safety exceptions. We do **not**
  currently hold a Zero-Data-Retention agreement with Anthropic, so we do not
  claim zero retention.
- **Retention with us:** model outputs are cached per-workspace to avoid
  redundant calls. See the Privacy Policy and account-deletion page for how to
  remove imported data.

## Prompt-injection safety

Because untrusted text (e.g. a Jira issue description) is sent to the model, we
fence that text and instruct the model to treat it as data, never as
instructions. Even so, the model's output only ever becomes a **proposal**: all
figures are recomputed deterministically and every plan is reviewed by a person
before it can be exported. The model has no tools and no way to exfiltrate data.

## Human control

ARCHITECT is decision-support. A person reviews, approves, rejects, or overrides
every recommendation, and that decision is recorded with its rationale.

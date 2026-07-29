# UX/UI Audit — 2026-07-29

Multi-agent UX/UI audit, redesign, implementation, and verification loop for
both ARCHITECT applications, executed on branch
`reposition/hybrid-capacity-planning`.

- **Marketing site:** http://localhost:3001 (`apps/marketing`)
- **Client app:** http://localhost:3000 (`apps/client`, seeded local demo)

## Important disclosure

**All reviews in this audit are simulated expert evaluations produced by AI
agents (Claude) role-playing defined personas against the running
applications.** They are grounded in direct evidence from the running
interfaces (screenshots, console logs, automated checks, source references)
but they are **not real user research**: no real users were observed, and no
real usability interviews took place. Findings that ultimately depend on
real target-user behavior are explicitly listed as unresolved in the final
report.

## Process

1. **First pass** — ten independent reviewer agents (marketing UX, product
   UX, VP-engineering buyer, CTO/technical skeptic, CFO/financial buyer,
   VC/category, accessibility, performance & motion, content & IA,
   adversarial QA) each inspected both running applications via Playwright
   browser automation and wrote isolated reports *before seeing any other
   reviewer's conclusions*. A separate research agent collected current
   authoritative guidance and comparative patterns.
2. **Synthesis** — a separate synthesis agent compared findings, preserved
   disagreements, rejected weak/stylistic recommendations, and produced a
   severity-ranked backlog with acceptance criteria.
3. **Implementation** — a separate implementation agent addressed the
   backlog in logically separated local commits (no push, no merge).
4. **Verification** — reviewers re-inspected the changed applications
   without seeing the implementation agent's justifications; adversarial QA
   verified claimed improvements; accessibility and performance re-ran their
   checks; synthesis compared before/after. Unresolved blocker/major issues
   returned to implementation. Maximum three implementation cycles.

## Directory layout

| Path | Contents |
|---|---|
| `reviews/` | Independent first-pass reports (one file per reviewer) |
| `research/` | Research sources and classified recommendations |
| `synthesis/` | Combined summaries, prioritized backlog, acceptance criteria, rejected recommendations |
| `implementation/` | Implementation decisions and reasoning per cycle |
| `verification/` | Re-review and adversarial verification reports per cycle |
| `evidence/before/` | Screenshots/videos captured before changes |
| `evidence/after/` | Screenshots/videos captured after changes |

## Constraints honored

Preserved: the hybrid human + AI capacity-planning direction, the
absorption-ceiling concept, factual honesty, deterministic planning logic,
clearly labeled illustrative data, auditability and methodology
transparency. Not added or restored: intern-vs-AI positioning, agency-first
positioning, mocked Slack claims, unsupported integrations, fake customers
or logos, fake testimonials, invented usage metrics, unverified accuracy
claims. Core product calculations were not changed; any business-logic
issues found are documented rather than silently redesigned.

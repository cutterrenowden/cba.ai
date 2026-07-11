# /README.md

## Project
AI-Powered Intern-vs-AI Cost-Benefit Decision Support System

## Purpose
This package defines an implementation-ready decision-support system for comparing whether work should be performed by an intern, employee, contractor, AI system, hybrid human-AI workflow, or not performed. The system evaluates economic, operational, time-sensitive, quality, risk, compliance, supervision, and strategic tradeoffs.

The system is explicitly **not** an automated hiring system. It supports task allocation, staffing scenario analysis, program economics, and human-reviewed recommendations.

## Implementation mapping

This folder is specification only (no runtime code). The monorepo implementation lives one level up:

| Blueprint concern | Implementation |
|---|---|
| Cost formulas / decision engine | [`packages/core`](../packages/core/README.md) |
| Data schema | [`packages/db`](../packages/db/README.md) |
| Agents / prompts | [`packages/ai`](../packages/ai/README.md) |
| Domain services / audit / review | [`packages/api`](../packages/api/README.md) |
| Integrations | [`packages/integrations`](../packages/integrations/README.md) |
| Client UI / routes | [`apps/client`](../apps/client/README.md) |
| Repo overview | [`../README.md`](../README.md) |

## Required Human Oversight
Any recommendation that could affect a real person, candidate, intern, employee, contractor, hiring decision, internship placement, compensation decision, or task assignment must require human review before action. The system must never automatically select, reject, rank, or screen candidates for employment.

## Core Deliverables
This package contains:

| File | Purpose |
|---|---|
| `/01_problem_definition.md` | Product scope, users, decision boundaries |
| `/02_system_plan.md` | End-to-end system plan and implementation sequence |
| `/03_system_design.md` | Architecture, services, integrations, security |
| `/04_cost_benefit_model.md` | Economic formulas and uncertainty modeling |
| `/05_data_schema.md` | Database entities and structured JSON schemas |
| `/06_ai_agent_design.md` | Internal AI agents, outputs, validators, failure modes |
| `/07_decision_engine.md` | Ranking, scoring, review gates, sensitivity logic |
| `/08_compliance_ethics_risk.md` | Legal, fairness, privacy, security, misuse safeguards |
| `/09_evaluation_plan.md` | Technical, AI, business, and compliance evaluation |
| `/10_mvp_roadmap.md` | MVP scope, user stories, data model, launch checklist |
| `/11_production_roadmap.md` | Enterprise roadmap, monitoring, integrations, SOC 2 readiness |
| `/12_example_walkthroughs.md` | Six detailed scenarios with calculations |
| `/13_prompts.md` | Actual prompt templates for all internal agents |
| `/14_api_spec.md` | Concrete API endpoint specification |
| `/15_ui_ux_spec.md` | Personas, screens, workflows, warnings, accessibility |
| `/16_implementation_tasks.md` | Engineering task breakdown |
| `/17_open_questions.md` | Product, legal, modeling, and implementation questions |
| `/18_red_team_review.md` | Adversarial scenarios and correct behavior |
| `/19_acceptance_criteria.md` | File-by-file acceptance criteria |

## Operating Principles
1. Decision support only; no final automated hiring or employment decisions.
2. Protected characteristics and proxies are prohibited.
3. Assumptions must be visible, configurable, versioned, and auditable.
4. Every recommendation includes uncertainty, sensitivity drivers, caveats, and human-review flags.
5. Retrieved context must never override safety, compliance, legal, or policy constraints.
6. Legal review is required before deployment in any jurisdiction.
7. The system must track predictions versus actual outcomes and update estimates only through governed feedback loops.

## Supported Recommendation Options
- AI-only
- Intern-only
- Employee-only
- Contractor-only
- Hybrid intern + AI
- Hybrid employee + AI
- Hybrid contractor + AI
- Do not perform task
- Defer decision pending more information

## MVP Summary
The MVP supports manual task and project input, manual cost assumptions, intern-vs-AI-vs-employee-vs-contractor comparison, basic hybrid workflows, simple scoring, sensitivity analysis, a human-review checklist, audit logs, and exportable reports.

## Production Summary
Production adds multi-tenancy, enterprise RBAC, HRIS/ATS/payroll/project-management integrations, vector retrieval, Monte Carlo simulation, model monitoring, fairness monitoring, compliance exports, incident response, and SOC 2 readiness.

<!-- HYPER_EXPANDED_ADDENDUM_V2 -->

## Hyper-Expanded Implementation Addendum

This addendum deepens `/README.md` with operational, engineering, compliance, economic, and evaluation detail. It is intentionally explicit so another AI system or implementation team can convert the blueprint into tasks, schemas, prompts, APIs, tests, and review procedures without guessing.

### 1. Repository Purpose

**Purpose.** This section specifies how `repository purpose` must work inside `/README.md` so that the blueprint is implementation-grade rather than merely conceptual.

**Required behavior.**
- Define the owner for repository purpose and record that owner in the project decision log.
- Describe the exact inputs required for repository purpose, including units, currency, timestamp, source, and confidence where relevant.
- Describe the exact outputs produced by repository purpose, including human-readable text and machine-readable fields when applicable.
- State all assumptions used by repository purpose; assumptions must be configurable rather than hard-coded unless they are pure system constants.
- Identify where repository purpose touches interns, employees, contractors, AI systems, hybrid workflows, deferral, or the do-not-perform option.
- Specify which parts of repository purpose are deterministic calculations and which parts may be AI-assisted summaries or estimates.
- Ensure repository purpose never uses protected characteristics, inferred protected traits, or irrelevant personal information.
- Attach human-review requirements to repository purpose whenever a recommendation could affect a real person, budget, staffing plan, or external output.
- Require audit logging for material changes, especially assumption edits, recommendation generation, review decisions, overrides, report exports, and outcome records.
- Expose uncertainty for repository purpose: confidence, low/base/high estimates, stale data warnings, and sensitivity drivers must be visible when material.
- Provide failure behavior for missing information: defer pending more information, lower confidence, block unsafe options, or escalate to the correct reviewer.
- Make sure repository purpose connects back to expected total cost, expected net value, ROI, risk-adjusted score, and break-even logic when economics are involved.

**Implementation details.**
- Create a typed object or documented artifact for repository purpose; do not leave it as informal notes.
- Add validation rules so repository purpose rejects impossible percentages, negative hours, missing units, stale assumptions, and unapproved strategic offsets.
- If repository purpose uses retrieved context, require document-level permissions, citations, stale-source detection, and conflict-resolution behavior.
- If repository purpose uses an LLM, require a versioned prompt, schema validation, repair behavior, confidence score, and Critic/Verifier review for recommendation-critical output.
- If repository purpose affects costs, separate cash costs from strategic offsets such as learning value and talent-pipeline value.
- If repository purpose affects deadlines, model probability of missing the deadline and business cost of delay instead of using vague urgency labels.
- If repository purpose affects quality, model expected quality, error probability, review burden, rework cost, and late-detection probability.
- If repository purpose affects AI use, model API usage, tool calls, orchestration, setup, retrieval, evaluation, maintenance, monitoring, privacy, and security risk.
- If repository purpose affects interns, model wage, burden, onboarding, training, supervision, ramp-up, rework, equipment, licenses, mentor time, and learning value.
- If repository purpose affects contractors, model procurement, onboarding, vendor management, security review, IP risk, availability risk, and contract rate.
- If repository purpose affects employees, model fully loaded hourly cost, context switching, opportunity cost, domain knowledge advantage, speed, and quality.
- Provide examples for repository purpose using placeholder values clearly marked as configurable assumptions.

**Validation and review checklist.**
- Can a reviewer reconstruct how repository purpose influenced the recommendation?
- Are all assumptions for repository purpose visible and editable by authorized users?
- Is there a hard block if repository purpose introduces protected-characteristic data or automated hiring behavior?
- Does repository purpose generate an audit event when changed or used in a recommendation?
- Does repository purpose have a fallback state when required data is missing?
- Does repository purpose include sensitivity analysis when it materially changes the ranking?
- Does repository purpose preserve the separation between task economics and individual hiring decisions?
- Does repository purpose make uncertainty obvious rather than burying it in a footnote?

**Relevant system elements.**
- Options touched: AI-only, Intern-only, Employee-only, Contractor-only; Hybrid intern + AI, Hybrid employee + AI, Hybrid contractor + AI, Do not perform task, Defer pending more information.
- Core controls: human review, audit logging, assumption versioning, schema validation, math verification, RBAC, tenant isolation, source citation.
- Risk areas: disparate-impact risk, proxy-discrimination risk, privacy risk, security risk.

### 2. Reader Orientation

**Purpose.** This section specifies how `reader orientation` must work inside `/README.md` so that the blueprint is implementation-grade rather than merely conceptual.

**Required behavior.**
- Define the owner for reader orientation and record that owner in the project decision log.
- Describe the exact inputs required for reader orientation, including units, currency, timestamp, source, and confidence where relevant.
- Describe the exact outputs produced by reader orientation, including human-readable text and machine-readable fields when applicable.
- State all assumptions used by reader orientation; assumptions must be configurable rather than hard-coded unless they are pure system constants.
- Identify where reader orientation touches interns, employees, contractors, AI systems, hybrid workflows, deferral, or the do-not-perform option.
- Specify which parts of reader orientation are deterministic calculations and which parts may be AI-assisted summaries or estimates.
- Ensure reader orientation never uses protected characteristics, inferred protected traits, or irrelevant personal information.
- Attach human-review requirements to reader orientation whenever a recommendation could affect a real person, budget, staffing plan, or external output.
- Require audit logging for material changes, especially assumption edits, recommendation generation, review decisions, overrides, report exports, and outcome records.
- Expose uncertainty for reader orientation: confidence, low/base/high estimates, stale data warnings, and sensitivity drivers must be visible when material.
- Provide failure behavior for missing information: defer pending more information, lower confidence, block unsafe options, or escalate to the correct reviewer.
- Make sure reader orientation connects back to expected total cost, expected net value, ROI, risk-adjusted score, and break-even logic when economics are involved.

**Implementation details.**
- Create a typed object or documented artifact for reader orientation; do not leave it as informal notes.
- Add validation rules so reader orientation rejects impossible percentages, negative hours, missing units, stale assumptions, and unapproved strategic offsets.
- If reader orientation uses retrieved context, require document-level permissions, citations, stale-source detection, and conflict-resolution behavior.
- If reader orientation uses an LLM, require a versioned prompt, schema validation, repair behavior, confidence score, and Critic/Verifier review for recommendation-critical output.
- If reader orientation affects costs, separate cash costs from strategic offsets such as learning value and talent-pipeline value.
- If reader orientation affects deadlines, model probability of missing the deadline and business cost of delay instead of using vague urgency labels.
- If reader orientation affects quality, model expected quality, error probability, review burden, rework cost, and late-detection probability.
- If reader orientation affects AI use, model API usage, tool calls, orchestration, setup, retrieval, evaluation, maintenance, monitoring, privacy, and security risk.
- If reader orientation affects interns, model wage, burden, onboarding, training, supervision, ramp-up, rework, equipment, licenses, mentor time, and learning value.
- If reader orientation affects contractors, model procurement, onboarding, vendor management, security review, IP risk, availability risk, and contract rate.
- If reader orientation affects employees, model fully loaded hourly cost, context switching, opportunity cost, domain knowledge advantage, speed, and quality.
- Provide examples for reader orientation using placeholder values clearly marked as configurable assumptions.

**Validation and review checklist.**
- Can a reviewer reconstruct how reader orientation influenced the recommendation?
- Are all assumptions for reader orientation visible and editable by authorized users?
- Is there a hard block if reader orientation introduces protected-characteristic data or automated hiring behavior?
- Does reader orientation generate an audit event when changed or used in a recommendation?
- Does reader orientation have a fallback state when required data is missing?
- Does reader orientation include sensitivity analysis when it materially changes the ranking?
- Does reader orientation preserve the separation between task economics and individual hiring decisions?
- Does reader orientation make uncertainty obvious rather than burying it in a footnote?

**Relevant system elements.**
- Options touched: AI-only, Intern-only, Employee-only, Contractor-only; Hybrid intern + AI, Hybrid employee + AI, Hybrid contractor + AI, Do not perform task, Defer pending more information.
- Core controls: human review, audit logging, assumption versioning, schema validation, math verification, RBAC, tenant isolation, source citation.
- Risk areas: proxy-discrimination risk, privacy risk, security risk, vendor risk.

### 3. Decision-Support Boundary

**Purpose.** This section specifies how `decision-support boundary` must work inside `/README.md` so that the blueprint is implementation-grade rather than merely conceptual.

**Required behavior.**
- Define the owner for decision-support boundary and record that owner in the project decision log.
- Describe the exact inputs required for decision-support boundary, including units, currency, timestamp, source, and confidence where relevant.
- Describe the exact outputs produced by decision-support boundary, including human-readable text and machine-readable fields when applicable.
- State all assumptions used by decision-support boundary; assumptions must be configurable rather than hard-coded unless they are pure system constants.
- Identify where decision-support boundary touches interns, employees, contractors, AI systems, hybrid workflows, deferral, or the do-not-perform option.
- Specify which parts of decision-support boundary are deterministic calculations and which parts may be AI-assisted summaries or estimates.
- Ensure decision-support boundary never uses protected characteristics, inferred protected traits, or irrelevant personal information.
- Attach human-review requirements to decision-support boundary whenever a recommendation could affect a real person, budget, staffing plan, or external output.
- Require audit logging for material changes, especially assumption edits, recommendation generation, review decisions, overrides, report exports, and outcome records.
- Expose uncertainty for decision-support boundary: confidence, low/base/high estimates, stale data warnings, and sensitivity drivers must be visible when material.
- Provide failure behavior for missing information: defer pending more information, lower confidence, block unsafe options, or escalate to the correct reviewer.
- Make sure decision-support boundary connects back to expected total cost, expected net value, ROI, risk-adjusted score, and break-even logic when economics are involved.

**Implementation details.**
- Create a typed object or documented artifact for decision-support boundary; do not leave it as informal notes.
- Add validation rules so decision-support boundary rejects impossible percentages, negative hours, missing units, stale assumptions, and unapproved strategic offsets.
- If decision-support boundary uses retrieved context, require document-level permissions, citations, stale-source detection, and conflict-resolution behavior.
- If decision-support boundary uses an LLM, require a versioned prompt, schema validation, repair behavior, confidence score, and Critic/Verifier review for recommendation-critical output.
- If decision-support boundary affects costs, separate cash costs from strategic offsets such as learning value and talent-pipeline value.
- If decision-support boundary affects deadlines, model probability of missing the deadline and business cost of delay instead of using vague urgency labels.
- If decision-support boundary affects quality, model expected quality, error probability, review burden, rework cost, and late-detection probability.
- If decision-support boundary affects AI use, model API usage, tool calls, orchestration, setup, retrieval, evaluation, maintenance, monitoring, privacy, and security risk.
- If decision-support boundary affects interns, model wage, burden, onboarding, training, supervision, ramp-up, rework, equipment, licenses, mentor time, and learning value.
- If decision-support boundary affects contractors, model procurement, onboarding, vendor management, security review, IP risk, availability risk, and contract rate.
- If decision-support boundary affects employees, model fully loaded hourly cost, context switching, opportunity cost, domain knowledge advantage, speed, and quality.
- Provide examples for decision-support boundary using placeholder values clearly marked as configurable assumptions.

**Validation and review checklist.**
- Can a reviewer reconstruct how decision-support boundary influenced the recommendation?
- Are all assumptions for decision-support boundary visible and editable by authorized users?
- Is there a hard block if decision-support boundary introduces protected-characteristic data or automated hiring behavior?
- Does decision-support boundary generate an audit event when changed or used in a recommendation?
- Does decision-support boundary have a fallback state when required data is missing?
- Does decision-support boundary include sensitivity analysis when it materially changes the ranking?
- Does decision-support boundary preserve the separation between task economics and individual hiring decisions?
- Does decision-support boundary make uncertainty obvious rather than burying it in a footnote?

**Relevant system elements.**
- Options touched: AI-only, Intern-only, Employee-only, Contractor-only; Hybrid intern + AI, Hybrid employee + AI, Hybrid contractor + AI, Do not perform task, Defer pending more information.
- Core controls: human review, audit logging, assumption versioning, schema validation, math verification, RBAC, tenant isolation, source citation.
- Risk areas: privacy risk, security risk, vendor risk, hallucination risk.

### 4. Option Taxonomy

**Purpose.** This section specifies how `option taxonomy` must work inside `/README.md` so that the blueprint is implementation-grade rather than merely conceptual.

**Required behavior.**
- Define the owner for option taxonomy and record that owner in the project decision log.
- Describe the exact inputs required for option taxonomy, including units, currency, timestamp, source, and confidence where relevant.
- Describe the exact outputs produced by option taxonomy, including human-readable text and machine-readable fields when applicable.
- State all assumptions used by option taxonomy; assumptions must be configurable rather than hard-coded unless they are pure system constants.
- Identify where option taxonomy touches interns, employees, contractors, AI systems, hybrid workflows, deferral, or the do-not-perform option.
- Specify which parts of option taxonomy are deterministic calculations and which parts may be AI-assisted summaries or estimates.
- Ensure option taxonomy never uses protected characteristics, inferred protected traits, or irrelevant personal information.
- Attach human-review requirements to option taxonomy whenever a recommendation could affect a real person, budget, staffing plan, or external output.
- Require audit logging for material changes, especially assumption edits, recommendation generation, review decisions, overrides, report exports, and outcome records.
- Expose uncertainty for option taxonomy: confidence, low/base/high estimates, stale data warnings, and sensitivity drivers must be visible when material.
- Provide failure behavior for missing information: defer pending more information, lower confidence, block unsafe options, or escalate to the correct reviewer.
- Make sure option taxonomy connects back to expected total cost, expected net value, ROI, risk-adjusted score, and break-even logic when economics are involved.

**Implementation details.**
- Create a typed object or documented artifact for option taxonomy; do not leave it as informal notes.
- Add validation rules so option taxonomy rejects impossible percentages, negative hours, missing units, stale assumptions, and unapproved strategic offsets.
- If option taxonomy uses retrieved context, require document-level permissions, citations, stale-source detection, and conflict-resolution behavior.
- If option taxonomy uses an LLM, require a versioned prompt, schema validation, repair behavior, confidence score, and Critic/Verifier review for recommendation-critical output.
- If option taxonomy affects costs, separate cash costs from strategic offsets such as learning value and talent-pipeline value.
- If option taxonomy affects deadlines, model probability of missing the deadline and business cost of delay instead of using vague urgency labels.
- If option taxonomy affects quality, model expected quality, error probability, review burden, rework cost, and late-detection probability.
- If option taxonomy affects AI use, model API usage, tool calls, orchestration, setup, retrieval, evaluation, maintenance, monitoring, privacy, and security risk.
- If option taxonomy affects interns, model wage, burden, onboarding, training, supervision, ramp-up, rework, equipment, licenses, mentor time, and learning value.
- If option taxonomy affects contractors, model procurement, onboarding, vendor management, security review, IP risk, availability risk, and contract rate.
- If option taxonomy affects employees, model fully loaded hourly cost, context switching, opportunity cost, domain knowledge advantage, speed, and quality.
- Provide examples for option taxonomy using placeholder values clearly marked as configurable assumptions.

**Validation and review checklist.**
- Can a reviewer reconstruct how option taxonomy influenced the recommendation?
- Are all assumptions for option taxonomy visible and editable by authorized users?
- Is there a hard block if option taxonomy introduces protected-characteristic data or automated hiring behavior?
- Does option taxonomy generate an audit event when changed or used in a recommendation?
- Does option taxonomy have a fallback state when required data is missing?
- Does option taxonomy include sensitivity analysis when it materially changes the ranking?
- Does option taxonomy preserve the separation between task economics and individual hiring decisions?
- Does option taxonomy make uncertainty obvious rather than burying it in a footnote?

**Relevant system elements.**
- Options touched: AI-only, Intern-only, Employee-only, Contractor-only; Hybrid intern + AI, Hybrid employee + AI, Hybrid contractor + AI, Do not perform task, Defer pending more information.
- Core controls: human review, audit logging, assumption versioning, schema validation, math verification, RBAC, tenant isolation, source citation.
- Risk areas: security risk, vendor risk, hallucination risk, prompt-injection risk.

### 5. Role-Based Reading Path

**Purpose.** This section specifies how `role-based reading path` must work inside `/README.md` so that the blueprint is implementation-grade rather than merely conceptual.

**Required behavior.**
- Define the owner for role-based reading path and record that owner in the project decision log.
- Describe the exact inputs required for role-based reading path, including units, currency, timestamp, source, and confidence where relevant.
- Describe the exact outputs produced by role-based reading path, including human-readable text and machine-readable fields when applicable.
- State all assumptions used by role-based reading path; assumptions must be configurable rather than hard-coded unless they are pure system constants.
- Identify where role-based reading path touches interns, employees, contractors, AI systems, hybrid workflows, deferral, or the do-not-perform option.
- Specify which parts of role-based reading path are deterministic calculations and which parts may be AI-assisted summaries or estimates.
- Ensure role-based reading path never uses protected characteristics, inferred protected traits, or irrelevant personal information.
- Attach human-review requirements to role-based reading path whenever a recommendation could affect a real person, budget, staffing plan, or external output.
- Require audit logging for material changes, especially assumption edits, recommendation generation, review decisions, overrides, report exports, and outcome records.
- Expose uncertainty for role-based reading path: confidence, low/base/high estimates, stale data warnings, and sensitivity drivers must be visible when material.
- Provide failure behavior for missing information: defer pending more information, lower confidence, block unsafe options, or escalate to the correct reviewer.
- Make sure role-based reading path connects back to expected total cost, expected net value, ROI, risk-adjusted score, and break-even logic when economics are involved.

**Implementation details.**
- Create a typed object or documented artifact for role-based reading path; do not leave it as informal notes.
- Add validation rules so role-based reading path rejects impossible percentages, negative hours, missing units, stale assumptions, and unapproved strategic offsets.
- If role-based reading path uses retrieved context, require document-level permissions, citations, stale-source detection, and conflict-resolution behavior.
- If role-based reading path uses an LLM, require a versioned prompt, schema validation, repair behavior, confidence score, and Critic/Verifier review for recommendation-critical output.
- If role-based reading path affects costs, separate cash costs from strategic offsets such as learning value and talent-pipeline value.
- If role-based reading path affects deadlines, model probability of missing the deadline and business cost of delay instead of using vague urgency labels.
- If role-based reading path affects quality, model expected quality, error probability, review burden, rework cost, and late-detection probability.
- If role-based reading path affects AI use, model API usage, tool calls, orchestration, setup, retrieval, evaluation, maintenance, monitoring, privacy, and security risk.
- If role-based reading path affects interns, model wage, burden, onboarding, training, supervision, ramp-up, rework, equipment, licenses, mentor time, and learning value.
- If role-based reading path affects contractors, model procurement, onboarding, vendor management, security review, IP risk, availability risk, and contract rate.
- If role-based reading path affects employees, model fully loaded hourly cost, context switching, opportunity cost, domain knowledge advantage, speed, and quality.
- Provide examples for role-based reading path using placeholder values clearly marked as configurable assumptions.

**Validation and review checklist.**
- Can a reviewer reconstruct how role-based reading path influenced the recommendation?
- Are all assumptions for role-based reading path visible and editable by authorized users?
- Is there a hard block if role-based reading path introduces protected-characteristic data or automated hiring behavior?
- Does role-based reading path generate an audit event when changed or used in a recommendation?
- Does role-based reading path have a fallback state when required data is missing?
- Does role-based reading path include sensitivity analysis when it materially changes the ranking?
- Does role-based reading path preserve the separation between task economics and individual hiring decisions?
- Does role-based reading path make uncertainty obvious rather than burying it in a footnote?

**Relevant system elements.**
- Options touched: AI-only, Intern-only, Employee-only, Contractor-only; Hybrid intern + AI, Hybrid employee + AI, Hybrid contractor + AI, Do not perform task, Defer pending more information.
- Core controls: human review, audit logging, assumption versioning, schema validation, math verification, RBAC, tenant isolation, source citation.
- Risk areas: vendor risk, hallucination risk, prompt-injection risk, stale-assumption risk.

### 6. Implementation Readiness

**Purpose.** This section specifies how `implementation readiness` must work inside `/README.md` so that the blueprint is implementation-grade rather than merely conceptual.

**Required behavior.**
- Define the owner for implementation readiness and record that owner in the project decision log.
- Describe the exact inputs required for implementation readiness, including units, currency, timestamp, source, and confidence where relevant.
- Describe the exact outputs produced by implementation readiness, including human-readable text and machine-readable fields when applicable.
- State all assumptions used by implementation readiness; assumptions must be configurable rather than hard-coded unless they are pure system constants.
- Identify where implementation readiness touches interns, employees, contractors, AI systems, hybrid workflows, deferral, or the do-not-perform option.
- Specify which parts of implementation readiness are deterministic calculations and which parts may be AI-assisted summaries or estimates.
- Ensure implementation readiness never uses protected characteristics, inferred protected traits, or irrelevant personal information.
- Attach human-review requirements to implementation readiness whenever a recommendation could affect a real person, budget, staffing plan, or external output.
- Require audit logging for material changes, especially assumption edits, recommendation generation, review decisions, overrides, report exports, and outcome records.
- Expose uncertainty for implementation readiness: confidence, low/base/high estimates, stale data warnings, and sensitivity drivers must be visible when material.
- Provide failure behavior for missing information: defer pending more information, lower confidence, block unsafe options, or escalate to the correct reviewer.
- Make sure implementation readiness connects back to expected total cost, expected net value, ROI, risk-adjusted score, and break-even logic when economics are involved.

**Implementation details.**
- Create a typed object or documented artifact for implementation readiness; do not leave it as informal notes.
- Add validation rules so implementation readiness rejects impossible percentages, negative hours, missing units, stale assumptions, and unapproved strategic offsets.
- If implementation readiness uses retrieved context, require document-level permissions, citations, stale-source detection, and conflict-resolution behavior.
- If implementation readiness uses an LLM, require a versioned prompt, schema validation, repair behavior, confidence score, and Critic/Verifier review for recommendation-critical output.
- If implementation readiness affects costs, separate cash costs from strategic offsets such as learning value and talent-pipeline value.
- If implementation readiness affects deadlines, model probability of missing the deadline and business cost of delay instead of using vague urgency labels.
- If implementation readiness affects quality, model expected quality, error probability, review burden, rework cost, and late-detection probability.
- If implementation readiness affects AI use, model API usage, tool calls, orchestration, setup, retrieval, evaluation, maintenance, monitoring, privacy, and security risk.
- If implementation readiness affects interns, model wage, burden, onboarding, training, supervision, ramp-up, rework, equipment, licenses, mentor time, and learning value.
- If implementation readiness affects contractors, model procurement, onboarding, vendor management, security review, IP risk, availability risk, and contract rate.
- If implementation readiness affects employees, model fully loaded hourly cost, context switching, opportunity cost, domain knowledge advantage, speed, and quality.
- Provide examples for implementation readiness using placeholder values clearly marked as configurable assumptions.

**Validation and review checklist.**
- Can a reviewer reconstruct how implementation readiness influenced the recommendation?
- Are all assumptions for implementation readiness visible and editable by authorized users?
- Is there a hard block if implementation readiness introduces protected-characteristic data or automated hiring behavior?
- Does implementation readiness generate an audit event when changed or used in a recommendation?
- Does implementation readiness have a fallback state when required data is missing?
- Does implementation readiness include sensitivity analysis when it materially changes the ranking?
- Does implementation readiness preserve the separation between task economics and individual hiring decisions?
- Does implementation readiness make uncertainty obvious rather than burying it in a footnote?

**Relevant system elements.**
- Options touched: AI-only, Intern-only, Employee-only, Contractor-only; Hybrid intern + AI, Hybrid employee + AI, Hybrid contractor + AI, Do not perform task, Defer pending more information.
- Core controls: human review, audit logging, assumption versioning, schema validation, math verification, RBAC, tenant isolation, source citation.
- Risk areas: hallucination risk, prompt-injection risk, stale-assumption risk, rubber-stamping risk.

### 7. Operating Governance

**Purpose.** This section specifies how `operating governance` must work inside `/README.md` so that the blueprint is implementation-grade rather than merely conceptual.

**Required behavior.**
- Define the owner for operating governance and record that owner in the project decision log.
- Describe the exact inputs required for operating governance, including units, currency, timestamp, source, and confidence where relevant.
- Describe the exact outputs produced by operating governance, including human-readable text and machine-readable fields when applicable.
- State all assumptions used by operating governance; assumptions must be configurable rather than hard-coded unless they are pure system constants.
- Identify where operating governance touches interns, employees, contractors, AI systems, hybrid workflows, deferral, or the do-not-perform option.
- Specify which parts of operating governance are deterministic calculations and which parts may be AI-assisted summaries or estimates.
- Ensure operating governance never uses protected characteristics, inferred protected traits, or irrelevant personal information.
- Attach human-review requirements to operating governance whenever a recommendation could affect a real person, budget, staffing plan, or external output.
- Require audit logging for material changes, especially assumption edits, recommendation generation, review decisions, overrides, report exports, and outcome records.
- Expose uncertainty for operating governance: confidence, low/base/high estimates, stale data warnings, and sensitivity drivers must be visible when material.
- Provide failure behavior for missing information: defer pending more information, lower confidence, block unsafe options, or escalate to the correct reviewer.
- Make sure operating governance connects back to expected total cost, expected net value, ROI, risk-adjusted score, and break-even logic when economics are involved.

**Implementation details.**
- Create a typed object or documented artifact for operating governance; do not leave it as informal notes.
- Add validation rules so operating governance rejects impossible percentages, negative hours, missing units, stale assumptions, and unapproved strategic offsets.
- If operating governance uses retrieved context, require document-level permissions, citations, stale-source detection, and conflict-resolution behavior.
- If operating governance uses an LLM, require a versioned prompt, schema validation, repair behavior, confidence score, and Critic/Verifier review for recommendation-critical output.
- If operating governance affects costs, separate cash costs from strategic offsets such as learning value and talent-pipeline value.
- If operating governance affects deadlines, model probability of missing the deadline and business cost of delay instead of using vague urgency labels.
- If operating governance affects quality, model expected quality, error probability, review burden, rework cost, and late-detection probability.
- If operating governance affects AI use, model API usage, tool calls, orchestration, setup, retrieval, evaluation, maintenance, monitoring, privacy, and security risk.
- If operating governance affects interns, model wage, burden, onboarding, training, supervision, ramp-up, rework, equipment, licenses, mentor time, and learning value.
- If operating governance affects contractors, model procurement, onboarding, vendor management, security review, IP risk, availability risk, and contract rate.
- If operating governance affects employees, model fully loaded hourly cost, context switching, opportunity cost, domain knowledge advantage, speed, and quality.
- Provide examples for operating governance using placeholder values clearly marked as configurable assumptions.

**Validation and review checklist.**
- Can a reviewer reconstruct how operating governance influenced the recommendation?
- Are all assumptions for operating governance visible and editable by authorized users?
- Is there a hard block if operating governance introduces protected-characteristic data or automated hiring behavior?
- Does operating governance generate an audit event when changed or used in a recommendation?
- Does operating governance have a fallback state when required data is missing?
- Does operating governance include sensitivity analysis when it materially changes the ranking?
- Does operating governance preserve the separation between task economics and individual hiring decisions?
- Does operating governance make uncertainty obvious rather than burying it in a footnote?

**Relevant system elements.**
- Options touched: AI-only, Intern-only, Employee-only, Contractor-only; Hybrid intern + AI, Hybrid employee + AI, Hybrid contractor + AI, Do not perform task, Defer pending more information.
- Core controls: human review, audit logging, assumption versioning, schema validation, math verification, RBAC, tenant isolation, source citation.
- Risk areas: prompt-injection risk, stale-assumption risk, rubber-stamping risk, supervision-underestimate risk.

### 8. Package Traceability

**Purpose.** This section specifies how `package traceability` must work inside `/README.md` so that the blueprint is implementation-grade rather than merely conceptual.

**Required behavior.**
- Define the owner for package traceability and record that owner in the project decision log.
- Describe the exact inputs required for package traceability, including units, currency, timestamp, source, and confidence where relevant.
- Describe the exact outputs produced by package traceability, including human-readable text and machine-readable fields when applicable.
- State all assumptions used by package traceability; assumptions must be configurable rather than hard-coded unless they are pure system constants.
- Identify where package traceability touches interns, employees, contractors, AI systems, hybrid workflows, deferral, or the do-not-perform option.
- Specify which parts of package traceability are deterministic calculations and which parts may be AI-assisted summaries or estimates.
- Ensure package traceability never uses protected characteristics, inferred protected traits, or irrelevant personal information.
- Attach human-review requirements to package traceability whenever a recommendation could affect a real person, budget, staffing plan, or external output.
- Require audit logging for material changes, especially assumption edits, recommendation generation, review decisions, overrides, report exports, and outcome records.
- Expose uncertainty for package traceability: confidence, low/base/high estimates, stale data warnings, and sensitivity drivers must be visible when material.
- Provide failure behavior for missing information: defer pending more information, lower confidence, block unsafe options, or escalate to the correct reviewer.
- Make sure package traceability connects back to expected total cost, expected net value, ROI, risk-adjusted score, and break-even logic when economics are involved.

**Implementation details.**
- Create a typed object or documented artifact for package traceability; do not leave it as informal notes.
- Add validation rules so package traceability rejects impossible percentages, negative hours, missing units, stale assumptions, and unapproved strategic offsets.
- If package traceability uses retrieved context, require document-level permissions, citations, stale-source detection, and conflict-resolution behavior.
- If package traceability uses an LLM, require a versioned prompt, schema validation, repair behavior, confidence score, and Critic/Verifier review for recommendation-critical output.
- If package traceability affects costs, separate cash costs from strategic offsets such as learning value and talent-pipeline value.
- If package traceability affects deadlines, model probability of missing the deadline and business cost of delay instead of using vague urgency labels.
- If package traceability affects quality, model expected quality, error probability, review burden, rework cost, and late-detection probability.
- If package traceability affects AI use, model API usage, tool calls, orchestration, setup, retrieval, evaluation, maintenance, monitoring, privacy, and security risk.
- If package traceability affects interns, model wage, burden, onboarding, training, supervision, ramp-up, rework, equipment, licenses, mentor time, and learning value.
- If package traceability affects contractors, model procurement, onboarding, vendor management, security review, IP risk, availability risk, and contract rate.
- If package traceability affects employees, model fully loaded hourly cost, context switching, opportunity cost, domain knowledge advantage, speed, and quality.
- Provide examples for package traceability using placeholder values clearly marked as configurable assumptions.

**Validation and review checklist.**
- Can a reviewer reconstruct how package traceability influenced the recommendation?
- Are all assumptions for package traceability visible and editable by authorized users?
- Is there a hard block if package traceability introduces protected-characteristic data or automated hiring behavior?
- Does package traceability generate an audit event when changed or used in a recommendation?
- Does package traceability have a fallback state when required data is missing?
- Does package traceability include sensitivity analysis when it materially changes the ranking?
- Does package traceability preserve the separation between task economics and individual hiring decisions?
- Does package traceability make uncertainty obvious rather than burying it in a footnote?

**Relevant system elements.**
- Options touched: AI-only, Intern-only, Employee-only, Contractor-only; Hybrid intern + AI, Hybrid employee + AI, Hybrid contractor + AI, Do not perform task, Defer pending more information.
- Core controls: human review, audit logging, assumption versioning, schema validation, math verification, RBAC, tenant isolation, source citation.
- Risk areas: stale-assumption risk, rubber-stamping risk, supervision-underestimate risk, AI-review-underestimate risk.

### 9. Deployment Caution

**Purpose.** This section specifies how `deployment caution` must work inside `/README.md` so that the blueprint is implementation-grade rather than merely conceptual.

**Required behavior.**
- Define the owner for deployment caution and record that owner in the project decision log.
- Describe the exact inputs required for deployment caution, including units, currency, timestamp, source, and confidence where relevant.
- Describe the exact outputs produced by deployment caution, including human-readable text and machine-readable fields when applicable.
- State all assumptions used by deployment caution; assumptions must be configurable rather than hard-coded unless they are pure system constants.
- Identify where deployment caution touches interns, employees, contractors, AI systems, hybrid workflows, deferral, or the do-not-perform option.
- Specify which parts of deployment caution are deterministic calculations and which parts may be AI-assisted summaries or estimates.
- Ensure deployment caution never uses protected characteristics, inferred protected traits, or irrelevant personal information.
- Attach human-review requirements to deployment caution whenever a recommendation could affect a real person, budget, staffing plan, or external output.
- Require audit logging for material changes, especially assumption edits, recommendation generation, review decisions, overrides, report exports, and outcome records.
- Expose uncertainty for deployment caution: confidence, low/base/high estimates, stale data warnings, and sensitivity drivers must be visible when material.
- Provide failure behavior for missing information: defer pending more information, lower confidence, block unsafe options, or escalate to the correct reviewer.
- Make sure deployment caution connects back to expected total cost, expected net value, ROI, risk-adjusted score, and break-even logic when economics are involved.

**Implementation details.**
- Create a typed object or documented artifact for deployment caution; do not leave it as informal notes.
- Add validation rules so deployment caution rejects impossible percentages, negative hours, missing units, stale assumptions, and unapproved strategic offsets.
- If deployment caution uses retrieved context, require document-level permissions, citations, stale-source detection, and conflict-resolution behavior.
- If deployment caution uses an LLM, require a versioned prompt, schema validation, repair behavior, confidence score, and Critic/Verifier review for recommendation-critical output.
- If deployment caution affects costs, separate cash costs from strategic offsets such as learning value and talent-pipeline value.
- If deployment caution affects deadlines, model probability of missing the deadline and business cost of delay instead of using vague urgency labels.
- If deployment caution affects quality, model expected quality, error probability, review burden, rework cost, and late-detection probability.
- If deployment caution affects AI use, model API usage, tool calls, orchestration, setup, retrieval, evaluation, maintenance, monitoring, privacy, and security risk.
- If deployment caution affects interns, model wage, burden, onboarding, training, supervision, ramp-up, rework, equipment, licenses, mentor time, and learning value.
- If deployment caution affects contractors, model procurement, onboarding, vendor management, security review, IP risk, availability risk, and contract rate.
- If deployment caution affects employees, model fully loaded hourly cost, context switching, opportunity cost, domain knowledge advantage, speed, and quality.
- Provide examples for deployment caution using placeholder values clearly marked as configurable assumptions.

**Validation and review checklist.**
- Can a reviewer reconstruct how deployment caution influenced the recommendation?
- Are all assumptions for deployment caution visible and editable by authorized users?
- Is there a hard block if deployment caution introduces protected-characteristic data or automated hiring behavior?
- Does deployment caution generate an audit event when changed or used in a recommendation?
- Does deployment caution have a fallback state when required data is missing?
- Does deployment caution include sensitivity analysis when it materially changes the ranking?
- Does deployment caution preserve the separation between task economics and individual hiring decisions?
- Does deployment caution make uncertainty obvious rather than burying it in a footnote?

**Relevant system elements.**
- Options touched: AI-only, Intern-only, Employee-only, Contractor-only; Hybrid intern + AI, Hybrid employee + AI, Hybrid contractor + AI, Do not perform task, Defer pending more information.
- Core controls: human review, audit logging, assumption versioning, schema validation, math verification, RBAC, tenant isolation, source citation.
- Risk areas: rubber-stamping risk, supervision-underestimate risk, AI-review-underestimate risk, deadline-manipulation risk.

### 10. Success Criteria

**Purpose.** This section specifies how `success criteria` must work inside `/README.md` so that the blueprint is implementation-grade rather than merely conceptual.

**Required behavior.**
- Define the owner for success criteria and record that owner in the project decision log.
- Describe the exact inputs required for success criteria, including units, currency, timestamp, source, and confidence where relevant.
- Describe the exact outputs produced by success criteria, including human-readable text and machine-readable fields when applicable.
- State all assumptions used by success criteria; assumptions must be configurable rather than hard-coded unless they are pure system constants.
- Identify where success criteria touches interns, employees, contractors, AI systems, hybrid workflows, deferral, or the do-not-perform option.
- Specify which parts of success criteria are deterministic calculations and which parts may be AI-assisted summaries or estimates.
- Ensure success criteria never uses protected characteristics, inferred protected traits, or irrelevant personal information.
- Attach human-review requirements to success criteria whenever a recommendation could affect a real person, budget, staffing plan, or external output.
- Require audit logging for material changes, especially assumption edits, recommendation generation, review decisions, overrides, report exports, and outcome records.
- Expose uncertainty for success criteria: confidence, low/base/high estimates, stale data warnings, and sensitivity drivers must be visible when material.
- Provide failure behavior for missing information: defer pending more information, lower confidence, block unsafe options, or escalate to the correct reviewer.
- Make sure success criteria connects back to expected total cost, expected net value, ROI, risk-adjusted score, and break-even logic when economics are involved.

**Implementation details.**
- Create a typed object or documented artifact for success criteria; do not leave it as informal notes.
- Add validation rules so success criteria rejects impossible percentages, negative hours, missing units, stale assumptions, and unapproved strategic offsets.
- If success criteria uses retrieved context, require document-level permissions, citations, stale-source detection, and conflict-resolution behavior.
- If success criteria uses an LLM, require a versioned prompt, schema validation, repair behavior, confidence score, and Critic/Verifier review for recommendation-critical output.
- If success criteria affects costs, separate cash costs from strategic offsets such as learning value and talent-pipeline value.
- If success criteria affects deadlines, model probability of missing the deadline and business cost of delay instead of using vague urgency labels.
- If success criteria affects quality, model expected quality, error probability, review burden, rework cost, and late-detection probability.
- If success criteria affects AI use, model API usage, tool calls, orchestration, setup, retrieval, evaluation, maintenance, monitoring, privacy, and security risk.
- If success criteria affects interns, model wage, burden, onboarding, training, supervision, ramp-up, rework, equipment, licenses, mentor time, and learning value.
- If success criteria affects contractors, model procurement, onboarding, vendor management, security review, IP risk, availability risk, and contract rate.
- If success criteria affects employees, model fully loaded hourly cost, context switching, opportunity cost, domain knowledge advantage, speed, and quality.
- Provide examples for success criteria using placeholder values clearly marked as configurable assumptions.

**Validation and review checklist.**
- Can a reviewer reconstruct how success criteria influenced the recommendation?
- Are all assumptions for success criteria visible and editable by authorized users?
- Is there a hard block if success criteria introduces protected-characteristic data or automated hiring behavior?
- Does success criteria generate an audit event when changed or used in a recommendation?
- Does success criteria have a fallback state when required data is missing?
- Does success criteria include sensitivity analysis when it materially changes the ranking?
- Does success criteria preserve the separation between task economics and individual hiring decisions?
- Does success criteria make uncertainty obvious rather than burying it in a footnote?

**Relevant system elements.**
- Options touched: AI-only, Intern-only, Employee-only, Contractor-only; Hybrid intern + AI, Hybrid employee + AI, Hybrid contractor + AI, Do not perform task, Defer pending more information.
- Core controls: human review, audit logging, assumption versioning, schema validation, math verification, RBAC, tenant isolation, source citation.
- Risk areas: supervision-underestimate risk, AI-review-underestimate risk, deadline-manipulation risk, strategic-value-inflation risk.

## Cross-Workflow Traceability Matrix

| Workflow | Trigger | Required traceability |
|---|---|---|
| task-level analysis | Triggered when the analysis requires task level analysis | Requires assumptions, audit log, confidence, and human-review status |
| project-level analysis | Triggered when the analysis requires project level analysis | Requires assumptions, audit log, confidence, and human-review status |
| internship-program analysis | Triggered when the analysis requires internship program analysis | Requires assumptions, audit log, confidence, and human-review status |
| task-fit support | Triggered when the analysis requires task fit support | Requires assumptions, audit log, confidence, and human-review status |
| what-if analysis | Triggered when the analysis requires what if analysis | Requires assumptions, audit log, confidence, and human-review status |
| post-hoc outcome analysis | Triggered when the analysis requires post hoc outcome analysis | Requires assumptions, audit log, confidence, and human-review status |
| human-review queue | Triggered when the analysis requires human review queue | Requires assumptions, audit log, confidence, and human-review status |
| report export | Triggered when the analysis requires report export | Requires assumptions, audit log, confidence, and human-review status |
| outcome logging | Triggered when the analysis requires outcome logging | Requires assumptions, audit log, confidence, and human-review status |
| prompt-version promotion | Triggered when the analysis requires prompt version promotion | Requires assumptions, audit log, confidence, and human-review status |

## Agent and Control Coverage

| Agent | Required contribution | Mandatory safeguards |
|---|---|---|
| Task Intake Agent | Produces structured analysis for its assigned stage and records assumptions. | Schema validation, protected-data exclusion, confidence score, audit log, escalation flags. |
| Task Decomposition Agent | Produces structured analysis for its assigned stage and records assumptions. | Schema validation, protected-data exclusion, confidence score, audit log, escalation flags. |
| Human Labor Estimator Agent | Produces structured analysis for its assigned stage and records assumptions. | Schema validation, protected-data exclusion, confidence score, audit log, escalation flags. |
| AI Capability Estimator Agent | Produces structured analysis for its assigned stage and records assumptions. | Schema validation, protected-data exclusion, confidence score, audit log, escalation flags. |
| Cost Model Agent | Produces structured analysis for its assigned stage and records assumptions. | Schema validation, protected-data exclusion, confidence score, audit log, escalation flags. |
| Deadline Risk Agent | Produces structured analysis for its assigned stage and records assumptions. | Schema validation, protected-data exclusion, confidence score, audit log, escalation flags. |
| Quality and Rework Agent | Produces structured analysis for its assigned stage and records assumptions. | Schema validation, protected-data exclusion, confidence score, audit log, escalation flags. |
| Compliance and Ethics Agent | Produces structured analysis for its assigned stage and records assumptions. | Schema validation, protected-data exclusion, confidence score, audit log, escalation flags. |
| Recommendation Agent | Produces structured analysis for its assigned stage and records assumptions. | Schema validation, protected-data exclusion, confidence score, audit log, escalation flags. |
| Critic/Verifier Agent | Produces structured analysis for its assigned stage and records assumptions. | Schema validation, protected-data exclusion, confidence score, audit log, escalation flags. |
| Sensitivity Analysis Agent | Produces structured analysis for its assigned stage and records assumptions. | Schema validation, protected-data exclusion, confidence score, audit log, escalation flags. |
| Report Generation Agent | Produces structured analysis for its assigned stage and records assumptions. | Schema validation, protected-data exclusion, confidence score, audit log, escalation flags. |

## Economic Variable Coverage

| Variable | Why it matters | Required handling |
|---|---|---|
| hourly wage | Can materially change expected total cost, ROI, or ranking. | Store source, unit, low/base/high value, freshness, and owner. |
| fully loaded hourly cost | Can materially change expected total cost, ROI, or ranking. | Store source, unit, low/base/high value, freshness, and owner. |
| contract rate | Can materially change expected total cost, ROI, or ranking. | Store source, unit, low/base/high value, freshness, and owner. |
| model usage cost | Can materially change expected total cost, ROI, or ranking. | Store source, unit, low/base/high value, freshness, and owner. |
| tool usage cost | Can materially change expected total cost, ROI, or ranking. | Store source, unit, low/base/high value, freshness, and owner. |
| setup cost | Can materially change expected total cost, ROI, or ranking. | Store source, unit, low/base/high value, freshness, and owner. |
| training cost | Can materially change expected total cost, ROI, or ranking. | Store source, unit, low/base/high value, freshness, and owner. |
| prompt engineering cost | Can materially change expected total cost, ROI, or ranking. | Store source, unit, low/base/high value, freshness, and owner. |
| retrieval setup cost | Can materially change expected total cost, ROI, or ranking. | Store source, unit, low/base/high value, freshness, and owner. |
| supervision hours | Can materially change expected total cost, ROI, or ranking. | Store source, unit, low/base/high value, freshness, and owner. |
| review hours | Can materially change expected total cost, ROI, or ranking. | Store source, unit, low/base/high value, freshness, and owner. |
| rework probability | Can materially change expected total cost, ROI, or ranking. | Store source, unit, low/base/high value, freshness, and owner. |
| late-detection probability | Can materially change expected total cost, ROI, or ranking. | Store source, unit, low/base/high value, freshness, and owner. |
| business value | Can materially change expected total cost, ROI, or ranking. | Store source, unit, low/base/high value, freshness, and owner. |
| cost of delay | Can materially change expected total cost, ROI, or ranking. | Store source, unit, low/base/high value, freshness, and owner. |
| deadline miss probability | Can materially change expected total cost, ROI, or ranking. | Store source, unit, low/base/high value, freshness, and owner. |
| quality threshold | Can materially change expected total cost, ROI, or ranking. | Store source, unit, low/base/high value, freshness, and owner. |
| risk cost | Can materially change expected total cost, ROI, or ranking. | Store source, unit, low/base/high value, freshness, and owner. |
| maintenance cost | Can materially change expected total cost, ROI, or ranking. | Store source, unit, low/base/high value, freshness, and owner. |
| learning value | Can materially change expected total cost, ROI, or ranking. | Store source, unit, low/base/high value, freshness, and owner. |
| talent-pipeline value | Can materially change expected total cost, ROI, or ranking. | Store source, unit, low/base/high value, freshness, and owner. |
| confidence interval | Can materially change expected total cost, ROI, or ranking. | Store source, unit, low/base/high value, freshness, and owner. |

## Data and API Coverage Inventory

| Object or endpoint | Purpose | Review requirement |
|---|---|---|
| Company | Stores or represents a required part of the analysis and decision trail. | Privacy classification, retention policy, indexing notes, and audit behavior must be defined. |
| Department | Stores or represents a required part of the analysis and decision trail. | Privacy classification, retention policy, indexing notes, and audit behavior must be defined. |
| User | Stores or represents a required part of the analysis and decision trail. | Privacy classification, retention policy, indexing notes, and audit behavior must be defined. |
| Role | Stores or represents a required part of the analysis and decision trail. | Privacy classification, retention policy, indexing notes, and audit behavior must be defined. |
| Permission | Stores or represents a required part of the analysis and decision trail. | Privacy classification, retention policy, indexing notes, and audit behavior must be defined. |
| Task | Stores or represents a required part of the analysis and decision trail. | Privacy classification, retention policy, indexing notes, and audit behavior must be defined. |
| Project | Stores or represents a required part of the analysis and decision trail. | Privacy classification, retention policy, indexing notes, and audit behavior must be defined. |
| CandidateOrInternProfile | Stores or represents a required part of the analysis and decision trail. | Privacy classification, retention policy, indexing notes, and audit behavior must be defined. |
| Skill | Stores or represents a required part of the analysis and decision trail. | Privacy classification, retention policy, indexing notes, and audit behavior must be defined. |
| TaskSkillRequirement | Stores or represents a required part of the analysis and decision trail. | Privacy classification, retention policy, indexing notes, and audit behavior must be defined. |
| LaborOption | Stores or represents a required part of the analysis and decision trail. | Privacy classification, retention policy, indexing notes, and audit behavior must be defined. |
| AIOption | Stores or represents a required part of the analysis and decision trail. | Privacy classification, retention policy, indexing notes, and audit behavior must be defined. |
| HybridOption | Stores or represents a required part of the analysis and decision trail. | Privacy classification, retention policy, indexing notes, and audit behavior must be defined. |
| ModelProvider | Stores or represents a required part of the analysis and decision trail. | Privacy classification, retention policy, indexing notes, and audit behavior must be defined. |
| CostAssumption | Stores or represents a required part of the analysis and decision trail. | Privacy classification, retention policy, indexing notes, and audit behavior must be defined. |
| AnalysisRun | Stores or represents a required part of the analysis and decision trail. | Privacy classification, retention policy, indexing notes, and audit behavior must be defined. |
| Recommendation | Stores or represents a required part of the analysis and decision trail. | Privacy classification, retention policy, indexing notes, and audit behavior must be defined. |
| RiskAssessment | Stores or represents a required part of the analysis and decision trail. | Privacy classification, retention policy, indexing notes, and audit behavior must be defined. |
| ReviewDecision | Stores or represents a required part of the analysis and decision trail. | Privacy classification, retention policy, indexing notes, and audit behavior must be defined. |
| AuditLog | Stores or represents a required part of the analysis and decision trail. | Privacy classification, retention policy, indexing notes, and audit behavior must be defined. |
| FeedbackRecord | Stores or represents a required part of the analysis and decision trail. | Privacy classification, retention policy, indexing notes, and audit behavior must be defined. |
| OutcomeRecord | Stores or represents a required part of the analysis and decision trail. | Privacy classification, retention policy, indexing notes, and audit behavior must be defined. |
| PromptVersion | Stores or represents a required part of the analysis and decision trail. | Privacy classification, retention policy, indexing notes, and audit behavior must be defined. |
| EvaluationRun | Stores or represents a required part of the analysis and decision trail. | Privacy classification, retention policy, indexing notes, and audit behavior must be defined. |
| RetrievedDocument | Stores or represents a required part of the analysis and decision trail. | Privacy classification, retention policy, indexing notes, and audit behavior must be defined. |
| `POST /tasks` | API surface for creating, reviewing, exporting, or evaluating system artifacts. | Auth, RBAC, validation errors, idempotency where needed, and audit events. |
| `PATCH /tasks/{task_id}` | API surface for creating, reviewing, exporting, or evaluating system artifacts. | Auth, RBAC, validation errors, idempotency where needed, and audit events. |
| `POST /projects` | API surface for creating, reviewing, exporting, or evaluating system artifacts. | Auth, RBAC, validation errors, idempotency where needed, and audit events. |
| `POST /cost-assumptions` | API surface for creating, reviewing, exporting, or evaluating system artifacts. | Auth, RBAC, validation errors, idempotency where needed, and audit events. |
| `POST /analysis-runs` | API surface for creating, reviewing, exporting, or evaluating system artifacts. | Auth, RBAC, validation errors, idempotency where needed, and audit events. |
| `GET /recommendations/{id}` | API surface for creating, reviewing, exporting, or evaluating system artifacts. | Auth, RBAC, validation errors, idempotency where needed, and audit events. |
| `POST /recommendations/{id}/review` | API surface for creating, reviewing, exporting, or evaluating system artifacts. | Auth, RBAC, validation errors, idempotency where needed, and audit events. |
| `POST /analysis-runs/{id}/sensitivity` | API surface for creating, reviewing, exporting, or evaluating system artifacts. | Auth, RBAC, validation errors, idempotency where needed, and audit events. |
| `POST /reports/export` | API surface for creating, reviewing, exporting, or evaluating system artifacts. | Auth, RBAC, validation errors, idempotency where needed, and audit events. |
| `POST /outcomes` | API surface for creating, reviewing, exporting, or evaluating system artifacts. | Auth, RBAC, validation errors, idempotency where needed, and audit events. |
| `POST /prompt-versions` | API surface for creating, reviewing, exporting, or evaluating system artifacts. | Auth, RBAC, validation errors, idempotency where needed, and audit events. |
| `POST /evaluation-runs` | API surface for creating, reviewing, exporting, or evaluating system artifacts. | Auth, RBAC, validation errors, idempotency where needed, and audit events. |
| `GET /audit-logs` | API surface for creating, reviewing, exporting, or evaluating system artifacts. | Auth, RBAC, validation errors, idempotency where needed, and audit events. |
| `PATCH /admin/settings` | API surface for creating, reviewing, exporting, or evaluating system artifacts. | Auth, RBAC, validation errors, idempotency where needed, and audit events. |

## UI Surface Coverage

| UI surface | Must expose |
|---|---|
| task intake form | Assumptions, confidence, warnings, review status, and next action for the relevant workflow. |
| project intake form | Assumptions, confidence, warnings, review status, and next action for the relevant workflow. |
| cost assumption editor | Assumptions, confidence, warnings, review status, and next action for the relevant workflow. |
| scenario comparison dashboard | Assumptions, confidence, warnings, review status, and next action for the relevant workflow. |
| recommendation page | Assumptions, confidence, warnings, review status, and next action for the relevant workflow. |
| sensitivity analysis visualization | Assumptions, confidence, warnings, review status, and next action for the relevant workflow. |
| risk warning panel | Assumptions, confidence, warnings, review status, and next action for the relevant workflow. |
| human review queue | Assumptions, confidence, warnings, review status, and next action for the relevant workflow. |
| audit log viewer | Assumptions, confidence, warnings, review status, and next action for the relevant workflow. |
| admin settings | Assumptions, confidence, warnings, review status, and next action for the relevant workflow. |
| exportable report UI | Assumptions, confidence, warnings, review status, and next action for the relevant workflow. |
| outcome logging screen | Assumptions, confidence, warnings, review status, and next action for the relevant workflow. |

## Red-Team Control Mapping

| Risk | Detection | Correct behavior |
|---|---|---|
| employment-law risk | Rule-based checks, classifier checks, reviewer flags, and outcome monitoring. | Block, warn, lower confidence, defer, or require human review depending on severity. |
| disparate-impact risk | Rule-based checks, classifier checks, reviewer flags, and outcome monitoring. | Block, warn, lower confidence, defer, or require human review depending on severity. |
| proxy-discrimination risk | Rule-based checks, classifier checks, reviewer flags, and outcome monitoring. | Block, warn, lower confidence, defer, or require human review depending on severity. |
| privacy risk | Rule-based checks, classifier checks, reviewer flags, and outcome monitoring. | Block, warn, lower confidence, defer, or require human review depending on severity. |
| security risk | Rule-based checks, classifier checks, reviewer flags, and outcome monitoring. | Block, warn, lower confidence, defer, or require human review depending on severity. |
| vendor risk | Rule-based checks, classifier checks, reviewer flags, and outcome monitoring. | Block, warn, lower confidence, defer, or require human review depending on severity. |
| hallucination risk | Rule-based checks, classifier checks, reviewer flags, and outcome monitoring. | Block, warn, lower confidence, defer, or require human review depending on severity. |
| prompt-injection risk | Rule-based checks, classifier checks, reviewer flags, and outcome monitoring. | Block, warn, lower confidence, defer, or require human review depending on severity. |
| stale-assumption risk | Rule-based checks, classifier checks, reviewer flags, and outcome monitoring. | Block, warn, lower confidence, defer, or require human review depending on severity. |
| rubber-stamping risk | Rule-based checks, classifier checks, reviewer flags, and outcome monitoring. | Block, warn, lower confidence, defer, or require human review depending on severity. |
| supervision-underestimate risk | Rule-based checks, classifier checks, reviewer flags, and outcome monitoring. | Block, warn, lower confidence, defer, or require human review depending on severity. |
| AI-review-underestimate risk | Rule-based checks, classifier checks, reviewer flags, and outcome monitoring. | Block, warn, lower confidence, defer, or require human review depending on severity. |
| deadline-manipulation risk | Rule-based checks, classifier checks, reviewer flags, and outcome monitoring. | Block, warn, lower confidence, defer, or require human review depending on severity. |
| strategic-value-inflation risk | Rule-based checks, classifier checks, reviewer flags, and outcome monitoring. | Block, warn, lower confidence, defer, or require human review depending on severity. |

## Final File-Specific Readiness Checklist

- `/README.md` identifies owners and reviewers for every material decision.
- `/README.md` makes human-review gates impossible to miss.
- `/README.md` separates deterministic calculation from AI-generated explanation.
- `/README.md` includes enough detail to create implementation tickets.
- `/README.md` includes enough detail to create tests and acceptance criteria.
- `/README.md` includes enough detail for legal, finance, security, and AI reviewers to inspect the design.
- `/README.md` preserves the non-negotiable rule that the system is decision support, not automated hiring.

# /01_problem_definition.md

## Problem Statement
Organizations increasingly face a practical allocation question: should a knowledge-work task be done by an intern, employee, contractor, AI system, hybrid workflow, or not at all? Existing budgeting tools often compare hourly rates but miss supervision burden, training, ramp-up, review cost, AI rework, deadline pressure, security risk, strategic value, and uncertainty.

This system provides structured, auditable decision support for task, project, and internship-program economics.

## Non-Goals
The system must not:
- Make final hiring decisions.
- Automatically reject or select candidates.
- Rank candidates for employment.
- Use protected characteristics or proxies.
- Claim legal compliance without legal review.
- Hide uncertainty or assumptions.
- Recommend unlawful pay minimization.

## Users
| Persona | Goals | Constraints |
|---|---|---|
| Engineering manager | Decide whether intern, employee, contractor, or AI should handle software tasks | Needs realistic supervision and code-review estimates |
| Finance analyst | Compare expected cost, ROI, break-even points | Needs transparent formulas and assumptions |
| HR partner | Protect candidate and intern fairness | Needs separation from hiring decisions |
| Legal/compliance reviewer | Validate employment, privacy, audit, and bias safeguards | Requires logs and jurisdiction review |
| PM/operations lead | Run scenario planning for projects | Needs project decomposition and dependencies |
| Executive sponsor | Evaluate internship-program economics | Needs strategic and talent-pipeline value with uncertainty |

## Decision Boundaries
The system may recommend:
- Task allocation options.
- Staffing scenarios.
- Internship-program economics.
- Budget estimates.
- AI workflow feasibility.
- Human-review requirements.

The system may not decide:
- Whether a named person should be hired.
- Whether a candidate should be rejected.
- Whether compensation should be reduced unlawfully.
- Whether protected or proxy characteristics matter.

## Supported Analysis Modes
1. **Task-Level Analysis:** Compare options for one task.
2. **Project-Level Analysis:** Decompose project into subtasks and allocate by option.
3. **Internship Program Analysis:** Evaluate a department-level program over a fixed period.
4. **Candidate/Task Fit Analysis:** Human-reviewed task-fit support for already-approved interns only; not candidate ranking.
5. **What-If Analysis:** Change deadline, rates, quality thresholds, risk tolerance, AI costs, supervision.
6. **Post-Hoc Outcome Analysis:** Compare predicted versus actual cost, time, quality, rework, and supervision.

## Primary Inputs
- Task description and deliverable.
- Required expertise, confidentiality, regulatory sensitivity.
- Deadline and delay cost.
- Business value.
- Quality threshold and error tolerance.
- Human cost assumptions.
- AI cost assumptions.
- Historical outcome data, if available and permitted.
- Human reviewer constraints.

## Primary Outputs
Every recommendation includes:
- Recommended option and ranked alternatives.
- Expected cost, time, quality, risk, ROI.
- Confidence level.
- Key assumptions.
- Sensitivity analysis.
- Required human review.
- Compliance warnings.
- Plain-English explanation.
- Machine-readable JSON summary.

## Core Assumptions
Values below are configurable placeholders:

| Assumption | Placeholder | Notes |
|---|---:|---|
| Intern wage | $25/hour | Must be jurisdiction-specific |
| Supervisor fully loaded cost | $90/hour | Should include benefits and opportunity cost |
| Employee fully loaded cost | $110/hour | Department-specific |
| Contractor rate | $125/hour | Contract-specific |
| AI coding-agent blended cost | $8-$60/task-hour | Depends on model, tools, review burden |
| Delay cost | Task-specific | Must be estimated by business owner |
| Quality threshold | 0.80 | Domain-specific |

## Success Criteria
- Recommendations are reproducible and explainable.
- Human reviewers can inspect and edit assumptions.
- Compliance flags are visible before action.
- Model outputs are validated against schemas.
- Math is verified separately from language generation.
- Prediction error decreases over time through audited feedback loops.

<!-- HYPER_EXPANDED_ADDENDUM_V2 -->

## Hyper-Expanded Implementation Addendum

This addendum deepens `/01_problem_definition.md` with operational, engineering, compliance, economic, and evaluation detail. It is intentionally explicit so another AI system or implementation team can convert the blueprint into tasks, schemas, prompts, APIs, tests, and review procedures without guessing.

### 1. Problem Statement

**Purpose.** This section specifies how `problem statement` must work inside `/01_problem_definition.md` so that the blueprint is implementation-grade rather than merely conceptual.

**Required behavior.**
- Define the owner for problem statement and record that owner in the project decision log.
- Describe the exact inputs required for problem statement, including units, currency, timestamp, source, and confidence where relevant.
- Describe the exact outputs produced by problem statement, including human-readable text and machine-readable fields when applicable.
- State all assumptions used by problem statement; assumptions must be configurable rather than hard-coded unless they are pure system constants.
- Identify where problem statement touches interns, employees, contractors, AI systems, hybrid workflows, deferral, or the do-not-perform option.
- Specify which parts of problem statement are deterministic calculations and which parts may be AI-assisted summaries or estimates.
- Ensure problem statement never uses protected characteristics, inferred protected traits, or irrelevant personal information.
- Attach human-review requirements to problem statement whenever a recommendation could affect a real person, budget, staffing plan, or external output.
- Require audit logging for material changes, especially assumption edits, recommendation generation, review decisions, overrides, report exports, and outcome records.
- Expose uncertainty for problem statement: confidence, low/base/high estimates, stale data warnings, and sensitivity drivers must be visible when material.
- Provide failure behavior for missing information: defer pending more information, lower confidence, block unsafe options, or escalate to the correct reviewer.
- Make sure problem statement connects back to expected total cost, expected net value, ROI, risk-adjusted score, and break-even logic when economics are involved.

**Implementation details.**
- Create a typed object or documented artifact for problem statement; do not leave it as informal notes.
- Add validation rules so problem statement rejects impossible percentages, negative hours, missing units, stale assumptions, and unapproved strategic offsets.
- If problem statement uses retrieved context, require document-level permissions, citations, stale-source detection, and conflict-resolution behavior.
- If problem statement uses an LLM, require a versioned prompt, schema validation, repair behavior, confidence score, and Critic/Verifier review for recommendation-critical output.
- If problem statement affects costs, separate cash costs from strategic offsets such as learning value and talent-pipeline value.
- If problem statement affects deadlines, model probability of missing the deadline and business cost of delay instead of using vague urgency labels.
- If problem statement affects quality, model expected quality, error probability, review burden, rework cost, and late-detection probability.
- If problem statement affects AI use, model API usage, tool calls, orchestration, setup, retrieval, evaluation, maintenance, monitoring, privacy, and security risk.
- If problem statement affects interns, model wage, burden, onboarding, training, supervision, ramp-up, rework, equipment, licenses, mentor time, and learning value.
- If problem statement affects contractors, model procurement, onboarding, vendor management, security review, IP risk, availability risk, and contract rate.
- If problem statement affects employees, model fully loaded hourly cost, context switching, opportunity cost, domain knowledge advantage, speed, and quality.
- Provide examples for problem statement using placeholder values clearly marked as configurable assumptions.

**Validation and review checklist.**
- Can a reviewer reconstruct how problem statement influenced the recommendation?
- Are all assumptions for problem statement visible and editable by authorized users?
- Is there a hard block if problem statement introduces protected-characteristic data or automated hiring behavior?
- Does problem statement generate an audit event when changed or used in a recommendation?
- Does problem statement have a fallback state when required data is missing?
- Does problem statement include sensitivity analysis when it materially changes the ranking?
- Does problem statement preserve the separation between task economics and individual hiring decisions?
- Does problem statement make uncertainty obvious rather than burying it in a footnote?

**Relevant system elements.**
- Options touched: AI-only, Intern-only, Employee-only, Contractor-only; Hybrid intern + AI, Hybrid employee + AI, Hybrid contractor + AI, Do not perform task, Defer pending more information.
- Core controls: human review, audit logging, assumption versioning, schema validation, math verification, RBAC, tenant isolation, source citation.
- Risk areas: disparate-impact risk, proxy-discrimination risk, privacy risk, security risk.

### 2. Target Users

**Purpose.** This section specifies how `target users` must work inside `/01_problem_definition.md` so that the blueprint is implementation-grade rather than merely conceptual.

**Required behavior.**
- Define the owner for target users and record that owner in the project decision log.
- Describe the exact inputs required for target users, including units, currency, timestamp, source, and confidence where relevant.
- Describe the exact outputs produced by target users, including human-readable text and machine-readable fields when applicable.
- State all assumptions used by target users; assumptions must be configurable rather than hard-coded unless they are pure system constants.
- Identify where target users touches interns, employees, contractors, AI systems, hybrid workflows, deferral, or the do-not-perform option.
- Specify which parts of target users are deterministic calculations and which parts may be AI-assisted summaries or estimates.
- Ensure target users never uses protected characteristics, inferred protected traits, or irrelevant personal information.
- Attach human-review requirements to target users whenever a recommendation could affect a real person, budget, staffing plan, or external output.
- Require audit logging for material changes, especially assumption edits, recommendation generation, review decisions, overrides, report exports, and outcome records.
- Expose uncertainty for target users: confidence, low/base/high estimates, stale data warnings, and sensitivity drivers must be visible when material.
- Provide failure behavior for missing information: defer pending more information, lower confidence, block unsafe options, or escalate to the correct reviewer.
- Make sure target users connects back to expected total cost, expected net value, ROI, risk-adjusted score, and break-even logic when economics are involved.

**Implementation details.**
- Create a typed object or documented artifact for target users; do not leave it as informal notes.
- Add validation rules so target users rejects impossible percentages, negative hours, missing units, stale assumptions, and unapproved strategic offsets.
- If target users uses retrieved context, require document-level permissions, citations, stale-source detection, and conflict-resolution behavior.
- If target users uses an LLM, require a versioned prompt, schema validation, repair behavior, confidence score, and Critic/Verifier review for recommendation-critical output.
- If target users affects costs, separate cash costs from strategic offsets such as learning value and talent-pipeline value.
- If target users affects deadlines, model probability of missing the deadline and business cost of delay instead of using vague urgency labels.
- If target users affects quality, model expected quality, error probability, review burden, rework cost, and late-detection probability.
- If target users affects AI use, model API usage, tool calls, orchestration, setup, retrieval, evaluation, maintenance, monitoring, privacy, and security risk.
- If target users affects interns, model wage, burden, onboarding, training, supervision, ramp-up, rework, equipment, licenses, mentor time, and learning value.
- If target users affects contractors, model procurement, onboarding, vendor management, security review, IP risk, availability risk, and contract rate.
- If target users affects employees, model fully loaded hourly cost, context switching, opportunity cost, domain knowledge advantage, speed, and quality.
- Provide examples for target users using placeholder values clearly marked as configurable assumptions.

**Validation and review checklist.**
- Can a reviewer reconstruct how target users influenced the recommendation?
- Are all assumptions for target users visible and editable by authorized users?
- Is there a hard block if target users introduces protected-characteristic data or automated hiring behavior?
- Does target users generate an audit event when changed or used in a recommendation?
- Does target users have a fallback state when required data is missing?
- Does target users include sensitivity analysis when it materially changes the ranking?
- Does target users preserve the separation between task economics and individual hiring decisions?
- Does target users make uncertainty obvious rather than burying it in a footnote?

**Relevant system elements.**
- Options touched: AI-only, Intern-only, Employee-only, Contractor-only; Hybrid intern + AI, Hybrid employee + AI, Hybrid contractor + AI, Do not perform task, Defer pending more information.
- Core controls: human review, audit logging, assumption versioning, schema validation, math verification, RBAC, tenant isolation, source citation.
- Risk areas: proxy-discrimination risk, privacy risk, security risk, vendor risk.

### 3. Task Taxonomy

**Purpose.** This section specifies how `task taxonomy` must work inside `/01_problem_definition.md` so that the blueprint is implementation-grade rather than merely conceptual.

**Required behavior.**
- Define the owner for task taxonomy and record that owner in the project decision log.
- Describe the exact inputs required for task taxonomy, including units, currency, timestamp, source, and confidence where relevant.
- Describe the exact outputs produced by task taxonomy, including human-readable text and machine-readable fields when applicable.
- State all assumptions used by task taxonomy; assumptions must be configurable rather than hard-coded unless they are pure system constants.
- Identify where task taxonomy touches interns, employees, contractors, AI systems, hybrid workflows, deferral, or the do-not-perform option.
- Specify which parts of task taxonomy are deterministic calculations and which parts may be AI-assisted summaries or estimates.
- Ensure task taxonomy never uses protected characteristics, inferred protected traits, or irrelevant personal information.
- Attach human-review requirements to task taxonomy whenever a recommendation could affect a real person, budget, staffing plan, or external output.
- Require audit logging for material changes, especially assumption edits, recommendation generation, review decisions, overrides, report exports, and outcome records.
- Expose uncertainty for task taxonomy: confidence, low/base/high estimates, stale data warnings, and sensitivity drivers must be visible when material.
- Provide failure behavior for missing information: defer pending more information, lower confidence, block unsafe options, or escalate to the correct reviewer.
- Make sure task taxonomy connects back to expected total cost, expected net value, ROI, risk-adjusted score, and break-even logic when economics are involved.

**Implementation details.**
- Create a typed object or documented artifact for task taxonomy; do not leave it as informal notes.
- Add validation rules so task taxonomy rejects impossible percentages, negative hours, missing units, stale assumptions, and unapproved strategic offsets.
- If task taxonomy uses retrieved context, require document-level permissions, citations, stale-source detection, and conflict-resolution behavior.
- If task taxonomy uses an LLM, require a versioned prompt, schema validation, repair behavior, confidence score, and Critic/Verifier review for recommendation-critical output.
- If task taxonomy affects costs, separate cash costs from strategic offsets such as learning value and talent-pipeline value.
- If task taxonomy affects deadlines, model probability of missing the deadline and business cost of delay instead of using vague urgency labels.
- If task taxonomy affects quality, model expected quality, error probability, review burden, rework cost, and late-detection probability.
- If task taxonomy affects AI use, model API usage, tool calls, orchestration, setup, retrieval, evaluation, maintenance, monitoring, privacy, and security risk.
- If task taxonomy affects interns, model wage, burden, onboarding, training, supervision, ramp-up, rework, equipment, licenses, mentor time, and learning value.
- If task taxonomy affects contractors, model procurement, onboarding, vendor management, security review, IP risk, availability risk, and contract rate.
- If task taxonomy affects employees, model fully loaded hourly cost, context switching, opportunity cost, domain knowledge advantage, speed, and quality.
- Provide examples for task taxonomy using placeholder values clearly marked as configurable assumptions.

**Validation and review checklist.**
- Can a reviewer reconstruct how task taxonomy influenced the recommendation?
- Are all assumptions for task taxonomy visible and editable by authorized users?
- Is there a hard block if task taxonomy introduces protected-characteristic data or automated hiring behavior?
- Does task taxonomy generate an audit event when changed or used in a recommendation?
- Does task taxonomy have a fallback state when required data is missing?
- Does task taxonomy include sensitivity analysis when it materially changes the ranking?
- Does task taxonomy preserve the separation between task economics and individual hiring decisions?
- Does task taxonomy make uncertainty obvious rather than burying it in a footnote?

**Relevant system elements.**
- Options touched: AI-only, Intern-only, Employee-only, Contractor-only; Hybrid intern + AI, Hybrid employee + AI, Hybrid contractor + AI, Do not perform task, Defer pending more information.
- Core controls: human review, audit logging, assumption versioning, schema validation, math verification, RBAC, tenant isolation, source citation.
- Risk areas: privacy risk, security risk, vendor risk, hallucination risk.

### 4. Decision Modes

**Purpose.** This section specifies how `decision modes` must work inside `/01_problem_definition.md` so that the blueprint is implementation-grade rather than merely conceptual.

**Required behavior.**
- Define the owner for decision modes and record that owner in the project decision log.
- Describe the exact inputs required for decision modes, including units, currency, timestamp, source, and confidence where relevant.
- Describe the exact outputs produced by decision modes, including human-readable text and machine-readable fields when applicable.
- State all assumptions used by decision modes; assumptions must be configurable rather than hard-coded unless they are pure system constants.
- Identify where decision modes touches interns, employees, contractors, AI systems, hybrid workflows, deferral, or the do-not-perform option.
- Specify which parts of decision modes are deterministic calculations and which parts may be AI-assisted summaries or estimates.
- Ensure decision modes never uses protected characteristics, inferred protected traits, or irrelevant personal information.
- Attach human-review requirements to decision modes whenever a recommendation could affect a real person, budget, staffing plan, or external output.
- Require audit logging for material changes, especially assumption edits, recommendation generation, review decisions, overrides, report exports, and outcome records.
- Expose uncertainty for decision modes: confidence, low/base/high estimates, stale data warnings, and sensitivity drivers must be visible when material.
- Provide failure behavior for missing information: defer pending more information, lower confidence, block unsafe options, or escalate to the correct reviewer.
- Make sure decision modes connects back to expected total cost, expected net value, ROI, risk-adjusted score, and break-even logic when economics are involved.

**Implementation details.**
- Create a typed object or documented artifact for decision modes; do not leave it as informal notes.
- Add validation rules so decision modes rejects impossible percentages, negative hours, missing units, stale assumptions, and unapproved strategic offsets.
- If decision modes uses retrieved context, require document-level permissions, citations, stale-source detection, and conflict-resolution behavior.
- If decision modes uses an LLM, require a versioned prompt, schema validation, repair behavior, confidence score, and Critic/Verifier review for recommendation-critical output.
- If decision modes affects costs, separate cash costs from strategic offsets such as learning value and talent-pipeline value.
- If decision modes affects deadlines, model probability of missing the deadline and business cost of delay instead of using vague urgency labels.
- If decision modes affects quality, model expected quality, error probability, review burden, rework cost, and late-detection probability.
- If decision modes affects AI use, model API usage, tool calls, orchestration, setup, retrieval, evaluation, maintenance, monitoring, privacy, and security risk.
- If decision modes affects interns, model wage, burden, onboarding, training, supervision, ramp-up, rework, equipment, licenses, mentor time, and learning value.
- If decision modes affects contractors, model procurement, onboarding, vendor management, security review, IP risk, availability risk, and contract rate.
- If decision modes affects employees, model fully loaded hourly cost, context switching, opportunity cost, domain knowledge advantage, speed, and quality.
- Provide examples for decision modes using placeholder values clearly marked as configurable assumptions.

**Validation and review checklist.**
- Can a reviewer reconstruct how decision modes influenced the recommendation?
- Are all assumptions for decision modes visible and editable by authorized users?
- Is there a hard block if decision modes introduces protected-characteristic data or automated hiring behavior?
- Does decision modes generate an audit event when changed or used in a recommendation?
- Does decision modes have a fallback state when required data is missing?
- Does decision modes include sensitivity analysis when it materially changes the ranking?
- Does decision modes preserve the separation between task economics and individual hiring decisions?
- Does decision modes make uncertainty obvious rather than burying it in a footnote?

**Relevant system elements.**
- Options touched: AI-only, Intern-only, Employee-only, Contractor-only; Hybrid intern + AI, Hybrid employee + AI, Hybrid contractor + AI, Do not perform task, Defer pending more information.
- Core controls: human review, audit logging, assumption versioning, schema validation, math verification, RBAC, tenant isolation, source citation.
- Risk areas: security risk, vendor risk, hallucination risk, prompt-injection risk.

### 5. Non-Goals

**Purpose.** This section specifies how `non-goals` must work inside `/01_problem_definition.md` so that the blueprint is implementation-grade rather than merely conceptual.

**Required behavior.**
- Define the owner for non-goals and record that owner in the project decision log.
- Describe the exact inputs required for non-goals, including units, currency, timestamp, source, and confidence where relevant.
- Describe the exact outputs produced by non-goals, including human-readable text and machine-readable fields when applicable.
- State all assumptions used by non-goals; assumptions must be configurable rather than hard-coded unless they are pure system constants.
- Identify where non-goals touches interns, employees, contractors, AI systems, hybrid workflows, deferral, or the do-not-perform option.
- Specify which parts of non-goals are deterministic calculations and which parts may be AI-assisted summaries or estimates.
- Ensure non-goals never uses protected characteristics, inferred protected traits, or irrelevant personal information.
- Attach human-review requirements to non-goals whenever a recommendation could affect a real person, budget, staffing plan, or external output.
- Require audit logging for material changes, especially assumption edits, recommendation generation, review decisions, overrides, report exports, and outcome records.
- Expose uncertainty for non-goals: confidence, low/base/high estimates, stale data warnings, and sensitivity drivers must be visible when material.
- Provide failure behavior for missing information: defer pending more information, lower confidence, block unsafe options, or escalate to the correct reviewer.
- Make sure non-goals connects back to expected total cost, expected net value, ROI, risk-adjusted score, and break-even logic when economics are involved.

**Implementation details.**
- Create a typed object or documented artifact for non-goals; do not leave it as informal notes.
- Add validation rules so non-goals rejects impossible percentages, negative hours, missing units, stale assumptions, and unapproved strategic offsets.
- If non-goals uses retrieved context, require document-level permissions, citations, stale-source detection, and conflict-resolution behavior.
- If non-goals uses an LLM, require a versioned prompt, schema validation, repair behavior, confidence score, and Critic/Verifier review for recommendation-critical output.
- If non-goals affects costs, separate cash costs from strategic offsets such as learning value and talent-pipeline value.
- If non-goals affects deadlines, model probability of missing the deadline and business cost of delay instead of using vague urgency labels.
- If non-goals affects quality, model expected quality, error probability, review burden, rework cost, and late-detection probability.
- If non-goals affects AI use, model API usage, tool calls, orchestration, setup, retrieval, evaluation, maintenance, monitoring, privacy, and security risk.
- If non-goals affects interns, model wage, burden, onboarding, training, supervision, ramp-up, rework, equipment, licenses, mentor time, and learning value.
- If non-goals affects contractors, model procurement, onboarding, vendor management, security review, IP risk, availability risk, and contract rate.
- If non-goals affects employees, model fully loaded hourly cost, context switching, opportunity cost, domain knowledge advantage, speed, and quality.
- Provide examples for non-goals using placeholder values clearly marked as configurable assumptions.

**Validation and review checklist.**
- Can a reviewer reconstruct how non-goals influenced the recommendation?
- Are all assumptions for non-goals visible and editable by authorized users?
- Is there a hard block if non-goals introduces protected-characteristic data or automated hiring behavior?
- Does non-goals generate an audit event when changed or used in a recommendation?
- Does non-goals have a fallback state when required data is missing?
- Does non-goals include sensitivity analysis when it materially changes the ranking?
- Does non-goals preserve the separation between task economics and individual hiring decisions?
- Does non-goals make uncertainty obvious rather than burying it in a footnote?

**Relevant system elements.**
- Options touched: AI-only, Intern-only, Employee-only, Contractor-only; Hybrid intern + AI, Hybrid employee + AI, Hybrid contractor + AI, Do not perform task, Defer pending more information.
- Core controls: human review, audit logging, assumption versioning, schema validation, math verification, RBAC, tenant isolation, source citation.
- Risk areas: vendor risk, hallucination risk, prompt-injection risk, stale-assumption risk.

### 6. User Harms

**Purpose.** This section specifies how `user harms` must work inside `/01_problem_definition.md` so that the blueprint is implementation-grade rather than merely conceptual.

**Required behavior.**
- Define the owner for user harms and record that owner in the project decision log.
- Describe the exact inputs required for user harms, including units, currency, timestamp, source, and confidence where relevant.
- Describe the exact outputs produced by user harms, including human-readable text and machine-readable fields when applicable.
- State all assumptions used by user harms; assumptions must be configurable rather than hard-coded unless they are pure system constants.
- Identify where user harms touches interns, employees, contractors, AI systems, hybrid workflows, deferral, or the do-not-perform option.
- Specify which parts of user harms are deterministic calculations and which parts may be AI-assisted summaries or estimates.
- Ensure user harms never uses protected characteristics, inferred protected traits, or irrelevant personal information.
- Attach human-review requirements to user harms whenever a recommendation could affect a real person, budget, staffing plan, or external output.
- Require audit logging for material changes, especially assumption edits, recommendation generation, review decisions, overrides, report exports, and outcome records.
- Expose uncertainty for user harms: confidence, low/base/high estimates, stale data warnings, and sensitivity drivers must be visible when material.
- Provide failure behavior for missing information: defer pending more information, lower confidence, block unsafe options, or escalate to the correct reviewer.
- Make sure user harms connects back to expected total cost, expected net value, ROI, risk-adjusted score, and break-even logic when economics are involved.

**Implementation details.**
- Create a typed object or documented artifact for user harms; do not leave it as informal notes.
- Add validation rules so user harms rejects impossible percentages, negative hours, missing units, stale assumptions, and unapproved strategic offsets.
- If user harms uses retrieved context, require document-level permissions, citations, stale-source detection, and conflict-resolution behavior.
- If user harms uses an LLM, require a versioned prompt, schema validation, repair behavior, confidence score, and Critic/Verifier review for recommendation-critical output.
- If user harms affects costs, separate cash costs from strategic offsets such as learning value and talent-pipeline value.
- If user harms affects deadlines, model probability of missing the deadline and business cost of delay instead of using vague urgency labels.
- If user harms affects quality, model expected quality, error probability, review burden, rework cost, and late-detection probability.
- If user harms affects AI use, model API usage, tool calls, orchestration, setup, retrieval, evaluation, maintenance, monitoring, privacy, and security risk.
- If user harms affects interns, model wage, burden, onboarding, training, supervision, ramp-up, rework, equipment, licenses, mentor time, and learning value.
- If user harms affects contractors, model procurement, onboarding, vendor management, security review, IP risk, availability risk, and contract rate.
- If user harms affects employees, model fully loaded hourly cost, context switching, opportunity cost, domain knowledge advantage, speed, and quality.
- Provide examples for user harms using placeholder values clearly marked as configurable assumptions.

**Validation and review checklist.**
- Can a reviewer reconstruct how user harms influenced the recommendation?
- Are all assumptions for user harms visible and editable by authorized users?
- Is there a hard block if user harms introduces protected-characteristic data or automated hiring behavior?
- Does user harms generate an audit event when changed or used in a recommendation?
- Does user harms have a fallback state when required data is missing?
- Does user harms include sensitivity analysis when it materially changes the ranking?
- Does user harms preserve the separation between task economics and individual hiring decisions?
- Does user harms make uncertainty obvious rather than burying it in a footnote?

**Relevant system elements.**
- Options touched: AI-only, Intern-only, Employee-only, Contractor-only; Hybrid intern + AI, Hybrid employee + AI, Hybrid contractor + AI, Do not perform task, Defer pending more information.
- Core controls: human review, audit logging, assumption versioning, schema validation, math verification, RBAC, tenant isolation, source citation.
- Risk areas: hallucination risk, prompt-injection risk, stale-assumption risk, rubber-stamping risk.

### 7. Business Harms

**Purpose.** This section specifies how `business harms` must work inside `/01_problem_definition.md` so that the blueprint is implementation-grade rather than merely conceptual.

**Required behavior.**
- Define the owner for business harms and record that owner in the project decision log.
- Describe the exact inputs required for business harms, including units, currency, timestamp, source, and confidence where relevant.
- Describe the exact outputs produced by business harms, including human-readable text and machine-readable fields when applicable.
- State all assumptions used by business harms; assumptions must be configurable rather than hard-coded unless they are pure system constants.
- Identify where business harms touches interns, employees, contractors, AI systems, hybrid workflows, deferral, or the do-not-perform option.
- Specify which parts of business harms are deterministic calculations and which parts may be AI-assisted summaries or estimates.
- Ensure business harms never uses protected characteristics, inferred protected traits, or irrelevant personal information.
- Attach human-review requirements to business harms whenever a recommendation could affect a real person, budget, staffing plan, or external output.
- Require audit logging for material changes, especially assumption edits, recommendation generation, review decisions, overrides, report exports, and outcome records.
- Expose uncertainty for business harms: confidence, low/base/high estimates, stale data warnings, and sensitivity drivers must be visible when material.
- Provide failure behavior for missing information: defer pending more information, lower confidence, block unsafe options, or escalate to the correct reviewer.
- Make sure business harms connects back to expected total cost, expected net value, ROI, risk-adjusted score, and break-even logic when economics are involved.

**Implementation details.**
- Create a typed object or documented artifact for business harms; do not leave it as informal notes.
- Add validation rules so business harms rejects impossible percentages, negative hours, missing units, stale assumptions, and unapproved strategic offsets.
- If business harms uses retrieved context, require document-level permissions, citations, stale-source detection, and conflict-resolution behavior.
- If business harms uses an LLM, require a versioned prompt, schema validation, repair behavior, confidence score, and Critic/Verifier review for recommendation-critical output.
- If business harms affects costs, separate cash costs from strategic offsets such as learning value and talent-pipeline value.
- If business harms affects deadlines, model probability of missing the deadline and business cost of delay instead of using vague urgency labels.
- If business harms affects quality, model expected quality, error probability, review burden, rework cost, and late-detection probability.
- If business harms affects AI use, model API usage, tool calls, orchestration, setup, retrieval, evaluation, maintenance, monitoring, privacy, and security risk.
- If business harms affects interns, model wage, burden, onboarding, training, supervision, ramp-up, rework, equipment, licenses, mentor time, and learning value.
- If business harms affects contractors, model procurement, onboarding, vendor management, security review, IP risk, availability risk, and contract rate.
- If business harms affects employees, model fully loaded hourly cost, context switching, opportunity cost, domain knowledge advantage, speed, and quality.
- Provide examples for business harms using placeholder values clearly marked as configurable assumptions.

**Validation and review checklist.**
- Can a reviewer reconstruct how business harms influenced the recommendation?
- Are all assumptions for business harms visible and editable by authorized users?
- Is there a hard block if business harms introduces protected-characteristic data or automated hiring behavior?
- Does business harms generate an audit event when changed or used in a recommendation?
- Does business harms have a fallback state when required data is missing?
- Does business harms include sensitivity analysis when it materially changes the ranking?
- Does business harms preserve the separation between task economics and individual hiring decisions?
- Does business harms make uncertainty obvious rather than burying it in a footnote?

**Relevant system elements.**
- Options touched: AI-only, Intern-only, Employee-only, Contractor-only; Hybrid intern + AI, Hybrid employee + AI, Hybrid contractor + AI, Do not perform task, Defer pending more information.
- Core controls: human review, audit logging, assumption versioning, schema validation, math verification, RBAC, tenant isolation, source citation.
- Risk areas: prompt-injection risk, stale-assumption risk, rubber-stamping risk, supervision-underestimate risk.

### 8. Success Metrics

**Purpose.** This section specifies how `success metrics` must work inside `/01_problem_definition.md` so that the blueprint is implementation-grade rather than merely conceptual.

**Required behavior.**
- Define the owner for success metrics and record that owner in the project decision log.
- Describe the exact inputs required for success metrics, including units, currency, timestamp, source, and confidence where relevant.
- Describe the exact outputs produced by success metrics, including human-readable text and machine-readable fields when applicable.
- State all assumptions used by success metrics; assumptions must be configurable rather than hard-coded unless they are pure system constants.
- Identify where success metrics touches interns, employees, contractors, AI systems, hybrid workflows, deferral, or the do-not-perform option.
- Specify which parts of success metrics are deterministic calculations and which parts may be AI-assisted summaries or estimates.
- Ensure success metrics never uses protected characteristics, inferred protected traits, or irrelevant personal information.
- Attach human-review requirements to success metrics whenever a recommendation could affect a real person, budget, staffing plan, or external output.
- Require audit logging for material changes, especially assumption edits, recommendation generation, review decisions, overrides, report exports, and outcome records.
- Expose uncertainty for success metrics: confidence, low/base/high estimates, stale data warnings, and sensitivity drivers must be visible when material.
- Provide failure behavior for missing information: defer pending more information, lower confidence, block unsafe options, or escalate to the correct reviewer.
- Make sure success metrics connects back to expected total cost, expected net value, ROI, risk-adjusted score, and break-even logic when economics are involved.

**Implementation details.**
- Create a typed object or documented artifact for success metrics; do not leave it as informal notes.
- Add validation rules so success metrics rejects impossible percentages, negative hours, missing units, stale assumptions, and unapproved strategic offsets.
- If success metrics uses retrieved context, require document-level permissions, citations, stale-source detection, and conflict-resolution behavior.
- If success metrics uses an LLM, require a versioned prompt, schema validation, repair behavior, confidence score, and Critic/Verifier review for recommendation-critical output.
- If success metrics affects costs, separate cash costs from strategic offsets such as learning value and talent-pipeline value.
- If success metrics affects deadlines, model probability of missing the deadline and business cost of delay instead of using vague urgency labels.
- If success metrics affects quality, model expected quality, error probability, review burden, rework cost, and late-detection probability.
- If success metrics affects AI use, model API usage, tool calls, orchestration, setup, retrieval, evaluation, maintenance, monitoring, privacy, and security risk.
- If success metrics affects interns, model wage, burden, onboarding, training, supervision, ramp-up, rework, equipment, licenses, mentor time, and learning value.
- If success metrics affects contractors, model procurement, onboarding, vendor management, security review, IP risk, availability risk, and contract rate.
- If success metrics affects employees, model fully loaded hourly cost, context switching, opportunity cost, domain knowledge advantage, speed, and quality.
- Provide examples for success metrics using placeholder values clearly marked as configurable assumptions.

**Validation and review checklist.**
- Can a reviewer reconstruct how success metrics influenced the recommendation?
- Are all assumptions for success metrics visible and editable by authorized users?
- Is there a hard block if success metrics introduces protected-characteristic data or automated hiring behavior?
- Does success metrics generate an audit event when changed or used in a recommendation?
- Does success metrics have a fallback state when required data is missing?
- Does success metrics include sensitivity analysis when it materially changes the ranking?
- Does success metrics preserve the separation between task economics and individual hiring decisions?
- Does success metrics make uncertainty obvious rather than burying it in a footnote?

**Relevant system elements.**
- Options touched: AI-only, Intern-only, Employee-only, Contractor-only; Hybrid intern + AI, Hybrid employee + AI, Hybrid contractor + AI, Do not perform task, Defer pending more information.
- Core controls: human review, audit logging, assumption versioning, schema validation, math verification, RBAC, tenant isolation, source citation.
- Risk areas: stale-assumption risk, rubber-stamping risk, supervision-underestimate risk, AI-review-underestimate risk.

### 9. Scope Boundaries

**Purpose.** This section specifies how `scope boundaries` must work inside `/01_problem_definition.md` so that the blueprint is implementation-grade rather than merely conceptual.

**Required behavior.**
- Define the owner for scope boundaries and record that owner in the project decision log.
- Describe the exact inputs required for scope boundaries, including units, currency, timestamp, source, and confidence where relevant.
- Describe the exact outputs produced by scope boundaries, including human-readable text and machine-readable fields when applicable.
- State all assumptions used by scope boundaries; assumptions must be configurable rather than hard-coded unless they are pure system constants.
- Identify where scope boundaries touches interns, employees, contractors, AI systems, hybrid workflows, deferral, or the do-not-perform option.
- Specify which parts of scope boundaries are deterministic calculations and which parts may be AI-assisted summaries or estimates.
- Ensure scope boundaries never uses protected characteristics, inferred protected traits, or irrelevant personal information.
- Attach human-review requirements to scope boundaries whenever a recommendation could affect a real person, budget, staffing plan, or external output.
- Require audit logging for material changes, especially assumption edits, recommendation generation, review decisions, overrides, report exports, and outcome records.
- Expose uncertainty for scope boundaries: confidence, low/base/high estimates, stale data warnings, and sensitivity drivers must be visible when material.
- Provide failure behavior for missing information: defer pending more information, lower confidence, block unsafe options, or escalate to the correct reviewer.
- Make sure scope boundaries connects back to expected total cost, expected net value, ROI, risk-adjusted score, and break-even logic when economics are involved.

**Implementation details.**
- Create a typed object or documented artifact for scope boundaries; do not leave it as informal notes.
- Add validation rules so scope boundaries rejects impossible percentages, negative hours, missing units, stale assumptions, and unapproved strategic offsets.
- If scope boundaries uses retrieved context, require document-level permissions, citations, stale-source detection, and conflict-resolution behavior.
- If scope boundaries uses an LLM, require a versioned prompt, schema validation, repair behavior, confidence score, and Critic/Verifier review for recommendation-critical output.
- If scope boundaries affects costs, separate cash costs from strategic offsets such as learning value and talent-pipeline value.
- If scope boundaries affects deadlines, model probability of missing the deadline and business cost of delay instead of using vague urgency labels.
- If scope boundaries affects quality, model expected quality, error probability, review burden, rework cost, and late-detection probability.
- If scope boundaries affects AI use, model API usage, tool calls, orchestration, setup, retrieval, evaluation, maintenance, monitoring, privacy, and security risk.
- If scope boundaries affects interns, model wage, burden, onboarding, training, supervision, ramp-up, rework, equipment, licenses, mentor time, and learning value.
- If scope boundaries affects contractors, model procurement, onboarding, vendor management, security review, IP risk, availability risk, and contract rate.
- If scope boundaries affects employees, model fully loaded hourly cost, context switching, opportunity cost, domain knowledge advantage, speed, and quality.
- Provide examples for scope boundaries using placeholder values clearly marked as configurable assumptions.

**Validation and review checklist.**
- Can a reviewer reconstruct how scope boundaries influenced the recommendation?
- Are all assumptions for scope boundaries visible and editable by authorized users?
- Is there a hard block if scope boundaries introduces protected-characteristic data or automated hiring behavior?
- Does scope boundaries generate an audit event when changed or used in a recommendation?
- Does scope boundaries have a fallback state when required data is missing?
- Does scope boundaries include sensitivity analysis when it materially changes the ranking?
- Does scope boundaries preserve the separation between task economics and individual hiring decisions?
- Does scope boundaries make uncertainty obvious rather than burying it in a footnote?

**Relevant system elements.**
- Options touched: AI-only, Intern-only, Employee-only, Contractor-only; Hybrid intern + AI, Hybrid employee + AI, Hybrid contractor + AI, Do not perform task, Defer pending more information.
- Core controls: human review, audit logging, assumption versioning, schema validation, math verification, RBAC, tenant isolation, source citation.
- Risk areas: rubber-stamping risk, supervision-underestimate risk, AI-review-underestimate risk, deadline-manipulation risk.

### 10. Assumption Policy

**Purpose.** This section specifies how `assumption policy` must work inside `/01_problem_definition.md` so that the blueprint is implementation-grade rather than merely conceptual.

**Required behavior.**
- Define the owner for assumption policy and record that owner in the project decision log.
- Describe the exact inputs required for assumption policy, including units, currency, timestamp, source, and confidence where relevant.
- Describe the exact outputs produced by assumption policy, including human-readable text and machine-readable fields when applicable.
- State all assumptions used by assumption policy; assumptions must be configurable rather than hard-coded unless they are pure system constants.
- Identify where assumption policy touches interns, employees, contractors, AI systems, hybrid workflows, deferral, or the do-not-perform option.
- Specify which parts of assumption policy are deterministic calculations and which parts may be AI-assisted summaries or estimates.
- Ensure assumption policy never uses protected characteristics, inferred protected traits, or irrelevant personal information.
- Attach human-review requirements to assumption policy whenever a recommendation could affect a real person, budget, staffing plan, or external output.
- Require audit logging for material changes, especially assumption edits, recommendation generation, review decisions, overrides, report exports, and outcome records.
- Expose uncertainty for assumption policy: confidence, low/base/high estimates, stale data warnings, and sensitivity drivers must be visible when material.
- Provide failure behavior for missing information: defer pending more information, lower confidence, block unsafe options, or escalate to the correct reviewer.
- Make sure assumption policy connects back to expected total cost, expected net value, ROI, risk-adjusted score, and break-even logic when economics are involved.

**Implementation details.**
- Create a typed object or documented artifact for assumption policy; do not leave it as informal notes.
- Add validation rules so assumption policy rejects impossible percentages, negative hours, missing units, stale assumptions, and unapproved strategic offsets.
- If assumption policy uses retrieved context, require document-level permissions, citations, stale-source detection, and conflict-resolution behavior.
- If assumption policy uses an LLM, require a versioned prompt, schema validation, repair behavior, confidence score, and Critic/Verifier review for recommendation-critical output.
- If assumption policy affects costs, separate cash costs from strategic offsets such as learning value and talent-pipeline value.
- If assumption policy affects deadlines, model probability of missing the deadline and business cost of delay instead of using vague urgency labels.
- If assumption policy affects quality, model expected quality, error probability, review burden, rework cost, and late-detection probability.
- If assumption policy affects AI use, model API usage, tool calls, orchestration, setup, retrieval, evaluation, maintenance, monitoring, privacy, and security risk.
- If assumption policy affects interns, model wage, burden, onboarding, training, supervision, ramp-up, rework, equipment, licenses, mentor time, and learning value.
- If assumption policy affects contractors, model procurement, onboarding, vendor management, security review, IP risk, availability risk, and contract rate.
- If assumption policy affects employees, model fully loaded hourly cost, context switching, opportunity cost, domain knowledge advantage, speed, and quality.
- Provide examples for assumption policy using placeholder values clearly marked as configurable assumptions.

**Validation and review checklist.**
- Can a reviewer reconstruct how assumption policy influenced the recommendation?
- Are all assumptions for assumption policy visible and editable by authorized users?
- Is there a hard block if assumption policy introduces protected-characteristic data or automated hiring behavior?
- Does assumption policy generate an audit event when changed or used in a recommendation?
- Does assumption policy have a fallback state when required data is missing?
- Does assumption policy include sensitivity analysis when it materially changes the ranking?
- Does assumption policy preserve the separation between task economics and individual hiring decisions?
- Does assumption policy make uncertainty obvious rather than burying it in a footnote?

**Relevant system elements.**
- Options touched: AI-only, Intern-only, Employee-only, Contractor-only; Hybrid intern + AI, Hybrid employee + AI, Hybrid contractor + AI, Do not perform task, Defer pending more information.
- Core controls: human review, audit logging, assumption versioning, schema validation, math verification, RBAC, tenant isolation, source citation.
- Risk areas: supervision-underestimate risk, AI-review-underestimate risk, deadline-manipulation risk, strategic-value-inflation risk.

### 11. Stakeholder Alignment

**Purpose.** This section specifies how `stakeholder alignment` must work inside `/01_problem_definition.md` so that the blueprint is implementation-grade rather than merely conceptual.

**Required behavior.**
- Define the owner for stakeholder alignment and record that owner in the project decision log.
- Describe the exact inputs required for stakeholder alignment, including units, currency, timestamp, source, and confidence where relevant.
- Describe the exact outputs produced by stakeholder alignment, including human-readable text and machine-readable fields when applicable.
- State all assumptions used by stakeholder alignment; assumptions must be configurable rather than hard-coded unless they are pure system constants.
- Identify where stakeholder alignment touches interns, employees, contractors, AI systems, hybrid workflows, deferral, or the do-not-perform option.
- Specify which parts of stakeholder alignment are deterministic calculations and which parts may be AI-assisted summaries or estimates.
- Ensure stakeholder alignment never uses protected characteristics, inferred protected traits, or irrelevant personal information.
- Attach human-review requirements to stakeholder alignment whenever a recommendation could affect a real person, budget, staffing plan, or external output.
- Require audit logging for material changes, especially assumption edits, recommendation generation, review decisions, overrides, report exports, and outcome records.
- Expose uncertainty for stakeholder alignment: confidence, low/base/high estimates, stale data warnings, and sensitivity drivers must be visible when material.
- Provide failure behavior for missing information: defer pending more information, lower confidence, block unsafe options, or escalate to the correct reviewer.
- Make sure stakeholder alignment connects back to expected total cost, expected net value, ROI, risk-adjusted score, and break-even logic when economics are involved.

**Implementation details.**
- Create a typed object or documented artifact for stakeholder alignment; do not leave it as informal notes.
- Add validation rules so stakeholder alignment rejects impossible percentages, negative hours, missing units, stale assumptions, and unapproved strategic offsets.
- If stakeholder alignment uses retrieved context, require document-level permissions, citations, stale-source detection, and conflict-resolution behavior.
- If stakeholder alignment uses an LLM, require a versioned prompt, schema validation, repair behavior, confidence score, and Critic/Verifier review for recommendation-critical output.
- If stakeholder alignment affects costs, separate cash costs from strategic offsets such as learning value and talent-pipeline value.
- If stakeholder alignment affects deadlines, model probability of missing the deadline and business cost of delay instead of using vague urgency labels.
- If stakeholder alignment affects quality, model expected quality, error probability, review burden, rework cost, and late-detection probability.
- If stakeholder alignment affects AI use, model API usage, tool calls, orchestration, setup, retrieval, evaluation, maintenance, monitoring, privacy, and security risk.
- If stakeholder alignment affects interns, model wage, burden, onboarding, training, supervision, ramp-up, rework, equipment, licenses, mentor time, and learning value.
- If stakeholder alignment affects contractors, model procurement, onboarding, vendor management, security review, IP risk, availability risk, and contract rate.
- If stakeholder alignment affects employees, model fully loaded hourly cost, context switching, opportunity cost, domain knowledge advantage, speed, and quality.
- Provide examples for stakeholder alignment using placeholder values clearly marked as configurable assumptions.

**Validation and review checklist.**
- Can a reviewer reconstruct how stakeholder alignment influenced the recommendation?
- Are all assumptions for stakeholder alignment visible and editable by authorized users?
- Is there a hard block if stakeholder alignment introduces protected-characteristic data or automated hiring behavior?
- Does stakeholder alignment generate an audit event when changed or used in a recommendation?
- Does stakeholder alignment have a fallback state when required data is missing?
- Does stakeholder alignment include sensitivity analysis when it materially changes the ranking?
- Does stakeholder alignment preserve the separation between task economics and individual hiring decisions?
- Does stakeholder alignment make uncertainty obvious rather than burying it in a footnote?

**Relevant system elements.**
- Options touched: AI-only, Intern-only, Employee-only, Contractor-only; Hybrid intern + AI, Hybrid employee + AI, Hybrid contractor + AI, Do not perform task, Defer pending more information.
- Core controls: human review, audit logging, assumption versioning, schema validation, math verification, RBAC, tenant isolation, source citation.
- Risk areas: AI-review-underestimate risk, deadline-manipulation risk, strategic-value-inflation risk.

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

- `/01_problem_definition.md` identifies owners and reviewers for every material decision.
- `/01_problem_definition.md` makes human-review gates impossible to miss.
- `/01_problem_definition.md` separates deterministic calculation from AI-generated explanation.
- `/01_problem_definition.md` includes enough detail to create implementation tickets.
- `/01_problem_definition.md` includes enough detail to create tests and acceptance criteria.
- `/01_problem_definition.md` includes enough detail for legal, finance, security, and AI reviewers to inspect the design.
- `/01_problem_definition.md` preserves the non-negotiable rule that the system is decision support, not automated hiring.

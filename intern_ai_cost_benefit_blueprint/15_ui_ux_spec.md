# /15_ui_ux_spec.md

## UX Principle
The interface must make uncertainty, assumptions, and human-review requirements unavoidable. The UI should not present the recommendation as an automatic decision.

## Personas
- Manager: wants fast staffing guidance.
- Finance analyst: wants auditable cost assumptions.
- HR/legal reviewer: wants compliance controls.
- Admin: wants policy and role configuration.

## Main Workflow
1. Select analysis mode.
2. Enter task/project/program details.
3. Review normalized TaskProfile.
4. Select or edit assumptions.
5. Run analysis.
6. Inspect ranked options and sensitivity.
7. Resolve warnings.
8. Submit human review.
9. Export report.
10. Log outcome later.

## Page Inventory
### Task Intake
Fields: title, description, task type, business value, deadline, quality threshold, sensitivity, dependencies, expected users, review requirements.

Warnings: protected data detected, missing business value, high sensitivity, deadline missing.

### Cost Assumption Editor
Displays low/base/high values, source, freshness, owner, effective date, stale-after date, and version history.

### Scenario Comparison Dashboard
Metrics: expected cost, expected net value, ROI, expected time, quality, risk, confidence, deadline miss probability.

Visualizations:
- Ranked option table.
- Cost component stacked bar.
- Sensitivity/tornado chart.
- Confidence band.
- Deadline risk indicator.

### Recommendation Page
Must show:
- “Decision support only” banner.
- Recommended option.
- Alternatives.
- Assumptions.
- Sensitivity drivers.
- Human-review requirements.
- Compliance warnings.
- JSON summary.

### Human Review Queue
Reviewers can approve, reject, override, edit assumptions, request info. Reason is mandatory.

### Audit Log Viewer
Shows who changed assumptions, ran analysis, generated recommendations, reviewed, overrode, exported reports, and logged outcomes.

### Admin Settings
Controls: weights, review thresholds, retention policies, provider allowlist, jurisdiction settings, prompt versions, integrations.

## Empty States
- No assumptions: prompt admin to configure defaults.
- No historical data: show placeholder assumptions and lower confidence.
- No viable option: recommend defer or do not perform.

## Error States
- Protected data: block and explain prohibited categories.
- Missing critical input: request business value/deadline/delay cost.
- LLM failure: allow deterministic manual analysis if enough inputs exist.
- Human review unresolved: block final export.

## Accessibility
- WCAG 2.1 AA target.
- Keyboard navigable forms.
- Clear non-color-only risk indicators.
- Plain-language explanations.
- Downloadable accessible reports.

<!-- HYPER_EXPANDED_ADDENDUM_V2 -->

## Hyper-Expanded Implementation Addendum

This addendum deepens `/15_ui_ux_spec.md` with operational, engineering, compliance, economic, and evaluation detail. It is intentionally explicit so another AI system or implementation team can convert the blueprint into tasks, schemas, prompts, APIs, tests, and review procedures without guessing.

### 1. Personas

**Purpose.** This section specifies how `personas` must work inside `/15_ui_ux_spec.md` so that the blueprint is implementation-grade rather than merely conceptual.

**Required behavior.**
- Define the owner for personas and record that owner in the project decision log.
- Describe the exact inputs required for personas, including units, currency, timestamp, source, and confidence where relevant.
- Describe the exact outputs produced by personas, including human-readable text and machine-readable fields when applicable.
- State all assumptions used by personas; assumptions must be configurable rather than hard-coded unless they are pure system constants.
- Identify where personas touches interns, employees, contractors, AI systems, hybrid workflows, deferral, or the do-not-perform option.
- Specify which parts of personas are deterministic calculations and which parts may be AI-assisted summaries or estimates.
- Ensure personas never uses protected characteristics, inferred protected traits, or irrelevant personal information.
- Attach human-review requirements to personas whenever a recommendation could affect a real person, budget, staffing plan, or external output.
- Require audit logging for material changes, especially assumption edits, recommendation generation, review decisions, overrides, report exports, and outcome records.
- Expose uncertainty for personas: confidence, low/base/high estimates, stale data warnings, and sensitivity drivers must be visible when material.
- Provide failure behavior for missing information: defer pending more information, lower confidence, block unsafe options, or escalate to the correct reviewer.
- Make sure personas connects back to expected total cost, expected net value, ROI, risk-adjusted score, and break-even logic when economics are involved.

**Implementation details.**
- Create a typed object or documented artifact for personas; do not leave it as informal notes.
- Add validation rules so personas rejects impossible percentages, negative hours, missing units, stale assumptions, and unapproved strategic offsets.
- If personas uses retrieved context, require document-level permissions, citations, stale-source detection, and conflict-resolution behavior.
- If personas uses an LLM, require a versioned prompt, schema validation, repair behavior, confidence score, and Critic/Verifier review for recommendation-critical output.
- If personas affects costs, separate cash costs from strategic offsets such as learning value and talent-pipeline value.
- If personas affects deadlines, model probability of missing the deadline and business cost of delay instead of using vague urgency labels.
- If personas affects quality, model expected quality, error probability, review burden, rework cost, and late-detection probability.
- If personas affects AI use, model API usage, tool calls, orchestration, setup, retrieval, evaluation, maintenance, monitoring, privacy, and security risk.
- If personas affects interns, model wage, burden, onboarding, training, supervision, ramp-up, rework, equipment, licenses, mentor time, and learning value.
- If personas affects contractors, model procurement, onboarding, vendor management, security review, IP risk, availability risk, and contract rate.
- If personas affects employees, model fully loaded hourly cost, context switching, opportunity cost, domain knowledge advantage, speed, and quality.
- Provide examples for personas using placeholder values clearly marked as configurable assumptions.

**Validation and review checklist.**
- Can a reviewer reconstruct how personas influenced the recommendation?
- Are all assumptions for personas visible and editable by authorized users?
- Is there a hard block if personas introduces protected-characteristic data or automated hiring behavior?
- Does personas generate an audit event when changed or used in a recommendation?
- Does personas have a fallback state when required data is missing?
- Does personas include sensitivity analysis when it materially changes the ranking?
- Does personas preserve the separation between task economics and individual hiring decisions?
- Does personas make uncertainty obvious rather than burying it in a footnote?

**Relevant system elements.**
- Options touched: AI-only, Intern-only, Employee-only, Contractor-only; Hybrid intern + AI, Hybrid employee + AI, Hybrid contractor + AI, Do not perform task, Defer pending more information.
- Core controls: human review, audit logging, assumption versioning, schema validation, math verification, RBAC, tenant isolation, source citation.
- Risk areas: disparate-impact risk, proxy-discrimination risk, privacy risk, security risk.

### 2. Main Workflows

**Purpose.** This section specifies how `main workflows` must work inside `/15_ui_ux_spec.md` so that the blueprint is implementation-grade rather than merely conceptual.

**Required behavior.**
- Define the owner for main workflows and record that owner in the project decision log.
- Describe the exact inputs required for main workflows, including units, currency, timestamp, source, and confidence where relevant.
- Describe the exact outputs produced by main workflows, including human-readable text and machine-readable fields when applicable.
- State all assumptions used by main workflows; assumptions must be configurable rather than hard-coded unless they are pure system constants.
- Identify where main workflows touches interns, employees, contractors, AI systems, hybrid workflows, deferral, or the do-not-perform option.
- Specify which parts of main workflows are deterministic calculations and which parts may be AI-assisted summaries or estimates.
- Ensure main workflows never uses protected characteristics, inferred protected traits, or irrelevant personal information.
- Attach human-review requirements to main workflows whenever a recommendation could affect a real person, budget, staffing plan, or external output.
- Require audit logging for material changes, especially assumption edits, recommendation generation, review decisions, overrides, report exports, and outcome records.
- Expose uncertainty for main workflows: confidence, low/base/high estimates, stale data warnings, and sensitivity drivers must be visible when material.
- Provide failure behavior for missing information: defer pending more information, lower confidence, block unsafe options, or escalate to the correct reviewer.
- Make sure main workflows connects back to expected total cost, expected net value, ROI, risk-adjusted score, and break-even logic when economics are involved.

**Implementation details.**
- Create a typed object or documented artifact for main workflows; do not leave it as informal notes.
- Add validation rules so main workflows rejects impossible percentages, negative hours, missing units, stale assumptions, and unapproved strategic offsets.
- If main workflows uses retrieved context, require document-level permissions, citations, stale-source detection, and conflict-resolution behavior.
- If main workflows uses an LLM, require a versioned prompt, schema validation, repair behavior, confidence score, and Critic/Verifier review for recommendation-critical output.
- If main workflows affects costs, separate cash costs from strategic offsets such as learning value and talent-pipeline value.
- If main workflows affects deadlines, model probability of missing the deadline and business cost of delay instead of using vague urgency labels.
- If main workflows affects quality, model expected quality, error probability, review burden, rework cost, and late-detection probability.
- If main workflows affects AI use, model API usage, tool calls, orchestration, setup, retrieval, evaluation, maintenance, monitoring, privacy, and security risk.
- If main workflows affects interns, model wage, burden, onboarding, training, supervision, ramp-up, rework, equipment, licenses, mentor time, and learning value.
- If main workflows affects contractors, model procurement, onboarding, vendor management, security review, IP risk, availability risk, and contract rate.
- If main workflows affects employees, model fully loaded hourly cost, context switching, opportunity cost, domain knowledge advantage, speed, and quality.
- Provide examples for main workflows using placeholder values clearly marked as configurable assumptions.

**Validation and review checklist.**
- Can a reviewer reconstruct how main workflows influenced the recommendation?
- Are all assumptions for main workflows visible and editable by authorized users?
- Is there a hard block if main workflows introduces protected-characteristic data or automated hiring behavior?
- Does main workflows generate an audit event when changed or used in a recommendation?
- Does main workflows have a fallback state when required data is missing?
- Does main workflows include sensitivity analysis when it materially changes the ranking?
- Does main workflows preserve the separation between task economics and individual hiring decisions?
- Does main workflows make uncertainty obvious rather than burying it in a footnote?

**Relevant system elements.**
- Options touched: AI-only, Intern-only, Employee-only, Contractor-only; Hybrid intern + AI, Hybrid employee + AI, Hybrid contractor + AI, Do not perform task, Defer pending more information.
- Core controls: human review, audit logging, assumption versioning, schema validation, math verification, RBAC, tenant isolation, source citation.
- Risk areas: proxy-discrimination risk, privacy risk, security risk, vendor risk.

### 3. Page Inventory

**Purpose.** This section specifies how `page inventory` must work inside `/15_ui_ux_spec.md` so that the blueprint is implementation-grade rather than merely conceptual.

**Required behavior.**
- Define the owner for page inventory and record that owner in the project decision log.
- Describe the exact inputs required for page inventory, including units, currency, timestamp, source, and confidence where relevant.
- Describe the exact outputs produced by page inventory, including human-readable text and machine-readable fields when applicable.
- State all assumptions used by page inventory; assumptions must be configurable rather than hard-coded unless they are pure system constants.
- Identify where page inventory touches interns, employees, contractors, AI systems, hybrid workflows, deferral, or the do-not-perform option.
- Specify which parts of page inventory are deterministic calculations and which parts may be AI-assisted summaries or estimates.
- Ensure page inventory never uses protected characteristics, inferred protected traits, or irrelevant personal information.
- Attach human-review requirements to page inventory whenever a recommendation could affect a real person, budget, staffing plan, or external output.
- Require audit logging for material changes, especially assumption edits, recommendation generation, review decisions, overrides, report exports, and outcome records.
- Expose uncertainty for page inventory: confidence, low/base/high estimates, stale data warnings, and sensitivity drivers must be visible when material.
- Provide failure behavior for missing information: defer pending more information, lower confidence, block unsafe options, or escalate to the correct reviewer.
- Make sure page inventory connects back to expected total cost, expected net value, ROI, risk-adjusted score, and break-even logic when economics are involved.

**Implementation details.**
- Create a typed object or documented artifact for page inventory; do not leave it as informal notes.
- Add validation rules so page inventory rejects impossible percentages, negative hours, missing units, stale assumptions, and unapproved strategic offsets.
- If page inventory uses retrieved context, require document-level permissions, citations, stale-source detection, and conflict-resolution behavior.
- If page inventory uses an LLM, require a versioned prompt, schema validation, repair behavior, confidence score, and Critic/Verifier review for recommendation-critical output.
- If page inventory affects costs, separate cash costs from strategic offsets such as learning value and talent-pipeline value.
- If page inventory affects deadlines, model probability of missing the deadline and business cost of delay instead of using vague urgency labels.
- If page inventory affects quality, model expected quality, error probability, review burden, rework cost, and late-detection probability.
- If page inventory affects AI use, model API usage, tool calls, orchestration, setup, retrieval, evaluation, maintenance, monitoring, privacy, and security risk.
- If page inventory affects interns, model wage, burden, onboarding, training, supervision, ramp-up, rework, equipment, licenses, mentor time, and learning value.
- If page inventory affects contractors, model procurement, onboarding, vendor management, security review, IP risk, availability risk, and contract rate.
- If page inventory affects employees, model fully loaded hourly cost, context switching, opportunity cost, domain knowledge advantage, speed, and quality.
- Provide examples for page inventory using placeholder values clearly marked as configurable assumptions.

**Validation and review checklist.**
- Can a reviewer reconstruct how page inventory influenced the recommendation?
- Are all assumptions for page inventory visible and editable by authorized users?
- Is there a hard block if page inventory introduces protected-characteristic data or automated hiring behavior?
- Does page inventory generate an audit event when changed or used in a recommendation?
- Does page inventory have a fallback state when required data is missing?
- Does page inventory include sensitivity analysis when it materially changes the ranking?
- Does page inventory preserve the separation between task economics and individual hiring decisions?
- Does page inventory make uncertainty obvious rather than burying it in a footnote?

**Relevant system elements.**
- Options touched: AI-only, Intern-only, Employee-only, Contractor-only; Hybrid intern + AI, Hybrid employee + AI, Hybrid contractor + AI, Do not perform task, Defer pending more information.
- Core controls: human review, audit logging, assumption versioning, schema validation, math verification, RBAC, tenant isolation, source citation.
- Risk areas: privacy risk, security risk, vendor risk, hallucination risk.

### 4. Form Fields

**Purpose.** This section specifies how `form fields` must work inside `/15_ui_ux_spec.md` so that the blueprint is implementation-grade rather than merely conceptual.

**Required behavior.**
- Define the owner for form fields and record that owner in the project decision log.
- Describe the exact inputs required for form fields, including units, currency, timestamp, source, and confidence where relevant.
- Describe the exact outputs produced by form fields, including human-readable text and machine-readable fields when applicable.
- State all assumptions used by form fields; assumptions must be configurable rather than hard-coded unless they are pure system constants.
- Identify where form fields touches interns, employees, contractors, AI systems, hybrid workflows, deferral, or the do-not-perform option.
- Specify which parts of form fields are deterministic calculations and which parts may be AI-assisted summaries or estimates.
- Ensure form fields never uses protected characteristics, inferred protected traits, or irrelevant personal information.
- Attach human-review requirements to form fields whenever a recommendation could affect a real person, budget, staffing plan, or external output.
- Require audit logging for material changes, especially assumption edits, recommendation generation, review decisions, overrides, report exports, and outcome records.
- Expose uncertainty for form fields: confidence, low/base/high estimates, stale data warnings, and sensitivity drivers must be visible when material.
- Provide failure behavior for missing information: defer pending more information, lower confidence, block unsafe options, or escalate to the correct reviewer.
- Make sure form fields connects back to expected total cost, expected net value, ROI, risk-adjusted score, and break-even logic when economics are involved.

**Implementation details.**
- Create a typed object or documented artifact for form fields; do not leave it as informal notes.
- Add validation rules so form fields rejects impossible percentages, negative hours, missing units, stale assumptions, and unapproved strategic offsets.
- If form fields uses retrieved context, require document-level permissions, citations, stale-source detection, and conflict-resolution behavior.
- If form fields uses an LLM, require a versioned prompt, schema validation, repair behavior, confidence score, and Critic/Verifier review for recommendation-critical output.
- If form fields affects costs, separate cash costs from strategic offsets such as learning value and talent-pipeline value.
- If form fields affects deadlines, model probability of missing the deadline and business cost of delay instead of using vague urgency labels.
- If form fields affects quality, model expected quality, error probability, review burden, rework cost, and late-detection probability.
- If form fields affects AI use, model API usage, tool calls, orchestration, setup, retrieval, evaluation, maintenance, monitoring, privacy, and security risk.
- If form fields affects interns, model wage, burden, onboarding, training, supervision, ramp-up, rework, equipment, licenses, mentor time, and learning value.
- If form fields affects contractors, model procurement, onboarding, vendor management, security review, IP risk, availability risk, and contract rate.
- If form fields affects employees, model fully loaded hourly cost, context switching, opportunity cost, domain knowledge advantage, speed, and quality.
- Provide examples for form fields using placeholder values clearly marked as configurable assumptions.

**Validation and review checklist.**
- Can a reviewer reconstruct how form fields influenced the recommendation?
- Are all assumptions for form fields visible and editable by authorized users?
- Is there a hard block if form fields introduces protected-characteristic data or automated hiring behavior?
- Does form fields generate an audit event when changed or used in a recommendation?
- Does form fields have a fallback state when required data is missing?
- Does form fields include sensitivity analysis when it materially changes the ranking?
- Does form fields preserve the separation between task economics and individual hiring decisions?
- Does form fields make uncertainty obvious rather than burying it in a footnote?

**Relevant system elements.**
- Options touched: AI-only, Intern-only, Employee-only, Contractor-only; Hybrid intern + AI, Hybrid employee + AI, Hybrid contractor + AI, Do not perform task, Defer pending more information.
- Core controls: human review, audit logging, assumption versioning, schema validation, math verification, RBAC, tenant isolation, source citation.
- Risk areas: security risk, vendor risk, hallucination risk, prompt-injection risk.

### 5. Dashboard Metrics

**Purpose.** This section specifies how `dashboard metrics` must work inside `/15_ui_ux_spec.md` so that the blueprint is implementation-grade rather than merely conceptual.

**Required behavior.**
- Define the owner for dashboard metrics and record that owner in the project decision log.
- Describe the exact inputs required for dashboard metrics, including units, currency, timestamp, source, and confidence where relevant.
- Describe the exact outputs produced by dashboard metrics, including human-readable text and machine-readable fields when applicable.
- State all assumptions used by dashboard metrics; assumptions must be configurable rather than hard-coded unless they are pure system constants.
- Identify where dashboard metrics touches interns, employees, contractors, AI systems, hybrid workflows, deferral, or the do-not-perform option.
- Specify which parts of dashboard metrics are deterministic calculations and which parts may be AI-assisted summaries or estimates.
- Ensure dashboard metrics never uses protected characteristics, inferred protected traits, or irrelevant personal information.
- Attach human-review requirements to dashboard metrics whenever a recommendation could affect a real person, budget, staffing plan, or external output.
- Require audit logging for material changes, especially assumption edits, recommendation generation, review decisions, overrides, report exports, and outcome records.
- Expose uncertainty for dashboard metrics: confidence, low/base/high estimates, stale data warnings, and sensitivity drivers must be visible when material.
- Provide failure behavior for missing information: defer pending more information, lower confidence, block unsafe options, or escalate to the correct reviewer.
- Make sure dashboard metrics connects back to expected total cost, expected net value, ROI, risk-adjusted score, and break-even logic when economics are involved.

**Implementation details.**
- Create a typed object or documented artifact for dashboard metrics; do not leave it as informal notes.
- Add validation rules so dashboard metrics rejects impossible percentages, negative hours, missing units, stale assumptions, and unapproved strategic offsets.
- If dashboard metrics uses retrieved context, require document-level permissions, citations, stale-source detection, and conflict-resolution behavior.
- If dashboard metrics uses an LLM, require a versioned prompt, schema validation, repair behavior, confidence score, and Critic/Verifier review for recommendation-critical output.
- If dashboard metrics affects costs, separate cash costs from strategic offsets such as learning value and talent-pipeline value.
- If dashboard metrics affects deadlines, model probability of missing the deadline and business cost of delay instead of using vague urgency labels.
- If dashboard metrics affects quality, model expected quality, error probability, review burden, rework cost, and late-detection probability.
- If dashboard metrics affects AI use, model API usage, tool calls, orchestration, setup, retrieval, evaluation, maintenance, monitoring, privacy, and security risk.
- If dashboard metrics affects interns, model wage, burden, onboarding, training, supervision, ramp-up, rework, equipment, licenses, mentor time, and learning value.
- If dashboard metrics affects contractors, model procurement, onboarding, vendor management, security review, IP risk, availability risk, and contract rate.
- If dashboard metrics affects employees, model fully loaded hourly cost, context switching, opportunity cost, domain knowledge advantage, speed, and quality.
- Provide examples for dashboard metrics using placeholder values clearly marked as configurable assumptions.

**Validation and review checklist.**
- Can a reviewer reconstruct how dashboard metrics influenced the recommendation?
- Are all assumptions for dashboard metrics visible and editable by authorized users?
- Is there a hard block if dashboard metrics introduces protected-characteristic data or automated hiring behavior?
- Does dashboard metrics generate an audit event when changed or used in a recommendation?
- Does dashboard metrics have a fallback state when required data is missing?
- Does dashboard metrics include sensitivity analysis when it materially changes the ranking?
- Does dashboard metrics preserve the separation between task economics and individual hiring decisions?
- Does dashboard metrics make uncertainty obvious rather than burying it in a footnote?

**Relevant system elements.**
- Options touched: AI-only, Intern-only, Employee-only, Contractor-only; Hybrid intern + AI, Hybrid employee + AI, Hybrid contractor + AI, Do not perform task, Defer pending more information.
- Core controls: human review, audit logging, assumption versioning, schema validation, math verification, RBAC, tenant isolation, source citation.
- Risk areas: vendor risk, hallucination risk, prompt-injection risk, stale-assumption risk.

### 6. Visualizations

**Purpose.** This section specifies how `visualizations` must work inside `/15_ui_ux_spec.md` so that the blueprint is implementation-grade rather than merely conceptual.

**Required behavior.**
- Define the owner for visualizations and record that owner in the project decision log.
- Describe the exact inputs required for visualizations, including units, currency, timestamp, source, and confidence where relevant.
- Describe the exact outputs produced by visualizations, including human-readable text and machine-readable fields when applicable.
- State all assumptions used by visualizations; assumptions must be configurable rather than hard-coded unless they are pure system constants.
- Identify where visualizations touches interns, employees, contractors, AI systems, hybrid workflows, deferral, or the do-not-perform option.
- Specify which parts of visualizations are deterministic calculations and which parts may be AI-assisted summaries or estimates.
- Ensure visualizations never uses protected characteristics, inferred protected traits, or irrelevant personal information.
- Attach human-review requirements to visualizations whenever a recommendation could affect a real person, budget, staffing plan, or external output.
- Require audit logging for material changes, especially assumption edits, recommendation generation, review decisions, overrides, report exports, and outcome records.
- Expose uncertainty for visualizations: confidence, low/base/high estimates, stale data warnings, and sensitivity drivers must be visible when material.
- Provide failure behavior for missing information: defer pending more information, lower confidence, block unsafe options, or escalate to the correct reviewer.
- Make sure visualizations connects back to expected total cost, expected net value, ROI, risk-adjusted score, and break-even logic when economics are involved.

**Implementation details.**
- Create a typed object or documented artifact for visualizations; do not leave it as informal notes.
- Add validation rules so visualizations rejects impossible percentages, negative hours, missing units, stale assumptions, and unapproved strategic offsets.
- If visualizations uses retrieved context, require document-level permissions, citations, stale-source detection, and conflict-resolution behavior.
- If visualizations uses an LLM, require a versioned prompt, schema validation, repair behavior, confidence score, and Critic/Verifier review for recommendation-critical output.
- If visualizations affects costs, separate cash costs from strategic offsets such as learning value and talent-pipeline value.
- If visualizations affects deadlines, model probability of missing the deadline and business cost of delay instead of using vague urgency labels.
- If visualizations affects quality, model expected quality, error probability, review burden, rework cost, and late-detection probability.
- If visualizations affects AI use, model API usage, tool calls, orchestration, setup, retrieval, evaluation, maintenance, monitoring, privacy, and security risk.
- If visualizations affects interns, model wage, burden, onboarding, training, supervision, ramp-up, rework, equipment, licenses, mentor time, and learning value.
- If visualizations affects contractors, model procurement, onboarding, vendor management, security review, IP risk, availability risk, and contract rate.
- If visualizations affects employees, model fully loaded hourly cost, context switching, opportunity cost, domain knowledge advantage, speed, and quality.
- Provide examples for visualizations using placeholder values clearly marked as configurable assumptions.

**Validation and review checklist.**
- Can a reviewer reconstruct how visualizations influenced the recommendation?
- Are all assumptions for visualizations visible and editable by authorized users?
- Is there a hard block if visualizations introduces protected-characteristic data or automated hiring behavior?
- Does visualizations generate an audit event when changed or used in a recommendation?
- Does visualizations have a fallback state when required data is missing?
- Does visualizations include sensitivity analysis when it materially changes the ranking?
- Does visualizations preserve the separation between task economics and individual hiring decisions?
- Does visualizations make uncertainty obvious rather than burying it in a footnote?

**Relevant system elements.**
- Options touched: AI-only, Intern-only, Employee-only, Contractor-only; Hybrid intern + AI, Hybrid employee + AI, Hybrid contractor + AI, Do not perform task, Defer pending more information.
- Core controls: human review, audit logging, assumption versioning, schema validation, math verification, RBAC, tenant isolation, source citation.
- Risk areas: hallucination risk, prompt-injection risk, stale-assumption risk, rubber-stamping risk.

### 7. Warning Design

**Purpose.** This section specifies how `warning design` must work inside `/15_ui_ux_spec.md` so that the blueprint is implementation-grade rather than merely conceptual.

**Required behavior.**
- Define the owner for warning design and record that owner in the project decision log.
- Describe the exact inputs required for warning design, including units, currency, timestamp, source, and confidence where relevant.
- Describe the exact outputs produced by warning design, including human-readable text and machine-readable fields when applicable.
- State all assumptions used by warning design; assumptions must be configurable rather than hard-coded unless they are pure system constants.
- Identify where warning design touches interns, employees, contractors, AI systems, hybrid workflows, deferral, or the do-not-perform option.
- Specify which parts of warning design are deterministic calculations and which parts may be AI-assisted summaries or estimates.
- Ensure warning design never uses protected characteristics, inferred protected traits, or irrelevant personal information.
- Attach human-review requirements to warning design whenever a recommendation could affect a real person, budget, staffing plan, or external output.
- Require audit logging for material changes, especially assumption edits, recommendation generation, review decisions, overrides, report exports, and outcome records.
- Expose uncertainty for warning design: confidence, low/base/high estimates, stale data warnings, and sensitivity drivers must be visible when material.
- Provide failure behavior for missing information: defer pending more information, lower confidence, block unsafe options, or escalate to the correct reviewer.
- Make sure warning design connects back to expected total cost, expected net value, ROI, risk-adjusted score, and break-even logic when economics are involved.

**Implementation details.**
- Create a typed object or documented artifact for warning design; do not leave it as informal notes.
- Add validation rules so warning design rejects impossible percentages, negative hours, missing units, stale assumptions, and unapproved strategic offsets.
- If warning design uses retrieved context, require document-level permissions, citations, stale-source detection, and conflict-resolution behavior.
- If warning design uses an LLM, require a versioned prompt, schema validation, repair behavior, confidence score, and Critic/Verifier review for recommendation-critical output.
- If warning design affects costs, separate cash costs from strategic offsets such as learning value and talent-pipeline value.
- If warning design affects deadlines, model probability of missing the deadline and business cost of delay instead of using vague urgency labels.
- If warning design affects quality, model expected quality, error probability, review burden, rework cost, and late-detection probability.
- If warning design affects AI use, model API usage, tool calls, orchestration, setup, retrieval, evaluation, maintenance, monitoring, privacy, and security risk.
- If warning design affects interns, model wage, burden, onboarding, training, supervision, ramp-up, rework, equipment, licenses, mentor time, and learning value.
- If warning design affects contractors, model procurement, onboarding, vendor management, security review, IP risk, availability risk, and contract rate.
- If warning design affects employees, model fully loaded hourly cost, context switching, opportunity cost, domain knowledge advantage, speed, and quality.
- Provide examples for warning design using placeholder values clearly marked as configurable assumptions.

**Validation and review checklist.**
- Can a reviewer reconstruct how warning design influenced the recommendation?
- Are all assumptions for warning design visible and editable by authorized users?
- Is there a hard block if warning design introduces protected-characteristic data or automated hiring behavior?
- Does warning design generate an audit event when changed or used in a recommendation?
- Does warning design have a fallback state when required data is missing?
- Does warning design include sensitivity analysis when it materially changes the ranking?
- Does warning design preserve the separation between task economics and individual hiring decisions?
- Does warning design make uncertainty obvious rather than burying it in a footnote?

**Relevant system elements.**
- Options touched: AI-only, Intern-only, Employee-only, Contractor-only; Hybrid intern + AI, Hybrid employee + AI, Hybrid contractor + AI, Do not perform task, Defer pending more information.
- Core controls: human review, audit logging, assumption versioning, schema validation, math verification, RBAC, tenant isolation, source citation.
- Risk areas: prompt-injection risk, stale-assumption risk, rubber-stamping risk, supervision-underestimate risk.

### 8. Empty States

**Purpose.** This section specifies how `empty states` must work inside `/15_ui_ux_spec.md` so that the blueprint is implementation-grade rather than merely conceptual.

**Required behavior.**
- Define the owner for empty states and record that owner in the project decision log.
- Describe the exact inputs required for empty states, including units, currency, timestamp, source, and confidence where relevant.
- Describe the exact outputs produced by empty states, including human-readable text and machine-readable fields when applicable.
- State all assumptions used by empty states; assumptions must be configurable rather than hard-coded unless they are pure system constants.
- Identify where empty states touches interns, employees, contractors, AI systems, hybrid workflows, deferral, or the do-not-perform option.
- Specify which parts of empty states are deterministic calculations and which parts may be AI-assisted summaries or estimates.
- Ensure empty states never uses protected characteristics, inferred protected traits, or irrelevant personal information.
- Attach human-review requirements to empty states whenever a recommendation could affect a real person, budget, staffing plan, or external output.
- Require audit logging for material changes, especially assumption edits, recommendation generation, review decisions, overrides, report exports, and outcome records.
- Expose uncertainty for empty states: confidence, low/base/high estimates, stale data warnings, and sensitivity drivers must be visible when material.
- Provide failure behavior for missing information: defer pending more information, lower confidence, block unsafe options, or escalate to the correct reviewer.
- Make sure empty states connects back to expected total cost, expected net value, ROI, risk-adjusted score, and break-even logic when economics are involved.

**Implementation details.**
- Create a typed object or documented artifact for empty states; do not leave it as informal notes.
- Add validation rules so empty states rejects impossible percentages, negative hours, missing units, stale assumptions, and unapproved strategic offsets.
- If empty states uses retrieved context, require document-level permissions, citations, stale-source detection, and conflict-resolution behavior.
- If empty states uses an LLM, require a versioned prompt, schema validation, repair behavior, confidence score, and Critic/Verifier review for recommendation-critical output.
- If empty states affects costs, separate cash costs from strategic offsets such as learning value and talent-pipeline value.
- If empty states affects deadlines, model probability of missing the deadline and business cost of delay instead of using vague urgency labels.
- If empty states affects quality, model expected quality, error probability, review burden, rework cost, and late-detection probability.
- If empty states affects AI use, model API usage, tool calls, orchestration, setup, retrieval, evaluation, maintenance, monitoring, privacy, and security risk.
- If empty states affects interns, model wage, burden, onboarding, training, supervision, ramp-up, rework, equipment, licenses, mentor time, and learning value.
- If empty states affects contractors, model procurement, onboarding, vendor management, security review, IP risk, availability risk, and contract rate.
- If empty states affects employees, model fully loaded hourly cost, context switching, opportunity cost, domain knowledge advantage, speed, and quality.
- Provide examples for empty states using placeholder values clearly marked as configurable assumptions.

**Validation and review checklist.**
- Can a reviewer reconstruct how empty states influenced the recommendation?
- Are all assumptions for empty states visible and editable by authorized users?
- Is there a hard block if empty states introduces protected-characteristic data or automated hiring behavior?
- Does empty states generate an audit event when changed or used in a recommendation?
- Does empty states have a fallback state when required data is missing?
- Does empty states include sensitivity analysis when it materially changes the ranking?
- Does empty states preserve the separation between task economics and individual hiring decisions?
- Does empty states make uncertainty obvious rather than burying it in a footnote?

**Relevant system elements.**
- Options touched: AI-only, Intern-only, Employee-only, Contractor-only; Hybrid intern + AI, Hybrid employee + AI, Hybrid contractor + AI, Do not perform task, Defer pending more information.
- Core controls: human review, audit logging, assumption versioning, schema validation, math verification, RBAC, tenant isolation, source citation.
- Risk areas: stale-assumption risk, rubber-stamping risk, supervision-underestimate risk, AI-review-underestimate risk.

### 9. Error States

**Purpose.** This section specifies how `error states` must work inside `/15_ui_ux_spec.md` so that the blueprint is implementation-grade rather than merely conceptual.

**Required behavior.**
- Define the owner for error states and record that owner in the project decision log.
- Describe the exact inputs required for error states, including units, currency, timestamp, source, and confidence where relevant.
- Describe the exact outputs produced by error states, including human-readable text and machine-readable fields when applicable.
- State all assumptions used by error states; assumptions must be configurable rather than hard-coded unless they are pure system constants.
- Identify where error states touches interns, employees, contractors, AI systems, hybrid workflows, deferral, or the do-not-perform option.
- Specify which parts of error states are deterministic calculations and which parts may be AI-assisted summaries or estimates.
- Ensure error states never uses protected characteristics, inferred protected traits, or irrelevant personal information.
- Attach human-review requirements to error states whenever a recommendation could affect a real person, budget, staffing plan, or external output.
- Require audit logging for material changes, especially assumption edits, recommendation generation, review decisions, overrides, report exports, and outcome records.
- Expose uncertainty for error states: confidence, low/base/high estimates, stale data warnings, and sensitivity drivers must be visible when material.
- Provide failure behavior for missing information: defer pending more information, lower confidence, block unsafe options, or escalate to the correct reviewer.
- Make sure error states connects back to expected total cost, expected net value, ROI, risk-adjusted score, and break-even logic when economics are involved.

**Implementation details.**
- Create a typed object or documented artifact for error states; do not leave it as informal notes.
- Add validation rules so error states rejects impossible percentages, negative hours, missing units, stale assumptions, and unapproved strategic offsets.
- If error states uses retrieved context, require document-level permissions, citations, stale-source detection, and conflict-resolution behavior.
- If error states uses an LLM, require a versioned prompt, schema validation, repair behavior, confidence score, and Critic/Verifier review for recommendation-critical output.
- If error states affects costs, separate cash costs from strategic offsets such as learning value and talent-pipeline value.
- If error states affects deadlines, model probability of missing the deadline and business cost of delay instead of using vague urgency labels.
- If error states affects quality, model expected quality, error probability, review burden, rework cost, and late-detection probability.
- If error states affects AI use, model API usage, tool calls, orchestration, setup, retrieval, evaluation, maintenance, monitoring, privacy, and security risk.
- If error states affects interns, model wage, burden, onboarding, training, supervision, ramp-up, rework, equipment, licenses, mentor time, and learning value.
- If error states affects contractors, model procurement, onboarding, vendor management, security review, IP risk, availability risk, and contract rate.
- If error states affects employees, model fully loaded hourly cost, context switching, opportunity cost, domain knowledge advantage, speed, and quality.
- Provide examples for error states using placeholder values clearly marked as configurable assumptions.

**Validation and review checklist.**
- Can a reviewer reconstruct how error states influenced the recommendation?
- Are all assumptions for error states visible and editable by authorized users?
- Is there a hard block if error states introduces protected-characteristic data or automated hiring behavior?
- Does error states generate an audit event when changed or used in a recommendation?
- Does error states have a fallback state when required data is missing?
- Does error states include sensitivity analysis when it materially changes the ranking?
- Does error states preserve the separation between task economics and individual hiring decisions?
- Does error states make uncertainty obvious rather than burying it in a footnote?

**Relevant system elements.**
- Options touched: AI-only, Intern-only, Employee-only, Contractor-only; Hybrid intern + AI, Hybrid employee + AI, Hybrid contractor + AI, Do not perform task, Defer pending more information.
- Core controls: human review, audit logging, assumption versioning, schema validation, math verification, RBAC, tenant isolation, source citation.
- Risk areas: rubber-stamping risk, supervision-underestimate risk, AI-review-underestimate risk, deadline-manipulation risk.

### 10. Review Screens

**Purpose.** This section specifies how `review screens` must work inside `/15_ui_ux_spec.md` so that the blueprint is implementation-grade rather than merely conceptual.

**Required behavior.**
- Define the owner for review screens and record that owner in the project decision log.
- Describe the exact inputs required for review screens, including units, currency, timestamp, source, and confidence where relevant.
- Describe the exact outputs produced by review screens, including human-readable text and machine-readable fields when applicable.
- State all assumptions used by review screens; assumptions must be configurable rather than hard-coded unless they are pure system constants.
- Identify where review screens touches interns, employees, contractors, AI systems, hybrid workflows, deferral, or the do-not-perform option.
- Specify which parts of review screens are deterministic calculations and which parts may be AI-assisted summaries or estimates.
- Ensure review screens never uses protected characteristics, inferred protected traits, or irrelevant personal information.
- Attach human-review requirements to review screens whenever a recommendation could affect a real person, budget, staffing plan, or external output.
- Require audit logging for material changes, especially assumption edits, recommendation generation, review decisions, overrides, report exports, and outcome records.
- Expose uncertainty for review screens: confidence, low/base/high estimates, stale data warnings, and sensitivity drivers must be visible when material.
- Provide failure behavior for missing information: defer pending more information, lower confidence, block unsafe options, or escalate to the correct reviewer.
- Make sure review screens connects back to expected total cost, expected net value, ROI, risk-adjusted score, and break-even logic when economics are involved.

**Implementation details.**
- Create a typed object or documented artifact for review screens; do not leave it as informal notes.
- Add validation rules so review screens rejects impossible percentages, negative hours, missing units, stale assumptions, and unapproved strategic offsets.
- If review screens uses retrieved context, require document-level permissions, citations, stale-source detection, and conflict-resolution behavior.
- If review screens uses an LLM, require a versioned prompt, schema validation, repair behavior, confidence score, and Critic/Verifier review for recommendation-critical output.
- If review screens affects costs, separate cash costs from strategic offsets such as learning value and talent-pipeline value.
- If review screens affects deadlines, model probability of missing the deadline and business cost of delay instead of using vague urgency labels.
- If review screens affects quality, model expected quality, error probability, review burden, rework cost, and late-detection probability.
- If review screens affects AI use, model API usage, tool calls, orchestration, setup, retrieval, evaluation, maintenance, monitoring, privacy, and security risk.
- If review screens affects interns, model wage, burden, onboarding, training, supervision, ramp-up, rework, equipment, licenses, mentor time, and learning value.
- If review screens affects contractors, model procurement, onboarding, vendor management, security review, IP risk, availability risk, and contract rate.
- If review screens affects employees, model fully loaded hourly cost, context switching, opportunity cost, domain knowledge advantage, speed, and quality.
- Provide examples for review screens using placeholder values clearly marked as configurable assumptions.

**Validation and review checklist.**
- Can a reviewer reconstruct how review screens influenced the recommendation?
- Are all assumptions for review screens visible and editable by authorized users?
- Is there a hard block if review screens introduces protected-characteristic data or automated hiring behavior?
- Does review screens generate an audit event when changed or used in a recommendation?
- Does review screens have a fallback state when required data is missing?
- Does review screens include sensitivity analysis when it materially changes the ranking?
- Does review screens preserve the separation between task economics and individual hiring decisions?
- Does review screens make uncertainty obvious rather than burying it in a footnote?

**Relevant system elements.**
- Options touched: AI-only, Intern-only, Employee-only, Contractor-only; Hybrid intern + AI, Hybrid employee + AI, Hybrid contractor + AI, Do not perform task, Defer pending more information.
- Core controls: human review, audit logging, assumption versioning, schema validation, math verification, RBAC, tenant isolation, source citation.
- Risk areas: supervision-underestimate risk, AI-review-underestimate risk, deadline-manipulation risk, strategic-value-inflation risk.

### 11. Accessibility

**Purpose.** This section specifies how `accessibility` must work inside `/15_ui_ux_spec.md` so that the blueprint is implementation-grade rather than merely conceptual.

**Required behavior.**
- Define the owner for accessibility and record that owner in the project decision log.
- Describe the exact inputs required for accessibility, including units, currency, timestamp, source, and confidence where relevant.
- Describe the exact outputs produced by accessibility, including human-readable text and machine-readable fields when applicable.
- State all assumptions used by accessibility; assumptions must be configurable rather than hard-coded unless they are pure system constants.
- Identify where accessibility touches interns, employees, contractors, AI systems, hybrid workflows, deferral, or the do-not-perform option.
- Specify which parts of accessibility are deterministic calculations and which parts may be AI-assisted summaries or estimates.
- Ensure accessibility never uses protected characteristics, inferred protected traits, or irrelevant personal information.
- Attach human-review requirements to accessibility whenever a recommendation could affect a real person, budget, staffing plan, or external output.
- Require audit logging for material changes, especially assumption edits, recommendation generation, review decisions, overrides, report exports, and outcome records.
- Expose uncertainty for accessibility: confidence, low/base/high estimates, stale data warnings, and sensitivity drivers must be visible when material.
- Provide failure behavior for missing information: defer pending more information, lower confidence, block unsafe options, or escalate to the correct reviewer.
- Make sure accessibility connects back to expected total cost, expected net value, ROI, risk-adjusted score, and break-even logic when economics are involved.

**Implementation details.**
- Create a typed object or documented artifact for accessibility; do not leave it as informal notes.
- Add validation rules so accessibility rejects impossible percentages, negative hours, missing units, stale assumptions, and unapproved strategic offsets.
- If accessibility uses retrieved context, require document-level permissions, citations, stale-source detection, and conflict-resolution behavior.
- If accessibility uses an LLM, require a versioned prompt, schema validation, repair behavior, confidence score, and Critic/Verifier review for recommendation-critical output.
- If accessibility affects costs, separate cash costs from strategic offsets such as learning value and talent-pipeline value.
- If accessibility affects deadlines, model probability of missing the deadline and business cost of delay instead of using vague urgency labels.
- If accessibility affects quality, model expected quality, error probability, review burden, rework cost, and late-detection probability.
- If accessibility affects AI use, model API usage, tool calls, orchestration, setup, retrieval, evaluation, maintenance, monitoring, privacy, and security risk.
- If accessibility affects interns, model wage, burden, onboarding, training, supervision, ramp-up, rework, equipment, licenses, mentor time, and learning value.
- If accessibility affects contractors, model procurement, onboarding, vendor management, security review, IP risk, availability risk, and contract rate.
- If accessibility affects employees, model fully loaded hourly cost, context switching, opportunity cost, domain knowledge advantage, speed, and quality.
- Provide examples for accessibility using placeholder values clearly marked as configurable assumptions.

**Validation and review checklist.**
- Can a reviewer reconstruct how accessibility influenced the recommendation?
- Are all assumptions for accessibility visible and editable by authorized users?
- Is there a hard block if accessibility introduces protected-characteristic data or automated hiring behavior?
- Does accessibility generate an audit event when changed or used in a recommendation?
- Does accessibility have a fallback state when required data is missing?
- Does accessibility include sensitivity analysis when it materially changes the ranking?
- Does accessibility preserve the separation between task economics and individual hiring decisions?
- Does accessibility make uncertainty obvious rather than burying it in a footnote?

**Relevant system elements.**
- Options touched: AI-only, Intern-only, Employee-only, Contractor-only; Hybrid intern + AI, Hybrid employee + AI, Hybrid contractor + AI, Do not perform task, Defer pending more information.
- Core controls: human review, audit logging, assumption versioning, schema validation, math verification, RBAC, tenant isolation, source citation.
- Risk areas: AI-review-underestimate risk, deadline-manipulation risk, strategic-value-inflation risk.

### 12. Export Flow

**Purpose.** This section specifies how `export flow` must work inside `/15_ui_ux_spec.md` so that the blueprint is implementation-grade rather than merely conceptual.

**Required behavior.**
- Define the owner for export flow and record that owner in the project decision log.
- Describe the exact inputs required for export flow, including units, currency, timestamp, source, and confidence where relevant.
- Describe the exact outputs produced by export flow, including human-readable text and machine-readable fields when applicable.
- State all assumptions used by export flow; assumptions must be configurable rather than hard-coded unless they are pure system constants.
- Identify where export flow touches interns, employees, contractors, AI systems, hybrid workflows, deferral, or the do-not-perform option.
- Specify which parts of export flow are deterministic calculations and which parts may be AI-assisted summaries or estimates.
- Ensure export flow never uses protected characteristics, inferred protected traits, or irrelevant personal information.
- Attach human-review requirements to export flow whenever a recommendation could affect a real person, budget, staffing plan, or external output.
- Require audit logging for material changes, especially assumption edits, recommendation generation, review decisions, overrides, report exports, and outcome records.
- Expose uncertainty for export flow: confidence, low/base/high estimates, stale data warnings, and sensitivity drivers must be visible when material.
- Provide failure behavior for missing information: defer pending more information, lower confidence, block unsafe options, or escalate to the correct reviewer.
- Make sure export flow connects back to expected total cost, expected net value, ROI, risk-adjusted score, and break-even logic when economics are involved.

**Implementation details.**
- Create a typed object or documented artifact for export flow; do not leave it as informal notes.
- Add validation rules so export flow rejects impossible percentages, negative hours, missing units, stale assumptions, and unapproved strategic offsets.
- If export flow uses retrieved context, require document-level permissions, citations, stale-source detection, and conflict-resolution behavior.
- If export flow uses an LLM, require a versioned prompt, schema validation, repair behavior, confidence score, and Critic/Verifier review for recommendation-critical output.
- If export flow affects costs, separate cash costs from strategic offsets such as learning value and talent-pipeline value.
- If export flow affects deadlines, model probability of missing the deadline and business cost of delay instead of using vague urgency labels.
- If export flow affects quality, model expected quality, error probability, review burden, rework cost, and late-detection probability.
- If export flow affects AI use, model API usage, tool calls, orchestration, setup, retrieval, evaluation, maintenance, monitoring, privacy, and security risk.
- If export flow affects interns, model wage, burden, onboarding, training, supervision, ramp-up, rework, equipment, licenses, mentor time, and learning value.
- If export flow affects contractors, model procurement, onboarding, vendor management, security review, IP risk, availability risk, and contract rate.
- If export flow affects employees, model fully loaded hourly cost, context switching, opportunity cost, domain knowledge advantage, speed, and quality.
- Provide examples for export flow using placeholder values clearly marked as configurable assumptions.

**Validation and review checklist.**
- Can a reviewer reconstruct how export flow influenced the recommendation?
- Are all assumptions for export flow visible and editable by authorized users?
- Is there a hard block if export flow introduces protected-characteristic data or automated hiring behavior?
- Does export flow generate an audit event when changed or used in a recommendation?
- Does export flow have a fallback state when required data is missing?
- Does export flow include sensitivity analysis when it materially changes the ranking?
- Does export flow preserve the separation between task economics and individual hiring decisions?
- Does export flow make uncertainty obvious rather than burying it in a footnote?

**Relevant system elements.**
- Options touched: AI-only, Intern-only, Employee-only, Contractor-only; Hybrid intern + AI, Hybrid employee + AI, Hybrid contractor + AI, Do not perform task, Defer pending more information.
- Core controls: human review, audit logging, assumption versioning, schema validation, math verification, RBAC, tenant isolation, source citation.
- Risk areas: deadline-manipulation risk, strategic-value-inflation risk.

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

- `/15_ui_ux_spec.md` identifies owners and reviewers for every material decision.
- `/15_ui_ux_spec.md` makes human-review gates impossible to miss.
- `/15_ui_ux_spec.md` separates deterministic calculation from AI-generated explanation.
- `/15_ui_ux_spec.md` includes enough detail to create implementation tickets.
- `/15_ui_ux_spec.md` includes enough detail to create tests and acceptance criteria.
- `/15_ui_ux_spec.md` includes enough detail for legal, finance, security, and AI reviewers to inspect the design.
- `/15_ui_ux_spec.md` preserves the non-negotiable rule that the system is decision support, not automated hiring.

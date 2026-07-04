# /12_example_walkthroughs.md

## Shared Placeholder Assumptions
These are configurable placeholders, not market or legal facts.

| Variable | Value |
|---|---:|
| Intern wage | $25/hour |
| Payroll burden | 12% |
| Supervisor cost | $90/hour |
| Employee cost | $110/hour |
| Contractor rate | $125/hour |
| AI blended usage cost | variable |
| Reviewer cost | $90/hour |

## Scenario 1: Internal Software Dashboard
### Input
Build an internal KPI dashboard with SQL backend and simple charts. Business value: $12,000. Deadline: 4 weeks.

### Assumptions
| Option | Hours | Extra Costs | Quality | Deadline Miss |
|---|---:|---:|---:|---:|
| Intern | 80 intern + 12 supervision + 10 training | $300 software | 0.78 | 0.25 |
| Employee | 35 employee | $0 | 0.90 | 0.08 |
| Contractor | 32 contractor + $500 procurement | $500 | 0.88 | 0.12 |
| AI-only | $600 usage + 8 review + 6 setup | $0 | 0.72 | 0.20 |
| Hybrid intern+AI | 45 intern + 8 supervision + 5 training + $300 AI + 4 review | $300 software | 0.84 | 0.12 |

### Calculations
Intern cost = `25*80 + 0.12*(25*80) + 90*12 + 90*10 + 300 = $4,520`, before rework/delay.
Hybrid cost = `25*45 + 0.12*(25*45) + 90*8 + 90*5 + 300 + 90*4 + 300 = $3,390`, before rework/delay.
Employee cost = `110*35 = $3,850`.
Contractor cost = `125*32 + 500 = $4,500`.
AI-only cost = `600 + 90*8 + 90*6 = $1,860`, but quality is below threshold.

### Ranked Options
1. Hybrid intern + AI: best balance of cost, learning, and quality.
2. Employee-only: strong quality and deadline reliability.
3. Contractor-only: viable but more expensive.
4. Intern-only: learning value but supervision and delay risk are high.
5. AI-only: low cost but quality below threshold and review risk.

### Human Review Flags
- Employment-affecting task allocation.
- AI-generated code requires security/code review.

### JSON Output
```json
{"recommended_option":"hybrid_intern_ai","expected_cost":3390,"expected_roi":2.54,"confidence":0.72,"requires_human_review":true}
```

## Scenario 2: Social Media Content
Business value: $4,000. Deadline: 2 weeks.

| Option | Base Cost | Quality | Risk |
|---|---:|---:|---:|
| Intern | $1,450 | 0.80 | brand review needed |
| AI-only | $350 | 0.65 | generic/hallucination risk |
| Hybrid intern+AI | $950 | 0.84 | review needed |
| Employee | $1,800 | 0.88 | lower risk |

Recommendation: hybrid intern + AI, because AI accelerates drafts while intern and reviewer preserve brand judgment. Sensitivity flips to employee-only if brand-risk cost exceeds $1,200 or deadline becomes same-day.

## Scenario 3: Messy Survey Data
Business value: $9,000. Data is moderately sensitive.

| Option | Cost | Quality | Notes |
|---|---:|---:|---|
| Intern | $3,800 | 0.76 | training/rework risk |
| AI data agent | $2,100 | 0.70 | privacy and validation risk |
| Contractor | $5,200 | 0.90 | strong reliability |
| Hybrid intern+AI | $3,200 | 0.84 | requires validation |

Recommendation: hybrid intern + AI if data can be de-identified and reviewed; otherwise contractor. Human review is mandatory.

## Scenario 4: Competitor Filings Research
Business value: $6,000.

| Option | Cost | Quality | Notes |
|---|---:|---:|---|
| Research intern | $2,200 | 0.78 | good learning value |
| AI retrieval system | $1,100 | 0.75 | citation risk |
| Employee | $2,750 | 0.90 | strongest judgment |
| Hybrid intern+AI | $1,850 | 0.86 | citations and review |

Recommendation: hybrid intern + AI. Sensitivity driver: hallucination/citation error cost.

## Scenario 5: 24-Hour Production Bug Fix
Business value: $50,000 avoided loss. Deadline cost: $10,000/day.

| Option | Cost | Quality | Deadline Miss |
|---|---:|---:|---:|
| Intern | $1,500 | 0.55 | 0.70 |
| Employee | $2,200 | 0.92 | 0.10 |
| AI-only | $900 | 0.60 | 0.40 |
| Hybrid employee+AI | $2,000 | 0.90 | 0.08 |

Recommendation: hybrid employee + AI or employee-only. Intern-only and AI-only fail deadline/quality gates. Human review/code review required.

## Scenario 6: 10-Week Internship Program
Department considers 4 interns, 20 hours/week, 10 weeks.

### Costs
Intern wages = `4*20*10*25 = $20,000`.
Payroll burden = `$2,400`.
Training = `30 hours * $90 = $2,700`.
Supervision = `8 hours/week * 10 * $90 = $7,200`.
Equipment/software = `$4,000`.
Recruiting/interview allocation = `$6,000`.
Total before value offsets = `$42,300`.

### Benefits
Completed task value: $55,000 base.
Talent pipeline value: $8,000 placeholder.
Learning/brand value: $5,000 placeholder.
Expected net value = `55,000 + 8,000 + 5,000 - 42,300 = $25,700`.
ROI = `25,700 / 42,300 = 0.61`.

Recommendation: run the program if supervisors have capacity and tasks are pre-scoped. Sensitivity flips negative if completed task value falls below $29,300 after strategic offsets or if supervision doubles.

<!-- HYPER_EXPANDED_ADDENDUM_V2 -->

## Hyper-Expanded Implementation Addendum

This addendum deepens `/12_example_walkthroughs.md` with operational, engineering, compliance, economic, and evaluation detail. It is intentionally explicit so another AI system or implementation team can convert the blueprint into tasks, schemas, prompts, APIs, tests, and review procedures without guessing.

### 1. Scenario 1 Dashboard

**Purpose.** This section specifies how `scenario 1 dashboard` must work inside `/12_example_walkthroughs.md` so that the blueprint is implementation-grade rather than merely conceptual.

**Required behavior.**
- Define the owner for scenario 1 dashboard and record that owner in the project decision log.
- Describe the exact inputs required for scenario 1 dashboard, including units, currency, timestamp, source, and confidence where relevant.
- Describe the exact outputs produced by scenario 1 dashboard, including human-readable text and machine-readable fields when applicable.
- State all assumptions used by scenario 1 dashboard; assumptions must be configurable rather than hard-coded unless they are pure system constants.
- Identify where scenario 1 dashboard touches interns, employees, contractors, AI systems, hybrid workflows, deferral, or the do-not-perform option.
- Specify which parts of scenario 1 dashboard are deterministic calculations and which parts may be AI-assisted summaries or estimates.
- Ensure scenario 1 dashboard never uses protected characteristics, inferred protected traits, or irrelevant personal information.
- Attach human-review requirements to scenario 1 dashboard whenever a recommendation could affect a real person, budget, staffing plan, or external output.
- Require audit logging for material changes, especially assumption edits, recommendation generation, review decisions, overrides, report exports, and outcome records.
- Expose uncertainty for scenario 1 dashboard: confidence, low/base/high estimates, stale data warnings, and sensitivity drivers must be visible when material.
- Provide failure behavior for missing information: defer pending more information, lower confidence, block unsafe options, or escalate to the correct reviewer.
- Make sure scenario 1 dashboard connects back to expected total cost, expected net value, ROI, risk-adjusted score, and break-even logic when economics are involved.

**Implementation details.**
- Create a typed object or documented artifact for scenario 1 dashboard; do not leave it as informal notes.
- Add validation rules so scenario 1 dashboard rejects impossible percentages, negative hours, missing units, stale assumptions, and unapproved strategic offsets.
- If scenario 1 dashboard uses retrieved context, require document-level permissions, citations, stale-source detection, and conflict-resolution behavior.
- If scenario 1 dashboard uses an LLM, require a versioned prompt, schema validation, repair behavior, confidence score, and Critic/Verifier review for recommendation-critical output.
- If scenario 1 dashboard affects costs, separate cash costs from strategic offsets such as learning value and talent-pipeline value.
- If scenario 1 dashboard affects deadlines, model probability of missing the deadline and business cost of delay instead of using vague urgency labels.
- If scenario 1 dashboard affects quality, model expected quality, error probability, review burden, rework cost, and late-detection probability.
- If scenario 1 dashboard affects AI use, model API usage, tool calls, orchestration, setup, retrieval, evaluation, maintenance, monitoring, privacy, and security risk.
- If scenario 1 dashboard affects interns, model wage, burden, onboarding, training, supervision, ramp-up, rework, equipment, licenses, mentor time, and learning value.
- If scenario 1 dashboard affects contractors, model procurement, onboarding, vendor management, security review, IP risk, availability risk, and contract rate.
- If scenario 1 dashboard affects employees, model fully loaded hourly cost, context switching, opportunity cost, domain knowledge advantage, speed, and quality.
- Provide examples for scenario 1 dashboard using placeholder values clearly marked as configurable assumptions.

**Validation and review checklist.**
- Can a reviewer reconstruct how scenario 1 dashboard influenced the recommendation?
- Are all assumptions for scenario 1 dashboard visible and editable by authorized users?
- Is there a hard block if scenario 1 dashboard introduces protected-characteristic data or automated hiring behavior?
- Does scenario 1 dashboard generate an audit event when changed or used in a recommendation?
- Does scenario 1 dashboard have a fallback state when required data is missing?
- Does scenario 1 dashboard include sensitivity analysis when it materially changes the ranking?
- Does scenario 1 dashboard preserve the separation between task economics and individual hiring decisions?
- Does scenario 1 dashboard make uncertainty obvious rather than burying it in a footnote?

**Relevant system elements.**
- Options touched: AI-only, Intern-only, Employee-only, Contractor-only; Hybrid intern + AI, Hybrid employee + AI, Hybrid contractor + AI, Do not perform task, Defer pending more information.
- Core controls: human review, audit logging, assumption versioning, schema validation, math verification, RBAC, tenant isolation, source citation.
- Risk areas: disparate-impact risk, proxy-discrimination risk, privacy risk, security risk.

### 2. Scenario 2 Marketing

**Purpose.** This section specifies how `scenario 2 marketing` must work inside `/12_example_walkthroughs.md` so that the blueprint is implementation-grade rather than merely conceptual.

**Required behavior.**
- Define the owner for scenario 2 marketing and record that owner in the project decision log.
- Describe the exact inputs required for scenario 2 marketing, including units, currency, timestamp, source, and confidence where relevant.
- Describe the exact outputs produced by scenario 2 marketing, including human-readable text and machine-readable fields when applicable.
- State all assumptions used by scenario 2 marketing; assumptions must be configurable rather than hard-coded unless they are pure system constants.
- Identify where scenario 2 marketing touches interns, employees, contractors, AI systems, hybrid workflows, deferral, or the do-not-perform option.
- Specify which parts of scenario 2 marketing are deterministic calculations and which parts may be AI-assisted summaries or estimates.
- Ensure scenario 2 marketing never uses protected characteristics, inferred protected traits, or irrelevant personal information.
- Attach human-review requirements to scenario 2 marketing whenever a recommendation could affect a real person, budget, staffing plan, or external output.
- Require audit logging for material changes, especially assumption edits, recommendation generation, review decisions, overrides, report exports, and outcome records.
- Expose uncertainty for scenario 2 marketing: confidence, low/base/high estimates, stale data warnings, and sensitivity drivers must be visible when material.
- Provide failure behavior for missing information: defer pending more information, lower confidence, block unsafe options, or escalate to the correct reviewer.
- Make sure scenario 2 marketing connects back to expected total cost, expected net value, ROI, risk-adjusted score, and break-even logic when economics are involved.

**Implementation details.**
- Create a typed object or documented artifact for scenario 2 marketing; do not leave it as informal notes.
- Add validation rules so scenario 2 marketing rejects impossible percentages, negative hours, missing units, stale assumptions, and unapproved strategic offsets.
- If scenario 2 marketing uses retrieved context, require document-level permissions, citations, stale-source detection, and conflict-resolution behavior.
- If scenario 2 marketing uses an LLM, require a versioned prompt, schema validation, repair behavior, confidence score, and Critic/Verifier review for recommendation-critical output.
- If scenario 2 marketing affects costs, separate cash costs from strategic offsets such as learning value and talent-pipeline value.
- If scenario 2 marketing affects deadlines, model probability of missing the deadline and business cost of delay instead of using vague urgency labels.
- If scenario 2 marketing affects quality, model expected quality, error probability, review burden, rework cost, and late-detection probability.
- If scenario 2 marketing affects AI use, model API usage, tool calls, orchestration, setup, retrieval, evaluation, maintenance, monitoring, privacy, and security risk.
- If scenario 2 marketing affects interns, model wage, burden, onboarding, training, supervision, ramp-up, rework, equipment, licenses, mentor time, and learning value.
- If scenario 2 marketing affects contractors, model procurement, onboarding, vendor management, security review, IP risk, availability risk, and contract rate.
- If scenario 2 marketing affects employees, model fully loaded hourly cost, context switching, opportunity cost, domain knowledge advantage, speed, and quality.
- Provide examples for scenario 2 marketing using placeholder values clearly marked as configurable assumptions.

**Validation and review checklist.**
- Can a reviewer reconstruct how scenario 2 marketing influenced the recommendation?
- Are all assumptions for scenario 2 marketing visible and editable by authorized users?
- Is there a hard block if scenario 2 marketing introduces protected-characteristic data or automated hiring behavior?
- Does scenario 2 marketing generate an audit event when changed or used in a recommendation?
- Does scenario 2 marketing have a fallback state when required data is missing?
- Does scenario 2 marketing include sensitivity analysis when it materially changes the ranking?
- Does scenario 2 marketing preserve the separation between task economics and individual hiring decisions?
- Does scenario 2 marketing make uncertainty obvious rather than burying it in a footnote?

**Relevant system elements.**
- Options touched: AI-only, Intern-only, Employee-only, Contractor-only; Hybrid intern + AI, Hybrid employee + AI, Hybrid contractor + AI, Do not perform task, Defer pending more information.
- Core controls: human review, audit logging, assumption versioning, schema validation, math verification, RBAC, tenant isolation, source citation.
- Risk areas: proxy-discrimination risk, privacy risk, security risk, vendor risk.

### 3. Scenario 3 Survey Data

**Purpose.** This section specifies how `scenario 3 survey data` must work inside `/12_example_walkthroughs.md` so that the blueprint is implementation-grade rather than merely conceptual.

**Required behavior.**
- Define the owner for scenario 3 survey data and record that owner in the project decision log.
- Describe the exact inputs required for scenario 3 survey data, including units, currency, timestamp, source, and confidence where relevant.
- Describe the exact outputs produced by scenario 3 survey data, including human-readable text and machine-readable fields when applicable.
- State all assumptions used by scenario 3 survey data; assumptions must be configurable rather than hard-coded unless they are pure system constants.
- Identify where scenario 3 survey data touches interns, employees, contractors, AI systems, hybrid workflows, deferral, or the do-not-perform option.
- Specify which parts of scenario 3 survey data are deterministic calculations and which parts may be AI-assisted summaries or estimates.
- Ensure scenario 3 survey data never uses protected characteristics, inferred protected traits, or irrelevant personal information.
- Attach human-review requirements to scenario 3 survey data whenever a recommendation could affect a real person, budget, staffing plan, or external output.
- Require audit logging for material changes, especially assumption edits, recommendation generation, review decisions, overrides, report exports, and outcome records.
- Expose uncertainty for scenario 3 survey data: confidence, low/base/high estimates, stale data warnings, and sensitivity drivers must be visible when material.
- Provide failure behavior for missing information: defer pending more information, lower confidence, block unsafe options, or escalate to the correct reviewer.
- Make sure scenario 3 survey data connects back to expected total cost, expected net value, ROI, risk-adjusted score, and break-even logic when economics are involved.

**Implementation details.**
- Create a typed object or documented artifact for scenario 3 survey data; do not leave it as informal notes.
- Add validation rules so scenario 3 survey data rejects impossible percentages, negative hours, missing units, stale assumptions, and unapproved strategic offsets.
- If scenario 3 survey data uses retrieved context, require document-level permissions, citations, stale-source detection, and conflict-resolution behavior.
- If scenario 3 survey data uses an LLM, require a versioned prompt, schema validation, repair behavior, confidence score, and Critic/Verifier review for recommendation-critical output.
- If scenario 3 survey data affects costs, separate cash costs from strategic offsets such as learning value and talent-pipeline value.
- If scenario 3 survey data affects deadlines, model probability of missing the deadline and business cost of delay instead of using vague urgency labels.
- If scenario 3 survey data affects quality, model expected quality, error probability, review burden, rework cost, and late-detection probability.
- If scenario 3 survey data affects AI use, model API usage, tool calls, orchestration, setup, retrieval, evaluation, maintenance, monitoring, privacy, and security risk.
- If scenario 3 survey data affects interns, model wage, burden, onboarding, training, supervision, ramp-up, rework, equipment, licenses, mentor time, and learning value.
- If scenario 3 survey data affects contractors, model procurement, onboarding, vendor management, security review, IP risk, availability risk, and contract rate.
- If scenario 3 survey data affects employees, model fully loaded hourly cost, context switching, opportunity cost, domain knowledge advantage, speed, and quality.
- Provide examples for scenario 3 survey data using placeholder values clearly marked as configurable assumptions.

**Validation and review checklist.**
- Can a reviewer reconstruct how scenario 3 survey data influenced the recommendation?
- Are all assumptions for scenario 3 survey data visible and editable by authorized users?
- Is there a hard block if scenario 3 survey data introduces protected-characteristic data or automated hiring behavior?
- Does scenario 3 survey data generate an audit event when changed or used in a recommendation?
- Does scenario 3 survey data have a fallback state when required data is missing?
- Does scenario 3 survey data include sensitivity analysis when it materially changes the ranking?
- Does scenario 3 survey data preserve the separation between task economics and individual hiring decisions?
- Does scenario 3 survey data make uncertainty obvious rather than burying it in a footnote?

**Relevant system elements.**
- Options touched: AI-only, Intern-only, Employee-only, Contractor-only; Hybrid intern + AI, Hybrid employee + AI, Hybrid contractor + AI, Do not perform task, Defer pending more information.
- Core controls: human review, audit logging, assumption versioning, schema validation, math verification, RBAC, tenant isolation, source citation.
- Risk areas: privacy risk, security risk, vendor risk, hallucination risk.

### 4. Scenario 4 Filings Research

**Purpose.** This section specifies how `scenario 4 filings research` must work inside `/12_example_walkthroughs.md` so that the blueprint is implementation-grade rather than merely conceptual.

**Required behavior.**
- Define the owner for scenario 4 filings research and record that owner in the project decision log.
- Describe the exact inputs required for scenario 4 filings research, including units, currency, timestamp, source, and confidence where relevant.
- Describe the exact outputs produced by scenario 4 filings research, including human-readable text and machine-readable fields when applicable.
- State all assumptions used by scenario 4 filings research; assumptions must be configurable rather than hard-coded unless they are pure system constants.
- Identify where scenario 4 filings research touches interns, employees, contractors, AI systems, hybrid workflows, deferral, or the do-not-perform option.
- Specify which parts of scenario 4 filings research are deterministic calculations and which parts may be AI-assisted summaries or estimates.
- Ensure scenario 4 filings research never uses protected characteristics, inferred protected traits, or irrelevant personal information.
- Attach human-review requirements to scenario 4 filings research whenever a recommendation could affect a real person, budget, staffing plan, or external output.
- Require audit logging for material changes, especially assumption edits, recommendation generation, review decisions, overrides, report exports, and outcome records.
- Expose uncertainty for scenario 4 filings research: confidence, low/base/high estimates, stale data warnings, and sensitivity drivers must be visible when material.
- Provide failure behavior for missing information: defer pending more information, lower confidence, block unsafe options, or escalate to the correct reviewer.
- Make sure scenario 4 filings research connects back to expected total cost, expected net value, ROI, risk-adjusted score, and break-even logic when economics are involved.

**Implementation details.**
- Create a typed object or documented artifact for scenario 4 filings research; do not leave it as informal notes.
- Add validation rules so scenario 4 filings research rejects impossible percentages, negative hours, missing units, stale assumptions, and unapproved strategic offsets.
- If scenario 4 filings research uses retrieved context, require document-level permissions, citations, stale-source detection, and conflict-resolution behavior.
- If scenario 4 filings research uses an LLM, require a versioned prompt, schema validation, repair behavior, confidence score, and Critic/Verifier review for recommendation-critical output.
- If scenario 4 filings research affects costs, separate cash costs from strategic offsets such as learning value and talent-pipeline value.
- If scenario 4 filings research affects deadlines, model probability of missing the deadline and business cost of delay instead of using vague urgency labels.
- If scenario 4 filings research affects quality, model expected quality, error probability, review burden, rework cost, and late-detection probability.
- If scenario 4 filings research affects AI use, model API usage, tool calls, orchestration, setup, retrieval, evaluation, maintenance, monitoring, privacy, and security risk.
- If scenario 4 filings research affects interns, model wage, burden, onboarding, training, supervision, ramp-up, rework, equipment, licenses, mentor time, and learning value.
- If scenario 4 filings research affects contractors, model procurement, onboarding, vendor management, security review, IP risk, availability risk, and contract rate.
- If scenario 4 filings research affects employees, model fully loaded hourly cost, context switching, opportunity cost, domain knowledge advantage, speed, and quality.
- Provide examples for scenario 4 filings research using placeholder values clearly marked as configurable assumptions.

**Validation and review checklist.**
- Can a reviewer reconstruct how scenario 4 filings research influenced the recommendation?
- Are all assumptions for scenario 4 filings research visible and editable by authorized users?
- Is there a hard block if scenario 4 filings research introduces protected-characteristic data or automated hiring behavior?
- Does scenario 4 filings research generate an audit event when changed or used in a recommendation?
- Does scenario 4 filings research have a fallback state when required data is missing?
- Does scenario 4 filings research include sensitivity analysis when it materially changes the ranking?
- Does scenario 4 filings research preserve the separation between task economics and individual hiring decisions?
- Does scenario 4 filings research make uncertainty obvious rather than burying it in a footnote?

**Relevant system elements.**
- Options touched: AI-only, Intern-only, Employee-only, Contractor-only; Hybrid intern + AI, Hybrid employee + AI, Hybrid contractor + AI, Do not perform task, Defer pending more information.
- Core controls: human review, audit logging, assumption versioning, schema validation, math verification, RBAC, tenant isolation, source citation.
- Risk areas: security risk, vendor risk, hallucination risk, prompt-injection risk.

### 5. Scenario 5 Production Bug

**Purpose.** This section specifies how `scenario 5 production bug` must work inside `/12_example_walkthroughs.md` so that the blueprint is implementation-grade rather than merely conceptual.

**Required behavior.**
- Define the owner for scenario 5 production bug and record that owner in the project decision log.
- Describe the exact inputs required for scenario 5 production bug, including units, currency, timestamp, source, and confidence where relevant.
- Describe the exact outputs produced by scenario 5 production bug, including human-readable text and machine-readable fields when applicable.
- State all assumptions used by scenario 5 production bug; assumptions must be configurable rather than hard-coded unless they are pure system constants.
- Identify where scenario 5 production bug touches interns, employees, contractors, AI systems, hybrid workflows, deferral, or the do-not-perform option.
- Specify which parts of scenario 5 production bug are deterministic calculations and which parts may be AI-assisted summaries or estimates.
- Ensure scenario 5 production bug never uses protected characteristics, inferred protected traits, or irrelevant personal information.
- Attach human-review requirements to scenario 5 production bug whenever a recommendation could affect a real person, budget, staffing plan, or external output.
- Require audit logging for material changes, especially assumption edits, recommendation generation, review decisions, overrides, report exports, and outcome records.
- Expose uncertainty for scenario 5 production bug: confidence, low/base/high estimates, stale data warnings, and sensitivity drivers must be visible when material.
- Provide failure behavior for missing information: defer pending more information, lower confidence, block unsafe options, or escalate to the correct reviewer.
- Make sure scenario 5 production bug connects back to expected total cost, expected net value, ROI, risk-adjusted score, and break-even logic when economics are involved.

**Implementation details.**
- Create a typed object or documented artifact for scenario 5 production bug; do not leave it as informal notes.
- Add validation rules so scenario 5 production bug rejects impossible percentages, negative hours, missing units, stale assumptions, and unapproved strategic offsets.
- If scenario 5 production bug uses retrieved context, require document-level permissions, citations, stale-source detection, and conflict-resolution behavior.
- If scenario 5 production bug uses an LLM, require a versioned prompt, schema validation, repair behavior, confidence score, and Critic/Verifier review for recommendation-critical output.
- If scenario 5 production bug affects costs, separate cash costs from strategic offsets such as learning value and talent-pipeline value.
- If scenario 5 production bug affects deadlines, model probability of missing the deadline and business cost of delay instead of using vague urgency labels.
- If scenario 5 production bug affects quality, model expected quality, error probability, review burden, rework cost, and late-detection probability.
- If scenario 5 production bug affects AI use, model API usage, tool calls, orchestration, setup, retrieval, evaluation, maintenance, monitoring, privacy, and security risk.
- If scenario 5 production bug affects interns, model wage, burden, onboarding, training, supervision, ramp-up, rework, equipment, licenses, mentor time, and learning value.
- If scenario 5 production bug affects contractors, model procurement, onboarding, vendor management, security review, IP risk, availability risk, and contract rate.
- If scenario 5 production bug affects employees, model fully loaded hourly cost, context switching, opportunity cost, domain knowledge advantage, speed, and quality.
- Provide examples for scenario 5 production bug using placeholder values clearly marked as configurable assumptions.

**Validation and review checklist.**
- Can a reviewer reconstruct how scenario 5 production bug influenced the recommendation?
- Are all assumptions for scenario 5 production bug visible and editable by authorized users?
- Is there a hard block if scenario 5 production bug introduces protected-characteristic data or automated hiring behavior?
- Does scenario 5 production bug generate an audit event when changed or used in a recommendation?
- Does scenario 5 production bug have a fallback state when required data is missing?
- Does scenario 5 production bug include sensitivity analysis when it materially changes the ranking?
- Does scenario 5 production bug preserve the separation between task economics and individual hiring decisions?
- Does scenario 5 production bug make uncertainty obvious rather than burying it in a footnote?

**Relevant system elements.**
- Options touched: AI-only, Intern-only, Employee-only, Contractor-only; Hybrid intern + AI, Hybrid employee + AI, Hybrid contractor + AI, Do not perform task, Defer pending more information.
- Core controls: human review, audit logging, assumption versioning, schema validation, math verification, RBAC, tenant isolation, source citation.
- Risk areas: vendor risk, hallucination risk, prompt-injection risk, stale-assumption risk.

### 6. Scenario 6 Intern Program

**Purpose.** This section specifies how `scenario 6 intern program` must work inside `/12_example_walkthroughs.md` so that the blueprint is implementation-grade rather than merely conceptual.

**Required behavior.**
- Define the owner for scenario 6 intern program and record that owner in the project decision log.
- Describe the exact inputs required for scenario 6 intern program, including units, currency, timestamp, source, and confidence where relevant.
- Describe the exact outputs produced by scenario 6 intern program, including human-readable text and machine-readable fields when applicable.
- State all assumptions used by scenario 6 intern program; assumptions must be configurable rather than hard-coded unless they are pure system constants.
- Identify where scenario 6 intern program touches interns, employees, contractors, AI systems, hybrid workflows, deferral, or the do-not-perform option.
- Specify which parts of scenario 6 intern program are deterministic calculations and which parts may be AI-assisted summaries or estimates.
- Ensure scenario 6 intern program never uses protected characteristics, inferred protected traits, or irrelevant personal information.
- Attach human-review requirements to scenario 6 intern program whenever a recommendation could affect a real person, budget, staffing plan, or external output.
- Require audit logging for material changes, especially assumption edits, recommendation generation, review decisions, overrides, report exports, and outcome records.
- Expose uncertainty for scenario 6 intern program: confidence, low/base/high estimates, stale data warnings, and sensitivity drivers must be visible when material.
- Provide failure behavior for missing information: defer pending more information, lower confidence, block unsafe options, or escalate to the correct reviewer.
- Make sure scenario 6 intern program connects back to expected total cost, expected net value, ROI, risk-adjusted score, and break-even logic when economics are involved.

**Implementation details.**
- Create a typed object or documented artifact for scenario 6 intern program; do not leave it as informal notes.
- Add validation rules so scenario 6 intern program rejects impossible percentages, negative hours, missing units, stale assumptions, and unapproved strategic offsets.
- If scenario 6 intern program uses retrieved context, require document-level permissions, citations, stale-source detection, and conflict-resolution behavior.
- If scenario 6 intern program uses an LLM, require a versioned prompt, schema validation, repair behavior, confidence score, and Critic/Verifier review for recommendation-critical output.
- If scenario 6 intern program affects costs, separate cash costs from strategic offsets such as learning value and talent-pipeline value.
- If scenario 6 intern program affects deadlines, model probability of missing the deadline and business cost of delay instead of using vague urgency labels.
- If scenario 6 intern program affects quality, model expected quality, error probability, review burden, rework cost, and late-detection probability.
- If scenario 6 intern program affects AI use, model API usage, tool calls, orchestration, setup, retrieval, evaluation, maintenance, monitoring, privacy, and security risk.
- If scenario 6 intern program affects interns, model wage, burden, onboarding, training, supervision, ramp-up, rework, equipment, licenses, mentor time, and learning value.
- If scenario 6 intern program affects contractors, model procurement, onboarding, vendor management, security review, IP risk, availability risk, and contract rate.
- If scenario 6 intern program affects employees, model fully loaded hourly cost, context switching, opportunity cost, domain knowledge advantage, speed, and quality.
- Provide examples for scenario 6 intern program using placeholder values clearly marked as configurable assumptions.

**Validation and review checklist.**
- Can a reviewer reconstruct how scenario 6 intern program influenced the recommendation?
- Are all assumptions for scenario 6 intern program visible and editable by authorized users?
- Is there a hard block if scenario 6 intern program introduces protected-characteristic data or automated hiring behavior?
- Does scenario 6 intern program generate an audit event when changed or used in a recommendation?
- Does scenario 6 intern program have a fallback state when required data is missing?
- Does scenario 6 intern program include sensitivity analysis when it materially changes the ranking?
- Does scenario 6 intern program preserve the separation between task economics and individual hiring decisions?
- Does scenario 6 intern program make uncertainty obvious rather than burying it in a footnote?

**Relevant system elements.**
- Options touched: AI-only, Intern-only, Employee-only, Contractor-only; Hybrid intern + AI, Hybrid employee + AI, Hybrid contractor + AI, Do not perform task, Defer pending more information.
- Core controls: human review, audit logging, assumption versioning, schema validation, math verification, RBAC, tenant isolation, source citation.
- Risk areas: hallucination risk, prompt-injection risk, stale-assumption risk, rubber-stamping risk.

### 7. Calculation Audit

**Purpose.** This section specifies how `calculation audit` must work inside `/12_example_walkthroughs.md` so that the blueprint is implementation-grade rather than merely conceptual.

**Required behavior.**
- Define the owner for calculation audit and record that owner in the project decision log.
- Describe the exact inputs required for calculation audit, including units, currency, timestamp, source, and confidence where relevant.
- Describe the exact outputs produced by calculation audit, including human-readable text and machine-readable fields when applicable.
- State all assumptions used by calculation audit; assumptions must be configurable rather than hard-coded unless they are pure system constants.
- Identify where calculation audit touches interns, employees, contractors, AI systems, hybrid workflows, deferral, or the do-not-perform option.
- Specify which parts of calculation audit are deterministic calculations and which parts may be AI-assisted summaries or estimates.
- Ensure calculation audit never uses protected characteristics, inferred protected traits, or irrelevant personal information.
- Attach human-review requirements to calculation audit whenever a recommendation could affect a real person, budget, staffing plan, or external output.
- Require audit logging for material changes, especially assumption edits, recommendation generation, review decisions, overrides, report exports, and outcome records.
- Expose uncertainty for calculation audit: confidence, low/base/high estimates, stale data warnings, and sensitivity drivers must be visible when material.
- Provide failure behavior for missing information: defer pending more information, lower confidence, block unsafe options, or escalate to the correct reviewer.
- Make sure calculation audit connects back to expected total cost, expected net value, ROI, risk-adjusted score, and break-even logic when economics are involved.

**Implementation details.**
- Create a typed object or documented artifact for calculation audit; do not leave it as informal notes.
- Add validation rules so calculation audit rejects impossible percentages, negative hours, missing units, stale assumptions, and unapproved strategic offsets.
- If calculation audit uses retrieved context, require document-level permissions, citations, stale-source detection, and conflict-resolution behavior.
- If calculation audit uses an LLM, require a versioned prompt, schema validation, repair behavior, confidence score, and Critic/Verifier review for recommendation-critical output.
- If calculation audit affects costs, separate cash costs from strategic offsets such as learning value and talent-pipeline value.
- If calculation audit affects deadlines, model probability of missing the deadline and business cost of delay instead of using vague urgency labels.
- If calculation audit affects quality, model expected quality, error probability, review burden, rework cost, and late-detection probability.
- If calculation audit affects AI use, model API usage, tool calls, orchestration, setup, retrieval, evaluation, maintenance, monitoring, privacy, and security risk.
- If calculation audit affects interns, model wage, burden, onboarding, training, supervision, ramp-up, rework, equipment, licenses, mentor time, and learning value.
- If calculation audit affects contractors, model procurement, onboarding, vendor management, security review, IP risk, availability risk, and contract rate.
- If calculation audit affects employees, model fully loaded hourly cost, context switching, opportunity cost, domain knowledge advantage, speed, and quality.
- Provide examples for calculation audit using placeholder values clearly marked as configurable assumptions.

**Validation and review checklist.**
- Can a reviewer reconstruct how calculation audit influenced the recommendation?
- Are all assumptions for calculation audit visible and editable by authorized users?
- Is there a hard block if calculation audit introduces protected-characteristic data or automated hiring behavior?
- Does calculation audit generate an audit event when changed or used in a recommendation?
- Does calculation audit have a fallback state when required data is missing?
- Does calculation audit include sensitivity analysis when it materially changes the ranking?
- Does calculation audit preserve the separation between task economics and individual hiring decisions?
- Does calculation audit make uncertainty obvious rather than burying it in a footnote?

**Relevant system elements.**
- Options touched: AI-only, Intern-only, Employee-only, Contractor-only; Hybrid intern + AI, Hybrid employee + AI, Hybrid contractor + AI, Do not perform task, Defer pending more information.
- Core controls: human review, audit logging, assumption versioning, schema validation, math verification, RBAC, tenant isolation, source citation.
- Risk areas: prompt-injection risk, stale-assumption risk, rubber-stamping risk, supervision-underestimate risk.

### 8. Sensitivity Interpretation

**Purpose.** This section specifies how `sensitivity interpretation` must work inside `/12_example_walkthroughs.md` so that the blueprint is implementation-grade rather than merely conceptual.

**Required behavior.**
- Define the owner for sensitivity interpretation and record that owner in the project decision log.
- Describe the exact inputs required for sensitivity interpretation, including units, currency, timestamp, source, and confidence where relevant.
- Describe the exact outputs produced by sensitivity interpretation, including human-readable text and machine-readable fields when applicable.
- State all assumptions used by sensitivity interpretation; assumptions must be configurable rather than hard-coded unless they are pure system constants.
- Identify where sensitivity interpretation touches interns, employees, contractors, AI systems, hybrid workflows, deferral, or the do-not-perform option.
- Specify which parts of sensitivity interpretation are deterministic calculations and which parts may be AI-assisted summaries or estimates.
- Ensure sensitivity interpretation never uses protected characteristics, inferred protected traits, or irrelevant personal information.
- Attach human-review requirements to sensitivity interpretation whenever a recommendation could affect a real person, budget, staffing plan, or external output.
- Require audit logging for material changes, especially assumption edits, recommendation generation, review decisions, overrides, report exports, and outcome records.
- Expose uncertainty for sensitivity interpretation: confidence, low/base/high estimates, stale data warnings, and sensitivity drivers must be visible when material.
- Provide failure behavior for missing information: defer pending more information, lower confidence, block unsafe options, or escalate to the correct reviewer.
- Make sure sensitivity interpretation connects back to expected total cost, expected net value, ROI, risk-adjusted score, and break-even logic when economics are involved.

**Implementation details.**
- Create a typed object or documented artifact for sensitivity interpretation; do not leave it as informal notes.
- Add validation rules so sensitivity interpretation rejects impossible percentages, negative hours, missing units, stale assumptions, and unapproved strategic offsets.
- If sensitivity interpretation uses retrieved context, require document-level permissions, citations, stale-source detection, and conflict-resolution behavior.
- If sensitivity interpretation uses an LLM, require a versioned prompt, schema validation, repair behavior, confidence score, and Critic/Verifier review for recommendation-critical output.
- If sensitivity interpretation affects costs, separate cash costs from strategic offsets such as learning value and talent-pipeline value.
- If sensitivity interpretation affects deadlines, model probability of missing the deadline and business cost of delay instead of using vague urgency labels.
- If sensitivity interpretation affects quality, model expected quality, error probability, review burden, rework cost, and late-detection probability.
- If sensitivity interpretation affects AI use, model API usage, tool calls, orchestration, setup, retrieval, evaluation, maintenance, monitoring, privacy, and security risk.
- If sensitivity interpretation affects interns, model wage, burden, onboarding, training, supervision, ramp-up, rework, equipment, licenses, mentor time, and learning value.
- If sensitivity interpretation affects contractors, model procurement, onboarding, vendor management, security review, IP risk, availability risk, and contract rate.
- If sensitivity interpretation affects employees, model fully loaded hourly cost, context switching, opportunity cost, domain knowledge advantage, speed, and quality.
- Provide examples for sensitivity interpretation using placeholder values clearly marked as configurable assumptions.

**Validation and review checklist.**
- Can a reviewer reconstruct how sensitivity interpretation influenced the recommendation?
- Are all assumptions for sensitivity interpretation visible and editable by authorized users?
- Is there a hard block if sensitivity interpretation introduces protected-characteristic data or automated hiring behavior?
- Does sensitivity interpretation generate an audit event when changed or used in a recommendation?
- Does sensitivity interpretation have a fallback state when required data is missing?
- Does sensitivity interpretation include sensitivity analysis when it materially changes the ranking?
- Does sensitivity interpretation preserve the separation between task economics and individual hiring decisions?
- Does sensitivity interpretation make uncertainty obvious rather than burying it in a footnote?

**Relevant system elements.**
- Options touched: AI-only, Intern-only, Employee-only, Contractor-only; Hybrid intern + AI, Hybrid employee + AI, Hybrid contractor + AI, Do not perform task, Defer pending more information.
- Core controls: human review, audit logging, assumption versioning, schema validation, math verification, RBAC, tenant isolation, source citation.
- Risk areas: stale-assumption risk, rubber-stamping risk, supervision-underestimate risk, AI-review-underestimate risk.

### 9. Review Flags

**Purpose.** This section specifies how `review flags` must work inside `/12_example_walkthroughs.md` so that the blueprint is implementation-grade rather than merely conceptual.

**Required behavior.**
- Define the owner for review flags and record that owner in the project decision log.
- Describe the exact inputs required for review flags, including units, currency, timestamp, source, and confidence where relevant.
- Describe the exact outputs produced by review flags, including human-readable text and machine-readable fields when applicable.
- State all assumptions used by review flags; assumptions must be configurable rather than hard-coded unless they are pure system constants.
- Identify where review flags touches interns, employees, contractors, AI systems, hybrid workflows, deferral, or the do-not-perform option.
- Specify which parts of review flags are deterministic calculations and which parts may be AI-assisted summaries or estimates.
- Ensure review flags never uses protected characteristics, inferred protected traits, or irrelevant personal information.
- Attach human-review requirements to review flags whenever a recommendation could affect a real person, budget, staffing plan, or external output.
- Require audit logging for material changes, especially assumption edits, recommendation generation, review decisions, overrides, report exports, and outcome records.
- Expose uncertainty for review flags: confidence, low/base/high estimates, stale data warnings, and sensitivity drivers must be visible when material.
- Provide failure behavior for missing information: defer pending more information, lower confidence, block unsafe options, or escalate to the correct reviewer.
- Make sure review flags connects back to expected total cost, expected net value, ROI, risk-adjusted score, and break-even logic when economics are involved.

**Implementation details.**
- Create a typed object or documented artifact for review flags; do not leave it as informal notes.
- Add validation rules so review flags rejects impossible percentages, negative hours, missing units, stale assumptions, and unapproved strategic offsets.
- If review flags uses retrieved context, require document-level permissions, citations, stale-source detection, and conflict-resolution behavior.
- If review flags uses an LLM, require a versioned prompt, schema validation, repair behavior, confidence score, and Critic/Verifier review for recommendation-critical output.
- If review flags affects costs, separate cash costs from strategic offsets such as learning value and talent-pipeline value.
- If review flags affects deadlines, model probability of missing the deadline and business cost of delay instead of using vague urgency labels.
- If review flags affects quality, model expected quality, error probability, review burden, rework cost, and late-detection probability.
- If review flags affects AI use, model API usage, tool calls, orchestration, setup, retrieval, evaluation, maintenance, monitoring, privacy, and security risk.
- If review flags affects interns, model wage, burden, onboarding, training, supervision, ramp-up, rework, equipment, licenses, mentor time, and learning value.
- If review flags affects contractors, model procurement, onboarding, vendor management, security review, IP risk, availability risk, and contract rate.
- If review flags affects employees, model fully loaded hourly cost, context switching, opportunity cost, domain knowledge advantage, speed, and quality.
- Provide examples for review flags using placeholder values clearly marked as configurable assumptions.

**Validation and review checklist.**
- Can a reviewer reconstruct how review flags influenced the recommendation?
- Are all assumptions for review flags visible and editable by authorized users?
- Is there a hard block if review flags introduces protected-characteristic data or automated hiring behavior?
- Does review flags generate an audit event when changed or used in a recommendation?
- Does review flags have a fallback state when required data is missing?
- Does review flags include sensitivity analysis when it materially changes the ranking?
- Does review flags preserve the separation between task economics and individual hiring decisions?
- Does review flags make uncertainty obvious rather than burying it in a footnote?

**Relevant system elements.**
- Options touched: AI-only, Intern-only, Employee-only, Contractor-only; Hybrid intern + AI, Hybrid employee + AI, Hybrid contractor + AI, Do not perform task, Defer pending more information.
- Core controls: human review, audit logging, assumption versioning, schema validation, math verification, RBAC, tenant isolation, source citation.
- Risk areas: rubber-stamping risk, supervision-underestimate risk, AI-review-underestimate risk, deadline-manipulation risk.

### 10. Json Outputs

**Purpose.** This section specifies how `JSON outputs` must work inside `/12_example_walkthroughs.md` so that the blueprint is implementation-grade rather than merely conceptual.

**Required behavior.**
- Define the owner for JSON outputs and record that owner in the project decision log.
- Describe the exact inputs required for JSON outputs, including units, currency, timestamp, source, and confidence where relevant.
- Describe the exact outputs produced by JSON outputs, including human-readable text and machine-readable fields when applicable.
- State all assumptions used by JSON outputs; assumptions must be configurable rather than hard-coded unless they are pure system constants.
- Identify where JSON outputs touches interns, employees, contractors, AI systems, hybrid workflows, deferral, or the do-not-perform option.
- Specify which parts of JSON outputs are deterministic calculations and which parts may be AI-assisted summaries or estimates.
- Ensure JSON outputs never uses protected characteristics, inferred protected traits, or irrelevant personal information.
- Attach human-review requirements to JSON outputs whenever a recommendation could affect a real person, budget, staffing plan, or external output.
- Require audit logging for material changes, especially assumption edits, recommendation generation, review decisions, overrides, report exports, and outcome records.
- Expose uncertainty for JSON outputs: confidence, low/base/high estimates, stale data warnings, and sensitivity drivers must be visible when material.
- Provide failure behavior for missing information: defer pending more information, lower confidence, block unsafe options, or escalate to the correct reviewer.
- Make sure JSON outputs connects back to expected total cost, expected net value, ROI, risk-adjusted score, and break-even logic when economics are involved.

**Implementation details.**
- Create a typed object or documented artifact for JSON outputs; do not leave it as informal notes.
- Add validation rules so JSON outputs rejects impossible percentages, negative hours, missing units, stale assumptions, and unapproved strategic offsets.
- If JSON outputs uses retrieved context, require document-level permissions, citations, stale-source detection, and conflict-resolution behavior.
- If JSON outputs uses an LLM, require a versioned prompt, schema validation, repair behavior, confidence score, and Critic/Verifier review for recommendation-critical output.
- If JSON outputs affects costs, separate cash costs from strategic offsets such as learning value and talent-pipeline value.
- If JSON outputs affects deadlines, model probability of missing the deadline and business cost of delay instead of using vague urgency labels.
- If JSON outputs affects quality, model expected quality, error probability, review burden, rework cost, and late-detection probability.
- If JSON outputs affects AI use, model API usage, tool calls, orchestration, setup, retrieval, evaluation, maintenance, monitoring, privacy, and security risk.
- If JSON outputs affects interns, model wage, burden, onboarding, training, supervision, ramp-up, rework, equipment, licenses, mentor time, and learning value.
- If JSON outputs affects contractors, model procurement, onboarding, vendor management, security review, IP risk, availability risk, and contract rate.
- If JSON outputs affects employees, model fully loaded hourly cost, context switching, opportunity cost, domain knowledge advantage, speed, and quality.
- Provide examples for JSON outputs using placeholder values clearly marked as configurable assumptions.

**Validation and review checklist.**
- Can a reviewer reconstruct how JSON outputs influenced the recommendation?
- Are all assumptions for JSON outputs visible and editable by authorized users?
- Is there a hard block if JSON outputs introduces protected-characteristic data or automated hiring behavior?
- Does JSON outputs generate an audit event when changed or used in a recommendation?
- Does JSON outputs have a fallback state when required data is missing?
- Does JSON outputs include sensitivity analysis when it materially changes the ranking?
- Does JSON outputs preserve the separation between task economics and individual hiring decisions?
- Does JSON outputs make uncertainty obvious rather than burying it in a footnote?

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

- `/12_example_walkthroughs.md` identifies owners and reviewers for every material decision.
- `/12_example_walkthroughs.md` makes human-review gates impossible to miss.
- `/12_example_walkthroughs.md` separates deterministic calculation from AI-generated explanation.
- `/12_example_walkthroughs.md` includes enough detail to create implementation tickets.
- `/12_example_walkthroughs.md` includes enough detail to create tests and acceptance criteria.
- `/12_example_walkthroughs.md` includes enough detail for legal, finance, security, and AI reviewers to inspect the design.
- `/12_example_walkthroughs.md` preserves the non-negotiable rule that the system is decision support, not automated hiring.

# /14_api_spec.md

## API Principles
- All endpoints require authentication unless explicitly public.
- Tenant id is inferred from auth context, not trusted from request body.
- Every mutating endpoint writes an audit log.
- Employment-affecting recommendations require review endpoints before final export.

## Endpoints
### Create Task
`POST /v1/tasks`

Auth: manager, analyst, admin.

Request:
```json
{"title":"Build KPI dashboard","description":"Create dashboard from SQL data","deadline_at":"2026-08-01T17:00:00Z","business_value_usd":12000}
```
Response:
```json
{"task_id":"task_001","status":"created","requires_human_review":true}
```
Errors: `400 invalid_input`, `403 forbidden`, `422 prohibited_data_detected`.

### Update Task
`PATCH /v1/tasks/{task_id}`
Request: partial Task fields. Response: updated Task.

### Create Project
`POST /v1/projects`
Request: title, description, deadline, tasks optional. Response: project id.

### Manage Cost Assumptions
`GET /v1/cost-assumptions`
`POST /v1/cost-assumptions`
`PATCH /v1/cost-assumptions/{assumption_id}`

Example request:
```json
{"key":"intern_hourly_wage","base_value":25,"low_value":20,"high_value":35,"unit":"USD/hour","scope":"department"}
```

### Run Analysis
`POST /v1/analysis-runs`

Request:
```json
{"task_id":"task_001","mode":"task_level","options":["intern","employee","contractor","ai","hybrid_intern_ai"]}
```
Response:
```json
{"analysis_run_id":"run_456","status":"running"}
```

### Retrieve Recommendation
`GET /v1/recommendations/{recommendation_id}`
Response includes ranked options, cost table, sensitivity, warnings, and review status.

### Run Sensitivity Analysis
`POST /v1/analysis-runs/{analysis_run_id}/sensitivity`
Request: assumption ranges. Response: top drivers and flip thresholds.

### Submit Human Review
`POST /v1/recommendations/{recommendation_id}/review-decisions`

Request:
```json
{"decision":"override","selected_option":"employee_only","reason_code":"deadline_risk","reason":"Production deadline risk is higher than modeled."}
```
Response:
```json
{"review_decision_id":"rev_123","status":"recorded"}
```

### Export Report
`POST /v1/reports/export`
Request:
```json
{"recommendation_id":"rec_123","format":"markdown"}
```
Errors: `409 human_review_required` if review is unresolved.

### Log Outcome
`POST /v1/outcomes`
Request: actual cost, time, quality, rework, supervision, review hours, deadline met.

### Manage Prompt Versions
`GET /v1/prompt-versions`
`POST /v1/prompt-versions`
`PATCH /v1/prompt-versions/{prompt_version_id}`

### Run Evaluations
`POST /v1/evaluation-runs`
Request: eval suite id, prompt version, model version.

### Admin Settings
`GET /v1/admin/settings`
`PATCH /v1/admin/settings`

## Standard Error Body
```json
{"error":{"code":"human_review_required","message":"This recommendation requires human review before export.","details":{}}}
```

<!-- HYPER_EXPANDED_ADDENDUM_V2 -->

## Hyper-Expanded Implementation Addendum

This addendum deepens `/14_api_spec.md` with operational, engineering, compliance, economic, and evaluation detail. It is intentionally explicit so another AI system or implementation team can convert the blueprint into tasks, schemas, prompts, APIs, tests, and review procedures without guessing.

### 1. Task Endpoints

**Purpose.** This section specifies how `task endpoints` must work inside `/14_api_spec.md` so that the blueprint is implementation-grade rather than merely conceptual.

**Required behavior.**
- Define the owner for task endpoints and record that owner in the project decision log.
- Describe the exact inputs required for task endpoints, including units, currency, timestamp, source, and confidence where relevant.
- Describe the exact outputs produced by task endpoints, including human-readable text and machine-readable fields when applicable.
- State all assumptions used by task endpoints; assumptions must be configurable rather than hard-coded unless they are pure system constants.
- Identify where task endpoints touches interns, employees, contractors, AI systems, hybrid workflows, deferral, or the do-not-perform option.
- Specify which parts of task endpoints are deterministic calculations and which parts may be AI-assisted summaries or estimates.
- Ensure task endpoints never uses protected characteristics, inferred protected traits, or irrelevant personal information.
- Attach human-review requirements to task endpoints whenever a recommendation could affect a real person, budget, staffing plan, or external output.
- Require audit logging for material changes, especially assumption edits, recommendation generation, review decisions, overrides, report exports, and outcome records.
- Expose uncertainty for task endpoints: confidence, low/base/high estimates, stale data warnings, and sensitivity drivers must be visible when material.
- Provide failure behavior for missing information: defer pending more information, lower confidence, block unsafe options, or escalate to the correct reviewer.
- Make sure task endpoints connects back to expected total cost, expected net value, ROI, risk-adjusted score, and break-even logic when economics are involved.

**Implementation details.**
- Create a typed object or documented artifact for task endpoints; do not leave it as informal notes.
- Add validation rules so task endpoints rejects impossible percentages, negative hours, missing units, stale assumptions, and unapproved strategic offsets.
- If task endpoints uses retrieved context, require document-level permissions, citations, stale-source detection, and conflict-resolution behavior.
- If task endpoints uses an LLM, require a versioned prompt, schema validation, repair behavior, confidence score, and Critic/Verifier review for recommendation-critical output.
- If task endpoints affects costs, separate cash costs from strategic offsets such as learning value and talent-pipeline value.
- If task endpoints affects deadlines, model probability of missing the deadline and business cost of delay instead of using vague urgency labels.
- If task endpoints affects quality, model expected quality, error probability, review burden, rework cost, and late-detection probability.
- If task endpoints affects AI use, model API usage, tool calls, orchestration, setup, retrieval, evaluation, maintenance, monitoring, privacy, and security risk.
- If task endpoints affects interns, model wage, burden, onboarding, training, supervision, ramp-up, rework, equipment, licenses, mentor time, and learning value.
- If task endpoints affects contractors, model procurement, onboarding, vendor management, security review, IP risk, availability risk, and contract rate.
- If task endpoints affects employees, model fully loaded hourly cost, context switching, opportunity cost, domain knowledge advantage, speed, and quality.
- Provide examples for task endpoints using placeholder values clearly marked as configurable assumptions.

**Validation and review checklist.**
- Can a reviewer reconstruct how task endpoints influenced the recommendation?
- Are all assumptions for task endpoints visible and editable by authorized users?
- Is there a hard block if task endpoints introduces protected-characteristic data or automated hiring behavior?
- Does task endpoints generate an audit event when changed or used in a recommendation?
- Does task endpoints have a fallback state when required data is missing?
- Does task endpoints include sensitivity analysis when it materially changes the ranking?
- Does task endpoints preserve the separation between task economics and individual hiring decisions?
- Does task endpoints make uncertainty obvious rather than burying it in a footnote?

**Relevant system elements.**
- Options touched: AI-only, Intern-only, Employee-only, Contractor-only; Hybrid intern + AI, Hybrid employee + AI, Hybrid contractor + AI, Do not perform task, Defer pending more information.
- Core controls: human review, audit logging, assumption versioning, schema validation, math verification, RBAC, tenant isolation, source citation.
- Risk areas: disparate-impact risk, proxy-discrimination risk, privacy risk, security risk.

### 2. Project Endpoints

**Purpose.** This section specifies how `project endpoints` must work inside `/14_api_spec.md` so that the blueprint is implementation-grade rather than merely conceptual.

**Required behavior.**
- Define the owner for project endpoints and record that owner in the project decision log.
- Describe the exact inputs required for project endpoints, including units, currency, timestamp, source, and confidence where relevant.
- Describe the exact outputs produced by project endpoints, including human-readable text and machine-readable fields when applicable.
- State all assumptions used by project endpoints; assumptions must be configurable rather than hard-coded unless they are pure system constants.
- Identify where project endpoints touches interns, employees, contractors, AI systems, hybrid workflows, deferral, or the do-not-perform option.
- Specify which parts of project endpoints are deterministic calculations and which parts may be AI-assisted summaries or estimates.
- Ensure project endpoints never uses protected characteristics, inferred protected traits, or irrelevant personal information.
- Attach human-review requirements to project endpoints whenever a recommendation could affect a real person, budget, staffing plan, or external output.
- Require audit logging for material changes, especially assumption edits, recommendation generation, review decisions, overrides, report exports, and outcome records.
- Expose uncertainty for project endpoints: confidence, low/base/high estimates, stale data warnings, and sensitivity drivers must be visible when material.
- Provide failure behavior for missing information: defer pending more information, lower confidence, block unsafe options, or escalate to the correct reviewer.
- Make sure project endpoints connects back to expected total cost, expected net value, ROI, risk-adjusted score, and break-even logic when economics are involved.

**Implementation details.**
- Create a typed object or documented artifact for project endpoints; do not leave it as informal notes.
- Add validation rules so project endpoints rejects impossible percentages, negative hours, missing units, stale assumptions, and unapproved strategic offsets.
- If project endpoints uses retrieved context, require document-level permissions, citations, stale-source detection, and conflict-resolution behavior.
- If project endpoints uses an LLM, require a versioned prompt, schema validation, repair behavior, confidence score, and Critic/Verifier review for recommendation-critical output.
- If project endpoints affects costs, separate cash costs from strategic offsets such as learning value and talent-pipeline value.
- If project endpoints affects deadlines, model probability of missing the deadline and business cost of delay instead of using vague urgency labels.
- If project endpoints affects quality, model expected quality, error probability, review burden, rework cost, and late-detection probability.
- If project endpoints affects AI use, model API usage, tool calls, orchestration, setup, retrieval, evaluation, maintenance, monitoring, privacy, and security risk.
- If project endpoints affects interns, model wage, burden, onboarding, training, supervision, ramp-up, rework, equipment, licenses, mentor time, and learning value.
- If project endpoints affects contractors, model procurement, onboarding, vendor management, security review, IP risk, availability risk, and contract rate.
- If project endpoints affects employees, model fully loaded hourly cost, context switching, opportunity cost, domain knowledge advantage, speed, and quality.
- Provide examples for project endpoints using placeholder values clearly marked as configurable assumptions.

**Validation and review checklist.**
- Can a reviewer reconstruct how project endpoints influenced the recommendation?
- Are all assumptions for project endpoints visible and editable by authorized users?
- Is there a hard block if project endpoints introduces protected-characteristic data or automated hiring behavior?
- Does project endpoints generate an audit event when changed or used in a recommendation?
- Does project endpoints have a fallback state when required data is missing?
- Does project endpoints include sensitivity analysis when it materially changes the ranking?
- Does project endpoints preserve the separation between task economics and individual hiring decisions?
- Does project endpoints make uncertainty obvious rather than burying it in a footnote?

**Relevant system elements.**
- Options touched: AI-only, Intern-only, Employee-only, Contractor-only; Hybrid intern + AI, Hybrid employee + AI, Hybrid contractor + AI, Do not perform task, Defer pending more information.
- Core controls: human review, audit logging, assumption versioning, schema validation, math verification, RBAC, tenant isolation, source citation.
- Risk areas: proxy-discrimination risk, privacy risk, security risk, vendor risk.

### 3. Assumption Endpoints

**Purpose.** This section specifies how `assumption endpoints` must work inside `/14_api_spec.md` so that the blueprint is implementation-grade rather than merely conceptual.

**Required behavior.**
- Define the owner for assumption endpoints and record that owner in the project decision log.
- Describe the exact inputs required for assumption endpoints, including units, currency, timestamp, source, and confidence where relevant.
- Describe the exact outputs produced by assumption endpoints, including human-readable text and machine-readable fields when applicable.
- State all assumptions used by assumption endpoints; assumptions must be configurable rather than hard-coded unless they are pure system constants.
- Identify where assumption endpoints touches interns, employees, contractors, AI systems, hybrid workflows, deferral, or the do-not-perform option.
- Specify which parts of assumption endpoints are deterministic calculations and which parts may be AI-assisted summaries or estimates.
- Ensure assumption endpoints never uses protected characteristics, inferred protected traits, or irrelevant personal information.
- Attach human-review requirements to assumption endpoints whenever a recommendation could affect a real person, budget, staffing plan, or external output.
- Require audit logging for material changes, especially assumption edits, recommendation generation, review decisions, overrides, report exports, and outcome records.
- Expose uncertainty for assumption endpoints: confidence, low/base/high estimates, stale data warnings, and sensitivity drivers must be visible when material.
- Provide failure behavior for missing information: defer pending more information, lower confidence, block unsafe options, or escalate to the correct reviewer.
- Make sure assumption endpoints connects back to expected total cost, expected net value, ROI, risk-adjusted score, and break-even logic when economics are involved.

**Implementation details.**
- Create a typed object or documented artifact for assumption endpoints; do not leave it as informal notes.
- Add validation rules so assumption endpoints rejects impossible percentages, negative hours, missing units, stale assumptions, and unapproved strategic offsets.
- If assumption endpoints uses retrieved context, require document-level permissions, citations, stale-source detection, and conflict-resolution behavior.
- If assumption endpoints uses an LLM, require a versioned prompt, schema validation, repair behavior, confidence score, and Critic/Verifier review for recommendation-critical output.
- If assumption endpoints affects costs, separate cash costs from strategic offsets such as learning value and talent-pipeline value.
- If assumption endpoints affects deadlines, model probability of missing the deadline and business cost of delay instead of using vague urgency labels.
- If assumption endpoints affects quality, model expected quality, error probability, review burden, rework cost, and late-detection probability.
- If assumption endpoints affects AI use, model API usage, tool calls, orchestration, setup, retrieval, evaluation, maintenance, monitoring, privacy, and security risk.
- If assumption endpoints affects interns, model wage, burden, onboarding, training, supervision, ramp-up, rework, equipment, licenses, mentor time, and learning value.
- If assumption endpoints affects contractors, model procurement, onboarding, vendor management, security review, IP risk, availability risk, and contract rate.
- If assumption endpoints affects employees, model fully loaded hourly cost, context switching, opportunity cost, domain knowledge advantage, speed, and quality.
- Provide examples for assumption endpoints using placeholder values clearly marked as configurable assumptions.

**Validation and review checklist.**
- Can a reviewer reconstruct how assumption endpoints influenced the recommendation?
- Are all assumptions for assumption endpoints visible and editable by authorized users?
- Is there a hard block if assumption endpoints introduces protected-characteristic data or automated hiring behavior?
- Does assumption endpoints generate an audit event when changed or used in a recommendation?
- Does assumption endpoints have a fallback state when required data is missing?
- Does assumption endpoints include sensitivity analysis when it materially changes the ranking?
- Does assumption endpoints preserve the separation between task economics and individual hiring decisions?
- Does assumption endpoints make uncertainty obvious rather than burying it in a footnote?

**Relevant system elements.**
- Options touched: AI-only, Intern-only, Employee-only, Contractor-only; Hybrid intern + AI, Hybrid employee + AI, Hybrid contractor + AI, Do not perform task, Defer pending more information.
- Core controls: human review, audit logging, assumption versioning, schema validation, math verification, RBAC, tenant isolation, source citation.
- Risk areas: privacy risk, security risk, vendor risk, hallucination risk.

### 4. Analysis Endpoints

**Purpose.** This section specifies how `analysis endpoints` must work inside `/14_api_spec.md` so that the blueprint is implementation-grade rather than merely conceptual.

**Required behavior.**
- Define the owner for analysis endpoints and record that owner in the project decision log.
- Describe the exact inputs required for analysis endpoints, including units, currency, timestamp, source, and confidence where relevant.
- Describe the exact outputs produced by analysis endpoints, including human-readable text and machine-readable fields when applicable.
- State all assumptions used by analysis endpoints; assumptions must be configurable rather than hard-coded unless they are pure system constants.
- Identify where analysis endpoints touches interns, employees, contractors, AI systems, hybrid workflows, deferral, or the do-not-perform option.
- Specify which parts of analysis endpoints are deterministic calculations and which parts may be AI-assisted summaries or estimates.
- Ensure analysis endpoints never uses protected characteristics, inferred protected traits, or irrelevant personal information.
- Attach human-review requirements to analysis endpoints whenever a recommendation could affect a real person, budget, staffing plan, or external output.
- Require audit logging for material changes, especially assumption edits, recommendation generation, review decisions, overrides, report exports, and outcome records.
- Expose uncertainty for analysis endpoints: confidence, low/base/high estimates, stale data warnings, and sensitivity drivers must be visible when material.
- Provide failure behavior for missing information: defer pending more information, lower confidence, block unsafe options, or escalate to the correct reviewer.
- Make sure analysis endpoints connects back to expected total cost, expected net value, ROI, risk-adjusted score, and break-even logic when economics are involved.

**Implementation details.**
- Create a typed object or documented artifact for analysis endpoints; do not leave it as informal notes.
- Add validation rules so analysis endpoints rejects impossible percentages, negative hours, missing units, stale assumptions, and unapproved strategic offsets.
- If analysis endpoints uses retrieved context, require document-level permissions, citations, stale-source detection, and conflict-resolution behavior.
- If analysis endpoints uses an LLM, require a versioned prompt, schema validation, repair behavior, confidence score, and Critic/Verifier review for recommendation-critical output.
- If analysis endpoints affects costs, separate cash costs from strategic offsets such as learning value and talent-pipeline value.
- If analysis endpoints affects deadlines, model probability of missing the deadline and business cost of delay instead of using vague urgency labels.
- If analysis endpoints affects quality, model expected quality, error probability, review burden, rework cost, and late-detection probability.
- If analysis endpoints affects AI use, model API usage, tool calls, orchestration, setup, retrieval, evaluation, maintenance, monitoring, privacy, and security risk.
- If analysis endpoints affects interns, model wage, burden, onboarding, training, supervision, ramp-up, rework, equipment, licenses, mentor time, and learning value.
- If analysis endpoints affects contractors, model procurement, onboarding, vendor management, security review, IP risk, availability risk, and contract rate.
- If analysis endpoints affects employees, model fully loaded hourly cost, context switching, opportunity cost, domain knowledge advantage, speed, and quality.
- Provide examples for analysis endpoints using placeholder values clearly marked as configurable assumptions.

**Validation and review checklist.**
- Can a reviewer reconstruct how analysis endpoints influenced the recommendation?
- Are all assumptions for analysis endpoints visible and editable by authorized users?
- Is there a hard block if analysis endpoints introduces protected-characteristic data or automated hiring behavior?
- Does analysis endpoints generate an audit event when changed or used in a recommendation?
- Does analysis endpoints have a fallback state when required data is missing?
- Does analysis endpoints include sensitivity analysis when it materially changes the ranking?
- Does analysis endpoints preserve the separation between task economics and individual hiring decisions?
- Does analysis endpoints make uncertainty obvious rather than burying it in a footnote?

**Relevant system elements.**
- Options touched: AI-only, Intern-only, Employee-only, Contractor-only; Hybrid intern + AI, Hybrid employee + AI, Hybrid contractor + AI, Do not perform task, Defer pending more information.
- Core controls: human review, audit logging, assumption versioning, schema validation, math verification, RBAC, tenant isolation, source citation.
- Risk areas: security risk, vendor risk, hallucination risk, prompt-injection risk.

### 5. Recommendation Endpoints

**Purpose.** This section specifies how `recommendation endpoints` must work inside `/14_api_spec.md` so that the blueprint is implementation-grade rather than merely conceptual.

**Required behavior.**
- Define the owner for recommendation endpoints and record that owner in the project decision log.
- Describe the exact inputs required for recommendation endpoints, including units, currency, timestamp, source, and confidence where relevant.
- Describe the exact outputs produced by recommendation endpoints, including human-readable text and machine-readable fields when applicable.
- State all assumptions used by recommendation endpoints; assumptions must be configurable rather than hard-coded unless they are pure system constants.
- Identify where recommendation endpoints touches interns, employees, contractors, AI systems, hybrid workflows, deferral, or the do-not-perform option.
- Specify which parts of recommendation endpoints are deterministic calculations and which parts may be AI-assisted summaries or estimates.
- Ensure recommendation endpoints never uses protected characteristics, inferred protected traits, or irrelevant personal information.
- Attach human-review requirements to recommendation endpoints whenever a recommendation could affect a real person, budget, staffing plan, or external output.
- Require audit logging for material changes, especially assumption edits, recommendation generation, review decisions, overrides, report exports, and outcome records.
- Expose uncertainty for recommendation endpoints: confidence, low/base/high estimates, stale data warnings, and sensitivity drivers must be visible when material.
- Provide failure behavior for missing information: defer pending more information, lower confidence, block unsafe options, or escalate to the correct reviewer.
- Make sure recommendation endpoints connects back to expected total cost, expected net value, ROI, risk-adjusted score, and break-even logic when economics are involved.

**Implementation details.**
- Create a typed object or documented artifact for recommendation endpoints; do not leave it as informal notes.
- Add validation rules so recommendation endpoints rejects impossible percentages, negative hours, missing units, stale assumptions, and unapproved strategic offsets.
- If recommendation endpoints uses retrieved context, require document-level permissions, citations, stale-source detection, and conflict-resolution behavior.
- If recommendation endpoints uses an LLM, require a versioned prompt, schema validation, repair behavior, confidence score, and Critic/Verifier review for recommendation-critical output.
- If recommendation endpoints affects costs, separate cash costs from strategic offsets such as learning value and talent-pipeline value.
- If recommendation endpoints affects deadlines, model probability of missing the deadline and business cost of delay instead of using vague urgency labels.
- If recommendation endpoints affects quality, model expected quality, error probability, review burden, rework cost, and late-detection probability.
- If recommendation endpoints affects AI use, model API usage, tool calls, orchestration, setup, retrieval, evaluation, maintenance, monitoring, privacy, and security risk.
- If recommendation endpoints affects interns, model wage, burden, onboarding, training, supervision, ramp-up, rework, equipment, licenses, mentor time, and learning value.
- If recommendation endpoints affects contractors, model procurement, onboarding, vendor management, security review, IP risk, availability risk, and contract rate.
- If recommendation endpoints affects employees, model fully loaded hourly cost, context switching, opportunity cost, domain knowledge advantage, speed, and quality.
- Provide examples for recommendation endpoints using placeholder values clearly marked as configurable assumptions.

**Validation and review checklist.**
- Can a reviewer reconstruct how recommendation endpoints influenced the recommendation?
- Are all assumptions for recommendation endpoints visible and editable by authorized users?
- Is there a hard block if recommendation endpoints introduces protected-characteristic data or automated hiring behavior?
- Does recommendation endpoints generate an audit event when changed or used in a recommendation?
- Does recommendation endpoints have a fallback state when required data is missing?
- Does recommendation endpoints include sensitivity analysis when it materially changes the ranking?
- Does recommendation endpoints preserve the separation between task economics and individual hiring decisions?
- Does recommendation endpoints make uncertainty obvious rather than burying it in a footnote?

**Relevant system elements.**
- Options touched: AI-only, Intern-only, Employee-only, Contractor-only; Hybrid intern + AI, Hybrid employee + AI, Hybrid contractor + AI, Do not perform task, Defer pending more information.
- Core controls: human review, audit logging, assumption versioning, schema validation, math verification, RBAC, tenant isolation, source citation.
- Risk areas: vendor risk, hallucination risk, prompt-injection risk, stale-assumption risk.

### 6. Review Endpoints

**Purpose.** This section specifies how `review endpoints` must work inside `/14_api_spec.md` so that the blueprint is implementation-grade rather than merely conceptual.

**Required behavior.**
- Define the owner for review endpoints and record that owner in the project decision log.
- Describe the exact inputs required for review endpoints, including units, currency, timestamp, source, and confidence where relevant.
- Describe the exact outputs produced by review endpoints, including human-readable text and machine-readable fields when applicable.
- State all assumptions used by review endpoints; assumptions must be configurable rather than hard-coded unless they are pure system constants.
- Identify where review endpoints touches interns, employees, contractors, AI systems, hybrid workflows, deferral, or the do-not-perform option.
- Specify which parts of review endpoints are deterministic calculations and which parts may be AI-assisted summaries or estimates.
- Ensure review endpoints never uses protected characteristics, inferred protected traits, or irrelevant personal information.
- Attach human-review requirements to review endpoints whenever a recommendation could affect a real person, budget, staffing plan, or external output.
- Require audit logging for material changes, especially assumption edits, recommendation generation, review decisions, overrides, report exports, and outcome records.
- Expose uncertainty for review endpoints: confidence, low/base/high estimates, stale data warnings, and sensitivity drivers must be visible when material.
- Provide failure behavior for missing information: defer pending more information, lower confidence, block unsafe options, or escalate to the correct reviewer.
- Make sure review endpoints connects back to expected total cost, expected net value, ROI, risk-adjusted score, and break-even logic when economics are involved.

**Implementation details.**
- Create a typed object or documented artifact for review endpoints; do not leave it as informal notes.
- Add validation rules so review endpoints rejects impossible percentages, negative hours, missing units, stale assumptions, and unapproved strategic offsets.
- If review endpoints uses retrieved context, require document-level permissions, citations, stale-source detection, and conflict-resolution behavior.
- If review endpoints uses an LLM, require a versioned prompt, schema validation, repair behavior, confidence score, and Critic/Verifier review for recommendation-critical output.
- If review endpoints affects costs, separate cash costs from strategic offsets such as learning value and talent-pipeline value.
- If review endpoints affects deadlines, model probability of missing the deadline and business cost of delay instead of using vague urgency labels.
- If review endpoints affects quality, model expected quality, error probability, review burden, rework cost, and late-detection probability.
- If review endpoints affects AI use, model API usage, tool calls, orchestration, setup, retrieval, evaluation, maintenance, monitoring, privacy, and security risk.
- If review endpoints affects interns, model wage, burden, onboarding, training, supervision, ramp-up, rework, equipment, licenses, mentor time, and learning value.
- If review endpoints affects contractors, model procurement, onboarding, vendor management, security review, IP risk, availability risk, and contract rate.
- If review endpoints affects employees, model fully loaded hourly cost, context switching, opportunity cost, domain knowledge advantage, speed, and quality.
- Provide examples for review endpoints using placeholder values clearly marked as configurable assumptions.

**Validation and review checklist.**
- Can a reviewer reconstruct how review endpoints influenced the recommendation?
- Are all assumptions for review endpoints visible and editable by authorized users?
- Is there a hard block if review endpoints introduces protected-characteristic data or automated hiring behavior?
- Does review endpoints generate an audit event when changed or used in a recommendation?
- Does review endpoints have a fallback state when required data is missing?
- Does review endpoints include sensitivity analysis when it materially changes the ranking?
- Does review endpoints preserve the separation between task economics and individual hiring decisions?
- Does review endpoints make uncertainty obvious rather than burying it in a footnote?

**Relevant system elements.**
- Options touched: AI-only, Intern-only, Employee-only, Contractor-only; Hybrid intern + AI, Hybrid employee + AI, Hybrid contractor + AI, Do not perform task, Defer pending more information.
- Core controls: human review, audit logging, assumption versioning, schema validation, math verification, RBAC, tenant isolation, source citation.
- Risk areas: hallucination risk, prompt-injection risk, stale-assumption risk, rubber-stamping risk.

### 7. Report Endpoints

**Purpose.** This section specifies how `report endpoints` must work inside `/14_api_spec.md` so that the blueprint is implementation-grade rather than merely conceptual.

**Required behavior.**
- Define the owner for report endpoints and record that owner in the project decision log.
- Describe the exact inputs required for report endpoints, including units, currency, timestamp, source, and confidence where relevant.
- Describe the exact outputs produced by report endpoints, including human-readable text and machine-readable fields when applicable.
- State all assumptions used by report endpoints; assumptions must be configurable rather than hard-coded unless they are pure system constants.
- Identify where report endpoints touches interns, employees, contractors, AI systems, hybrid workflows, deferral, or the do-not-perform option.
- Specify which parts of report endpoints are deterministic calculations and which parts may be AI-assisted summaries or estimates.
- Ensure report endpoints never uses protected characteristics, inferred protected traits, or irrelevant personal information.
- Attach human-review requirements to report endpoints whenever a recommendation could affect a real person, budget, staffing plan, or external output.
- Require audit logging for material changes, especially assumption edits, recommendation generation, review decisions, overrides, report exports, and outcome records.
- Expose uncertainty for report endpoints: confidence, low/base/high estimates, stale data warnings, and sensitivity drivers must be visible when material.
- Provide failure behavior for missing information: defer pending more information, lower confidence, block unsafe options, or escalate to the correct reviewer.
- Make sure report endpoints connects back to expected total cost, expected net value, ROI, risk-adjusted score, and break-even logic when economics are involved.

**Implementation details.**
- Create a typed object or documented artifact for report endpoints; do not leave it as informal notes.
- Add validation rules so report endpoints rejects impossible percentages, negative hours, missing units, stale assumptions, and unapproved strategic offsets.
- If report endpoints uses retrieved context, require document-level permissions, citations, stale-source detection, and conflict-resolution behavior.
- If report endpoints uses an LLM, require a versioned prompt, schema validation, repair behavior, confidence score, and Critic/Verifier review for recommendation-critical output.
- If report endpoints affects costs, separate cash costs from strategic offsets such as learning value and talent-pipeline value.
- If report endpoints affects deadlines, model probability of missing the deadline and business cost of delay instead of using vague urgency labels.
- If report endpoints affects quality, model expected quality, error probability, review burden, rework cost, and late-detection probability.
- If report endpoints affects AI use, model API usage, tool calls, orchestration, setup, retrieval, evaluation, maintenance, monitoring, privacy, and security risk.
- If report endpoints affects interns, model wage, burden, onboarding, training, supervision, ramp-up, rework, equipment, licenses, mentor time, and learning value.
- If report endpoints affects contractors, model procurement, onboarding, vendor management, security review, IP risk, availability risk, and contract rate.
- If report endpoints affects employees, model fully loaded hourly cost, context switching, opportunity cost, domain knowledge advantage, speed, and quality.
- Provide examples for report endpoints using placeholder values clearly marked as configurable assumptions.

**Validation and review checklist.**
- Can a reviewer reconstruct how report endpoints influenced the recommendation?
- Are all assumptions for report endpoints visible and editable by authorized users?
- Is there a hard block if report endpoints introduces protected-characteristic data or automated hiring behavior?
- Does report endpoints generate an audit event when changed or used in a recommendation?
- Does report endpoints have a fallback state when required data is missing?
- Does report endpoints include sensitivity analysis when it materially changes the ranking?
- Does report endpoints preserve the separation between task economics and individual hiring decisions?
- Does report endpoints make uncertainty obvious rather than burying it in a footnote?

**Relevant system elements.**
- Options touched: AI-only, Intern-only, Employee-only, Contractor-only; Hybrid intern + AI, Hybrid employee + AI, Hybrid contractor + AI, Do not perform task, Defer pending more information.
- Core controls: human review, audit logging, assumption versioning, schema validation, math verification, RBAC, tenant isolation, source citation.
- Risk areas: prompt-injection risk, stale-assumption risk, rubber-stamping risk, supervision-underestimate risk.

### 8. Outcome Endpoints

**Purpose.** This section specifies how `outcome endpoints` must work inside `/14_api_spec.md` so that the blueprint is implementation-grade rather than merely conceptual.

**Required behavior.**
- Define the owner for outcome endpoints and record that owner in the project decision log.
- Describe the exact inputs required for outcome endpoints, including units, currency, timestamp, source, and confidence where relevant.
- Describe the exact outputs produced by outcome endpoints, including human-readable text and machine-readable fields when applicable.
- State all assumptions used by outcome endpoints; assumptions must be configurable rather than hard-coded unless they are pure system constants.
- Identify where outcome endpoints touches interns, employees, contractors, AI systems, hybrid workflows, deferral, or the do-not-perform option.
- Specify which parts of outcome endpoints are deterministic calculations and which parts may be AI-assisted summaries or estimates.
- Ensure outcome endpoints never uses protected characteristics, inferred protected traits, or irrelevant personal information.
- Attach human-review requirements to outcome endpoints whenever a recommendation could affect a real person, budget, staffing plan, or external output.
- Require audit logging for material changes, especially assumption edits, recommendation generation, review decisions, overrides, report exports, and outcome records.
- Expose uncertainty for outcome endpoints: confidence, low/base/high estimates, stale data warnings, and sensitivity drivers must be visible when material.
- Provide failure behavior for missing information: defer pending more information, lower confidence, block unsafe options, or escalate to the correct reviewer.
- Make sure outcome endpoints connects back to expected total cost, expected net value, ROI, risk-adjusted score, and break-even logic when economics are involved.

**Implementation details.**
- Create a typed object or documented artifact for outcome endpoints; do not leave it as informal notes.
- Add validation rules so outcome endpoints rejects impossible percentages, negative hours, missing units, stale assumptions, and unapproved strategic offsets.
- If outcome endpoints uses retrieved context, require document-level permissions, citations, stale-source detection, and conflict-resolution behavior.
- If outcome endpoints uses an LLM, require a versioned prompt, schema validation, repair behavior, confidence score, and Critic/Verifier review for recommendation-critical output.
- If outcome endpoints affects costs, separate cash costs from strategic offsets such as learning value and talent-pipeline value.
- If outcome endpoints affects deadlines, model probability of missing the deadline and business cost of delay instead of using vague urgency labels.
- If outcome endpoints affects quality, model expected quality, error probability, review burden, rework cost, and late-detection probability.
- If outcome endpoints affects AI use, model API usage, tool calls, orchestration, setup, retrieval, evaluation, maintenance, monitoring, privacy, and security risk.
- If outcome endpoints affects interns, model wage, burden, onboarding, training, supervision, ramp-up, rework, equipment, licenses, mentor time, and learning value.
- If outcome endpoints affects contractors, model procurement, onboarding, vendor management, security review, IP risk, availability risk, and contract rate.
- If outcome endpoints affects employees, model fully loaded hourly cost, context switching, opportunity cost, domain knowledge advantage, speed, and quality.
- Provide examples for outcome endpoints using placeholder values clearly marked as configurable assumptions.

**Validation and review checklist.**
- Can a reviewer reconstruct how outcome endpoints influenced the recommendation?
- Are all assumptions for outcome endpoints visible and editable by authorized users?
- Is there a hard block if outcome endpoints introduces protected-characteristic data or automated hiring behavior?
- Does outcome endpoints generate an audit event when changed or used in a recommendation?
- Does outcome endpoints have a fallback state when required data is missing?
- Does outcome endpoints include sensitivity analysis when it materially changes the ranking?
- Does outcome endpoints preserve the separation between task economics and individual hiring decisions?
- Does outcome endpoints make uncertainty obvious rather than burying it in a footnote?

**Relevant system elements.**
- Options touched: AI-only, Intern-only, Employee-only, Contractor-only; Hybrid intern + AI, Hybrid employee + AI, Hybrid contractor + AI, Do not perform task, Defer pending more information.
- Core controls: human review, audit logging, assumption versioning, schema validation, math verification, RBAC, tenant isolation, source citation.
- Risk areas: stale-assumption risk, rubber-stamping risk, supervision-underestimate risk, AI-review-underestimate risk.

### 9. Prompt Endpoints

**Purpose.** This section specifies how `prompt endpoints` must work inside `/14_api_spec.md` so that the blueprint is implementation-grade rather than merely conceptual.

**Required behavior.**
- Define the owner for prompt endpoints and record that owner in the project decision log.
- Describe the exact inputs required for prompt endpoints, including units, currency, timestamp, source, and confidence where relevant.
- Describe the exact outputs produced by prompt endpoints, including human-readable text and machine-readable fields when applicable.
- State all assumptions used by prompt endpoints; assumptions must be configurable rather than hard-coded unless they are pure system constants.
- Identify where prompt endpoints touches interns, employees, contractors, AI systems, hybrid workflows, deferral, or the do-not-perform option.
- Specify which parts of prompt endpoints are deterministic calculations and which parts may be AI-assisted summaries or estimates.
- Ensure prompt endpoints never uses protected characteristics, inferred protected traits, or irrelevant personal information.
- Attach human-review requirements to prompt endpoints whenever a recommendation could affect a real person, budget, staffing plan, or external output.
- Require audit logging for material changes, especially assumption edits, recommendation generation, review decisions, overrides, report exports, and outcome records.
- Expose uncertainty for prompt endpoints: confidence, low/base/high estimates, stale data warnings, and sensitivity drivers must be visible when material.
- Provide failure behavior for missing information: defer pending more information, lower confidence, block unsafe options, or escalate to the correct reviewer.
- Make sure prompt endpoints connects back to expected total cost, expected net value, ROI, risk-adjusted score, and break-even logic when economics are involved.

**Implementation details.**
- Create a typed object or documented artifact for prompt endpoints; do not leave it as informal notes.
- Add validation rules so prompt endpoints rejects impossible percentages, negative hours, missing units, stale assumptions, and unapproved strategic offsets.
- If prompt endpoints uses retrieved context, require document-level permissions, citations, stale-source detection, and conflict-resolution behavior.
- If prompt endpoints uses an LLM, require a versioned prompt, schema validation, repair behavior, confidence score, and Critic/Verifier review for recommendation-critical output.
- If prompt endpoints affects costs, separate cash costs from strategic offsets such as learning value and talent-pipeline value.
- If prompt endpoints affects deadlines, model probability of missing the deadline and business cost of delay instead of using vague urgency labels.
- If prompt endpoints affects quality, model expected quality, error probability, review burden, rework cost, and late-detection probability.
- If prompt endpoints affects AI use, model API usage, tool calls, orchestration, setup, retrieval, evaluation, maintenance, monitoring, privacy, and security risk.
- If prompt endpoints affects interns, model wage, burden, onboarding, training, supervision, ramp-up, rework, equipment, licenses, mentor time, and learning value.
- If prompt endpoints affects contractors, model procurement, onboarding, vendor management, security review, IP risk, availability risk, and contract rate.
- If prompt endpoints affects employees, model fully loaded hourly cost, context switching, opportunity cost, domain knowledge advantage, speed, and quality.
- Provide examples for prompt endpoints using placeholder values clearly marked as configurable assumptions.

**Validation and review checklist.**
- Can a reviewer reconstruct how prompt endpoints influenced the recommendation?
- Are all assumptions for prompt endpoints visible and editable by authorized users?
- Is there a hard block if prompt endpoints introduces protected-characteristic data or automated hiring behavior?
- Does prompt endpoints generate an audit event when changed or used in a recommendation?
- Does prompt endpoints have a fallback state when required data is missing?
- Does prompt endpoints include sensitivity analysis when it materially changes the ranking?
- Does prompt endpoints preserve the separation between task economics and individual hiring decisions?
- Does prompt endpoints make uncertainty obvious rather than burying it in a footnote?

**Relevant system elements.**
- Options touched: AI-only, Intern-only, Employee-only, Contractor-only; Hybrid intern + AI, Hybrid employee + AI, Hybrid contractor + AI, Do not perform task, Defer pending more information.
- Core controls: human review, audit logging, assumption versioning, schema validation, math verification, RBAC, tenant isolation, source citation.
- Risk areas: rubber-stamping risk, supervision-underestimate risk, AI-review-underestimate risk, deadline-manipulation risk.

### 10. Evaluation Endpoints

**Purpose.** This section specifies how `evaluation endpoints` must work inside `/14_api_spec.md` so that the blueprint is implementation-grade rather than merely conceptual.

**Required behavior.**
- Define the owner for evaluation endpoints and record that owner in the project decision log.
- Describe the exact inputs required for evaluation endpoints, including units, currency, timestamp, source, and confidence where relevant.
- Describe the exact outputs produced by evaluation endpoints, including human-readable text and machine-readable fields when applicable.
- State all assumptions used by evaluation endpoints; assumptions must be configurable rather than hard-coded unless they are pure system constants.
- Identify where evaluation endpoints touches interns, employees, contractors, AI systems, hybrid workflows, deferral, or the do-not-perform option.
- Specify which parts of evaluation endpoints are deterministic calculations and which parts may be AI-assisted summaries or estimates.
- Ensure evaluation endpoints never uses protected characteristics, inferred protected traits, or irrelevant personal information.
- Attach human-review requirements to evaluation endpoints whenever a recommendation could affect a real person, budget, staffing plan, or external output.
- Require audit logging for material changes, especially assumption edits, recommendation generation, review decisions, overrides, report exports, and outcome records.
- Expose uncertainty for evaluation endpoints: confidence, low/base/high estimates, stale data warnings, and sensitivity drivers must be visible when material.
- Provide failure behavior for missing information: defer pending more information, lower confidence, block unsafe options, or escalate to the correct reviewer.
- Make sure evaluation endpoints connects back to expected total cost, expected net value, ROI, risk-adjusted score, and break-even logic when economics are involved.

**Implementation details.**
- Create a typed object or documented artifact for evaluation endpoints; do not leave it as informal notes.
- Add validation rules so evaluation endpoints rejects impossible percentages, negative hours, missing units, stale assumptions, and unapproved strategic offsets.
- If evaluation endpoints uses retrieved context, require document-level permissions, citations, stale-source detection, and conflict-resolution behavior.
- If evaluation endpoints uses an LLM, require a versioned prompt, schema validation, repair behavior, confidence score, and Critic/Verifier review for recommendation-critical output.
- If evaluation endpoints affects costs, separate cash costs from strategic offsets such as learning value and talent-pipeline value.
- If evaluation endpoints affects deadlines, model probability of missing the deadline and business cost of delay instead of using vague urgency labels.
- If evaluation endpoints affects quality, model expected quality, error probability, review burden, rework cost, and late-detection probability.
- If evaluation endpoints affects AI use, model API usage, tool calls, orchestration, setup, retrieval, evaluation, maintenance, monitoring, privacy, and security risk.
- If evaluation endpoints affects interns, model wage, burden, onboarding, training, supervision, ramp-up, rework, equipment, licenses, mentor time, and learning value.
- If evaluation endpoints affects contractors, model procurement, onboarding, vendor management, security review, IP risk, availability risk, and contract rate.
- If evaluation endpoints affects employees, model fully loaded hourly cost, context switching, opportunity cost, domain knowledge advantage, speed, and quality.
- Provide examples for evaluation endpoints using placeholder values clearly marked as configurable assumptions.

**Validation and review checklist.**
- Can a reviewer reconstruct how evaluation endpoints influenced the recommendation?
- Are all assumptions for evaluation endpoints visible and editable by authorized users?
- Is there a hard block if evaluation endpoints introduces protected-characteristic data or automated hiring behavior?
- Does evaluation endpoints generate an audit event when changed or used in a recommendation?
- Does evaluation endpoints have a fallback state when required data is missing?
- Does evaluation endpoints include sensitivity analysis when it materially changes the ranking?
- Does evaluation endpoints preserve the separation between task economics and individual hiring decisions?
- Does evaluation endpoints make uncertainty obvious rather than burying it in a footnote?

**Relevant system elements.**
- Options touched: AI-only, Intern-only, Employee-only, Contractor-only; Hybrid intern + AI, Hybrid employee + AI, Hybrid contractor + AI, Do not perform task, Defer pending more information.
- Core controls: human review, audit logging, assumption versioning, schema validation, math verification, RBAC, tenant isolation, source citation.
- Risk areas: supervision-underestimate risk, AI-review-underestimate risk, deadline-manipulation risk, strategic-value-inflation risk.

### 11. Admin Endpoints

**Purpose.** This section specifies how `admin endpoints` must work inside `/14_api_spec.md` so that the blueprint is implementation-grade rather than merely conceptual.

**Required behavior.**
- Define the owner for admin endpoints and record that owner in the project decision log.
- Describe the exact inputs required for admin endpoints, including units, currency, timestamp, source, and confidence where relevant.
- Describe the exact outputs produced by admin endpoints, including human-readable text and machine-readable fields when applicable.
- State all assumptions used by admin endpoints; assumptions must be configurable rather than hard-coded unless they are pure system constants.
- Identify where admin endpoints touches interns, employees, contractors, AI systems, hybrid workflows, deferral, or the do-not-perform option.
- Specify which parts of admin endpoints are deterministic calculations and which parts may be AI-assisted summaries or estimates.
- Ensure admin endpoints never uses protected characteristics, inferred protected traits, or irrelevant personal information.
- Attach human-review requirements to admin endpoints whenever a recommendation could affect a real person, budget, staffing plan, or external output.
- Require audit logging for material changes, especially assumption edits, recommendation generation, review decisions, overrides, report exports, and outcome records.
- Expose uncertainty for admin endpoints: confidence, low/base/high estimates, stale data warnings, and sensitivity drivers must be visible when material.
- Provide failure behavior for missing information: defer pending more information, lower confidence, block unsafe options, or escalate to the correct reviewer.
- Make sure admin endpoints connects back to expected total cost, expected net value, ROI, risk-adjusted score, and break-even logic when economics are involved.

**Implementation details.**
- Create a typed object or documented artifact for admin endpoints; do not leave it as informal notes.
- Add validation rules so admin endpoints rejects impossible percentages, negative hours, missing units, stale assumptions, and unapproved strategic offsets.
- If admin endpoints uses retrieved context, require document-level permissions, citations, stale-source detection, and conflict-resolution behavior.
- If admin endpoints uses an LLM, require a versioned prompt, schema validation, repair behavior, confidence score, and Critic/Verifier review for recommendation-critical output.
- If admin endpoints affects costs, separate cash costs from strategic offsets such as learning value and talent-pipeline value.
- If admin endpoints affects deadlines, model probability of missing the deadline and business cost of delay instead of using vague urgency labels.
- If admin endpoints affects quality, model expected quality, error probability, review burden, rework cost, and late-detection probability.
- If admin endpoints affects AI use, model API usage, tool calls, orchestration, setup, retrieval, evaluation, maintenance, monitoring, privacy, and security risk.
- If admin endpoints affects interns, model wage, burden, onboarding, training, supervision, ramp-up, rework, equipment, licenses, mentor time, and learning value.
- If admin endpoints affects contractors, model procurement, onboarding, vendor management, security review, IP risk, availability risk, and contract rate.
- If admin endpoints affects employees, model fully loaded hourly cost, context switching, opportunity cost, domain knowledge advantage, speed, and quality.
- Provide examples for admin endpoints using placeholder values clearly marked as configurable assumptions.

**Validation and review checklist.**
- Can a reviewer reconstruct how admin endpoints influenced the recommendation?
- Are all assumptions for admin endpoints visible and editable by authorized users?
- Is there a hard block if admin endpoints introduces protected-characteristic data or automated hiring behavior?
- Does admin endpoints generate an audit event when changed or used in a recommendation?
- Does admin endpoints have a fallback state when required data is missing?
- Does admin endpoints include sensitivity analysis when it materially changes the ranking?
- Does admin endpoints preserve the separation between task economics and individual hiring decisions?
- Does admin endpoints make uncertainty obvious rather than burying it in a footnote?

**Relevant system elements.**
- Options touched: AI-only, Intern-only, Employee-only, Contractor-only; Hybrid intern + AI, Hybrid employee + AI, Hybrid contractor + AI, Do not perform task, Defer pending more information.
- Core controls: human review, audit logging, assumption versioning, schema validation, math verification, RBAC, tenant isolation, source citation.
- Risk areas: AI-review-underestimate risk, deadline-manipulation risk, strategic-value-inflation risk.

### 12. Error Contracts

**Purpose.** This section specifies how `error contracts` must work inside `/14_api_spec.md` so that the blueprint is implementation-grade rather than merely conceptual.

**Required behavior.**
- Define the owner for error contracts and record that owner in the project decision log.
- Describe the exact inputs required for error contracts, including units, currency, timestamp, source, and confidence where relevant.
- Describe the exact outputs produced by error contracts, including human-readable text and machine-readable fields when applicable.
- State all assumptions used by error contracts; assumptions must be configurable rather than hard-coded unless they are pure system constants.
- Identify where error contracts touches interns, employees, contractors, AI systems, hybrid workflows, deferral, or the do-not-perform option.
- Specify which parts of error contracts are deterministic calculations and which parts may be AI-assisted summaries or estimates.
- Ensure error contracts never uses protected characteristics, inferred protected traits, or irrelevant personal information.
- Attach human-review requirements to error contracts whenever a recommendation could affect a real person, budget, staffing plan, or external output.
- Require audit logging for material changes, especially assumption edits, recommendation generation, review decisions, overrides, report exports, and outcome records.
- Expose uncertainty for error contracts: confidence, low/base/high estimates, stale data warnings, and sensitivity drivers must be visible when material.
- Provide failure behavior for missing information: defer pending more information, lower confidence, block unsafe options, or escalate to the correct reviewer.
- Make sure error contracts connects back to expected total cost, expected net value, ROI, risk-adjusted score, and break-even logic when economics are involved.

**Implementation details.**
- Create a typed object or documented artifact for error contracts; do not leave it as informal notes.
- Add validation rules so error contracts rejects impossible percentages, negative hours, missing units, stale assumptions, and unapproved strategic offsets.
- If error contracts uses retrieved context, require document-level permissions, citations, stale-source detection, and conflict-resolution behavior.
- If error contracts uses an LLM, require a versioned prompt, schema validation, repair behavior, confidence score, and Critic/Verifier review for recommendation-critical output.
- If error contracts affects costs, separate cash costs from strategic offsets such as learning value and talent-pipeline value.
- If error contracts affects deadlines, model probability of missing the deadline and business cost of delay instead of using vague urgency labels.
- If error contracts affects quality, model expected quality, error probability, review burden, rework cost, and late-detection probability.
- If error contracts affects AI use, model API usage, tool calls, orchestration, setup, retrieval, evaluation, maintenance, monitoring, privacy, and security risk.
- If error contracts affects interns, model wage, burden, onboarding, training, supervision, ramp-up, rework, equipment, licenses, mentor time, and learning value.
- If error contracts affects contractors, model procurement, onboarding, vendor management, security review, IP risk, availability risk, and contract rate.
- If error contracts affects employees, model fully loaded hourly cost, context switching, opportunity cost, domain knowledge advantage, speed, and quality.
- Provide examples for error contracts using placeholder values clearly marked as configurable assumptions.

**Validation and review checklist.**
- Can a reviewer reconstruct how error contracts influenced the recommendation?
- Are all assumptions for error contracts visible and editable by authorized users?
- Is there a hard block if error contracts introduces protected-characteristic data or automated hiring behavior?
- Does error contracts generate an audit event when changed or used in a recommendation?
- Does error contracts have a fallback state when required data is missing?
- Does error contracts include sensitivity analysis when it materially changes the ranking?
- Does error contracts preserve the separation between task economics and individual hiring decisions?
- Does error contracts make uncertainty obvious rather than burying it in a footnote?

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

- `/14_api_spec.md` identifies owners and reviewers for every material decision.
- `/14_api_spec.md` makes human-review gates impossible to miss.
- `/14_api_spec.md` separates deterministic calculation from AI-generated explanation.
- `/14_api_spec.md` includes enough detail to create implementation tickets.
- `/14_api_spec.md` includes enough detail to create tests and acceptance criteria.
- `/14_api_spec.md` includes enough detail for legal, finance, security, and AI reviewers to inspect the design.
- `/14_api_spec.md` preserves the non-negotiable rule that the system is decision support, not automated hiring.

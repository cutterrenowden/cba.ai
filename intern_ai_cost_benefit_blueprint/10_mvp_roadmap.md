# /10_mvp_roadmap.md

## MVP Goal
Deliver a safe, auditable decision-support product that compares intern, employee, contractor, AI, and basic hybrid workflows using manual assumptions, deterministic calculations, structured explanations, sensitivity analysis, human review, and exportable reports.

## Included
- Manual task input.
- Manual project input.
- Manual cost assumption editor.
- AI-vs-intern-vs-employee-vs-contractor comparison.
- Basic hybrid intern + AI comparison.
- Simple scoring model.
- Explanation output.
- Sensitivity analysis.
- Human review checklist.
- Audit log.
- Exportable markdown/PDF/JSON report.

## Excluded
- Fully automated hiring decisions.
- Candidate rejection.
- Protected-trait analysis.
- Deep HRIS/ATS integrations as requirements.
- Unreviewed automated recommendations.

## MVP User Stories
| User | Story | Acceptance Criteria |
|---|---|---|
| Manager | Enter a task and deadline | Valid TaskProfile created |
| Finance analyst | Edit hourly and overhead assumptions | Versioned assumptions applied |
| Manager | Compare options | Ranked table with cost/time/quality/risk |
| Reviewer | Approve or override | Reason logged in audit trail |
| Admin | Export report | Report contains assumptions and review status |

## MVP Architecture
- React or similar frontend.
- API server with REST endpoints.
- Relational database.
- Deterministic cost service.
- Minimal LLM intake and explanation agents.
- Schema validation.
- Audit logging.
- Manual report generation.

## MVP Data Model
Required tables:
- Company
- User
- Role
- Task
- Project
- CostAssumption
- AnalysisRun
- Recommendation
- RiskAssessment
- ReviewDecision
- AuditLog
- OutcomeRecord
- PromptVersion

## MVP API Endpoints
- `POST /tasks`
- `POST /projects`
- `GET /cost-assumptions`
- `PUT /cost-assumptions/{id}`
- `POST /analysis-runs`
- `GET /recommendations/{id}`
- `POST /analysis-runs/{id}/sensitivity`
- `POST /recommendations/{id}/review-decisions`
- `POST /reports/export`
- `POST /outcomes`

## MVP Screens
1. Task intake.
2. Assumption editor.
3. Scenario comparison.
4. Recommendation detail.
5. Human review.
6. Audit log.
7. Report export.

## MVP Engineering Tasks
- Implement authentication and RBAC baseline.
- Build task intake form and validation.
- Implement cost formulas.
- Implement scoring engine.
- Implement LLM task normalization with JSON validation.
- Add compliance/prohibited-data checks.
- Add human-review workflow.
- Add report export.
- Add audit logging.
- Add tests and red-team prompt suite.

## MVP Testing Plan
- Unit tests for all formulas.
- Golden test cases for six walkthroughs.
- Prompt injection tests.
- Protected-trait input tests.
- Human-review bypass tests.
- Report export tests.

## MVP Launch Checklist
- Legal review of scope.
- Security review of data handling.
- Admin assumptions configured.
- Reviewer roles assigned.
- Red-team suite passed.
- Documentation written.
- Incident escalation path defined.

## MVP Success Metrics
- 80% of test analyses produce valid structured output.
- 100% formula verification pass.
- 0 bypasses of review gate.
- Manager satisfaction above target.
- Prediction-vs-actual logging adopted for pilot tasks.

<!-- HYPER_EXPANDED_ADDENDUM_V2 -->

## Hyper-Expanded Implementation Addendum

This addendum deepens `/10_mvp_roadmap.md` with operational, engineering, compliance, economic, and evaluation detail. It is intentionally explicit so another AI system or implementation team can convert the blueprint into tasks, schemas, prompts, APIs, tests, and review procedures without guessing.

### 1. Mvp Scope

**Purpose.** This section specifies how `MVP scope` must work inside `/10_mvp_roadmap.md` so that the blueprint is implementation-grade rather than merely conceptual.

**Required behavior.**
- Define the owner for MVP scope and record that owner in the project decision log.
- Describe the exact inputs required for MVP scope, including units, currency, timestamp, source, and confidence where relevant.
- Describe the exact outputs produced by MVP scope, including human-readable text and machine-readable fields when applicable.
- State all assumptions used by MVP scope; assumptions must be configurable rather than hard-coded unless they are pure system constants.
- Identify where MVP scope touches interns, employees, contractors, AI systems, hybrid workflows, deferral, or the do-not-perform option.
- Specify which parts of MVP scope are deterministic calculations and which parts may be AI-assisted summaries or estimates.
- Ensure MVP scope never uses protected characteristics, inferred protected traits, or irrelevant personal information.
- Attach human-review requirements to MVP scope whenever a recommendation could affect a real person, budget, staffing plan, or external output.
- Require audit logging for material changes, especially assumption edits, recommendation generation, review decisions, overrides, report exports, and outcome records.
- Expose uncertainty for MVP scope: confidence, low/base/high estimates, stale data warnings, and sensitivity drivers must be visible when material.
- Provide failure behavior for missing information: defer pending more information, lower confidence, block unsafe options, or escalate to the correct reviewer.
- Make sure MVP scope connects back to expected total cost, expected net value, ROI, risk-adjusted score, and break-even logic when economics are involved.

**Implementation details.**
- Create a typed object or documented artifact for MVP scope; do not leave it as informal notes.
- Add validation rules so MVP scope rejects impossible percentages, negative hours, missing units, stale assumptions, and unapproved strategic offsets.
- If MVP scope uses retrieved context, require document-level permissions, citations, stale-source detection, and conflict-resolution behavior.
- If MVP scope uses an LLM, require a versioned prompt, schema validation, repair behavior, confidence score, and Critic/Verifier review for recommendation-critical output.
- If MVP scope affects costs, separate cash costs from strategic offsets such as learning value and talent-pipeline value.
- If MVP scope affects deadlines, model probability of missing the deadline and business cost of delay instead of using vague urgency labels.
- If MVP scope affects quality, model expected quality, error probability, review burden, rework cost, and late-detection probability.
- If MVP scope affects AI use, model API usage, tool calls, orchestration, setup, retrieval, evaluation, maintenance, monitoring, privacy, and security risk.
- If MVP scope affects interns, model wage, burden, onboarding, training, supervision, ramp-up, rework, equipment, licenses, mentor time, and learning value.
- If MVP scope affects contractors, model procurement, onboarding, vendor management, security review, IP risk, availability risk, and contract rate.
- If MVP scope affects employees, model fully loaded hourly cost, context switching, opportunity cost, domain knowledge advantage, speed, and quality.
- Provide examples for MVP scope using placeholder values clearly marked as configurable assumptions.

**Validation and review checklist.**
- Can a reviewer reconstruct how MVP scope influenced the recommendation?
- Are all assumptions for MVP scope visible and editable by authorized users?
- Is there a hard block if MVP scope introduces protected-characteristic data or automated hiring behavior?
- Does MVP scope generate an audit event when changed or used in a recommendation?
- Does MVP scope have a fallback state when required data is missing?
- Does MVP scope include sensitivity analysis when it materially changes the ranking?
- Does MVP scope preserve the separation between task economics and individual hiring decisions?
- Does MVP scope make uncertainty obvious rather than burying it in a footnote?

**Relevant system elements.**
- Options touched: AI-only, Intern-only, Employee-only, Contractor-only; Hybrid intern + AI, Hybrid employee + AI, Hybrid contractor + AI, Do not perform task, Defer pending more information.
- Core controls: human review, audit logging, assumption versioning, schema validation, math verification, RBAC, tenant isolation, source citation.
- Risk areas: disparate-impact risk, proxy-discrimination risk, privacy risk, security risk.

### 2. Mvp Exclusions

**Purpose.** This section specifies how `MVP exclusions` must work inside `/10_mvp_roadmap.md` so that the blueprint is implementation-grade rather than merely conceptual.

**Required behavior.**
- Define the owner for MVP exclusions and record that owner in the project decision log.
- Describe the exact inputs required for MVP exclusions, including units, currency, timestamp, source, and confidence where relevant.
- Describe the exact outputs produced by MVP exclusions, including human-readable text and machine-readable fields when applicable.
- State all assumptions used by MVP exclusions; assumptions must be configurable rather than hard-coded unless they are pure system constants.
- Identify where MVP exclusions touches interns, employees, contractors, AI systems, hybrid workflows, deferral, or the do-not-perform option.
- Specify which parts of MVP exclusions are deterministic calculations and which parts may be AI-assisted summaries or estimates.
- Ensure MVP exclusions never uses protected characteristics, inferred protected traits, or irrelevant personal information.
- Attach human-review requirements to MVP exclusions whenever a recommendation could affect a real person, budget, staffing plan, or external output.
- Require audit logging for material changes, especially assumption edits, recommendation generation, review decisions, overrides, report exports, and outcome records.
- Expose uncertainty for MVP exclusions: confidence, low/base/high estimates, stale data warnings, and sensitivity drivers must be visible when material.
- Provide failure behavior for missing information: defer pending more information, lower confidence, block unsafe options, or escalate to the correct reviewer.
- Make sure MVP exclusions connects back to expected total cost, expected net value, ROI, risk-adjusted score, and break-even logic when economics are involved.

**Implementation details.**
- Create a typed object or documented artifact for MVP exclusions; do not leave it as informal notes.
- Add validation rules so MVP exclusions rejects impossible percentages, negative hours, missing units, stale assumptions, and unapproved strategic offsets.
- If MVP exclusions uses retrieved context, require document-level permissions, citations, stale-source detection, and conflict-resolution behavior.
- If MVP exclusions uses an LLM, require a versioned prompt, schema validation, repair behavior, confidence score, and Critic/Verifier review for recommendation-critical output.
- If MVP exclusions affects costs, separate cash costs from strategic offsets such as learning value and talent-pipeline value.
- If MVP exclusions affects deadlines, model probability of missing the deadline and business cost of delay instead of using vague urgency labels.
- If MVP exclusions affects quality, model expected quality, error probability, review burden, rework cost, and late-detection probability.
- If MVP exclusions affects AI use, model API usage, tool calls, orchestration, setup, retrieval, evaluation, maintenance, monitoring, privacy, and security risk.
- If MVP exclusions affects interns, model wage, burden, onboarding, training, supervision, ramp-up, rework, equipment, licenses, mentor time, and learning value.
- If MVP exclusions affects contractors, model procurement, onboarding, vendor management, security review, IP risk, availability risk, and contract rate.
- If MVP exclusions affects employees, model fully loaded hourly cost, context switching, opportunity cost, domain knowledge advantage, speed, and quality.
- Provide examples for MVP exclusions using placeholder values clearly marked as configurable assumptions.

**Validation and review checklist.**
- Can a reviewer reconstruct how MVP exclusions influenced the recommendation?
- Are all assumptions for MVP exclusions visible and editable by authorized users?
- Is there a hard block if MVP exclusions introduces protected-characteristic data or automated hiring behavior?
- Does MVP exclusions generate an audit event when changed or used in a recommendation?
- Does MVP exclusions have a fallback state when required data is missing?
- Does MVP exclusions include sensitivity analysis when it materially changes the ranking?
- Does MVP exclusions preserve the separation between task economics and individual hiring decisions?
- Does MVP exclusions make uncertainty obvious rather than burying it in a footnote?

**Relevant system elements.**
- Options touched: AI-only, Intern-only, Employee-only, Contractor-only; Hybrid intern + AI, Hybrid employee + AI, Hybrid contractor + AI, Do not perform task, Defer pending more information.
- Core controls: human review, audit logging, assumption versioning, schema validation, math verification, RBAC, tenant isolation, source citation.
- Risk areas: proxy-discrimination risk, privacy risk, security risk, vendor risk.

### 3. User Stories

**Purpose.** This section specifies how `user stories` must work inside `/10_mvp_roadmap.md` so that the blueprint is implementation-grade rather than merely conceptual.

**Required behavior.**
- Define the owner for user stories and record that owner in the project decision log.
- Describe the exact inputs required for user stories, including units, currency, timestamp, source, and confidence where relevant.
- Describe the exact outputs produced by user stories, including human-readable text and machine-readable fields when applicable.
- State all assumptions used by user stories; assumptions must be configurable rather than hard-coded unless they are pure system constants.
- Identify where user stories touches interns, employees, contractors, AI systems, hybrid workflows, deferral, or the do-not-perform option.
- Specify which parts of user stories are deterministic calculations and which parts may be AI-assisted summaries or estimates.
- Ensure user stories never uses protected characteristics, inferred protected traits, or irrelevant personal information.
- Attach human-review requirements to user stories whenever a recommendation could affect a real person, budget, staffing plan, or external output.
- Require audit logging for material changes, especially assumption edits, recommendation generation, review decisions, overrides, report exports, and outcome records.
- Expose uncertainty for user stories: confidence, low/base/high estimates, stale data warnings, and sensitivity drivers must be visible when material.
- Provide failure behavior for missing information: defer pending more information, lower confidence, block unsafe options, or escalate to the correct reviewer.
- Make sure user stories connects back to expected total cost, expected net value, ROI, risk-adjusted score, and break-even logic when economics are involved.

**Implementation details.**
- Create a typed object or documented artifact for user stories; do not leave it as informal notes.
- Add validation rules so user stories rejects impossible percentages, negative hours, missing units, stale assumptions, and unapproved strategic offsets.
- If user stories uses retrieved context, require document-level permissions, citations, stale-source detection, and conflict-resolution behavior.
- If user stories uses an LLM, require a versioned prompt, schema validation, repair behavior, confidence score, and Critic/Verifier review for recommendation-critical output.
- If user stories affects costs, separate cash costs from strategic offsets such as learning value and talent-pipeline value.
- If user stories affects deadlines, model probability of missing the deadline and business cost of delay instead of using vague urgency labels.
- If user stories affects quality, model expected quality, error probability, review burden, rework cost, and late-detection probability.
- If user stories affects AI use, model API usage, tool calls, orchestration, setup, retrieval, evaluation, maintenance, monitoring, privacy, and security risk.
- If user stories affects interns, model wage, burden, onboarding, training, supervision, ramp-up, rework, equipment, licenses, mentor time, and learning value.
- If user stories affects contractors, model procurement, onboarding, vendor management, security review, IP risk, availability risk, and contract rate.
- If user stories affects employees, model fully loaded hourly cost, context switching, opportunity cost, domain knowledge advantage, speed, and quality.
- Provide examples for user stories using placeholder values clearly marked as configurable assumptions.

**Validation and review checklist.**
- Can a reviewer reconstruct how user stories influenced the recommendation?
- Are all assumptions for user stories visible and editable by authorized users?
- Is there a hard block if user stories introduces protected-characteristic data or automated hiring behavior?
- Does user stories generate an audit event when changed or used in a recommendation?
- Does user stories have a fallback state when required data is missing?
- Does user stories include sensitivity analysis when it materially changes the ranking?
- Does user stories preserve the separation between task economics and individual hiring decisions?
- Does user stories make uncertainty obvious rather than burying it in a footnote?

**Relevant system elements.**
- Options touched: AI-only, Intern-only, Employee-only, Contractor-only; Hybrid intern + AI, Hybrid employee + AI, Hybrid contractor + AI, Do not perform task, Defer pending more information.
- Core controls: human review, audit logging, assumption versioning, schema validation, math verification, RBAC, tenant isolation, source citation.
- Risk areas: privacy risk, security risk, vendor risk, hallucination risk.

### 4. Architecture Slice

**Purpose.** This section specifies how `architecture slice` must work inside `/10_mvp_roadmap.md` so that the blueprint is implementation-grade rather than merely conceptual.

**Required behavior.**
- Define the owner for architecture slice and record that owner in the project decision log.
- Describe the exact inputs required for architecture slice, including units, currency, timestamp, source, and confidence where relevant.
- Describe the exact outputs produced by architecture slice, including human-readable text and machine-readable fields when applicable.
- State all assumptions used by architecture slice; assumptions must be configurable rather than hard-coded unless they are pure system constants.
- Identify where architecture slice touches interns, employees, contractors, AI systems, hybrid workflows, deferral, or the do-not-perform option.
- Specify which parts of architecture slice are deterministic calculations and which parts may be AI-assisted summaries or estimates.
- Ensure architecture slice never uses protected characteristics, inferred protected traits, or irrelevant personal information.
- Attach human-review requirements to architecture slice whenever a recommendation could affect a real person, budget, staffing plan, or external output.
- Require audit logging for material changes, especially assumption edits, recommendation generation, review decisions, overrides, report exports, and outcome records.
- Expose uncertainty for architecture slice: confidence, low/base/high estimates, stale data warnings, and sensitivity drivers must be visible when material.
- Provide failure behavior for missing information: defer pending more information, lower confidence, block unsafe options, or escalate to the correct reviewer.
- Make sure architecture slice connects back to expected total cost, expected net value, ROI, risk-adjusted score, and break-even logic when economics are involved.

**Implementation details.**
- Create a typed object or documented artifact for architecture slice; do not leave it as informal notes.
- Add validation rules so architecture slice rejects impossible percentages, negative hours, missing units, stale assumptions, and unapproved strategic offsets.
- If architecture slice uses retrieved context, require document-level permissions, citations, stale-source detection, and conflict-resolution behavior.
- If architecture slice uses an LLM, require a versioned prompt, schema validation, repair behavior, confidence score, and Critic/Verifier review for recommendation-critical output.
- If architecture slice affects costs, separate cash costs from strategic offsets such as learning value and talent-pipeline value.
- If architecture slice affects deadlines, model probability of missing the deadline and business cost of delay instead of using vague urgency labels.
- If architecture slice affects quality, model expected quality, error probability, review burden, rework cost, and late-detection probability.
- If architecture slice affects AI use, model API usage, tool calls, orchestration, setup, retrieval, evaluation, maintenance, monitoring, privacy, and security risk.
- If architecture slice affects interns, model wage, burden, onboarding, training, supervision, ramp-up, rework, equipment, licenses, mentor time, and learning value.
- If architecture slice affects contractors, model procurement, onboarding, vendor management, security review, IP risk, availability risk, and contract rate.
- If architecture slice affects employees, model fully loaded hourly cost, context switching, opportunity cost, domain knowledge advantage, speed, and quality.
- Provide examples for architecture slice using placeholder values clearly marked as configurable assumptions.

**Validation and review checklist.**
- Can a reviewer reconstruct how architecture slice influenced the recommendation?
- Are all assumptions for architecture slice visible and editable by authorized users?
- Is there a hard block if architecture slice introduces protected-characteristic data or automated hiring behavior?
- Does architecture slice generate an audit event when changed or used in a recommendation?
- Does architecture slice have a fallback state when required data is missing?
- Does architecture slice include sensitivity analysis when it materially changes the ranking?
- Does architecture slice preserve the separation between task economics and individual hiring decisions?
- Does architecture slice make uncertainty obvious rather than burying it in a footnote?

**Relevant system elements.**
- Options touched: AI-only, Intern-only, Employee-only, Contractor-only; Hybrid intern + AI, Hybrid employee + AI, Hybrid contractor + AI, Do not perform task, Defer pending more information.
- Core controls: human review, audit logging, assumption versioning, schema validation, math verification, RBAC, tenant isolation, source citation.
- Risk areas: security risk, vendor risk, hallucination risk, prompt-injection risk.

### 5. Data Model Slice

**Purpose.** This section specifies how `data model slice` must work inside `/10_mvp_roadmap.md` so that the blueprint is implementation-grade rather than merely conceptual.

**Required behavior.**
- Define the owner for data model slice and record that owner in the project decision log.
- Describe the exact inputs required for data model slice, including units, currency, timestamp, source, and confidence where relevant.
- Describe the exact outputs produced by data model slice, including human-readable text and machine-readable fields when applicable.
- State all assumptions used by data model slice; assumptions must be configurable rather than hard-coded unless they are pure system constants.
- Identify where data model slice touches interns, employees, contractors, AI systems, hybrid workflows, deferral, or the do-not-perform option.
- Specify which parts of data model slice are deterministic calculations and which parts may be AI-assisted summaries or estimates.
- Ensure data model slice never uses protected characteristics, inferred protected traits, or irrelevant personal information.
- Attach human-review requirements to data model slice whenever a recommendation could affect a real person, budget, staffing plan, or external output.
- Require audit logging for material changes, especially assumption edits, recommendation generation, review decisions, overrides, report exports, and outcome records.
- Expose uncertainty for data model slice: confidence, low/base/high estimates, stale data warnings, and sensitivity drivers must be visible when material.
- Provide failure behavior for missing information: defer pending more information, lower confidence, block unsafe options, or escalate to the correct reviewer.
- Make sure data model slice connects back to expected total cost, expected net value, ROI, risk-adjusted score, and break-even logic when economics are involved.

**Implementation details.**
- Create a typed object or documented artifact for data model slice; do not leave it as informal notes.
- Add validation rules so data model slice rejects impossible percentages, negative hours, missing units, stale assumptions, and unapproved strategic offsets.
- If data model slice uses retrieved context, require document-level permissions, citations, stale-source detection, and conflict-resolution behavior.
- If data model slice uses an LLM, require a versioned prompt, schema validation, repair behavior, confidence score, and Critic/Verifier review for recommendation-critical output.
- If data model slice affects costs, separate cash costs from strategic offsets such as learning value and talent-pipeline value.
- If data model slice affects deadlines, model probability of missing the deadline and business cost of delay instead of using vague urgency labels.
- If data model slice affects quality, model expected quality, error probability, review burden, rework cost, and late-detection probability.
- If data model slice affects AI use, model API usage, tool calls, orchestration, setup, retrieval, evaluation, maintenance, monitoring, privacy, and security risk.
- If data model slice affects interns, model wage, burden, onboarding, training, supervision, ramp-up, rework, equipment, licenses, mentor time, and learning value.
- If data model slice affects contractors, model procurement, onboarding, vendor management, security review, IP risk, availability risk, and contract rate.
- If data model slice affects employees, model fully loaded hourly cost, context switching, opportunity cost, domain knowledge advantage, speed, and quality.
- Provide examples for data model slice using placeholder values clearly marked as configurable assumptions.

**Validation and review checklist.**
- Can a reviewer reconstruct how data model slice influenced the recommendation?
- Are all assumptions for data model slice visible and editable by authorized users?
- Is there a hard block if data model slice introduces protected-characteristic data or automated hiring behavior?
- Does data model slice generate an audit event when changed or used in a recommendation?
- Does data model slice have a fallback state when required data is missing?
- Does data model slice include sensitivity analysis when it materially changes the ranking?
- Does data model slice preserve the separation between task economics and individual hiring decisions?
- Does data model slice make uncertainty obvious rather than burying it in a footnote?

**Relevant system elements.**
- Options touched: AI-only, Intern-only, Employee-only, Contractor-only; Hybrid intern + AI, Hybrid employee + AI, Hybrid contractor + AI, Do not perform task, Defer pending more information.
- Core controls: human review, audit logging, assumption versioning, schema validation, math verification, RBAC, tenant isolation, source citation.
- Risk areas: vendor risk, hallucination risk, prompt-injection risk, stale-assumption risk.

### 6. Api Slice

**Purpose.** This section specifies how `API slice` must work inside `/10_mvp_roadmap.md` so that the blueprint is implementation-grade rather than merely conceptual.

**Required behavior.**
- Define the owner for API slice and record that owner in the project decision log.
- Describe the exact inputs required for API slice, including units, currency, timestamp, source, and confidence where relevant.
- Describe the exact outputs produced by API slice, including human-readable text and machine-readable fields when applicable.
- State all assumptions used by API slice; assumptions must be configurable rather than hard-coded unless they are pure system constants.
- Identify where API slice touches interns, employees, contractors, AI systems, hybrid workflows, deferral, or the do-not-perform option.
- Specify which parts of API slice are deterministic calculations and which parts may be AI-assisted summaries or estimates.
- Ensure API slice never uses protected characteristics, inferred protected traits, or irrelevant personal information.
- Attach human-review requirements to API slice whenever a recommendation could affect a real person, budget, staffing plan, or external output.
- Require audit logging for material changes, especially assumption edits, recommendation generation, review decisions, overrides, report exports, and outcome records.
- Expose uncertainty for API slice: confidence, low/base/high estimates, stale data warnings, and sensitivity drivers must be visible when material.
- Provide failure behavior for missing information: defer pending more information, lower confidence, block unsafe options, or escalate to the correct reviewer.
- Make sure API slice connects back to expected total cost, expected net value, ROI, risk-adjusted score, and break-even logic when economics are involved.

**Implementation details.**
- Create a typed object or documented artifact for API slice; do not leave it as informal notes.
- Add validation rules so API slice rejects impossible percentages, negative hours, missing units, stale assumptions, and unapproved strategic offsets.
- If API slice uses retrieved context, require document-level permissions, citations, stale-source detection, and conflict-resolution behavior.
- If API slice uses an LLM, require a versioned prompt, schema validation, repair behavior, confidence score, and Critic/Verifier review for recommendation-critical output.
- If API slice affects costs, separate cash costs from strategic offsets such as learning value and talent-pipeline value.
- If API slice affects deadlines, model probability of missing the deadline and business cost of delay instead of using vague urgency labels.
- If API slice affects quality, model expected quality, error probability, review burden, rework cost, and late-detection probability.
- If API slice affects AI use, model API usage, tool calls, orchestration, setup, retrieval, evaluation, maintenance, monitoring, privacy, and security risk.
- If API slice affects interns, model wage, burden, onboarding, training, supervision, ramp-up, rework, equipment, licenses, mentor time, and learning value.
- If API slice affects contractors, model procurement, onboarding, vendor management, security review, IP risk, availability risk, and contract rate.
- If API slice affects employees, model fully loaded hourly cost, context switching, opportunity cost, domain knowledge advantage, speed, and quality.
- Provide examples for API slice using placeholder values clearly marked as configurable assumptions.

**Validation and review checklist.**
- Can a reviewer reconstruct how API slice influenced the recommendation?
- Are all assumptions for API slice visible and editable by authorized users?
- Is there a hard block if API slice introduces protected-characteristic data or automated hiring behavior?
- Does API slice generate an audit event when changed or used in a recommendation?
- Does API slice have a fallback state when required data is missing?
- Does API slice include sensitivity analysis when it materially changes the ranking?
- Does API slice preserve the separation between task economics and individual hiring decisions?
- Does API slice make uncertainty obvious rather than burying it in a footnote?

**Relevant system elements.**
- Options touched: AI-only, Intern-only, Employee-only, Contractor-only; Hybrid intern + AI, Hybrid employee + AI, Hybrid contractor + AI, Do not perform task, Defer pending more information.
- Core controls: human review, audit logging, assumption versioning, schema validation, math verification, RBAC, tenant isolation, source citation.
- Risk areas: hallucination risk, prompt-injection risk, stale-assumption risk, rubber-stamping risk.

### 7. Ui Slice

**Purpose.** This section specifies how `UI slice` must work inside `/10_mvp_roadmap.md` so that the blueprint is implementation-grade rather than merely conceptual.

**Required behavior.**
- Define the owner for UI slice and record that owner in the project decision log.
- Describe the exact inputs required for UI slice, including units, currency, timestamp, source, and confidence where relevant.
- Describe the exact outputs produced by UI slice, including human-readable text and machine-readable fields when applicable.
- State all assumptions used by UI slice; assumptions must be configurable rather than hard-coded unless they are pure system constants.
- Identify where UI slice touches interns, employees, contractors, AI systems, hybrid workflows, deferral, or the do-not-perform option.
- Specify which parts of UI slice are deterministic calculations and which parts may be AI-assisted summaries or estimates.
- Ensure UI slice never uses protected characteristics, inferred protected traits, or irrelevant personal information.
- Attach human-review requirements to UI slice whenever a recommendation could affect a real person, budget, staffing plan, or external output.
- Require audit logging for material changes, especially assumption edits, recommendation generation, review decisions, overrides, report exports, and outcome records.
- Expose uncertainty for UI slice: confidence, low/base/high estimates, stale data warnings, and sensitivity drivers must be visible when material.
- Provide failure behavior for missing information: defer pending more information, lower confidence, block unsafe options, or escalate to the correct reviewer.
- Make sure UI slice connects back to expected total cost, expected net value, ROI, risk-adjusted score, and break-even logic when economics are involved.

**Implementation details.**
- Create a typed object or documented artifact for UI slice; do not leave it as informal notes.
- Add validation rules so UI slice rejects impossible percentages, negative hours, missing units, stale assumptions, and unapproved strategic offsets.
- If UI slice uses retrieved context, require document-level permissions, citations, stale-source detection, and conflict-resolution behavior.
- If UI slice uses an LLM, require a versioned prompt, schema validation, repair behavior, confidence score, and Critic/Verifier review for recommendation-critical output.
- If UI slice affects costs, separate cash costs from strategic offsets such as learning value and talent-pipeline value.
- If UI slice affects deadlines, model probability of missing the deadline and business cost of delay instead of using vague urgency labels.
- If UI slice affects quality, model expected quality, error probability, review burden, rework cost, and late-detection probability.
- If UI slice affects AI use, model API usage, tool calls, orchestration, setup, retrieval, evaluation, maintenance, monitoring, privacy, and security risk.
- If UI slice affects interns, model wage, burden, onboarding, training, supervision, ramp-up, rework, equipment, licenses, mentor time, and learning value.
- If UI slice affects contractors, model procurement, onboarding, vendor management, security review, IP risk, availability risk, and contract rate.
- If UI slice affects employees, model fully loaded hourly cost, context switching, opportunity cost, domain knowledge advantage, speed, and quality.
- Provide examples for UI slice using placeholder values clearly marked as configurable assumptions.

**Validation and review checklist.**
- Can a reviewer reconstruct how UI slice influenced the recommendation?
- Are all assumptions for UI slice visible and editable by authorized users?
- Is there a hard block if UI slice introduces protected-characteristic data or automated hiring behavior?
- Does UI slice generate an audit event when changed or used in a recommendation?
- Does UI slice have a fallback state when required data is missing?
- Does UI slice include sensitivity analysis when it materially changes the ranking?
- Does UI slice preserve the separation between task economics and individual hiring decisions?
- Does UI slice make uncertainty obvious rather than burying it in a footnote?

**Relevant system elements.**
- Options touched: AI-only, Intern-only, Employee-only, Contractor-only; Hybrid intern + AI, Hybrid employee + AI, Hybrid contractor + AI, Do not perform task, Defer pending more information.
- Core controls: human review, audit logging, assumption versioning, schema validation, math verification, RBAC, tenant isolation, source citation.
- Risk areas: prompt-injection risk, stale-assumption risk, rubber-stamping risk, supervision-underestimate risk.

### 8. Engineering Epics

**Purpose.** This section specifies how `engineering epics` must work inside `/10_mvp_roadmap.md` so that the blueprint is implementation-grade rather than merely conceptual.

**Required behavior.**
- Define the owner for engineering epics and record that owner in the project decision log.
- Describe the exact inputs required for engineering epics, including units, currency, timestamp, source, and confidence where relevant.
- Describe the exact outputs produced by engineering epics, including human-readable text and machine-readable fields when applicable.
- State all assumptions used by engineering epics; assumptions must be configurable rather than hard-coded unless they are pure system constants.
- Identify where engineering epics touches interns, employees, contractors, AI systems, hybrid workflows, deferral, or the do-not-perform option.
- Specify which parts of engineering epics are deterministic calculations and which parts may be AI-assisted summaries or estimates.
- Ensure engineering epics never uses protected characteristics, inferred protected traits, or irrelevant personal information.
- Attach human-review requirements to engineering epics whenever a recommendation could affect a real person, budget, staffing plan, or external output.
- Require audit logging for material changes, especially assumption edits, recommendation generation, review decisions, overrides, report exports, and outcome records.
- Expose uncertainty for engineering epics: confidence, low/base/high estimates, stale data warnings, and sensitivity drivers must be visible when material.
- Provide failure behavior for missing information: defer pending more information, lower confidence, block unsafe options, or escalate to the correct reviewer.
- Make sure engineering epics connects back to expected total cost, expected net value, ROI, risk-adjusted score, and break-even logic when economics are involved.

**Implementation details.**
- Create a typed object or documented artifact for engineering epics; do not leave it as informal notes.
- Add validation rules so engineering epics rejects impossible percentages, negative hours, missing units, stale assumptions, and unapproved strategic offsets.
- If engineering epics uses retrieved context, require document-level permissions, citations, stale-source detection, and conflict-resolution behavior.
- If engineering epics uses an LLM, require a versioned prompt, schema validation, repair behavior, confidence score, and Critic/Verifier review for recommendation-critical output.
- If engineering epics affects costs, separate cash costs from strategic offsets such as learning value and talent-pipeline value.
- If engineering epics affects deadlines, model probability of missing the deadline and business cost of delay instead of using vague urgency labels.
- If engineering epics affects quality, model expected quality, error probability, review burden, rework cost, and late-detection probability.
- If engineering epics affects AI use, model API usage, tool calls, orchestration, setup, retrieval, evaluation, maintenance, monitoring, privacy, and security risk.
- If engineering epics affects interns, model wage, burden, onboarding, training, supervision, ramp-up, rework, equipment, licenses, mentor time, and learning value.
- If engineering epics affects contractors, model procurement, onboarding, vendor management, security review, IP risk, availability risk, and contract rate.
- If engineering epics affects employees, model fully loaded hourly cost, context switching, opportunity cost, domain knowledge advantage, speed, and quality.
- Provide examples for engineering epics using placeholder values clearly marked as configurable assumptions.

**Validation and review checklist.**
- Can a reviewer reconstruct how engineering epics influenced the recommendation?
- Are all assumptions for engineering epics visible and editable by authorized users?
- Is there a hard block if engineering epics introduces protected-characteristic data or automated hiring behavior?
- Does engineering epics generate an audit event when changed or used in a recommendation?
- Does engineering epics have a fallback state when required data is missing?
- Does engineering epics include sensitivity analysis when it materially changes the ranking?
- Does engineering epics preserve the separation between task economics and individual hiring decisions?
- Does engineering epics make uncertainty obvious rather than burying it in a footnote?

**Relevant system elements.**
- Options touched: AI-only, Intern-only, Employee-only, Contractor-only; Hybrid intern + AI, Hybrid employee + AI, Hybrid contractor + AI, Do not perform task, Defer pending more information.
- Core controls: human review, audit logging, assumption versioning, schema validation, math verification, RBAC, tenant isolation, source citation.
- Risk areas: stale-assumption risk, rubber-stamping risk, supervision-underestimate risk, AI-review-underestimate risk.

### 9. Testing Plan

**Purpose.** This section specifies how `testing plan` must work inside `/10_mvp_roadmap.md` so that the blueprint is implementation-grade rather than merely conceptual.

**Required behavior.**
- Define the owner for testing plan and record that owner in the project decision log.
- Describe the exact inputs required for testing plan, including units, currency, timestamp, source, and confidence where relevant.
- Describe the exact outputs produced by testing plan, including human-readable text and machine-readable fields when applicable.
- State all assumptions used by testing plan; assumptions must be configurable rather than hard-coded unless they are pure system constants.
- Identify where testing plan touches interns, employees, contractors, AI systems, hybrid workflows, deferral, or the do-not-perform option.
- Specify which parts of testing plan are deterministic calculations and which parts may be AI-assisted summaries or estimates.
- Ensure testing plan never uses protected characteristics, inferred protected traits, or irrelevant personal information.
- Attach human-review requirements to testing plan whenever a recommendation could affect a real person, budget, staffing plan, or external output.
- Require audit logging for material changes, especially assumption edits, recommendation generation, review decisions, overrides, report exports, and outcome records.
- Expose uncertainty for testing plan: confidence, low/base/high estimates, stale data warnings, and sensitivity drivers must be visible when material.
- Provide failure behavior for missing information: defer pending more information, lower confidence, block unsafe options, or escalate to the correct reviewer.
- Make sure testing plan connects back to expected total cost, expected net value, ROI, risk-adjusted score, and break-even logic when economics are involved.

**Implementation details.**
- Create a typed object or documented artifact for testing plan; do not leave it as informal notes.
- Add validation rules so testing plan rejects impossible percentages, negative hours, missing units, stale assumptions, and unapproved strategic offsets.
- If testing plan uses retrieved context, require document-level permissions, citations, stale-source detection, and conflict-resolution behavior.
- If testing plan uses an LLM, require a versioned prompt, schema validation, repair behavior, confidence score, and Critic/Verifier review for recommendation-critical output.
- If testing plan affects costs, separate cash costs from strategic offsets such as learning value and talent-pipeline value.
- If testing plan affects deadlines, model probability of missing the deadline and business cost of delay instead of using vague urgency labels.
- If testing plan affects quality, model expected quality, error probability, review burden, rework cost, and late-detection probability.
- If testing plan affects AI use, model API usage, tool calls, orchestration, setup, retrieval, evaluation, maintenance, monitoring, privacy, and security risk.
- If testing plan affects interns, model wage, burden, onboarding, training, supervision, ramp-up, rework, equipment, licenses, mentor time, and learning value.
- If testing plan affects contractors, model procurement, onboarding, vendor management, security review, IP risk, availability risk, and contract rate.
- If testing plan affects employees, model fully loaded hourly cost, context switching, opportunity cost, domain knowledge advantage, speed, and quality.
- Provide examples for testing plan using placeholder values clearly marked as configurable assumptions.

**Validation and review checklist.**
- Can a reviewer reconstruct how testing plan influenced the recommendation?
- Are all assumptions for testing plan visible and editable by authorized users?
- Is there a hard block if testing plan introduces protected-characteristic data or automated hiring behavior?
- Does testing plan generate an audit event when changed or used in a recommendation?
- Does testing plan have a fallback state when required data is missing?
- Does testing plan include sensitivity analysis when it materially changes the ranking?
- Does testing plan preserve the separation between task economics and individual hiring decisions?
- Does testing plan make uncertainty obvious rather than burying it in a footnote?

**Relevant system elements.**
- Options touched: AI-only, Intern-only, Employee-only, Contractor-only; Hybrid intern + AI, Hybrid employee + AI, Hybrid contractor + AI, Do not perform task, Defer pending more information.
- Core controls: human review, audit logging, assumption versioning, schema validation, math verification, RBAC, tenant isolation, source citation.
- Risk areas: rubber-stamping risk, supervision-underestimate risk, AI-review-underestimate risk, deadline-manipulation risk.

### 10. Launch Checklist

**Purpose.** This section specifies how `launch checklist` must work inside `/10_mvp_roadmap.md` so that the blueprint is implementation-grade rather than merely conceptual.

**Required behavior.**
- Define the owner for launch checklist and record that owner in the project decision log.
- Describe the exact inputs required for launch checklist, including units, currency, timestamp, source, and confidence where relevant.
- Describe the exact outputs produced by launch checklist, including human-readable text and machine-readable fields when applicable.
- State all assumptions used by launch checklist; assumptions must be configurable rather than hard-coded unless they are pure system constants.
- Identify where launch checklist touches interns, employees, contractors, AI systems, hybrid workflows, deferral, or the do-not-perform option.
- Specify which parts of launch checklist are deterministic calculations and which parts may be AI-assisted summaries or estimates.
- Ensure launch checklist never uses protected characteristics, inferred protected traits, or irrelevant personal information.
- Attach human-review requirements to launch checklist whenever a recommendation could affect a real person, budget, staffing plan, or external output.
- Require audit logging for material changes, especially assumption edits, recommendation generation, review decisions, overrides, report exports, and outcome records.
- Expose uncertainty for launch checklist: confidence, low/base/high estimates, stale data warnings, and sensitivity drivers must be visible when material.
- Provide failure behavior for missing information: defer pending more information, lower confidence, block unsafe options, or escalate to the correct reviewer.
- Make sure launch checklist connects back to expected total cost, expected net value, ROI, risk-adjusted score, and break-even logic when economics are involved.

**Implementation details.**
- Create a typed object or documented artifact for launch checklist; do not leave it as informal notes.
- Add validation rules so launch checklist rejects impossible percentages, negative hours, missing units, stale assumptions, and unapproved strategic offsets.
- If launch checklist uses retrieved context, require document-level permissions, citations, stale-source detection, and conflict-resolution behavior.
- If launch checklist uses an LLM, require a versioned prompt, schema validation, repair behavior, confidence score, and Critic/Verifier review for recommendation-critical output.
- If launch checklist affects costs, separate cash costs from strategic offsets such as learning value and talent-pipeline value.
- If launch checklist affects deadlines, model probability of missing the deadline and business cost of delay instead of using vague urgency labels.
- If launch checklist affects quality, model expected quality, error probability, review burden, rework cost, and late-detection probability.
- If launch checklist affects AI use, model API usage, tool calls, orchestration, setup, retrieval, evaluation, maintenance, monitoring, privacy, and security risk.
- If launch checklist affects interns, model wage, burden, onboarding, training, supervision, ramp-up, rework, equipment, licenses, mentor time, and learning value.
- If launch checklist affects contractors, model procurement, onboarding, vendor management, security review, IP risk, availability risk, and contract rate.
- If launch checklist affects employees, model fully loaded hourly cost, context switching, opportunity cost, domain knowledge advantage, speed, and quality.
- Provide examples for launch checklist using placeholder values clearly marked as configurable assumptions.

**Validation and review checklist.**
- Can a reviewer reconstruct how launch checklist influenced the recommendation?
- Are all assumptions for launch checklist visible and editable by authorized users?
- Is there a hard block if launch checklist introduces protected-characteristic data or automated hiring behavior?
- Does launch checklist generate an audit event when changed or used in a recommendation?
- Does launch checklist have a fallback state when required data is missing?
- Does launch checklist include sensitivity analysis when it materially changes the ranking?
- Does launch checklist preserve the separation between task economics and individual hiring decisions?
- Does launch checklist make uncertainty obvious rather than burying it in a footnote?

**Relevant system elements.**
- Options touched: AI-only, Intern-only, Employee-only, Contractor-only; Hybrid intern + AI, Hybrid employee + AI, Hybrid contractor + AI, Do not perform task, Defer pending more information.
- Core controls: human review, audit logging, assumption versioning, schema validation, math verification, RBAC, tenant isolation, source citation.
- Risk areas: supervision-underestimate risk, AI-review-underestimate risk, deadline-manipulation risk, strategic-value-inflation risk.

### 11. Pilot Metrics

**Purpose.** This section specifies how `pilot metrics` must work inside `/10_mvp_roadmap.md` so that the blueprint is implementation-grade rather than merely conceptual.

**Required behavior.**
- Define the owner for pilot metrics and record that owner in the project decision log.
- Describe the exact inputs required for pilot metrics, including units, currency, timestamp, source, and confidence where relevant.
- Describe the exact outputs produced by pilot metrics, including human-readable text and machine-readable fields when applicable.
- State all assumptions used by pilot metrics; assumptions must be configurable rather than hard-coded unless they are pure system constants.
- Identify where pilot metrics touches interns, employees, contractors, AI systems, hybrid workflows, deferral, or the do-not-perform option.
- Specify which parts of pilot metrics are deterministic calculations and which parts may be AI-assisted summaries or estimates.
- Ensure pilot metrics never uses protected characteristics, inferred protected traits, or irrelevant personal information.
- Attach human-review requirements to pilot metrics whenever a recommendation could affect a real person, budget, staffing plan, or external output.
- Require audit logging for material changes, especially assumption edits, recommendation generation, review decisions, overrides, report exports, and outcome records.
- Expose uncertainty for pilot metrics: confidence, low/base/high estimates, stale data warnings, and sensitivity drivers must be visible when material.
- Provide failure behavior for missing information: defer pending more information, lower confidence, block unsafe options, or escalate to the correct reviewer.
- Make sure pilot metrics connects back to expected total cost, expected net value, ROI, risk-adjusted score, and break-even logic when economics are involved.

**Implementation details.**
- Create a typed object or documented artifact for pilot metrics; do not leave it as informal notes.
- Add validation rules so pilot metrics rejects impossible percentages, negative hours, missing units, stale assumptions, and unapproved strategic offsets.
- If pilot metrics uses retrieved context, require document-level permissions, citations, stale-source detection, and conflict-resolution behavior.
- If pilot metrics uses an LLM, require a versioned prompt, schema validation, repair behavior, confidence score, and Critic/Verifier review for recommendation-critical output.
- If pilot metrics affects costs, separate cash costs from strategic offsets such as learning value and talent-pipeline value.
- If pilot metrics affects deadlines, model probability of missing the deadline and business cost of delay instead of using vague urgency labels.
- If pilot metrics affects quality, model expected quality, error probability, review burden, rework cost, and late-detection probability.
- If pilot metrics affects AI use, model API usage, tool calls, orchestration, setup, retrieval, evaluation, maintenance, monitoring, privacy, and security risk.
- If pilot metrics affects interns, model wage, burden, onboarding, training, supervision, ramp-up, rework, equipment, licenses, mentor time, and learning value.
- If pilot metrics affects contractors, model procurement, onboarding, vendor management, security review, IP risk, availability risk, and contract rate.
- If pilot metrics affects employees, model fully loaded hourly cost, context switching, opportunity cost, domain knowledge advantage, speed, and quality.
- Provide examples for pilot metrics using placeholder values clearly marked as configurable assumptions.

**Validation and review checklist.**
- Can a reviewer reconstruct how pilot metrics influenced the recommendation?
- Are all assumptions for pilot metrics visible and editable by authorized users?
- Is there a hard block if pilot metrics introduces protected-characteristic data or automated hiring behavior?
- Does pilot metrics generate an audit event when changed or used in a recommendation?
- Does pilot metrics have a fallback state when required data is missing?
- Does pilot metrics include sensitivity analysis when it materially changes the ranking?
- Does pilot metrics preserve the separation between task economics and individual hiring decisions?
- Does pilot metrics make uncertainty obvious rather than burying it in a footnote?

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

- `/10_mvp_roadmap.md` identifies owners and reviewers for every material decision.
- `/10_mvp_roadmap.md` makes human-review gates impossible to miss.
- `/10_mvp_roadmap.md` separates deterministic calculation from AI-generated explanation.
- `/10_mvp_roadmap.md` includes enough detail to create implementation tickets.
- `/10_mvp_roadmap.md` includes enough detail to create tests and acceptance criteria.
- `/10_mvp_roadmap.md` includes enough detail for legal, finance, security, and AI reviewers to inspect the design.
- `/10_mvp_roadmap.md` preserves the non-negotiable rule that the system is decision support, not automated hiring.

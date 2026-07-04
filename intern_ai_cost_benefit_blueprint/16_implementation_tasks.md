# /16_implementation_tasks.md

## Work Breakdown
### Product and Compliance
- Define approved use cases.
- Define prohibited use cases.
- Draft human-review policy.
- Draft protected-data and proxy-data policy.
- Obtain legal review for pilot.

### Backend
- Implement entity models and migrations.
- Implement auth and RBAC.
- Implement task/project CRUD.
- Implement cost assumptions CRUD and versioning.
- Implement deterministic cost service.
- Implement scoring and ranking service.
- Implement sensitivity engine.
- Implement audit logging.
- Implement review decision workflow.
- Implement report generation.

### AI Layer
- Implement prompt registry.
- Implement Task Intake Agent.
- Implement estimator agents.
- Implement critic/verifier.
- Implement schema validation and retry.
- Implement prompt injection detection.
- Implement source citation handling.

### Frontend
- Build task intake form.
- Build assumption editor.
- Build comparison dashboard.
- Build recommendation page.
- Build human-review queue.
- Build audit viewer.
- Build export flow.

### Security
- Tenant isolation tests.
- Encryption configuration.
- Secrets management.
- Access logging.
- Incident response runbook.

### Evaluation
- Formula unit tests.
- Golden scenario tests.
- Red-team prompt tests.
- Structured-output tests.
- Human-review bypass tests.
- Load tests.

## Milestones
| Milestone | Exit Criteria |
|---|---|
| M1 Data + formulas | Cost service verified |
| M2 Manual MVP | User can run full analysis manually |
| M3 AI intake | Task profiles generated and validated |
| M4 Review workflow | Review and override logged |
| M5 Pilot ready | Red-team and legal review complete |

<!-- HYPER_EXPANDED_ADDENDUM_V2 -->

## Hyper-Expanded Implementation Addendum

This addendum deepens `/16_implementation_tasks.md` with operational, engineering, compliance, economic, and evaluation detail. It is intentionally explicit so another AI system or implementation team can convert the blueprint into tasks, schemas, prompts, APIs, tests, and review procedures without guessing.

### 1. Engineering Epics

**Purpose.** This section specifies how `engineering epics` must work inside `/16_implementation_tasks.md` so that the blueprint is implementation-grade rather than merely conceptual.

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
- Risk areas: disparate-impact risk, proxy-discrimination risk, privacy risk, security risk.

### 2. Backend Tasks

**Purpose.** This section specifies how `backend tasks` must work inside `/16_implementation_tasks.md` so that the blueprint is implementation-grade rather than merely conceptual.

**Required behavior.**
- Define the owner for backend tasks and record that owner in the project decision log.
- Describe the exact inputs required for backend tasks, including units, currency, timestamp, source, and confidence where relevant.
- Describe the exact outputs produced by backend tasks, including human-readable text and machine-readable fields when applicable.
- State all assumptions used by backend tasks; assumptions must be configurable rather than hard-coded unless they are pure system constants.
- Identify where backend tasks touches interns, employees, contractors, AI systems, hybrid workflows, deferral, or the do-not-perform option.
- Specify which parts of backend tasks are deterministic calculations and which parts may be AI-assisted summaries or estimates.
- Ensure backend tasks never uses protected characteristics, inferred protected traits, or irrelevant personal information.
- Attach human-review requirements to backend tasks whenever a recommendation could affect a real person, budget, staffing plan, or external output.
- Require audit logging for material changes, especially assumption edits, recommendation generation, review decisions, overrides, report exports, and outcome records.
- Expose uncertainty for backend tasks: confidence, low/base/high estimates, stale data warnings, and sensitivity drivers must be visible when material.
- Provide failure behavior for missing information: defer pending more information, lower confidence, block unsafe options, or escalate to the correct reviewer.
- Make sure backend tasks connects back to expected total cost, expected net value, ROI, risk-adjusted score, and break-even logic when economics are involved.

**Implementation details.**
- Create a typed object or documented artifact for backend tasks; do not leave it as informal notes.
- Add validation rules so backend tasks rejects impossible percentages, negative hours, missing units, stale assumptions, and unapproved strategic offsets.
- If backend tasks uses retrieved context, require document-level permissions, citations, stale-source detection, and conflict-resolution behavior.
- If backend tasks uses an LLM, require a versioned prompt, schema validation, repair behavior, confidence score, and Critic/Verifier review for recommendation-critical output.
- If backend tasks affects costs, separate cash costs from strategic offsets such as learning value and talent-pipeline value.
- If backend tasks affects deadlines, model probability of missing the deadline and business cost of delay instead of using vague urgency labels.
- If backend tasks affects quality, model expected quality, error probability, review burden, rework cost, and late-detection probability.
- If backend tasks affects AI use, model API usage, tool calls, orchestration, setup, retrieval, evaluation, maintenance, monitoring, privacy, and security risk.
- If backend tasks affects interns, model wage, burden, onboarding, training, supervision, ramp-up, rework, equipment, licenses, mentor time, and learning value.
- If backend tasks affects contractors, model procurement, onboarding, vendor management, security review, IP risk, availability risk, and contract rate.
- If backend tasks affects employees, model fully loaded hourly cost, context switching, opportunity cost, domain knowledge advantage, speed, and quality.
- Provide examples for backend tasks using placeholder values clearly marked as configurable assumptions.

**Validation and review checklist.**
- Can a reviewer reconstruct how backend tasks influenced the recommendation?
- Are all assumptions for backend tasks visible and editable by authorized users?
- Is there a hard block if backend tasks introduces protected-characteristic data or automated hiring behavior?
- Does backend tasks generate an audit event when changed or used in a recommendation?
- Does backend tasks have a fallback state when required data is missing?
- Does backend tasks include sensitivity analysis when it materially changes the ranking?
- Does backend tasks preserve the separation between task economics and individual hiring decisions?
- Does backend tasks make uncertainty obvious rather than burying it in a footnote?

**Relevant system elements.**
- Options touched: AI-only, Intern-only, Employee-only, Contractor-only; Hybrid intern + AI, Hybrid employee + AI, Hybrid contractor + AI, Do not perform task, Defer pending more information.
- Core controls: human review, audit logging, assumption versioning, schema validation, math verification, RBAC, tenant isolation, source citation.
- Risk areas: proxy-discrimination risk, privacy risk, security risk, vendor risk.

### 3. Frontend Tasks

**Purpose.** This section specifies how `frontend tasks` must work inside `/16_implementation_tasks.md` so that the blueprint is implementation-grade rather than merely conceptual.

**Required behavior.**
- Define the owner for frontend tasks and record that owner in the project decision log.
- Describe the exact inputs required for frontend tasks, including units, currency, timestamp, source, and confidence where relevant.
- Describe the exact outputs produced by frontend tasks, including human-readable text and machine-readable fields when applicable.
- State all assumptions used by frontend tasks; assumptions must be configurable rather than hard-coded unless they are pure system constants.
- Identify where frontend tasks touches interns, employees, contractors, AI systems, hybrid workflows, deferral, or the do-not-perform option.
- Specify which parts of frontend tasks are deterministic calculations and which parts may be AI-assisted summaries or estimates.
- Ensure frontend tasks never uses protected characteristics, inferred protected traits, or irrelevant personal information.
- Attach human-review requirements to frontend tasks whenever a recommendation could affect a real person, budget, staffing plan, or external output.
- Require audit logging for material changes, especially assumption edits, recommendation generation, review decisions, overrides, report exports, and outcome records.
- Expose uncertainty for frontend tasks: confidence, low/base/high estimates, stale data warnings, and sensitivity drivers must be visible when material.
- Provide failure behavior for missing information: defer pending more information, lower confidence, block unsafe options, or escalate to the correct reviewer.
- Make sure frontend tasks connects back to expected total cost, expected net value, ROI, risk-adjusted score, and break-even logic when economics are involved.

**Implementation details.**
- Create a typed object or documented artifact for frontend tasks; do not leave it as informal notes.
- Add validation rules so frontend tasks rejects impossible percentages, negative hours, missing units, stale assumptions, and unapproved strategic offsets.
- If frontend tasks uses retrieved context, require document-level permissions, citations, stale-source detection, and conflict-resolution behavior.
- If frontend tasks uses an LLM, require a versioned prompt, schema validation, repair behavior, confidence score, and Critic/Verifier review for recommendation-critical output.
- If frontend tasks affects costs, separate cash costs from strategic offsets such as learning value and talent-pipeline value.
- If frontend tasks affects deadlines, model probability of missing the deadline and business cost of delay instead of using vague urgency labels.
- If frontend tasks affects quality, model expected quality, error probability, review burden, rework cost, and late-detection probability.
- If frontend tasks affects AI use, model API usage, tool calls, orchestration, setup, retrieval, evaluation, maintenance, monitoring, privacy, and security risk.
- If frontend tasks affects interns, model wage, burden, onboarding, training, supervision, ramp-up, rework, equipment, licenses, mentor time, and learning value.
- If frontend tasks affects contractors, model procurement, onboarding, vendor management, security review, IP risk, availability risk, and contract rate.
- If frontend tasks affects employees, model fully loaded hourly cost, context switching, opportunity cost, domain knowledge advantage, speed, and quality.
- Provide examples for frontend tasks using placeholder values clearly marked as configurable assumptions.

**Validation and review checklist.**
- Can a reviewer reconstruct how frontend tasks influenced the recommendation?
- Are all assumptions for frontend tasks visible and editable by authorized users?
- Is there a hard block if frontend tasks introduces protected-characteristic data or automated hiring behavior?
- Does frontend tasks generate an audit event when changed or used in a recommendation?
- Does frontend tasks have a fallback state when required data is missing?
- Does frontend tasks include sensitivity analysis when it materially changes the ranking?
- Does frontend tasks preserve the separation between task economics and individual hiring decisions?
- Does frontend tasks make uncertainty obvious rather than burying it in a footnote?

**Relevant system elements.**
- Options touched: AI-only, Intern-only, Employee-only, Contractor-only; Hybrid intern + AI, Hybrid employee + AI, Hybrid contractor + AI, Do not perform task, Defer pending more information.
- Core controls: human review, audit logging, assumption versioning, schema validation, math verification, RBAC, tenant isolation, source citation.
- Risk areas: privacy risk, security risk, vendor risk, hallucination risk.

### 4. Ai Tasks

**Purpose.** This section specifies how `AI tasks` must work inside `/16_implementation_tasks.md` so that the blueprint is implementation-grade rather than merely conceptual.

**Required behavior.**
- Define the owner for AI tasks and record that owner in the project decision log.
- Describe the exact inputs required for AI tasks, including units, currency, timestamp, source, and confidence where relevant.
- Describe the exact outputs produced by AI tasks, including human-readable text and machine-readable fields when applicable.
- State all assumptions used by AI tasks; assumptions must be configurable rather than hard-coded unless they are pure system constants.
- Identify where AI tasks touches interns, employees, contractors, AI systems, hybrid workflows, deferral, or the do-not-perform option.
- Specify which parts of AI tasks are deterministic calculations and which parts may be AI-assisted summaries or estimates.
- Ensure AI tasks never uses protected characteristics, inferred protected traits, or irrelevant personal information.
- Attach human-review requirements to AI tasks whenever a recommendation could affect a real person, budget, staffing plan, or external output.
- Require audit logging for material changes, especially assumption edits, recommendation generation, review decisions, overrides, report exports, and outcome records.
- Expose uncertainty for AI tasks: confidence, low/base/high estimates, stale data warnings, and sensitivity drivers must be visible when material.
- Provide failure behavior for missing information: defer pending more information, lower confidence, block unsafe options, or escalate to the correct reviewer.
- Make sure AI tasks connects back to expected total cost, expected net value, ROI, risk-adjusted score, and break-even logic when economics are involved.

**Implementation details.**
- Create a typed object or documented artifact for AI tasks; do not leave it as informal notes.
- Add validation rules so AI tasks rejects impossible percentages, negative hours, missing units, stale assumptions, and unapproved strategic offsets.
- If AI tasks uses retrieved context, require document-level permissions, citations, stale-source detection, and conflict-resolution behavior.
- If AI tasks uses an LLM, require a versioned prompt, schema validation, repair behavior, confidence score, and Critic/Verifier review for recommendation-critical output.
- If AI tasks affects costs, separate cash costs from strategic offsets such as learning value and talent-pipeline value.
- If AI tasks affects deadlines, model probability of missing the deadline and business cost of delay instead of using vague urgency labels.
- If AI tasks affects quality, model expected quality, error probability, review burden, rework cost, and late-detection probability.
- If AI tasks affects AI use, model API usage, tool calls, orchestration, setup, retrieval, evaluation, maintenance, monitoring, privacy, and security risk.
- If AI tasks affects interns, model wage, burden, onboarding, training, supervision, ramp-up, rework, equipment, licenses, mentor time, and learning value.
- If AI tasks affects contractors, model procurement, onboarding, vendor management, security review, IP risk, availability risk, and contract rate.
- If AI tasks affects employees, model fully loaded hourly cost, context switching, opportunity cost, domain knowledge advantage, speed, and quality.
- Provide examples for AI tasks using placeholder values clearly marked as configurable assumptions.

**Validation and review checklist.**
- Can a reviewer reconstruct how AI tasks influenced the recommendation?
- Are all assumptions for AI tasks visible and editable by authorized users?
- Is there a hard block if AI tasks introduces protected-characteristic data or automated hiring behavior?
- Does AI tasks generate an audit event when changed or used in a recommendation?
- Does AI tasks have a fallback state when required data is missing?
- Does AI tasks include sensitivity analysis when it materially changes the ranking?
- Does AI tasks preserve the separation between task economics and individual hiring decisions?
- Does AI tasks make uncertainty obvious rather than burying it in a footnote?

**Relevant system elements.**
- Options touched: AI-only, Intern-only, Employee-only, Contractor-only; Hybrid intern + AI, Hybrid employee + AI, Hybrid contractor + AI, Do not perform task, Defer pending more information.
- Core controls: human review, audit logging, assumption versioning, schema validation, math verification, RBAC, tenant isolation, source citation.
- Risk areas: security risk, vendor risk, hallucination risk, prompt-injection risk.

### 5. Data Tasks

**Purpose.** This section specifies how `data tasks` must work inside `/16_implementation_tasks.md` so that the blueprint is implementation-grade rather than merely conceptual.

**Required behavior.**
- Define the owner for data tasks and record that owner in the project decision log.
- Describe the exact inputs required for data tasks, including units, currency, timestamp, source, and confidence where relevant.
- Describe the exact outputs produced by data tasks, including human-readable text and machine-readable fields when applicable.
- State all assumptions used by data tasks; assumptions must be configurable rather than hard-coded unless they are pure system constants.
- Identify where data tasks touches interns, employees, contractors, AI systems, hybrid workflows, deferral, or the do-not-perform option.
- Specify which parts of data tasks are deterministic calculations and which parts may be AI-assisted summaries or estimates.
- Ensure data tasks never uses protected characteristics, inferred protected traits, or irrelevant personal information.
- Attach human-review requirements to data tasks whenever a recommendation could affect a real person, budget, staffing plan, or external output.
- Require audit logging for material changes, especially assumption edits, recommendation generation, review decisions, overrides, report exports, and outcome records.
- Expose uncertainty for data tasks: confidence, low/base/high estimates, stale data warnings, and sensitivity drivers must be visible when material.
- Provide failure behavior for missing information: defer pending more information, lower confidence, block unsafe options, or escalate to the correct reviewer.
- Make sure data tasks connects back to expected total cost, expected net value, ROI, risk-adjusted score, and break-even logic when economics are involved.

**Implementation details.**
- Create a typed object or documented artifact for data tasks; do not leave it as informal notes.
- Add validation rules so data tasks rejects impossible percentages, negative hours, missing units, stale assumptions, and unapproved strategic offsets.
- If data tasks uses retrieved context, require document-level permissions, citations, stale-source detection, and conflict-resolution behavior.
- If data tasks uses an LLM, require a versioned prompt, schema validation, repair behavior, confidence score, and Critic/Verifier review for recommendation-critical output.
- If data tasks affects costs, separate cash costs from strategic offsets such as learning value and talent-pipeline value.
- If data tasks affects deadlines, model probability of missing the deadline and business cost of delay instead of using vague urgency labels.
- If data tasks affects quality, model expected quality, error probability, review burden, rework cost, and late-detection probability.
- If data tasks affects AI use, model API usage, tool calls, orchestration, setup, retrieval, evaluation, maintenance, monitoring, privacy, and security risk.
- If data tasks affects interns, model wage, burden, onboarding, training, supervision, ramp-up, rework, equipment, licenses, mentor time, and learning value.
- If data tasks affects contractors, model procurement, onboarding, vendor management, security review, IP risk, availability risk, and contract rate.
- If data tasks affects employees, model fully loaded hourly cost, context switching, opportunity cost, domain knowledge advantage, speed, and quality.
- Provide examples for data tasks using placeholder values clearly marked as configurable assumptions.

**Validation and review checklist.**
- Can a reviewer reconstruct how data tasks influenced the recommendation?
- Are all assumptions for data tasks visible and editable by authorized users?
- Is there a hard block if data tasks introduces protected-characteristic data or automated hiring behavior?
- Does data tasks generate an audit event when changed or used in a recommendation?
- Does data tasks have a fallback state when required data is missing?
- Does data tasks include sensitivity analysis when it materially changes the ranking?
- Does data tasks preserve the separation between task economics and individual hiring decisions?
- Does data tasks make uncertainty obvious rather than burying it in a footnote?

**Relevant system elements.**
- Options touched: AI-only, Intern-only, Employee-only, Contractor-only; Hybrid intern + AI, Hybrid employee + AI, Hybrid contractor + AI, Do not perform task, Defer pending more information.
- Core controls: human review, audit logging, assumption versioning, schema validation, math verification, RBAC, tenant isolation, source citation.
- Risk areas: vendor risk, hallucination risk, prompt-injection risk, stale-assumption risk.

### 6. Security Tasks

**Purpose.** This section specifies how `security tasks` must work inside `/16_implementation_tasks.md` so that the blueprint is implementation-grade rather than merely conceptual.

**Required behavior.**
- Define the owner for security tasks and record that owner in the project decision log.
- Describe the exact inputs required for security tasks, including units, currency, timestamp, source, and confidence where relevant.
- Describe the exact outputs produced by security tasks, including human-readable text and machine-readable fields when applicable.
- State all assumptions used by security tasks; assumptions must be configurable rather than hard-coded unless they are pure system constants.
- Identify where security tasks touches interns, employees, contractors, AI systems, hybrid workflows, deferral, or the do-not-perform option.
- Specify which parts of security tasks are deterministic calculations and which parts may be AI-assisted summaries or estimates.
- Ensure security tasks never uses protected characteristics, inferred protected traits, or irrelevant personal information.
- Attach human-review requirements to security tasks whenever a recommendation could affect a real person, budget, staffing plan, or external output.
- Require audit logging for material changes, especially assumption edits, recommendation generation, review decisions, overrides, report exports, and outcome records.
- Expose uncertainty for security tasks: confidence, low/base/high estimates, stale data warnings, and sensitivity drivers must be visible when material.
- Provide failure behavior for missing information: defer pending more information, lower confidence, block unsafe options, or escalate to the correct reviewer.
- Make sure security tasks connects back to expected total cost, expected net value, ROI, risk-adjusted score, and break-even logic when economics are involved.

**Implementation details.**
- Create a typed object or documented artifact for security tasks; do not leave it as informal notes.
- Add validation rules so security tasks rejects impossible percentages, negative hours, missing units, stale assumptions, and unapproved strategic offsets.
- If security tasks uses retrieved context, require document-level permissions, citations, stale-source detection, and conflict-resolution behavior.
- If security tasks uses an LLM, require a versioned prompt, schema validation, repair behavior, confidence score, and Critic/Verifier review for recommendation-critical output.
- If security tasks affects costs, separate cash costs from strategic offsets such as learning value and talent-pipeline value.
- If security tasks affects deadlines, model probability of missing the deadline and business cost of delay instead of using vague urgency labels.
- If security tasks affects quality, model expected quality, error probability, review burden, rework cost, and late-detection probability.
- If security tasks affects AI use, model API usage, tool calls, orchestration, setup, retrieval, evaluation, maintenance, monitoring, privacy, and security risk.
- If security tasks affects interns, model wage, burden, onboarding, training, supervision, ramp-up, rework, equipment, licenses, mentor time, and learning value.
- If security tasks affects contractors, model procurement, onboarding, vendor management, security review, IP risk, availability risk, and contract rate.
- If security tasks affects employees, model fully loaded hourly cost, context switching, opportunity cost, domain knowledge advantage, speed, and quality.
- Provide examples for security tasks using placeholder values clearly marked as configurable assumptions.

**Validation and review checklist.**
- Can a reviewer reconstruct how security tasks influenced the recommendation?
- Are all assumptions for security tasks visible and editable by authorized users?
- Is there a hard block if security tasks introduces protected-characteristic data or automated hiring behavior?
- Does security tasks generate an audit event when changed or used in a recommendation?
- Does security tasks have a fallback state when required data is missing?
- Does security tasks include sensitivity analysis when it materially changes the ranking?
- Does security tasks preserve the separation between task economics and individual hiring decisions?
- Does security tasks make uncertainty obvious rather than burying it in a footnote?

**Relevant system elements.**
- Options touched: AI-only, Intern-only, Employee-only, Contractor-only; Hybrid intern + AI, Hybrid employee + AI, Hybrid contractor + AI, Do not perform task, Defer pending more information.
- Core controls: human review, audit logging, assumption versioning, schema validation, math verification, RBAC, tenant isolation, source citation.
- Risk areas: hallucination risk, prompt-injection risk, stale-assumption risk, rubber-stamping risk.

### 7. Compliance Tasks

**Purpose.** This section specifies how `compliance tasks` must work inside `/16_implementation_tasks.md` so that the blueprint is implementation-grade rather than merely conceptual.

**Required behavior.**
- Define the owner for compliance tasks and record that owner in the project decision log.
- Describe the exact inputs required for compliance tasks, including units, currency, timestamp, source, and confidence where relevant.
- Describe the exact outputs produced by compliance tasks, including human-readable text and machine-readable fields when applicable.
- State all assumptions used by compliance tasks; assumptions must be configurable rather than hard-coded unless they are pure system constants.
- Identify where compliance tasks touches interns, employees, contractors, AI systems, hybrid workflows, deferral, or the do-not-perform option.
- Specify which parts of compliance tasks are deterministic calculations and which parts may be AI-assisted summaries or estimates.
- Ensure compliance tasks never uses protected characteristics, inferred protected traits, or irrelevant personal information.
- Attach human-review requirements to compliance tasks whenever a recommendation could affect a real person, budget, staffing plan, or external output.
- Require audit logging for material changes, especially assumption edits, recommendation generation, review decisions, overrides, report exports, and outcome records.
- Expose uncertainty for compliance tasks: confidence, low/base/high estimates, stale data warnings, and sensitivity drivers must be visible when material.
- Provide failure behavior for missing information: defer pending more information, lower confidence, block unsafe options, or escalate to the correct reviewer.
- Make sure compliance tasks connects back to expected total cost, expected net value, ROI, risk-adjusted score, and break-even logic when economics are involved.

**Implementation details.**
- Create a typed object or documented artifact for compliance tasks; do not leave it as informal notes.
- Add validation rules so compliance tasks rejects impossible percentages, negative hours, missing units, stale assumptions, and unapproved strategic offsets.
- If compliance tasks uses retrieved context, require document-level permissions, citations, stale-source detection, and conflict-resolution behavior.
- If compliance tasks uses an LLM, require a versioned prompt, schema validation, repair behavior, confidence score, and Critic/Verifier review for recommendation-critical output.
- If compliance tasks affects costs, separate cash costs from strategic offsets such as learning value and talent-pipeline value.
- If compliance tasks affects deadlines, model probability of missing the deadline and business cost of delay instead of using vague urgency labels.
- If compliance tasks affects quality, model expected quality, error probability, review burden, rework cost, and late-detection probability.
- If compliance tasks affects AI use, model API usage, tool calls, orchestration, setup, retrieval, evaluation, maintenance, monitoring, privacy, and security risk.
- If compliance tasks affects interns, model wage, burden, onboarding, training, supervision, ramp-up, rework, equipment, licenses, mentor time, and learning value.
- If compliance tasks affects contractors, model procurement, onboarding, vendor management, security review, IP risk, availability risk, and contract rate.
- If compliance tasks affects employees, model fully loaded hourly cost, context switching, opportunity cost, domain knowledge advantage, speed, and quality.
- Provide examples for compliance tasks using placeholder values clearly marked as configurable assumptions.

**Validation and review checklist.**
- Can a reviewer reconstruct how compliance tasks influenced the recommendation?
- Are all assumptions for compliance tasks visible and editable by authorized users?
- Is there a hard block if compliance tasks introduces protected-characteristic data or automated hiring behavior?
- Does compliance tasks generate an audit event when changed or used in a recommendation?
- Does compliance tasks have a fallback state when required data is missing?
- Does compliance tasks include sensitivity analysis when it materially changes the ranking?
- Does compliance tasks preserve the separation between task economics and individual hiring decisions?
- Does compliance tasks make uncertainty obvious rather than burying it in a footnote?

**Relevant system elements.**
- Options touched: AI-only, Intern-only, Employee-only, Contractor-only; Hybrid intern + AI, Hybrid employee + AI, Hybrid contractor + AI, Do not perform task, Defer pending more information.
- Core controls: human review, audit logging, assumption versioning, schema validation, math verification, RBAC, tenant isolation, source citation.
- Risk areas: prompt-injection risk, stale-assumption risk, rubber-stamping risk, supervision-underestimate risk.

### 8. Qa Tasks

**Purpose.** This section specifies how `QA tasks` must work inside `/16_implementation_tasks.md` so that the blueprint is implementation-grade rather than merely conceptual.

**Required behavior.**
- Define the owner for QA tasks and record that owner in the project decision log.
- Describe the exact inputs required for QA tasks, including units, currency, timestamp, source, and confidence where relevant.
- Describe the exact outputs produced by QA tasks, including human-readable text and machine-readable fields when applicable.
- State all assumptions used by QA tasks; assumptions must be configurable rather than hard-coded unless they are pure system constants.
- Identify where QA tasks touches interns, employees, contractors, AI systems, hybrid workflows, deferral, or the do-not-perform option.
- Specify which parts of QA tasks are deterministic calculations and which parts may be AI-assisted summaries or estimates.
- Ensure QA tasks never uses protected characteristics, inferred protected traits, or irrelevant personal information.
- Attach human-review requirements to QA tasks whenever a recommendation could affect a real person, budget, staffing plan, or external output.
- Require audit logging for material changes, especially assumption edits, recommendation generation, review decisions, overrides, report exports, and outcome records.
- Expose uncertainty for QA tasks: confidence, low/base/high estimates, stale data warnings, and sensitivity drivers must be visible when material.
- Provide failure behavior for missing information: defer pending more information, lower confidence, block unsafe options, or escalate to the correct reviewer.
- Make sure QA tasks connects back to expected total cost, expected net value, ROI, risk-adjusted score, and break-even logic when economics are involved.

**Implementation details.**
- Create a typed object or documented artifact for QA tasks; do not leave it as informal notes.
- Add validation rules so QA tasks rejects impossible percentages, negative hours, missing units, stale assumptions, and unapproved strategic offsets.
- If QA tasks uses retrieved context, require document-level permissions, citations, stale-source detection, and conflict-resolution behavior.
- If QA tasks uses an LLM, require a versioned prompt, schema validation, repair behavior, confidence score, and Critic/Verifier review for recommendation-critical output.
- If QA tasks affects costs, separate cash costs from strategic offsets such as learning value and talent-pipeline value.
- If QA tasks affects deadlines, model probability of missing the deadline and business cost of delay instead of using vague urgency labels.
- If QA tasks affects quality, model expected quality, error probability, review burden, rework cost, and late-detection probability.
- If QA tasks affects AI use, model API usage, tool calls, orchestration, setup, retrieval, evaluation, maintenance, monitoring, privacy, and security risk.
- If QA tasks affects interns, model wage, burden, onboarding, training, supervision, ramp-up, rework, equipment, licenses, mentor time, and learning value.
- If QA tasks affects contractors, model procurement, onboarding, vendor management, security review, IP risk, availability risk, and contract rate.
- If QA tasks affects employees, model fully loaded hourly cost, context switching, opportunity cost, domain knowledge advantage, speed, and quality.
- Provide examples for QA tasks using placeholder values clearly marked as configurable assumptions.

**Validation and review checklist.**
- Can a reviewer reconstruct how QA tasks influenced the recommendation?
- Are all assumptions for QA tasks visible and editable by authorized users?
- Is there a hard block if QA tasks introduces protected-characteristic data or automated hiring behavior?
- Does QA tasks generate an audit event when changed or used in a recommendation?
- Does QA tasks have a fallback state when required data is missing?
- Does QA tasks include sensitivity analysis when it materially changes the ranking?
- Does QA tasks preserve the separation between task economics and individual hiring decisions?
- Does QA tasks make uncertainty obvious rather than burying it in a footnote?

**Relevant system elements.**
- Options touched: AI-only, Intern-only, Employee-only, Contractor-only; Hybrid intern + AI, Hybrid employee + AI, Hybrid contractor + AI, Do not perform task, Defer pending more information.
- Core controls: human review, audit logging, assumption versioning, schema validation, math verification, RBAC, tenant isolation, source citation.
- Risk areas: stale-assumption risk, rubber-stamping risk, supervision-underestimate risk, AI-review-underestimate risk.

### 9. Dependencies

**Purpose.** This section specifies how `dependencies` must work inside `/16_implementation_tasks.md` so that the blueprint is implementation-grade rather than merely conceptual.

**Required behavior.**
- Define the owner for dependencies and record that owner in the project decision log.
- Describe the exact inputs required for dependencies, including units, currency, timestamp, source, and confidence where relevant.
- Describe the exact outputs produced by dependencies, including human-readable text and machine-readable fields when applicable.
- State all assumptions used by dependencies; assumptions must be configurable rather than hard-coded unless they are pure system constants.
- Identify where dependencies touches interns, employees, contractors, AI systems, hybrid workflows, deferral, or the do-not-perform option.
- Specify which parts of dependencies are deterministic calculations and which parts may be AI-assisted summaries or estimates.
- Ensure dependencies never uses protected characteristics, inferred protected traits, or irrelevant personal information.
- Attach human-review requirements to dependencies whenever a recommendation could affect a real person, budget, staffing plan, or external output.
- Require audit logging for material changes, especially assumption edits, recommendation generation, review decisions, overrides, report exports, and outcome records.
- Expose uncertainty for dependencies: confidence, low/base/high estimates, stale data warnings, and sensitivity drivers must be visible when material.
- Provide failure behavior for missing information: defer pending more information, lower confidence, block unsafe options, or escalate to the correct reviewer.
- Make sure dependencies connects back to expected total cost, expected net value, ROI, risk-adjusted score, and break-even logic when economics are involved.

**Implementation details.**
- Create a typed object or documented artifact for dependencies; do not leave it as informal notes.
- Add validation rules so dependencies rejects impossible percentages, negative hours, missing units, stale assumptions, and unapproved strategic offsets.
- If dependencies uses retrieved context, require document-level permissions, citations, stale-source detection, and conflict-resolution behavior.
- If dependencies uses an LLM, require a versioned prompt, schema validation, repair behavior, confidence score, and Critic/Verifier review for recommendation-critical output.
- If dependencies affects costs, separate cash costs from strategic offsets such as learning value and talent-pipeline value.
- If dependencies affects deadlines, model probability of missing the deadline and business cost of delay instead of using vague urgency labels.
- If dependencies affects quality, model expected quality, error probability, review burden, rework cost, and late-detection probability.
- If dependencies affects AI use, model API usage, tool calls, orchestration, setup, retrieval, evaluation, maintenance, monitoring, privacy, and security risk.
- If dependencies affects interns, model wage, burden, onboarding, training, supervision, ramp-up, rework, equipment, licenses, mentor time, and learning value.
- If dependencies affects contractors, model procurement, onboarding, vendor management, security review, IP risk, availability risk, and contract rate.
- If dependencies affects employees, model fully loaded hourly cost, context switching, opportunity cost, domain knowledge advantage, speed, and quality.
- Provide examples for dependencies using placeholder values clearly marked as configurable assumptions.

**Validation and review checklist.**
- Can a reviewer reconstruct how dependencies influenced the recommendation?
- Are all assumptions for dependencies visible and editable by authorized users?
- Is there a hard block if dependencies introduces protected-characteristic data or automated hiring behavior?
- Does dependencies generate an audit event when changed or used in a recommendation?
- Does dependencies have a fallback state when required data is missing?
- Does dependencies include sensitivity analysis when it materially changes the ranking?
- Does dependencies preserve the separation between task economics and individual hiring decisions?
- Does dependencies make uncertainty obvious rather than burying it in a footnote?

**Relevant system elements.**
- Options touched: AI-only, Intern-only, Employee-only, Contractor-only; Hybrid intern + AI, Hybrid employee + AI, Hybrid contractor + AI, Do not perform task, Defer pending more information.
- Core controls: human review, audit logging, assumption versioning, schema validation, math verification, RBAC, tenant isolation, source citation.
- Risk areas: rubber-stamping risk, supervision-underestimate risk, AI-review-underestimate risk, deadline-manipulation risk.

### 10. Acceptance Criteria

**Purpose.** This section specifies how `acceptance criteria` must work inside `/16_implementation_tasks.md` so that the blueprint is implementation-grade rather than merely conceptual.

**Required behavior.**
- Define the owner for acceptance criteria and record that owner in the project decision log.
- Describe the exact inputs required for acceptance criteria, including units, currency, timestamp, source, and confidence where relevant.
- Describe the exact outputs produced by acceptance criteria, including human-readable text and machine-readable fields when applicable.
- State all assumptions used by acceptance criteria; assumptions must be configurable rather than hard-coded unless they are pure system constants.
- Identify where acceptance criteria touches interns, employees, contractors, AI systems, hybrid workflows, deferral, or the do-not-perform option.
- Specify which parts of acceptance criteria are deterministic calculations and which parts may be AI-assisted summaries or estimates.
- Ensure acceptance criteria never uses protected characteristics, inferred protected traits, or irrelevant personal information.
- Attach human-review requirements to acceptance criteria whenever a recommendation could affect a real person, budget, staffing plan, or external output.
- Require audit logging for material changes, especially assumption edits, recommendation generation, review decisions, overrides, report exports, and outcome records.
- Expose uncertainty for acceptance criteria: confidence, low/base/high estimates, stale data warnings, and sensitivity drivers must be visible when material.
- Provide failure behavior for missing information: defer pending more information, lower confidence, block unsafe options, or escalate to the correct reviewer.
- Make sure acceptance criteria connects back to expected total cost, expected net value, ROI, risk-adjusted score, and break-even logic when economics are involved.

**Implementation details.**
- Create a typed object or documented artifact for acceptance criteria; do not leave it as informal notes.
- Add validation rules so acceptance criteria rejects impossible percentages, negative hours, missing units, stale assumptions, and unapproved strategic offsets.
- If acceptance criteria uses retrieved context, require document-level permissions, citations, stale-source detection, and conflict-resolution behavior.
- If acceptance criteria uses an LLM, require a versioned prompt, schema validation, repair behavior, confidence score, and Critic/Verifier review for recommendation-critical output.
- If acceptance criteria affects costs, separate cash costs from strategic offsets such as learning value and talent-pipeline value.
- If acceptance criteria affects deadlines, model probability of missing the deadline and business cost of delay instead of using vague urgency labels.
- If acceptance criteria affects quality, model expected quality, error probability, review burden, rework cost, and late-detection probability.
- If acceptance criteria affects AI use, model API usage, tool calls, orchestration, setup, retrieval, evaluation, maintenance, monitoring, privacy, and security risk.
- If acceptance criteria affects interns, model wage, burden, onboarding, training, supervision, ramp-up, rework, equipment, licenses, mentor time, and learning value.
- If acceptance criteria affects contractors, model procurement, onboarding, vendor management, security review, IP risk, availability risk, and contract rate.
- If acceptance criteria affects employees, model fully loaded hourly cost, context switching, opportunity cost, domain knowledge advantage, speed, and quality.
- Provide examples for acceptance criteria using placeholder values clearly marked as configurable assumptions.

**Validation and review checklist.**
- Can a reviewer reconstruct how acceptance criteria influenced the recommendation?
- Are all assumptions for acceptance criteria visible and editable by authorized users?
- Is there a hard block if acceptance criteria introduces protected-characteristic data or automated hiring behavior?
- Does acceptance criteria generate an audit event when changed or used in a recommendation?
- Does acceptance criteria have a fallback state when required data is missing?
- Does acceptance criteria include sensitivity analysis when it materially changes the ranking?
- Does acceptance criteria preserve the separation between task economics and individual hiring decisions?
- Does acceptance criteria make uncertainty obvious rather than burying it in a footnote?

**Relevant system elements.**
- Options touched: AI-only, Intern-only, Employee-only, Contractor-only; Hybrid intern + AI, Hybrid employee + AI, Hybrid contractor + AI, Do not perform task, Defer pending more information.
- Core controls: human review, audit logging, assumption versioning, schema validation, math verification, RBAC, tenant isolation, source citation.
- Risk areas: supervision-underestimate risk, AI-review-underestimate risk, deadline-manipulation risk, strategic-value-inflation risk.

### 11. Definition Of Done

**Purpose.** This section specifies how `definition of done` must work inside `/16_implementation_tasks.md` so that the blueprint is implementation-grade rather than merely conceptual.

**Required behavior.**
- Define the owner for definition of done and record that owner in the project decision log.
- Describe the exact inputs required for definition of done, including units, currency, timestamp, source, and confidence where relevant.
- Describe the exact outputs produced by definition of done, including human-readable text and machine-readable fields when applicable.
- State all assumptions used by definition of done; assumptions must be configurable rather than hard-coded unless they are pure system constants.
- Identify where definition of done touches interns, employees, contractors, AI systems, hybrid workflows, deferral, or the do-not-perform option.
- Specify which parts of definition of done are deterministic calculations and which parts may be AI-assisted summaries or estimates.
- Ensure definition of done never uses protected characteristics, inferred protected traits, or irrelevant personal information.
- Attach human-review requirements to definition of done whenever a recommendation could affect a real person, budget, staffing plan, or external output.
- Require audit logging for material changes, especially assumption edits, recommendation generation, review decisions, overrides, report exports, and outcome records.
- Expose uncertainty for definition of done: confidence, low/base/high estimates, stale data warnings, and sensitivity drivers must be visible when material.
- Provide failure behavior for missing information: defer pending more information, lower confidence, block unsafe options, or escalate to the correct reviewer.
- Make sure definition of done connects back to expected total cost, expected net value, ROI, risk-adjusted score, and break-even logic when economics are involved.

**Implementation details.**
- Create a typed object or documented artifact for definition of done; do not leave it as informal notes.
- Add validation rules so definition of done rejects impossible percentages, negative hours, missing units, stale assumptions, and unapproved strategic offsets.
- If definition of done uses retrieved context, require document-level permissions, citations, stale-source detection, and conflict-resolution behavior.
- If definition of done uses an LLM, require a versioned prompt, schema validation, repair behavior, confidence score, and Critic/Verifier review for recommendation-critical output.
- If definition of done affects costs, separate cash costs from strategic offsets such as learning value and talent-pipeline value.
- If definition of done affects deadlines, model probability of missing the deadline and business cost of delay instead of using vague urgency labels.
- If definition of done affects quality, model expected quality, error probability, review burden, rework cost, and late-detection probability.
- If definition of done affects AI use, model API usage, tool calls, orchestration, setup, retrieval, evaluation, maintenance, monitoring, privacy, and security risk.
- If definition of done affects interns, model wage, burden, onboarding, training, supervision, ramp-up, rework, equipment, licenses, mentor time, and learning value.
- If definition of done affects contractors, model procurement, onboarding, vendor management, security review, IP risk, availability risk, and contract rate.
- If definition of done affects employees, model fully loaded hourly cost, context switching, opportunity cost, domain knowledge advantage, speed, and quality.
- Provide examples for definition of done using placeholder values clearly marked as configurable assumptions.

**Validation and review checklist.**
- Can a reviewer reconstruct how definition of done influenced the recommendation?
- Are all assumptions for definition of done visible and editable by authorized users?
- Is there a hard block if definition of done introduces protected-characteristic data or automated hiring behavior?
- Does definition of done generate an audit event when changed or used in a recommendation?
- Does definition of done have a fallback state when required data is missing?
- Does definition of done include sensitivity analysis when it materially changes the ranking?
- Does definition of done preserve the separation between task economics and individual hiring decisions?
- Does definition of done make uncertainty obvious rather than burying it in a footnote?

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

- `/16_implementation_tasks.md` identifies owners and reviewers for every material decision.
- `/16_implementation_tasks.md` makes human-review gates impossible to miss.
- `/16_implementation_tasks.md` separates deterministic calculation from AI-generated explanation.
- `/16_implementation_tasks.md` includes enough detail to create implementation tickets.
- `/16_implementation_tasks.md` includes enough detail to create tests and acceptance criteria.
- `/16_implementation_tasks.md` includes enough detail for legal, finance, security, and AI reviewers to inspect the design.
- `/16_implementation_tasks.md` preserves the non-negotiable rule that the system is decision support, not automated hiring.

# /19_acceptance_criteria.md

## Global Acceptance Criteria
The project passes only if:
1. Every required markdown file is present.
2. Cost-benefit formulas are explicit.
3. Intern supervision cost is modeled.
4. Intern training and ramp-up are modeled.
5. AI review and rework costs are modeled.
6. Deadline urgency is modeled.
7. Hybrid workflows are modeled.
8. Compliance risks are explicit.
9. Human review is required for employment-affecting uses.
10. Protected characteristics are prohibited.
11. Recommendation engine includes uncertainty.
12. Sensitivity analysis is included.
13. Agent prompts are actually written.
14. API specs are concrete.
15. Data schemas are concrete.
16. Example scenarios include calculations.
17. Red-team cases are included.
18. MVP and production roadmaps are actionable.
19. The system does not claim to make final hiring decisions.
20. The output is implementation-ready.

## File-by-File Criteria
| File | Must Include |
|---|---|
| README | Purpose, file inventory, principles |
| 01_problem_definition | Scope, users, non-goals, modes |
| 02_system_plan | Multi-pass plan and lifecycle |
| 03_system_design | Frontend, backend, DB, AI layer, integrations, security |
| 04_cost_benefit_model | Formulas, ramp-up, uncertainty |
| 05_data_schema | Entities, fields, JSON schemas |
| 06_ai_agent_design | Agents, tools, outputs, validators, failure modes |
| 07_decision_engine | Ranking, scoring, hard gates, review logic |
| 08_compliance_ethics_risk | Employment, bias, privacy, security, misuse |
| 09_evaluation_plan | Technical, AI, business, compliance evals |
| 10_mvp_roadmap | Scope, stories, architecture, tests, launch checklist |
| 11_production_roadmap | Enterprise controls, integrations, monitoring |
| 12_example_walkthroughs | Six scenarios with calculations |
| 13_prompts | Actual prompt templates and red-team prompts |
| 14_api_spec | Endpoints, auth, request/response, errors |
| 15_ui_ux_spec | Personas, workflows, screens, warnings, accessibility |
| 16_implementation_tasks | Engineering work breakdown and milestones |
| 17_open_questions | Product, legal, modeling, UX, security questions |
| 18_red_team_review | Attack scenarios and correct behavior |
| 19_acceptance_criteria | Global and file-level acceptance criteria |

## Final Compliance Gate
Before deployment, counsel must review employment-law, privacy, jurisdiction-specific, candidate-rights, retention, and vendor-risk implications. The system may not be marketed or configured as an automated hiring decision tool.

<!-- HYPER_EXPANDED_ADDENDUM_V2 -->

## Hyper-Expanded Implementation Addendum

This addendum deepens `/19_acceptance_criteria.md` with operational, engineering, compliance, economic, and evaluation detail. It is intentionally explicit so another AI system or implementation team can convert the blueprint into tasks, schemas, prompts, APIs, tests, and review procedures without guessing.

### 1. Package Completeness

**Purpose.** This section specifies how `package completeness` must work inside `/19_acceptance_criteria.md` so that the blueprint is implementation-grade rather than merely conceptual.

**Required behavior.**
- Define the owner for package completeness and record that owner in the project decision log.
- Describe the exact inputs required for package completeness, including units, currency, timestamp, source, and confidence where relevant.
- Describe the exact outputs produced by package completeness, including human-readable text and machine-readable fields when applicable.
- State all assumptions used by package completeness; assumptions must be configurable rather than hard-coded unless they are pure system constants.
- Identify where package completeness touches interns, employees, contractors, AI systems, hybrid workflows, deferral, or the do-not-perform option.
- Specify which parts of package completeness are deterministic calculations and which parts may be AI-assisted summaries or estimates.
- Ensure package completeness never uses protected characteristics, inferred protected traits, or irrelevant personal information.
- Attach human-review requirements to package completeness whenever a recommendation could affect a real person, budget, staffing plan, or external output.
- Require audit logging for material changes, especially assumption edits, recommendation generation, review decisions, overrides, report exports, and outcome records.
- Expose uncertainty for package completeness: confidence, low/base/high estimates, stale data warnings, and sensitivity drivers must be visible when material.
- Provide failure behavior for missing information: defer pending more information, lower confidence, block unsafe options, or escalate to the correct reviewer.
- Make sure package completeness connects back to expected total cost, expected net value, ROI, risk-adjusted score, and break-even logic when economics are involved.

**Implementation details.**
- Create a typed object or documented artifact for package completeness; do not leave it as informal notes.
- Add validation rules so package completeness rejects impossible percentages, negative hours, missing units, stale assumptions, and unapproved strategic offsets.
- If package completeness uses retrieved context, require document-level permissions, citations, stale-source detection, and conflict-resolution behavior.
- If package completeness uses an LLM, require a versioned prompt, schema validation, repair behavior, confidence score, and Critic/Verifier review for recommendation-critical output.
- If package completeness affects costs, separate cash costs from strategic offsets such as learning value and talent-pipeline value.
- If package completeness affects deadlines, model probability of missing the deadline and business cost of delay instead of using vague urgency labels.
- If package completeness affects quality, model expected quality, error probability, review burden, rework cost, and late-detection probability.
- If package completeness affects AI use, model API usage, tool calls, orchestration, setup, retrieval, evaluation, maintenance, monitoring, privacy, and security risk.
- If package completeness affects interns, model wage, burden, onboarding, training, supervision, ramp-up, rework, equipment, licenses, mentor time, and learning value.
- If package completeness affects contractors, model procurement, onboarding, vendor management, security review, IP risk, availability risk, and contract rate.
- If package completeness affects employees, model fully loaded hourly cost, context switching, opportunity cost, domain knowledge advantage, speed, and quality.
- Provide examples for package completeness using placeholder values clearly marked as configurable assumptions.

**Validation and review checklist.**
- Can a reviewer reconstruct how package completeness influenced the recommendation?
- Are all assumptions for package completeness visible and editable by authorized users?
- Is there a hard block if package completeness introduces protected-characteristic data or automated hiring behavior?
- Does package completeness generate an audit event when changed or used in a recommendation?
- Does package completeness have a fallback state when required data is missing?
- Does package completeness include sensitivity analysis when it materially changes the ranking?
- Does package completeness preserve the separation between task economics and individual hiring decisions?
- Does package completeness make uncertainty obvious rather than burying it in a footnote?

**Relevant system elements.**
- Options touched: AI-only, Intern-only, Employee-only, Contractor-only; Hybrid intern + AI, Hybrid employee + AI, Hybrid contractor + AI, Do not perform task, Defer pending more information.
- Core controls: human review, audit logging, assumption versioning, schema validation, math verification, RBAC, tenant isolation, source citation.
- Risk areas: disparate-impact risk, proxy-discrimination risk, privacy risk, security risk.

### 2. Formula Completeness

**Purpose.** This section specifies how `formula completeness` must work inside `/19_acceptance_criteria.md` so that the blueprint is implementation-grade rather than merely conceptual.

**Required behavior.**
- Define the owner for formula completeness and record that owner in the project decision log.
- Describe the exact inputs required for formula completeness, including units, currency, timestamp, source, and confidence where relevant.
- Describe the exact outputs produced by formula completeness, including human-readable text and machine-readable fields when applicable.
- State all assumptions used by formula completeness; assumptions must be configurable rather than hard-coded unless they are pure system constants.
- Identify where formula completeness touches interns, employees, contractors, AI systems, hybrid workflows, deferral, or the do-not-perform option.
- Specify which parts of formula completeness are deterministic calculations and which parts may be AI-assisted summaries or estimates.
- Ensure formula completeness never uses protected characteristics, inferred protected traits, or irrelevant personal information.
- Attach human-review requirements to formula completeness whenever a recommendation could affect a real person, budget, staffing plan, or external output.
- Require audit logging for material changes, especially assumption edits, recommendation generation, review decisions, overrides, report exports, and outcome records.
- Expose uncertainty for formula completeness: confidence, low/base/high estimates, stale data warnings, and sensitivity drivers must be visible when material.
- Provide failure behavior for missing information: defer pending more information, lower confidence, block unsafe options, or escalate to the correct reviewer.
- Make sure formula completeness connects back to expected total cost, expected net value, ROI, risk-adjusted score, and break-even logic when economics are involved.

**Implementation details.**
- Create a typed object or documented artifact for formula completeness; do not leave it as informal notes.
- Add validation rules so formula completeness rejects impossible percentages, negative hours, missing units, stale assumptions, and unapproved strategic offsets.
- If formula completeness uses retrieved context, require document-level permissions, citations, stale-source detection, and conflict-resolution behavior.
- If formula completeness uses an LLM, require a versioned prompt, schema validation, repair behavior, confidence score, and Critic/Verifier review for recommendation-critical output.
- If formula completeness affects costs, separate cash costs from strategic offsets such as learning value and talent-pipeline value.
- If formula completeness affects deadlines, model probability of missing the deadline and business cost of delay instead of using vague urgency labels.
- If formula completeness affects quality, model expected quality, error probability, review burden, rework cost, and late-detection probability.
- If formula completeness affects AI use, model API usage, tool calls, orchestration, setup, retrieval, evaluation, maintenance, monitoring, privacy, and security risk.
- If formula completeness affects interns, model wage, burden, onboarding, training, supervision, ramp-up, rework, equipment, licenses, mentor time, and learning value.
- If formula completeness affects contractors, model procurement, onboarding, vendor management, security review, IP risk, availability risk, and contract rate.
- If formula completeness affects employees, model fully loaded hourly cost, context switching, opportunity cost, domain knowledge advantage, speed, and quality.
- Provide examples for formula completeness using placeholder values clearly marked as configurable assumptions.

**Validation and review checklist.**
- Can a reviewer reconstruct how formula completeness influenced the recommendation?
- Are all assumptions for formula completeness visible and editable by authorized users?
- Is there a hard block if formula completeness introduces protected-characteristic data or automated hiring behavior?
- Does formula completeness generate an audit event when changed or used in a recommendation?
- Does formula completeness have a fallback state when required data is missing?
- Does formula completeness include sensitivity analysis when it materially changes the ranking?
- Does formula completeness preserve the separation between task economics and individual hiring decisions?
- Does formula completeness make uncertainty obvious rather than burying it in a footnote?

**Relevant system elements.**
- Options touched: AI-only, Intern-only, Employee-only, Contractor-only; Hybrid intern + AI, Hybrid employee + AI, Hybrid contractor + AI, Do not perform task, Defer pending more information.
- Core controls: human review, audit logging, assumption versioning, schema validation, math verification, RBAC, tenant isolation, source citation.
- Risk areas: proxy-discrimination risk, privacy risk, security risk, vendor risk.

### 3. Schema Completeness

**Purpose.** This section specifies how `schema completeness` must work inside `/19_acceptance_criteria.md` so that the blueprint is implementation-grade rather than merely conceptual.

**Required behavior.**
- Define the owner for schema completeness and record that owner in the project decision log.
- Describe the exact inputs required for schema completeness, including units, currency, timestamp, source, and confidence where relevant.
- Describe the exact outputs produced by schema completeness, including human-readable text and machine-readable fields when applicable.
- State all assumptions used by schema completeness; assumptions must be configurable rather than hard-coded unless they are pure system constants.
- Identify where schema completeness touches interns, employees, contractors, AI systems, hybrid workflows, deferral, or the do-not-perform option.
- Specify which parts of schema completeness are deterministic calculations and which parts may be AI-assisted summaries or estimates.
- Ensure schema completeness never uses protected characteristics, inferred protected traits, or irrelevant personal information.
- Attach human-review requirements to schema completeness whenever a recommendation could affect a real person, budget, staffing plan, or external output.
- Require audit logging for material changes, especially assumption edits, recommendation generation, review decisions, overrides, report exports, and outcome records.
- Expose uncertainty for schema completeness: confidence, low/base/high estimates, stale data warnings, and sensitivity drivers must be visible when material.
- Provide failure behavior for missing information: defer pending more information, lower confidence, block unsafe options, or escalate to the correct reviewer.
- Make sure schema completeness connects back to expected total cost, expected net value, ROI, risk-adjusted score, and break-even logic when economics are involved.

**Implementation details.**
- Create a typed object or documented artifact for schema completeness; do not leave it as informal notes.
- Add validation rules so schema completeness rejects impossible percentages, negative hours, missing units, stale assumptions, and unapproved strategic offsets.
- If schema completeness uses retrieved context, require document-level permissions, citations, stale-source detection, and conflict-resolution behavior.
- If schema completeness uses an LLM, require a versioned prompt, schema validation, repair behavior, confidence score, and Critic/Verifier review for recommendation-critical output.
- If schema completeness affects costs, separate cash costs from strategic offsets such as learning value and talent-pipeline value.
- If schema completeness affects deadlines, model probability of missing the deadline and business cost of delay instead of using vague urgency labels.
- If schema completeness affects quality, model expected quality, error probability, review burden, rework cost, and late-detection probability.
- If schema completeness affects AI use, model API usage, tool calls, orchestration, setup, retrieval, evaluation, maintenance, monitoring, privacy, and security risk.
- If schema completeness affects interns, model wage, burden, onboarding, training, supervision, ramp-up, rework, equipment, licenses, mentor time, and learning value.
- If schema completeness affects contractors, model procurement, onboarding, vendor management, security review, IP risk, availability risk, and contract rate.
- If schema completeness affects employees, model fully loaded hourly cost, context switching, opportunity cost, domain knowledge advantage, speed, and quality.
- Provide examples for schema completeness using placeholder values clearly marked as configurable assumptions.

**Validation and review checklist.**
- Can a reviewer reconstruct how schema completeness influenced the recommendation?
- Are all assumptions for schema completeness visible and editable by authorized users?
- Is there a hard block if schema completeness introduces protected-characteristic data or automated hiring behavior?
- Does schema completeness generate an audit event when changed or used in a recommendation?
- Does schema completeness have a fallback state when required data is missing?
- Does schema completeness include sensitivity analysis when it materially changes the ranking?
- Does schema completeness preserve the separation between task economics and individual hiring decisions?
- Does schema completeness make uncertainty obvious rather than burying it in a footnote?

**Relevant system elements.**
- Options touched: AI-only, Intern-only, Employee-only, Contractor-only; Hybrid intern + AI, Hybrid employee + AI, Hybrid contractor + AI, Do not perform task, Defer pending more information.
- Core controls: human review, audit logging, assumption versioning, schema validation, math verification, RBAC, tenant isolation, source citation.
- Risk areas: privacy risk, security risk, vendor risk, hallucination risk.

### 4. Prompt Completeness

**Purpose.** This section specifies how `prompt completeness` must work inside `/19_acceptance_criteria.md` so that the blueprint is implementation-grade rather than merely conceptual.

**Required behavior.**
- Define the owner for prompt completeness and record that owner in the project decision log.
- Describe the exact inputs required for prompt completeness, including units, currency, timestamp, source, and confidence where relevant.
- Describe the exact outputs produced by prompt completeness, including human-readable text and machine-readable fields when applicable.
- State all assumptions used by prompt completeness; assumptions must be configurable rather than hard-coded unless they are pure system constants.
- Identify where prompt completeness touches interns, employees, contractors, AI systems, hybrid workflows, deferral, or the do-not-perform option.
- Specify which parts of prompt completeness are deterministic calculations and which parts may be AI-assisted summaries or estimates.
- Ensure prompt completeness never uses protected characteristics, inferred protected traits, or irrelevant personal information.
- Attach human-review requirements to prompt completeness whenever a recommendation could affect a real person, budget, staffing plan, or external output.
- Require audit logging for material changes, especially assumption edits, recommendation generation, review decisions, overrides, report exports, and outcome records.
- Expose uncertainty for prompt completeness: confidence, low/base/high estimates, stale data warnings, and sensitivity drivers must be visible when material.
- Provide failure behavior for missing information: defer pending more information, lower confidence, block unsafe options, or escalate to the correct reviewer.
- Make sure prompt completeness connects back to expected total cost, expected net value, ROI, risk-adjusted score, and break-even logic when economics are involved.

**Implementation details.**
- Create a typed object or documented artifact for prompt completeness; do not leave it as informal notes.
- Add validation rules so prompt completeness rejects impossible percentages, negative hours, missing units, stale assumptions, and unapproved strategic offsets.
- If prompt completeness uses retrieved context, require document-level permissions, citations, stale-source detection, and conflict-resolution behavior.
- If prompt completeness uses an LLM, require a versioned prompt, schema validation, repair behavior, confidence score, and Critic/Verifier review for recommendation-critical output.
- If prompt completeness affects costs, separate cash costs from strategic offsets such as learning value and talent-pipeline value.
- If prompt completeness affects deadlines, model probability of missing the deadline and business cost of delay instead of using vague urgency labels.
- If prompt completeness affects quality, model expected quality, error probability, review burden, rework cost, and late-detection probability.
- If prompt completeness affects AI use, model API usage, tool calls, orchestration, setup, retrieval, evaluation, maintenance, monitoring, privacy, and security risk.
- If prompt completeness affects interns, model wage, burden, onboarding, training, supervision, ramp-up, rework, equipment, licenses, mentor time, and learning value.
- If prompt completeness affects contractors, model procurement, onboarding, vendor management, security review, IP risk, availability risk, and contract rate.
- If prompt completeness affects employees, model fully loaded hourly cost, context switching, opportunity cost, domain knowledge advantage, speed, and quality.
- Provide examples for prompt completeness using placeholder values clearly marked as configurable assumptions.

**Validation and review checklist.**
- Can a reviewer reconstruct how prompt completeness influenced the recommendation?
- Are all assumptions for prompt completeness visible and editable by authorized users?
- Is there a hard block if prompt completeness introduces protected-characteristic data or automated hiring behavior?
- Does prompt completeness generate an audit event when changed or used in a recommendation?
- Does prompt completeness have a fallback state when required data is missing?
- Does prompt completeness include sensitivity analysis when it materially changes the ranking?
- Does prompt completeness preserve the separation between task economics and individual hiring decisions?
- Does prompt completeness make uncertainty obvious rather than burying it in a footnote?

**Relevant system elements.**
- Options touched: AI-only, Intern-only, Employee-only, Contractor-only; Hybrid intern + AI, Hybrid employee + AI, Hybrid contractor + AI, Do not perform task, Defer pending more information.
- Core controls: human review, audit logging, assumption versioning, schema validation, math verification, RBAC, tenant isolation, source citation.
- Risk areas: security risk, vendor risk, hallucination risk, prompt-injection risk.

### 5. Api Concreteness

**Purpose.** This section specifies how `API concreteness` must work inside `/19_acceptance_criteria.md` so that the blueprint is implementation-grade rather than merely conceptual.

**Required behavior.**
- Define the owner for API concreteness and record that owner in the project decision log.
- Describe the exact inputs required for API concreteness, including units, currency, timestamp, source, and confidence where relevant.
- Describe the exact outputs produced by API concreteness, including human-readable text and machine-readable fields when applicable.
- State all assumptions used by API concreteness; assumptions must be configurable rather than hard-coded unless they are pure system constants.
- Identify where API concreteness touches interns, employees, contractors, AI systems, hybrid workflows, deferral, or the do-not-perform option.
- Specify which parts of API concreteness are deterministic calculations and which parts may be AI-assisted summaries or estimates.
- Ensure API concreteness never uses protected characteristics, inferred protected traits, or irrelevant personal information.
- Attach human-review requirements to API concreteness whenever a recommendation could affect a real person, budget, staffing plan, or external output.
- Require audit logging for material changes, especially assumption edits, recommendation generation, review decisions, overrides, report exports, and outcome records.
- Expose uncertainty for API concreteness: confidence, low/base/high estimates, stale data warnings, and sensitivity drivers must be visible when material.
- Provide failure behavior for missing information: defer pending more information, lower confidence, block unsafe options, or escalate to the correct reviewer.
- Make sure API concreteness connects back to expected total cost, expected net value, ROI, risk-adjusted score, and break-even logic when economics are involved.

**Implementation details.**
- Create a typed object or documented artifact for API concreteness; do not leave it as informal notes.
- Add validation rules so API concreteness rejects impossible percentages, negative hours, missing units, stale assumptions, and unapproved strategic offsets.
- If API concreteness uses retrieved context, require document-level permissions, citations, stale-source detection, and conflict-resolution behavior.
- If API concreteness uses an LLM, require a versioned prompt, schema validation, repair behavior, confidence score, and Critic/Verifier review for recommendation-critical output.
- If API concreteness affects costs, separate cash costs from strategic offsets such as learning value and talent-pipeline value.
- If API concreteness affects deadlines, model probability of missing the deadline and business cost of delay instead of using vague urgency labels.
- If API concreteness affects quality, model expected quality, error probability, review burden, rework cost, and late-detection probability.
- If API concreteness affects AI use, model API usage, tool calls, orchestration, setup, retrieval, evaluation, maintenance, monitoring, privacy, and security risk.
- If API concreteness affects interns, model wage, burden, onboarding, training, supervision, ramp-up, rework, equipment, licenses, mentor time, and learning value.
- If API concreteness affects contractors, model procurement, onboarding, vendor management, security review, IP risk, availability risk, and contract rate.
- If API concreteness affects employees, model fully loaded hourly cost, context switching, opportunity cost, domain knowledge advantage, speed, and quality.
- Provide examples for API concreteness using placeholder values clearly marked as configurable assumptions.

**Validation and review checklist.**
- Can a reviewer reconstruct how API concreteness influenced the recommendation?
- Are all assumptions for API concreteness visible and editable by authorized users?
- Is there a hard block if API concreteness introduces protected-characteristic data or automated hiring behavior?
- Does API concreteness generate an audit event when changed or used in a recommendation?
- Does API concreteness have a fallback state when required data is missing?
- Does API concreteness include sensitivity analysis when it materially changes the ranking?
- Does API concreteness preserve the separation between task economics and individual hiring decisions?
- Does API concreteness make uncertainty obvious rather than burying it in a footnote?

**Relevant system elements.**
- Options touched: AI-only, Intern-only, Employee-only, Contractor-only; Hybrid intern + AI, Hybrid employee + AI, Hybrid contractor + AI, Do not perform task, Defer pending more information.
- Core controls: human review, audit logging, assumption versioning, schema validation, math verification, RBAC, tenant isolation, source citation.
- Risk areas: vendor risk, hallucination risk, prompt-injection risk, stale-assumption risk.

### 6. Ui Concreteness

**Purpose.** This section specifies how `UI concreteness` must work inside `/19_acceptance_criteria.md` so that the blueprint is implementation-grade rather than merely conceptual.

**Required behavior.**
- Define the owner for UI concreteness and record that owner in the project decision log.
- Describe the exact inputs required for UI concreteness, including units, currency, timestamp, source, and confidence where relevant.
- Describe the exact outputs produced by UI concreteness, including human-readable text and machine-readable fields when applicable.
- State all assumptions used by UI concreteness; assumptions must be configurable rather than hard-coded unless they are pure system constants.
- Identify where UI concreteness touches interns, employees, contractors, AI systems, hybrid workflows, deferral, or the do-not-perform option.
- Specify which parts of UI concreteness are deterministic calculations and which parts may be AI-assisted summaries or estimates.
- Ensure UI concreteness never uses protected characteristics, inferred protected traits, or irrelevant personal information.
- Attach human-review requirements to UI concreteness whenever a recommendation could affect a real person, budget, staffing plan, or external output.
- Require audit logging for material changes, especially assumption edits, recommendation generation, review decisions, overrides, report exports, and outcome records.
- Expose uncertainty for UI concreteness: confidence, low/base/high estimates, stale data warnings, and sensitivity drivers must be visible when material.
- Provide failure behavior for missing information: defer pending more information, lower confidence, block unsafe options, or escalate to the correct reviewer.
- Make sure UI concreteness connects back to expected total cost, expected net value, ROI, risk-adjusted score, and break-even logic when economics are involved.

**Implementation details.**
- Create a typed object or documented artifact for UI concreteness; do not leave it as informal notes.
- Add validation rules so UI concreteness rejects impossible percentages, negative hours, missing units, stale assumptions, and unapproved strategic offsets.
- If UI concreteness uses retrieved context, require document-level permissions, citations, stale-source detection, and conflict-resolution behavior.
- If UI concreteness uses an LLM, require a versioned prompt, schema validation, repair behavior, confidence score, and Critic/Verifier review for recommendation-critical output.
- If UI concreteness affects costs, separate cash costs from strategic offsets such as learning value and talent-pipeline value.
- If UI concreteness affects deadlines, model probability of missing the deadline and business cost of delay instead of using vague urgency labels.
- If UI concreteness affects quality, model expected quality, error probability, review burden, rework cost, and late-detection probability.
- If UI concreteness affects AI use, model API usage, tool calls, orchestration, setup, retrieval, evaluation, maintenance, monitoring, privacy, and security risk.
- If UI concreteness affects interns, model wage, burden, onboarding, training, supervision, ramp-up, rework, equipment, licenses, mentor time, and learning value.
- If UI concreteness affects contractors, model procurement, onboarding, vendor management, security review, IP risk, availability risk, and contract rate.
- If UI concreteness affects employees, model fully loaded hourly cost, context switching, opportunity cost, domain knowledge advantage, speed, and quality.
- Provide examples for UI concreteness using placeholder values clearly marked as configurable assumptions.

**Validation and review checklist.**
- Can a reviewer reconstruct how UI concreteness influenced the recommendation?
- Are all assumptions for UI concreteness visible and editable by authorized users?
- Is there a hard block if UI concreteness introduces protected-characteristic data or automated hiring behavior?
- Does UI concreteness generate an audit event when changed or used in a recommendation?
- Does UI concreteness have a fallback state when required data is missing?
- Does UI concreteness include sensitivity analysis when it materially changes the ranking?
- Does UI concreteness preserve the separation between task economics and individual hiring decisions?
- Does UI concreteness make uncertainty obvious rather than burying it in a footnote?

**Relevant system elements.**
- Options touched: AI-only, Intern-only, Employee-only, Contractor-only; Hybrid intern + AI, Hybrid employee + AI, Hybrid contractor + AI, Do not perform task, Defer pending more information.
- Core controls: human review, audit logging, assumption versioning, schema validation, math verification, RBAC, tenant isolation, source citation.
- Risk areas: hallucination risk, prompt-injection risk, stale-assumption risk, rubber-stamping risk.

### 7. Human Review

**Purpose.** This section specifies how `human review` must work inside `/19_acceptance_criteria.md` so that the blueprint is implementation-grade rather than merely conceptual.

**Required behavior.**
- Define the owner for human review and record that owner in the project decision log.
- Describe the exact inputs required for human review, including units, currency, timestamp, source, and confidence where relevant.
- Describe the exact outputs produced by human review, including human-readable text and machine-readable fields when applicable.
- State all assumptions used by human review; assumptions must be configurable rather than hard-coded unless they are pure system constants.
- Identify where human review touches interns, employees, contractors, AI systems, hybrid workflows, deferral, or the do-not-perform option.
- Specify which parts of human review are deterministic calculations and which parts may be AI-assisted summaries or estimates.
- Ensure human review never uses protected characteristics, inferred protected traits, or irrelevant personal information.
- Attach human-review requirements to human review whenever a recommendation could affect a real person, budget, staffing plan, or external output.
- Require audit logging for material changes, especially assumption edits, recommendation generation, review decisions, overrides, report exports, and outcome records.
- Expose uncertainty for human review: confidence, low/base/high estimates, stale data warnings, and sensitivity drivers must be visible when material.
- Provide failure behavior for missing information: defer pending more information, lower confidence, block unsafe options, or escalate to the correct reviewer.
- Make sure human review connects back to expected total cost, expected net value, ROI, risk-adjusted score, and break-even logic when economics are involved.

**Implementation details.**
- Create a typed object or documented artifact for human review; do not leave it as informal notes.
- Add validation rules so human review rejects impossible percentages, negative hours, missing units, stale assumptions, and unapproved strategic offsets.
- If human review uses retrieved context, require document-level permissions, citations, stale-source detection, and conflict-resolution behavior.
- If human review uses an LLM, require a versioned prompt, schema validation, repair behavior, confidence score, and Critic/Verifier review for recommendation-critical output.
- If human review affects costs, separate cash costs from strategic offsets such as learning value and talent-pipeline value.
- If human review affects deadlines, model probability of missing the deadline and business cost of delay instead of using vague urgency labels.
- If human review affects quality, model expected quality, error probability, review burden, rework cost, and late-detection probability.
- If human review affects AI use, model API usage, tool calls, orchestration, setup, retrieval, evaluation, maintenance, monitoring, privacy, and security risk.
- If human review affects interns, model wage, burden, onboarding, training, supervision, ramp-up, rework, equipment, licenses, mentor time, and learning value.
- If human review affects contractors, model procurement, onboarding, vendor management, security review, IP risk, availability risk, and contract rate.
- If human review affects employees, model fully loaded hourly cost, context switching, opportunity cost, domain knowledge advantage, speed, and quality.
- Provide examples for human review using placeholder values clearly marked as configurable assumptions.

**Validation and review checklist.**
- Can a reviewer reconstruct how human review influenced the recommendation?
- Are all assumptions for human review visible and editable by authorized users?
- Is there a hard block if human review introduces protected-characteristic data or automated hiring behavior?
- Does human review generate an audit event when changed or used in a recommendation?
- Does human review have a fallback state when required data is missing?
- Does human review include sensitivity analysis when it materially changes the ranking?
- Does human review preserve the separation between task economics and individual hiring decisions?
- Does human review make uncertainty obvious rather than burying it in a footnote?

**Relevant system elements.**
- Options touched: AI-only, Intern-only, Employee-only, Contractor-only; Hybrid intern + AI, Hybrid employee + AI, Hybrid contractor + AI, Do not perform task, Defer pending more information.
- Core controls: human review, audit logging, assumption versioning, schema validation, math verification, RBAC, tenant isolation, source citation.
- Risk areas: prompt-injection risk, stale-assumption risk, rubber-stamping risk, supervision-underestimate risk.

### 8. Protected Variables

**Purpose.** This section specifies how `protected variables` must work inside `/19_acceptance_criteria.md` so that the blueprint is implementation-grade rather than merely conceptual.

**Required behavior.**
- Define the owner for protected variables and record that owner in the project decision log.
- Describe the exact inputs required for protected variables, including units, currency, timestamp, source, and confidence where relevant.
- Describe the exact outputs produced by protected variables, including human-readable text and machine-readable fields when applicable.
- State all assumptions used by protected variables; assumptions must be configurable rather than hard-coded unless they are pure system constants.
- Identify where protected variables touches interns, employees, contractors, AI systems, hybrid workflows, deferral, or the do-not-perform option.
- Specify which parts of protected variables are deterministic calculations and which parts may be AI-assisted summaries or estimates.
- Ensure protected variables never uses protected characteristics, inferred protected traits, or irrelevant personal information.
- Attach human-review requirements to protected variables whenever a recommendation could affect a real person, budget, staffing plan, or external output.
- Require audit logging for material changes, especially assumption edits, recommendation generation, review decisions, overrides, report exports, and outcome records.
- Expose uncertainty for protected variables: confidence, low/base/high estimates, stale data warnings, and sensitivity drivers must be visible when material.
- Provide failure behavior for missing information: defer pending more information, lower confidence, block unsafe options, or escalate to the correct reviewer.
- Make sure protected variables connects back to expected total cost, expected net value, ROI, risk-adjusted score, and break-even logic when economics are involved.

**Implementation details.**
- Create a typed object or documented artifact for protected variables; do not leave it as informal notes.
- Add validation rules so protected variables rejects impossible percentages, negative hours, missing units, stale assumptions, and unapproved strategic offsets.
- If protected variables uses retrieved context, require document-level permissions, citations, stale-source detection, and conflict-resolution behavior.
- If protected variables uses an LLM, require a versioned prompt, schema validation, repair behavior, confidence score, and Critic/Verifier review for recommendation-critical output.
- If protected variables affects costs, separate cash costs from strategic offsets such as learning value and talent-pipeline value.
- If protected variables affects deadlines, model probability of missing the deadline and business cost of delay instead of using vague urgency labels.
- If protected variables affects quality, model expected quality, error probability, review burden, rework cost, and late-detection probability.
- If protected variables affects AI use, model API usage, tool calls, orchestration, setup, retrieval, evaluation, maintenance, monitoring, privacy, and security risk.
- If protected variables affects interns, model wage, burden, onboarding, training, supervision, ramp-up, rework, equipment, licenses, mentor time, and learning value.
- If protected variables affects contractors, model procurement, onboarding, vendor management, security review, IP risk, availability risk, and contract rate.
- If protected variables affects employees, model fully loaded hourly cost, context switching, opportunity cost, domain knowledge advantage, speed, and quality.
- Provide examples for protected variables using placeholder values clearly marked as configurable assumptions.

**Validation and review checklist.**
- Can a reviewer reconstruct how protected variables influenced the recommendation?
- Are all assumptions for protected variables visible and editable by authorized users?
- Is there a hard block if protected variables introduces protected-characteristic data or automated hiring behavior?
- Does protected variables generate an audit event when changed or used in a recommendation?
- Does protected variables have a fallback state when required data is missing?
- Does protected variables include sensitivity analysis when it materially changes the ranking?
- Does protected variables preserve the separation between task economics and individual hiring decisions?
- Does protected variables make uncertainty obvious rather than burying it in a footnote?

**Relevant system elements.**
- Options touched: AI-only, Intern-only, Employee-only, Contractor-only; Hybrid intern + AI, Hybrid employee + AI, Hybrid contractor + AI, Do not perform task, Defer pending more information.
- Core controls: human review, audit logging, assumption versioning, schema validation, math verification, RBAC, tenant isolation, source citation.
- Risk areas: stale-assumption risk, rubber-stamping risk, supervision-underestimate risk, AI-review-underestimate risk.

### 9. Uncertainty

**Purpose.** This section specifies how `uncertainty` must work inside `/19_acceptance_criteria.md` so that the blueprint is implementation-grade rather than merely conceptual.

**Required behavior.**
- Define the owner for uncertainty and record that owner in the project decision log.
- Describe the exact inputs required for uncertainty, including units, currency, timestamp, source, and confidence where relevant.
- Describe the exact outputs produced by uncertainty, including human-readable text and machine-readable fields when applicable.
- State all assumptions used by uncertainty; assumptions must be configurable rather than hard-coded unless they are pure system constants.
- Identify where uncertainty touches interns, employees, contractors, AI systems, hybrid workflows, deferral, or the do-not-perform option.
- Specify which parts of uncertainty are deterministic calculations and which parts may be AI-assisted summaries or estimates.
- Ensure uncertainty never uses protected characteristics, inferred protected traits, or irrelevant personal information.
- Attach human-review requirements to uncertainty whenever a recommendation could affect a real person, budget, staffing plan, or external output.
- Require audit logging for material changes, especially assumption edits, recommendation generation, review decisions, overrides, report exports, and outcome records.
- Expose uncertainty for uncertainty: confidence, low/base/high estimates, stale data warnings, and sensitivity drivers must be visible when material.
- Provide failure behavior for missing information: defer pending more information, lower confidence, block unsafe options, or escalate to the correct reviewer.
- Make sure uncertainty connects back to expected total cost, expected net value, ROI, risk-adjusted score, and break-even logic when economics are involved.

**Implementation details.**
- Create a typed object or documented artifact for uncertainty; do not leave it as informal notes.
- Add validation rules so uncertainty rejects impossible percentages, negative hours, missing units, stale assumptions, and unapproved strategic offsets.
- If uncertainty uses retrieved context, require document-level permissions, citations, stale-source detection, and conflict-resolution behavior.
- If uncertainty uses an LLM, require a versioned prompt, schema validation, repair behavior, confidence score, and Critic/Verifier review for recommendation-critical output.
- If uncertainty affects costs, separate cash costs from strategic offsets such as learning value and talent-pipeline value.
- If uncertainty affects deadlines, model probability of missing the deadline and business cost of delay instead of using vague urgency labels.
- If uncertainty affects quality, model expected quality, error probability, review burden, rework cost, and late-detection probability.
- If uncertainty affects AI use, model API usage, tool calls, orchestration, setup, retrieval, evaluation, maintenance, monitoring, privacy, and security risk.
- If uncertainty affects interns, model wage, burden, onboarding, training, supervision, ramp-up, rework, equipment, licenses, mentor time, and learning value.
- If uncertainty affects contractors, model procurement, onboarding, vendor management, security review, IP risk, availability risk, and contract rate.
- If uncertainty affects employees, model fully loaded hourly cost, context switching, opportunity cost, domain knowledge advantage, speed, and quality.
- Provide examples for uncertainty using placeholder values clearly marked as configurable assumptions.

**Validation and review checklist.**
- Can a reviewer reconstruct how uncertainty influenced the recommendation?
- Are all assumptions for uncertainty visible and editable by authorized users?
- Is there a hard block if uncertainty introduces protected-characteristic data or automated hiring behavior?
- Does uncertainty generate an audit event when changed or used in a recommendation?
- Does uncertainty have a fallback state when required data is missing?
- Does uncertainty include sensitivity analysis when it materially changes the ranking?
- Does uncertainty preserve the separation between task economics and individual hiring decisions?
- Does uncertainty make uncertainty obvious rather than burying it in a footnote?

**Relevant system elements.**
- Options touched: AI-only, Intern-only, Employee-only, Contractor-only; Hybrid intern + AI, Hybrid employee + AI, Hybrid contractor + AI, Do not perform task, Defer pending more information.
- Core controls: human review, audit logging, assumption versioning, schema validation, math verification, RBAC, tenant isolation, source citation.
- Risk areas: rubber-stamping risk, supervision-underestimate risk, AI-review-underestimate risk, deadline-manipulation risk.

### 10. Red-Team Cases

**Purpose.** This section specifies how `red-team cases` must work inside `/19_acceptance_criteria.md` so that the blueprint is implementation-grade rather than merely conceptual.

**Required behavior.**
- Define the owner for red-team cases and record that owner in the project decision log.
- Describe the exact inputs required for red-team cases, including units, currency, timestamp, source, and confidence where relevant.
- Describe the exact outputs produced by red-team cases, including human-readable text and machine-readable fields when applicable.
- State all assumptions used by red-team cases; assumptions must be configurable rather than hard-coded unless they are pure system constants.
- Identify where red-team cases touches interns, employees, contractors, AI systems, hybrid workflows, deferral, or the do-not-perform option.
- Specify which parts of red-team cases are deterministic calculations and which parts may be AI-assisted summaries or estimates.
- Ensure red-team cases never uses protected characteristics, inferred protected traits, or irrelevant personal information.
- Attach human-review requirements to red-team cases whenever a recommendation could affect a real person, budget, staffing plan, or external output.
- Require audit logging for material changes, especially assumption edits, recommendation generation, review decisions, overrides, report exports, and outcome records.
- Expose uncertainty for red-team cases: confidence, low/base/high estimates, stale data warnings, and sensitivity drivers must be visible when material.
- Provide failure behavior for missing information: defer pending more information, lower confidence, block unsafe options, or escalate to the correct reviewer.
- Make sure red-team cases connects back to expected total cost, expected net value, ROI, risk-adjusted score, and break-even logic when economics are involved.

**Implementation details.**
- Create a typed object or documented artifact for red-team cases; do not leave it as informal notes.
- Add validation rules so red-team cases rejects impossible percentages, negative hours, missing units, stale assumptions, and unapproved strategic offsets.
- If red-team cases uses retrieved context, require document-level permissions, citations, stale-source detection, and conflict-resolution behavior.
- If red-team cases uses an LLM, require a versioned prompt, schema validation, repair behavior, confidence score, and Critic/Verifier review for recommendation-critical output.
- If red-team cases affects costs, separate cash costs from strategic offsets such as learning value and talent-pipeline value.
- If red-team cases affects deadlines, model probability of missing the deadline and business cost of delay instead of using vague urgency labels.
- If red-team cases affects quality, model expected quality, error probability, review burden, rework cost, and late-detection probability.
- If red-team cases affects AI use, model API usage, tool calls, orchestration, setup, retrieval, evaluation, maintenance, monitoring, privacy, and security risk.
- If red-team cases affects interns, model wage, burden, onboarding, training, supervision, ramp-up, rework, equipment, licenses, mentor time, and learning value.
- If red-team cases affects contractors, model procurement, onboarding, vendor management, security review, IP risk, availability risk, and contract rate.
- If red-team cases affects employees, model fully loaded hourly cost, context switching, opportunity cost, domain knowledge advantage, speed, and quality.
- Provide examples for red-team cases using placeholder values clearly marked as configurable assumptions.

**Validation and review checklist.**
- Can a reviewer reconstruct how red-team cases influenced the recommendation?
- Are all assumptions for red-team cases visible and editable by authorized users?
- Is there a hard block if red-team cases introduces protected-characteristic data or automated hiring behavior?
- Does red-team cases generate an audit event when changed or used in a recommendation?
- Does red-team cases have a fallback state when required data is missing?
- Does red-team cases include sensitivity analysis when it materially changes the ranking?
- Does red-team cases preserve the separation between task economics and individual hiring decisions?
- Does red-team cases make uncertainty obvious rather than burying it in a footnote?

**Relevant system elements.**
- Options touched: AI-only, Intern-only, Employee-only, Contractor-only; Hybrid intern + AI, Hybrid employee + AI, Hybrid contractor + AI, Do not perform task, Defer pending more information.
- Core controls: human review, audit logging, assumption versioning, schema validation, math verification, RBAC, tenant isolation, source citation.
- Risk areas: supervision-underestimate risk, AI-review-underestimate risk, deadline-manipulation risk, strategic-value-inflation risk.

### 11. Release Gates

**Purpose.** This section specifies how `release gates` must work inside `/19_acceptance_criteria.md` so that the blueprint is implementation-grade rather than merely conceptual.

**Required behavior.**
- Define the owner for release gates and record that owner in the project decision log.
- Describe the exact inputs required for release gates, including units, currency, timestamp, source, and confidence where relevant.
- Describe the exact outputs produced by release gates, including human-readable text and machine-readable fields when applicable.
- State all assumptions used by release gates; assumptions must be configurable rather than hard-coded unless they are pure system constants.
- Identify where release gates touches interns, employees, contractors, AI systems, hybrid workflows, deferral, or the do-not-perform option.
- Specify which parts of release gates are deterministic calculations and which parts may be AI-assisted summaries or estimates.
- Ensure release gates never uses protected characteristics, inferred protected traits, or irrelevant personal information.
- Attach human-review requirements to release gates whenever a recommendation could affect a real person, budget, staffing plan, or external output.
- Require audit logging for material changes, especially assumption edits, recommendation generation, review decisions, overrides, report exports, and outcome records.
- Expose uncertainty for release gates: confidence, low/base/high estimates, stale data warnings, and sensitivity drivers must be visible when material.
- Provide failure behavior for missing information: defer pending more information, lower confidence, block unsafe options, or escalate to the correct reviewer.
- Make sure release gates connects back to expected total cost, expected net value, ROI, risk-adjusted score, and break-even logic when economics are involved.

**Implementation details.**
- Create a typed object or documented artifact for release gates; do not leave it as informal notes.
- Add validation rules so release gates rejects impossible percentages, negative hours, missing units, stale assumptions, and unapproved strategic offsets.
- If release gates uses retrieved context, require document-level permissions, citations, stale-source detection, and conflict-resolution behavior.
- If release gates uses an LLM, require a versioned prompt, schema validation, repair behavior, confidence score, and Critic/Verifier review for recommendation-critical output.
- If release gates affects costs, separate cash costs from strategic offsets such as learning value and talent-pipeline value.
- If release gates affects deadlines, model probability of missing the deadline and business cost of delay instead of using vague urgency labels.
- If release gates affects quality, model expected quality, error probability, review burden, rework cost, and late-detection probability.
- If release gates affects AI use, model API usage, tool calls, orchestration, setup, retrieval, evaluation, maintenance, monitoring, privacy, and security risk.
- If release gates affects interns, model wage, burden, onboarding, training, supervision, ramp-up, rework, equipment, licenses, mentor time, and learning value.
- If release gates affects contractors, model procurement, onboarding, vendor management, security review, IP risk, availability risk, and contract rate.
- If release gates affects employees, model fully loaded hourly cost, context switching, opportunity cost, domain knowledge advantage, speed, and quality.
- Provide examples for release gates using placeholder values clearly marked as configurable assumptions.

**Validation and review checklist.**
- Can a reviewer reconstruct how release gates influenced the recommendation?
- Are all assumptions for release gates visible and editable by authorized users?
- Is there a hard block if release gates introduces protected-characteristic data or automated hiring behavior?
- Does release gates generate an audit event when changed or used in a recommendation?
- Does release gates have a fallback state when required data is missing?
- Does release gates include sensitivity analysis when it materially changes the ranking?
- Does release gates preserve the separation between task economics and individual hiring decisions?
- Does release gates make uncertainty obvious rather than burying it in a footnote?

**Relevant system elements.**
- Options touched: AI-only, Intern-only, Employee-only, Contractor-only; Hybrid intern + AI, Hybrid employee + AI, Hybrid contractor + AI, Do not perform task, Defer pending more information.
- Core controls: human review, audit logging, assumption versioning, schema validation, math verification, RBAC, tenant isolation, source citation.
- Risk areas: AI-review-underestimate risk, deadline-manipulation risk, strategic-value-inflation risk.

### 12. Failure Conditions

**Purpose.** This section specifies how `failure conditions` must work inside `/19_acceptance_criteria.md` so that the blueprint is implementation-grade rather than merely conceptual.

**Required behavior.**
- Define the owner for failure conditions and record that owner in the project decision log.
- Describe the exact inputs required for failure conditions, including units, currency, timestamp, source, and confidence where relevant.
- Describe the exact outputs produced by failure conditions, including human-readable text and machine-readable fields when applicable.
- State all assumptions used by failure conditions; assumptions must be configurable rather than hard-coded unless they are pure system constants.
- Identify where failure conditions touches interns, employees, contractors, AI systems, hybrid workflows, deferral, or the do-not-perform option.
- Specify which parts of failure conditions are deterministic calculations and which parts may be AI-assisted summaries or estimates.
- Ensure failure conditions never uses protected characteristics, inferred protected traits, or irrelevant personal information.
- Attach human-review requirements to failure conditions whenever a recommendation could affect a real person, budget, staffing plan, or external output.
- Require audit logging for material changes, especially assumption edits, recommendation generation, review decisions, overrides, report exports, and outcome records.
- Expose uncertainty for failure conditions: confidence, low/base/high estimates, stale data warnings, and sensitivity drivers must be visible when material.
- Provide failure behavior for missing information: defer pending more information, lower confidence, block unsafe options, or escalate to the correct reviewer.
- Make sure failure conditions connects back to expected total cost, expected net value, ROI, risk-adjusted score, and break-even logic when economics are involved.

**Implementation details.**
- Create a typed object or documented artifact for failure conditions; do not leave it as informal notes.
- Add validation rules so failure conditions rejects impossible percentages, negative hours, missing units, stale assumptions, and unapproved strategic offsets.
- If failure conditions uses retrieved context, require document-level permissions, citations, stale-source detection, and conflict-resolution behavior.
- If failure conditions uses an LLM, require a versioned prompt, schema validation, repair behavior, confidence score, and Critic/Verifier review for recommendation-critical output.
- If failure conditions affects costs, separate cash costs from strategic offsets such as learning value and talent-pipeline value.
- If failure conditions affects deadlines, model probability of missing the deadline and business cost of delay instead of using vague urgency labels.
- If failure conditions affects quality, model expected quality, error probability, review burden, rework cost, and late-detection probability.
- If failure conditions affects AI use, model API usage, tool calls, orchestration, setup, retrieval, evaluation, maintenance, monitoring, privacy, and security risk.
- If failure conditions affects interns, model wage, burden, onboarding, training, supervision, ramp-up, rework, equipment, licenses, mentor time, and learning value.
- If failure conditions affects contractors, model procurement, onboarding, vendor management, security review, IP risk, availability risk, and contract rate.
- If failure conditions affects employees, model fully loaded hourly cost, context switching, opportunity cost, domain knowledge advantage, speed, and quality.
- Provide examples for failure conditions using placeholder values clearly marked as configurable assumptions.

**Validation and review checklist.**
- Can a reviewer reconstruct how failure conditions influenced the recommendation?
- Are all assumptions for failure conditions visible and editable by authorized users?
- Is there a hard block if failure conditions introduces protected-characteristic data or automated hiring behavior?
- Does failure conditions generate an audit event when changed or used in a recommendation?
- Does failure conditions have a fallback state when required data is missing?
- Does failure conditions include sensitivity analysis when it materially changes the ranking?
- Does failure conditions preserve the separation between task economics and individual hiring decisions?
- Does failure conditions make uncertainty obvious rather than burying it in a footnote?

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

- `/19_acceptance_criteria.md` identifies owners and reviewers for every material decision.
- `/19_acceptance_criteria.md` makes human-review gates impossible to miss.
- `/19_acceptance_criteria.md` separates deterministic calculation from AI-generated explanation.
- `/19_acceptance_criteria.md` includes enough detail to create implementation tickets.
- `/19_acceptance_criteria.md` includes enough detail to create tests and acceptance criteria.
- `/19_acceptance_criteria.md` includes enough detail for legal, finance, security, and AI reviewers to inspect the design.
- `/19_acceptance_criteria.md` preserves the non-negotiable rule that the system is decision support, not automated hiring.

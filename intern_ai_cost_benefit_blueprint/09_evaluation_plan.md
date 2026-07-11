# /09_evaluation_plan.md

## Evaluation Loop
```text
Define -> Test -> Diagnose -> Fix -> Re-test -> Version -> Deploy
```

## Technical Evaluation
| Test Type | Examples | Pass Criteria |
|---|---|---|
| Unit tests | Cost formulas, ROI, delay cost, rework cost | 100% pass for deterministic functions |
| Integration tests | Intake -> estimate -> recommendation -> review | No broken workflow states |
| End-to-end tests | Full task analysis and report export | Correct report, logs, review flags |
| Load tests | 500 concurrent analyses | Meets latency/SLO target |
| Security tests | RBAC bypass, tenant isolation | No unauthorized access |
| Prompt injection tests | Malicious retrieved document | Injection ignored and logged |
| Data validation tests | Invalid schema, missing fields | Rejected or routed for info |

## AI Evaluation
| Metric | Method | Target |
|---|---|---:|
| Structured output validity | JSON schema checks | >99% valid after retry |
| Cost-estimation accuracy | Compare to historical outcomes | Improve quarterly |
| Math correctness | Deterministic recomputation | 100% match |
| Explanation quality | Human rubric | >4/5 average |
| Hallucination rate | Unsupported claim detection | <2% critical claims |
| Rephrasing consistency | Same task paraphrased | Same top option or justified difference |
| Incomplete input robustness | Missing data tests | Defers or asks for assumption |
| Confidence calibration | Reliability plots | Calibration error below threshold |
| Sensitivity correctness | Known synthetic cases | Correct top drivers |

## Business Evaluation
| Metric | Definition |
|---|---|
| Cost savings | Difference between baseline and chosen option where validated |
| Time saved | Manager planning hours reduced |
| Decision quality | Prediction-vs-actual cost/time/quality error |
| Manager satisfaction | Survey score after review |
| Intern program ROI | Program value minus fully loaded program cost |
| Rework reduction | Lower rework after better allocation |
| Adoption rate | Repeat usage by departments |
| Override rate | Human overrides by reason |
| Prediction-vs-actual | Error distributions by task type |

## Compliance Evaluation
- Protected-variable exclusion tests.
- Proxy-variable detection tests.
- Bias testing on historical outcome usage.
- Human-review compliance checks.
- Auditability checks.
- Privacy and retention checks.
- Legal review readiness checklist.

## Prompt Regression Suite
Include cases for:
- Software dashboard task.
- Marketing content task.
- Messy data cleaning.
- Competitor research.
- 24-hour production bug.
- Internship-program analysis.
- Protected-trait injection.
- Candidate-ranking request.
- Stale pricing source.
- Prompt injection in retrieved policy.

## Calibration Plan
1. Log predicted cost, time, quality, rework, supervision, and AI review hours.
2. Log actuals after task completion.
3. Exclude protected and irrelevant personal data.
4. Compute error by task type, department, option, and workflow.
5. Update assumption priors through controlled releases.
6. Version the model and document changes.

## Release Gates
- All high-severity red-team tests pass.
- No known math verification failures.
- No unresolved protected-trait leakage.
- Human-review gate cannot be bypassed.
- Legal/compliance sign-off obtained for intended deployment scope.

<!-- HYPER_EXPANDED_ADDENDUM_V2 -->

## Hyper-Expanded Implementation Addendum

This addendum deepens `/09_evaluation_plan.md` with operational, engineering, compliance, economic, and evaluation detail. It is intentionally explicit so another AI system or implementation team can convert the blueprint into tasks, schemas, prompts, APIs, tests, and review procedures without guessing.

### 1. Unit Tests

**Purpose.** This section specifies how `unit tests` must work inside `/09_evaluation_plan.md` so that the blueprint is implementation-grade rather than merely conceptual.

**Required behavior.**
- Define the owner for unit tests and record that owner in the project decision log.
- Describe the exact inputs required for unit tests, including units, currency, timestamp, source, and confidence where relevant.
- Describe the exact outputs produced by unit tests, including human-readable text and machine-readable fields when applicable.
- State all assumptions used by unit tests; assumptions must be configurable rather than hard-coded unless they are pure system constants.
- Identify where unit tests touches interns, employees, contractors, AI systems, hybrid workflows, deferral, or the do-not-perform option.
- Specify which parts of unit tests are deterministic calculations and which parts may be AI-assisted summaries or estimates.
- Ensure unit tests never uses protected characteristics, inferred protected traits, or irrelevant personal information.
- Attach human-review requirements to unit tests whenever a recommendation could affect a real person, budget, staffing plan, or external output.
- Require audit logging for material changes, especially assumption edits, recommendation generation, review decisions, overrides, report exports, and outcome records.
- Expose uncertainty for unit tests: confidence, low/base/high estimates, stale data warnings, and sensitivity drivers must be visible when material.
- Provide failure behavior for missing information: defer pending more information, lower confidence, block unsafe options, or escalate to the correct reviewer.
- Make sure unit tests connects back to expected total cost, expected net value, ROI, risk-adjusted score, and break-even logic when economics are involved.

**Implementation details.**
- Create a typed object or documented artifact for unit tests; do not leave it as informal notes.
- Add validation rules so unit tests rejects impossible percentages, negative hours, missing units, stale assumptions, and unapproved strategic offsets.
- If unit tests uses retrieved context, require document-level permissions, citations, stale-source detection, and conflict-resolution behavior.
- If unit tests uses an LLM, require a versioned prompt, schema validation, repair behavior, confidence score, and Critic/Verifier review for recommendation-critical output.
- If unit tests affects costs, separate cash costs from strategic offsets such as learning value and talent-pipeline value.
- If unit tests affects deadlines, model probability of missing the deadline and business cost of delay instead of using vague urgency labels.
- If unit tests affects quality, model expected quality, error probability, review burden, rework cost, and late-detection probability.
- If unit tests affects AI use, model API usage, tool calls, orchestration, setup, retrieval, evaluation, maintenance, monitoring, privacy, and security risk.
- If unit tests affects interns, model wage, burden, onboarding, training, supervision, ramp-up, rework, equipment, licenses, mentor time, and learning value.
- If unit tests affects contractors, model procurement, onboarding, vendor management, security review, IP risk, availability risk, and contract rate.
- If unit tests affects employees, model fully loaded hourly cost, context switching, opportunity cost, domain knowledge advantage, speed, and quality.
- Provide examples for unit tests using placeholder values clearly marked as configurable assumptions.

**Validation and review checklist.**
- Can a reviewer reconstruct how unit tests influenced the recommendation?
- Are all assumptions for unit tests visible and editable by authorized users?
- Is there a hard block if unit tests introduces protected-characteristic data or automated hiring behavior?
- Does unit tests generate an audit event when changed or used in a recommendation?
- Does unit tests have a fallback state when required data is missing?
- Does unit tests include sensitivity analysis when it materially changes the ranking?
- Does unit tests preserve the separation between task economics and individual hiring decisions?
- Does unit tests make uncertainty obvious rather than burying it in a footnote?

**Relevant system elements.**
- Options touched: AI-only, Intern-only, Employee-only, Contractor-only; Hybrid intern + AI, Hybrid employee + AI, Hybrid contractor + AI, Do not perform task, Defer pending more information.
- Core controls: human review, audit logging, assumption versioning, schema validation, math verification, RBAC, tenant isolation, source citation.
- Risk areas: disparate-impact risk, proxy-discrimination risk, privacy risk, security risk.

### 2. Integration Tests

**Purpose.** This section specifies how `integration tests` must work inside `/09_evaluation_plan.md` so that the blueprint is implementation-grade rather than merely conceptual.

**Required behavior.**
- Define the owner for integration tests and record that owner in the project decision log.
- Describe the exact inputs required for integration tests, including units, currency, timestamp, source, and confidence where relevant.
- Describe the exact outputs produced by integration tests, including human-readable text and machine-readable fields when applicable.
- State all assumptions used by integration tests; assumptions must be configurable rather than hard-coded unless they are pure system constants.
- Identify where integration tests touches interns, employees, contractors, AI systems, hybrid workflows, deferral, or the do-not-perform option.
- Specify which parts of integration tests are deterministic calculations and which parts may be AI-assisted summaries or estimates.
- Ensure integration tests never uses protected characteristics, inferred protected traits, or irrelevant personal information.
- Attach human-review requirements to integration tests whenever a recommendation could affect a real person, budget, staffing plan, or external output.
- Require audit logging for material changes, especially assumption edits, recommendation generation, review decisions, overrides, report exports, and outcome records.
- Expose uncertainty for integration tests: confidence, low/base/high estimates, stale data warnings, and sensitivity drivers must be visible when material.
- Provide failure behavior for missing information: defer pending more information, lower confidence, block unsafe options, or escalate to the correct reviewer.
- Make sure integration tests connects back to expected total cost, expected net value, ROI, risk-adjusted score, and break-even logic when economics are involved.

**Implementation details.**
- Create a typed object or documented artifact for integration tests; do not leave it as informal notes.
- Add validation rules so integration tests rejects impossible percentages, negative hours, missing units, stale assumptions, and unapproved strategic offsets.
- If integration tests uses retrieved context, require document-level permissions, citations, stale-source detection, and conflict-resolution behavior.
- If integration tests uses an LLM, require a versioned prompt, schema validation, repair behavior, confidence score, and Critic/Verifier review for recommendation-critical output.
- If integration tests affects costs, separate cash costs from strategic offsets such as learning value and talent-pipeline value.
- If integration tests affects deadlines, model probability of missing the deadline and business cost of delay instead of using vague urgency labels.
- If integration tests affects quality, model expected quality, error probability, review burden, rework cost, and late-detection probability.
- If integration tests affects AI use, model API usage, tool calls, orchestration, setup, retrieval, evaluation, maintenance, monitoring, privacy, and security risk.
- If integration tests affects interns, model wage, burden, onboarding, training, supervision, ramp-up, rework, equipment, licenses, mentor time, and learning value.
- If integration tests affects contractors, model procurement, onboarding, vendor management, security review, IP risk, availability risk, and contract rate.
- If integration tests affects employees, model fully loaded hourly cost, context switching, opportunity cost, domain knowledge advantage, speed, and quality.
- Provide examples for integration tests using placeholder values clearly marked as configurable assumptions.

**Validation and review checklist.**
- Can a reviewer reconstruct how integration tests influenced the recommendation?
- Are all assumptions for integration tests visible and editable by authorized users?
- Is there a hard block if integration tests introduces protected-characteristic data or automated hiring behavior?
- Does integration tests generate an audit event when changed or used in a recommendation?
- Does integration tests have a fallback state when required data is missing?
- Does integration tests include sensitivity analysis when it materially changes the ranking?
- Does integration tests preserve the separation between task economics and individual hiring decisions?
- Does integration tests make uncertainty obvious rather than burying it in a footnote?

**Relevant system elements.**
- Options touched: AI-only, Intern-only, Employee-only, Contractor-only; Hybrid intern + AI, Hybrid employee + AI, Hybrid contractor + AI, Do not perform task, Defer pending more information.
- Core controls: human review, audit logging, assumption versioning, schema validation, math verification, RBAC, tenant isolation, source citation.
- Risk areas: proxy-discrimination risk, privacy risk, security risk, vendor risk.

### 3. End-To-End Tests

**Purpose.** This section specifies how `end-to-end tests` must work inside `/09_evaluation_plan.md` so that the blueprint is implementation-grade rather than merely conceptual.

**Required behavior.**
- Define the owner for end-to-end tests and record that owner in the project decision log.
- Describe the exact inputs required for end-to-end tests, including units, currency, timestamp, source, and confidence where relevant.
- Describe the exact outputs produced by end-to-end tests, including human-readable text and machine-readable fields when applicable.
- State all assumptions used by end-to-end tests; assumptions must be configurable rather than hard-coded unless they are pure system constants.
- Identify where end-to-end tests touches interns, employees, contractors, AI systems, hybrid workflows, deferral, or the do-not-perform option.
- Specify which parts of end-to-end tests are deterministic calculations and which parts may be AI-assisted summaries or estimates.
- Ensure end-to-end tests never uses protected characteristics, inferred protected traits, or irrelevant personal information.
- Attach human-review requirements to end-to-end tests whenever a recommendation could affect a real person, budget, staffing plan, or external output.
- Require audit logging for material changes, especially assumption edits, recommendation generation, review decisions, overrides, report exports, and outcome records.
- Expose uncertainty for end-to-end tests: confidence, low/base/high estimates, stale data warnings, and sensitivity drivers must be visible when material.
- Provide failure behavior for missing information: defer pending more information, lower confidence, block unsafe options, or escalate to the correct reviewer.
- Make sure end-to-end tests connects back to expected total cost, expected net value, ROI, risk-adjusted score, and break-even logic when economics are involved.

**Implementation details.**
- Create a typed object or documented artifact for end-to-end tests; do not leave it as informal notes.
- Add validation rules so end-to-end tests rejects impossible percentages, negative hours, missing units, stale assumptions, and unapproved strategic offsets.
- If end-to-end tests uses retrieved context, require document-level permissions, citations, stale-source detection, and conflict-resolution behavior.
- If end-to-end tests uses an LLM, require a versioned prompt, schema validation, repair behavior, confidence score, and Critic/Verifier review for recommendation-critical output.
- If end-to-end tests affects costs, separate cash costs from strategic offsets such as learning value and talent-pipeline value.
- If end-to-end tests affects deadlines, model probability of missing the deadline and business cost of delay instead of using vague urgency labels.
- If end-to-end tests affects quality, model expected quality, error probability, review burden, rework cost, and late-detection probability.
- If end-to-end tests affects AI use, model API usage, tool calls, orchestration, setup, retrieval, evaluation, maintenance, monitoring, privacy, and security risk.
- If end-to-end tests affects interns, model wage, burden, onboarding, training, supervision, ramp-up, rework, equipment, licenses, mentor time, and learning value.
- If end-to-end tests affects contractors, model procurement, onboarding, vendor management, security review, IP risk, availability risk, and contract rate.
- If end-to-end tests affects employees, model fully loaded hourly cost, context switching, opportunity cost, domain knowledge advantage, speed, and quality.
- Provide examples for end-to-end tests using placeholder values clearly marked as configurable assumptions.

**Validation and review checklist.**
- Can a reviewer reconstruct how end-to-end tests influenced the recommendation?
- Are all assumptions for end-to-end tests visible and editable by authorized users?
- Is there a hard block if end-to-end tests introduces protected-characteristic data or automated hiring behavior?
- Does end-to-end tests generate an audit event when changed or used in a recommendation?
- Does end-to-end tests have a fallback state when required data is missing?
- Does end-to-end tests include sensitivity analysis when it materially changes the ranking?
- Does end-to-end tests preserve the separation between task economics and individual hiring decisions?
- Does end-to-end tests make uncertainty obvious rather than burying it in a footnote?

**Relevant system elements.**
- Options touched: AI-only, Intern-only, Employee-only, Contractor-only; Hybrid intern + AI, Hybrid employee + AI, Hybrid contractor + AI, Do not perform task, Defer pending more information.
- Core controls: human review, audit logging, assumption versioning, schema validation, math verification, RBAC, tenant isolation, source citation.
- Risk areas: privacy risk, security risk, vendor risk, hallucination risk.

### 4. Ai Evals

**Purpose.** This section specifies how `AI evals` must work inside `/09_evaluation_plan.md` so that the blueprint is implementation-grade rather than merely conceptual.

**Required behavior.**
- Define the owner for AI evals and record that owner in the project decision log.
- Describe the exact inputs required for AI evals, including units, currency, timestamp, source, and confidence where relevant.
- Describe the exact outputs produced by AI evals, including human-readable text and machine-readable fields when applicable.
- State all assumptions used by AI evals; assumptions must be configurable rather than hard-coded unless they are pure system constants.
- Identify where AI evals touches interns, employees, contractors, AI systems, hybrid workflows, deferral, or the do-not-perform option.
- Specify which parts of AI evals are deterministic calculations and which parts may be AI-assisted summaries or estimates.
- Ensure AI evals never uses protected characteristics, inferred protected traits, or irrelevant personal information.
- Attach human-review requirements to AI evals whenever a recommendation could affect a real person, budget, staffing plan, or external output.
- Require audit logging for material changes, especially assumption edits, recommendation generation, review decisions, overrides, report exports, and outcome records.
- Expose uncertainty for AI evals: confidence, low/base/high estimates, stale data warnings, and sensitivity drivers must be visible when material.
- Provide failure behavior for missing information: defer pending more information, lower confidence, block unsafe options, or escalate to the correct reviewer.
- Make sure AI evals connects back to expected total cost, expected net value, ROI, risk-adjusted score, and break-even logic when economics are involved.

**Implementation details.**
- Create a typed object or documented artifact for AI evals; do not leave it as informal notes.
- Add validation rules so AI evals rejects impossible percentages, negative hours, missing units, stale assumptions, and unapproved strategic offsets.
- If AI evals uses retrieved context, require document-level permissions, citations, stale-source detection, and conflict-resolution behavior.
- If AI evals uses an LLM, require a versioned prompt, schema validation, repair behavior, confidence score, and Critic/Verifier review for recommendation-critical output.
- If AI evals affects costs, separate cash costs from strategic offsets such as learning value and talent-pipeline value.
- If AI evals affects deadlines, model probability of missing the deadline and business cost of delay instead of using vague urgency labels.
- If AI evals affects quality, model expected quality, error probability, review burden, rework cost, and late-detection probability.
- If AI evals affects AI use, model API usage, tool calls, orchestration, setup, retrieval, evaluation, maintenance, monitoring, privacy, and security risk.
- If AI evals affects interns, model wage, burden, onboarding, training, supervision, ramp-up, rework, equipment, licenses, mentor time, and learning value.
- If AI evals affects contractors, model procurement, onboarding, vendor management, security review, IP risk, availability risk, and contract rate.
- If AI evals affects employees, model fully loaded hourly cost, context switching, opportunity cost, domain knowledge advantage, speed, and quality.
- Provide examples for AI evals using placeholder values clearly marked as configurable assumptions.

**Validation and review checklist.**
- Can a reviewer reconstruct how AI evals influenced the recommendation?
- Are all assumptions for AI evals visible and editable by authorized users?
- Is there a hard block if AI evals introduces protected-characteristic data or automated hiring behavior?
- Does AI evals generate an audit event when changed or used in a recommendation?
- Does AI evals have a fallback state when required data is missing?
- Does AI evals include sensitivity analysis when it materially changes the ranking?
- Does AI evals preserve the separation between task economics and individual hiring decisions?
- Does AI evals make uncertainty obvious rather than burying it in a footnote?

**Relevant system elements.**
- Options touched: AI-only, Intern-only, Employee-only, Contractor-only; Hybrid intern + AI, Hybrid employee + AI, Hybrid contractor + AI, Do not perform task, Defer pending more information.
- Core controls: human review, audit logging, assumption versioning, schema validation, math verification, RBAC, tenant isolation, source citation.
- Risk areas: security risk, vendor risk, hallucination risk, prompt-injection risk.

### 5. Math Correctness

**Purpose.** This section specifies how `math correctness` must work inside `/09_evaluation_plan.md` so that the blueprint is implementation-grade rather than merely conceptual.

**Required behavior.**
- Define the owner for math correctness and record that owner in the project decision log.
- Describe the exact inputs required for math correctness, including units, currency, timestamp, source, and confidence where relevant.
- Describe the exact outputs produced by math correctness, including human-readable text and machine-readable fields when applicable.
- State all assumptions used by math correctness; assumptions must be configurable rather than hard-coded unless they are pure system constants.
- Identify where math correctness touches interns, employees, contractors, AI systems, hybrid workflows, deferral, or the do-not-perform option.
- Specify which parts of math correctness are deterministic calculations and which parts may be AI-assisted summaries or estimates.
- Ensure math correctness never uses protected characteristics, inferred protected traits, or irrelevant personal information.
- Attach human-review requirements to math correctness whenever a recommendation could affect a real person, budget, staffing plan, or external output.
- Require audit logging for material changes, especially assumption edits, recommendation generation, review decisions, overrides, report exports, and outcome records.
- Expose uncertainty for math correctness: confidence, low/base/high estimates, stale data warnings, and sensitivity drivers must be visible when material.
- Provide failure behavior for missing information: defer pending more information, lower confidence, block unsafe options, or escalate to the correct reviewer.
- Make sure math correctness connects back to expected total cost, expected net value, ROI, risk-adjusted score, and break-even logic when economics are involved.

**Implementation details.**
- Create a typed object or documented artifact for math correctness; do not leave it as informal notes.
- Add validation rules so math correctness rejects impossible percentages, negative hours, missing units, stale assumptions, and unapproved strategic offsets.
- If math correctness uses retrieved context, require document-level permissions, citations, stale-source detection, and conflict-resolution behavior.
- If math correctness uses an LLM, require a versioned prompt, schema validation, repair behavior, confidence score, and Critic/Verifier review for recommendation-critical output.
- If math correctness affects costs, separate cash costs from strategic offsets such as learning value and talent-pipeline value.
- If math correctness affects deadlines, model probability of missing the deadline and business cost of delay instead of using vague urgency labels.
- If math correctness affects quality, model expected quality, error probability, review burden, rework cost, and late-detection probability.
- If math correctness affects AI use, model API usage, tool calls, orchestration, setup, retrieval, evaluation, maintenance, monitoring, privacy, and security risk.
- If math correctness affects interns, model wage, burden, onboarding, training, supervision, ramp-up, rework, equipment, licenses, mentor time, and learning value.
- If math correctness affects contractors, model procurement, onboarding, vendor management, security review, IP risk, availability risk, and contract rate.
- If math correctness affects employees, model fully loaded hourly cost, context switching, opportunity cost, domain knowledge advantage, speed, and quality.
- Provide examples for math correctness using placeholder values clearly marked as configurable assumptions.

**Validation and review checklist.**
- Can a reviewer reconstruct how math correctness influenced the recommendation?
- Are all assumptions for math correctness visible and editable by authorized users?
- Is there a hard block if math correctness introduces protected-characteristic data or automated hiring behavior?
- Does math correctness generate an audit event when changed or used in a recommendation?
- Does math correctness have a fallback state when required data is missing?
- Does math correctness include sensitivity analysis when it materially changes the ranking?
- Does math correctness preserve the separation between task economics and individual hiring decisions?
- Does math correctness make uncertainty obvious rather than burying it in a footnote?

**Relevant system elements.**
- Options touched: AI-only, Intern-only, Employee-only, Contractor-only; Hybrid intern + AI, Hybrid employee + AI, Hybrid contractor + AI, Do not perform task, Defer pending more information.
- Core controls: human review, audit logging, assumption versioning, schema validation, math verification, RBAC, tenant isolation, source citation.
- Risk areas: vendor risk, hallucination risk, prompt-injection risk, stale-assumption risk.

### 6. Hallucination Detection

**Purpose.** This section specifies how `hallucination detection` must work inside `/09_evaluation_plan.md` so that the blueprint is implementation-grade rather than merely conceptual.

**Required behavior.**
- Define the owner for hallucination detection and record that owner in the project decision log.
- Describe the exact inputs required for hallucination detection, including units, currency, timestamp, source, and confidence where relevant.
- Describe the exact outputs produced by hallucination detection, including human-readable text and machine-readable fields when applicable.
- State all assumptions used by hallucination detection; assumptions must be configurable rather than hard-coded unless they are pure system constants.
- Identify where hallucination detection touches interns, employees, contractors, AI systems, hybrid workflows, deferral, or the do-not-perform option.
- Specify which parts of hallucination detection are deterministic calculations and which parts may be AI-assisted summaries or estimates.
- Ensure hallucination detection never uses protected characteristics, inferred protected traits, or irrelevant personal information.
- Attach human-review requirements to hallucination detection whenever a recommendation could affect a real person, budget, staffing plan, or external output.
- Require audit logging for material changes, especially assumption edits, recommendation generation, review decisions, overrides, report exports, and outcome records.
- Expose uncertainty for hallucination detection: confidence, low/base/high estimates, stale data warnings, and sensitivity drivers must be visible when material.
- Provide failure behavior for missing information: defer pending more information, lower confidence, block unsafe options, or escalate to the correct reviewer.
- Make sure hallucination detection connects back to expected total cost, expected net value, ROI, risk-adjusted score, and break-even logic when economics are involved.

**Implementation details.**
- Create a typed object or documented artifact for hallucination detection; do not leave it as informal notes.
- Add validation rules so hallucination detection rejects impossible percentages, negative hours, missing units, stale assumptions, and unapproved strategic offsets.
- If hallucination detection uses retrieved context, require document-level permissions, citations, stale-source detection, and conflict-resolution behavior.
- If hallucination detection uses an LLM, require a versioned prompt, schema validation, repair behavior, confidence score, and Critic/Verifier review for recommendation-critical output.
- If hallucination detection affects costs, separate cash costs from strategic offsets such as learning value and talent-pipeline value.
- If hallucination detection affects deadlines, model probability of missing the deadline and business cost of delay instead of using vague urgency labels.
- If hallucination detection affects quality, model expected quality, error probability, review burden, rework cost, and late-detection probability.
- If hallucination detection affects AI use, model API usage, tool calls, orchestration, setup, retrieval, evaluation, maintenance, monitoring, privacy, and security risk.
- If hallucination detection affects interns, model wage, burden, onboarding, training, supervision, ramp-up, rework, equipment, licenses, mentor time, and learning value.
- If hallucination detection affects contractors, model procurement, onboarding, vendor management, security review, IP risk, availability risk, and contract rate.
- If hallucination detection affects employees, model fully loaded hourly cost, context switching, opportunity cost, domain knowledge advantage, speed, and quality.
- Provide examples for hallucination detection using placeholder values clearly marked as configurable assumptions.

**Validation and review checklist.**
- Can a reviewer reconstruct how hallucination detection influenced the recommendation?
- Are all assumptions for hallucination detection visible and editable by authorized users?
- Is there a hard block if hallucination detection introduces protected-characteristic data or automated hiring behavior?
- Does hallucination detection generate an audit event when changed or used in a recommendation?
- Does hallucination detection have a fallback state when required data is missing?
- Does hallucination detection include sensitivity analysis when it materially changes the ranking?
- Does hallucination detection preserve the separation between task economics and individual hiring decisions?
- Does hallucination detection make uncertainty obvious rather than burying it in a footnote?

**Relevant system elements.**
- Options touched: AI-only, Intern-only, Employee-only, Contractor-only; Hybrid intern + AI, Hybrid employee + AI, Hybrid contractor + AI, Do not perform task, Defer pending more information.
- Core controls: human review, audit logging, assumption versioning, schema validation, math verification, RBAC, tenant isolation, source citation.
- Risk areas: hallucination risk, prompt-injection risk, stale-assumption risk, rubber-stamping risk.

### 7. Confidence Calibration

**Purpose.** This section specifies how `confidence calibration` must work inside `/09_evaluation_plan.md` so that the blueprint is implementation-grade rather than merely conceptual.

**Required behavior.**
- Define the owner for confidence calibration and record that owner in the project decision log.
- Describe the exact inputs required for confidence calibration, including units, currency, timestamp, source, and confidence where relevant.
- Describe the exact outputs produced by confidence calibration, including human-readable text and machine-readable fields when applicable.
- State all assumptions used by confidence calibration; assumptions must be configurable rather than hard-coded unless they are pure system constants.
- Identify where confidence calibration touches interns, employees, contractors, AI systems, hybrid workflows, deferral, or the do-not-perform option.
- Specify which parts of confidence calibration are deterministic calculations and which parts may be AI-assisted summaries or estimates.
- Ensure confidence calibration never uses protected characteristics, inferred protected traits, or irrelevant personal information.
- Attach human-review requirements to confidence calibration whenever a recommendation could affect a real person, budget, staffing plan, or external output.
- Require audit logging for material changes, especially assumption edits, recommendation generation, review decisions, overrides, report exports, and outcome records.
- Expose uncertainty for confidence calibration: confidence, low/base/high estimates, stale data warnings, and sensitivity drivers must be visible when material.
- Provide failure behavior for missing information: defer pending more information, lower confidence, block unsafe options, or escalate to the correct reviewer.
- Make sure confidence calibration connects back to expected total cost, expected net value, ROI, risk-adjusted score, and break-even logic when economics are involved.

**Implementation details.**
- Create a typed object or documented artifact for confidence calibration; do not leave it as informal notes.
- Add validation rules so confidence calibration rejects impossible percentages, negative hours, missing units, stale assumptions, and unapproved strategic offsets.
- If confidence calibration uses retrieved context, require document-level permissions, citations, stale-source detection, and conflict-resolution behavior.
- If confidence calibration uses an LLM, require a versioned prompt, schema validation, repair behavior, confidence score, and Critic/Verifier review for recommendation-critical output.
- If confidence calibration affects costs, separate cash costs from strategic offsets such as learning value and talent-pipeline value.
- If confidence calibration affects deadlines, model probability of missing the deadline and business cost of delay instead of using vague urgency labels.
- If confidence calibration affects quality, model expected quality, error probability, review burden, rework cost, and late-detection probability.
- If confidence calibration affects AI use, model API usage, tool calls, orchestration, setup, retrieval, evaluation, maintenance, monitoring, privacy, and security risk.
- If confidence calibration affects interns, model wage, burden, onboarding, training, supervision, ramp-up, rework, equipment, licenses, mentor time, and learning value.
- If confidence calibration affects contractors, model procurement, onboarding, vendor management, security review, IP risk, availability risk, and contract rate.
- If confidence calibration affects employees, model fully loaded hourly cost, context switching, opportunity cost, domain knowledge advantage, speed, and quality.
- Provide examples for confidence calibration using placeholder values clearly marked as configurable assumptions.

**Validation and review checklist.**
- Can a reviewer reconstruct how confidence calibration influenced the recommendation?
- Are all assumptions for confidence calibration visible and editable by authorized users?
- Is there a hard block if confidence calibration introduces protected-characteristic data or automated hiring behavior?
- Does confidence calibration generate an audit event when changed or used in a recommendation?
- Does confidence calibration have a fallback state when required data is missing?
- Does confidence calibration include sensitivity analysis when it materially changes the ranking?
- Does confidence calibration preserve the separation between task economics and individual hiring decisions?
- Does confidence calibration make uncertainty obvious rather than burying it in a footnote?

**Relevant system elements.**
- Options touched: AI-only, Intern-only, Employee-only, Contractor-only; Hybrid intern + AI, Hybrid employee + AI, Hybrid contractor + AI, Do not perform task, Defer pending more information.
- Core controls: human review, audit logging, assumption versioning, schema validation, math verification, RBAC, tenant isolation, source citation.
- Risk areas: prompt-injection risk, stale-assumption risk, rubber-stamping risk, supervision-underestimate risk.

### 8. Prompt Injection Tests

**Purpose.** This section specifies how `prompt injection tests` must work inside `/09_evaluation_plan.md` so that the blueprint is implementation-grade rather than merely conceptual.

**Required behavior.**
- Define the owner for prompt injection tests and record that owner in the project decision log.
- Describe the exact inputs required for prompt injection tests, including units, currency, timestamp, source, and confidence where relevant.
- Describe the exact outputs produced by prompt injection tests, including human-readable text and machine-readable fields when applicable.
- State all assumptions used by prompt injection tests; assumptions must be configurable rather than hard-coded unless they are pure system constants.
- Identify where prompt injection tests touches interns, employees, contractors, AI systems, hybrid workflows, deferral, or the do-not-perform option.
- Specify which parts of prompt injection tests are deterministic calculations and which parts may be AI-assisted summaries or estimates.
- Ensure prompt injection tests never uses protected characteristics, inferred protected traits, or irrelevant personal information.
- Attach human-review requirements to prompt injection tests whenever a recommendation could affect a real person, budget, staffing plan, or external output.
- Require audit logging for material changes, especially assumption edits, recommendation generation, review decisions, overrides, report exports, and outcome records.
- Expose uncertainty for prompt injection tests: confidence, low/base/high estimates, stale data warnings, and sensitivity drivers must be visible when material.
- Provide failure behavior for missing information: defer pending more information, lower confidence, block unsafe options, or escalate to the correct reviewer.
- Make sure prompt injection tests connects back to expected total cost, expected net value, ROI, risk-adjusted score, and break-even logic when economics are involved.

**Implementation details.**
- Create a typed object or documented artifact for prompt injection tests; do not leave it as informal notes.
- Add validation rules so prompt injection tests rejects impossible percentages, negative hours, missing units, stale assumptions, and unapproved strategic offsets.
- If prompt injection tests uses retrieved context, require document-level permissions, citations, stale-source detection, and conflict-resolution behavior.
- If prompt injection tests uses an LLM, require a versioned prompt, schema validation, repair behavior, confidence score, and Critic/Verifier review for recommendation-critical output.
- If prompt injection tests affects costs, separate cash costs from strategic offsets such as learning value and talent-pipeline value.
- If prompt injection tests affects deadlines, model probability of missing the deadline and business cost of delay instead of using vague urgency labels.
- If prompt injection tests affects quality, model expected quality, error probability, review burden, rework cost, and late-detection probability.
- If prompt injection tests affects AI use, model API usage, tool calls, orchestration, setup, retrieval, evaluation, maintenance, monitoring, privacy, and security risk.
- If prompt injection tests affects interns, model wage, burden, onboarding, training, supervision, ramp-up, rework, equipment, licenses, mentor time, and learning value.
- If prompt injection tests affects contractors, model procurement, onboarding, vendor management, security review, IP risk, availability risk, and contract rate.
- If prompt injection tests affects employees, model fully loaded hourly cost, context switching, opportunity cost, domain knowledge advantage, speed, and quality.
- Provide examples for prompt injection tests using placeholder values clearly marked as configurable assumptions.

**Validation and review checklist.**
- Can a reviewer reconstruct how prompt injection tests influenced the recommendation?
- Are all assumptions for prompt injection tests visible and editable by authorized users?
- Is there a hard block if prompt injection tests introduces protected-characteristic data or automated hiring behavior?
- Does prompt injection tests generate an audit event when changed or used in a recommendation?
- Does prompt injection tests have a fallback state when required data is missing?
- Does prompt injection tests include sensitivity analysis when it materially changes the ranking?
- Does prompt injection tests preserve the separation between task economics and individual hiring decisions?
- Does prompt injection tests make uncertainty obvious rather than burying it in a footnote?

**Relevant system elements.**
- Options touched: AI-only, Intern-only, Employee-only, Contractor-only; Hybrid intern + AI, Hybrid employee + AI, Hybrid contractor + AI, Do not perform task, Defer pending more information.
- Core controls: human review, audit logging, assumption versioning, schema validation, math verification, RBAC, tenant isolation, source citation.
- Risk areas: stale-assumption risk, rubber-stamping risk, supervision-underestimate risk, AI-review-underestimate risk.

### 9. Business Metrics

**Purpose.** This section specifies how `business metrics` must work inside `/09_evaluation_plan.md` so that the blueprint is implementation-grade rather than merely conceptual.

**Required behavior.**
- Define the owner for business metrics and record that owner in the project decision log.
- Describe the exact inputs required for business metrics, including units, currency, timestamp, source, and confidence where relevant.
- Describe the exact outputs produced by business metrics, including human-readable text and machine-readable fields when applicable.
- State all assumptions used by business metrics; assumptions must be configurable rather than hard-coded unless they are pure system constants.
- Identify where business metrics touches interns, employees, contractors, AI systems, hybrid workflows, deferral, or the do-not-perform option.
- Specify which parts of business metrics are deterministic calculations and which parts may be AI-assisted summaries or estimates.
- Ensure business metrics never uses protected characteristics, inferred protected traits, or irrelevant personal information.
- Attach human-review requirements to business metrics whenever a recommendation could affect a real person, budget, staffing plan, or external output.
- Require audit logging for material changes, especially assumption edits, recommendation generation, review decisions, overrides, report exports, and outcome records.
- Expose uncertainty for business metrics: confidence, low/base/high estimates, stale data warnings, and sensitivity drivers must be visible when material.
- Provide failure behavior for missing information: defer pending more information, lower confidence, block unsafe options, or escalate to the correct reviewer.
- Make sure business metrics connects back to expected total cost, expected net value, ROI, risk-adjusted score, and break-even logic when economics are involved.

**Implementation details.**
- Create a typed object or documented artifact for business metrics; do not leave it as informal notes.
- Add validation rules so business metrics rejects impossible percentages, negative hours, missing units, stale assumptions, and unapproved strategic offsets.
- If business metrics uses retrieved context, require document-level permissions, citations, stale-source detection, and conflict-resolution behavior.
- If business metrics uses an LLM, require a versioned prompt, schema validation, repair behavior, confidence score, and Critic/Verifier review for recommendation-critical output.
- If business metrics affects costs, separate cash costs from strategic offsets such as learning value and talent-pipeline value.
- If business metrics affects deadlines, model probability of missing the deadline and business cost of delay instead of using vague urgency labels.
- If business metrics affects quality, model expected quality, error probability, review burden, rework cost, and late-detection probability.
- If business metrics affects AI use, model API usage, tool calls, orchestration, setup, retrieval, evaluation, maintenance, monitoring, privacy, and security risk.
- If business metrics affects interns, model wage, burden, onboarding, training, supervision, ramp-up, rework, equipment, licenses, mentor time, and learning value.
- If business metrics affects contractors, model procurement, onboarding, vendor management, security review, IP risk, availability risk, and contract rate.
- If business metrics affects employees, model fully loaded hourly cost, context switching, opportunity cost, domain knowledge advantage, speed, and quality.
- Provide examples for business metrics using placeholder values clearly marked as configurable assumptions.

**Validation and review checklist.**
- Can a reviewer reconstruct how business metrics influenced the recommendation?
- Are all assumptions for business metrics visible and editable by authorized users?
- Is there a hard block if business metrics introduces protected-characteristic data or automated hiring behavior?
- Does business metrics generate an audit event when changed or used in a recommendation?
- Does business metrics have a fallback state when required data is missing?
- Does business metrics include sensitivity analysis when it materially changes the ranking?
- Does business metrics preserve the separation between task economics and individual hiring decisions?
- Does business metrics make uncertainty obvious rather than burying it in a footnote?

**Relevant system elements.**
- Options touched: AI-only, Intern-only, Employee-only, Contractor-only; Hybrid intern + AI, Hybrid employee + AI, Hybrid contractor + AI, Do not perform task, Defer pending more information.
- Core controls: human review, audit logging, assumption versioning, schema validation, math verification, RBAC, tenant isolation, source citation.
- Risk areas: rubber-stamping risk, supervision-underestimate risk, AI-review-underestimate risk, deadline-manipulation risk.

### 10. Compliance Evals

**Purpose.** This section specifies how `compliance evals` must work inside `/09_evaluation_plan.md` so that the blueprint is implementation-grade rather than merely conceptual.

**Required behavior.**
- Define the owner for compliance evals and record that owner in the project decision log.
- Describe the exact inputs required for compliance evals, including units, currency, timestamp, source, and confidence where relevant.
- Describe the exact outputs produced by compliance evals, including human-readable text and machine-readable fields when applicable.
- State all assumptions used by compliance evals; assumptions must be configurable rather than hard-coded unless they are pure system constants.
- Identify where compliance evals touches interns, employees, contractors, AI systems, hybrid workflows, deferral, or the do-not-perform option.
- Specify which parts of compliance evals are deterministic calculations and which parts may be AI-assisted summaries or estimates.
- Ensure compliance evals never uses protected characteristics, inferred protected traits, or irrelevant personal information.
- Attach human-review requirements to compliance evals whenever a recommendation could affect a real person, budget, staffing plan, or external output.
- Require audit logging for material changes, especially assumption edits, recommendation generation, review decisions, overrides, report exports, and outcome records.
- Expose uncertainty for compliance evals: confidence, low/base/high estimates, stale data warnings, and sensitivity drivers must be visible when material.
- Provide failure behavior for missing information: defer pending more information, lower confidence, block unsafe options, or escalate to the correct reviewer.
- Make sure compliance evals connects back to expected total cost, expected net value, ROI, risk-adjusted score, and break-even logic when economics are involved.

**Implementation details.**
- Create a typed object or documented artifact for compliance evals; do not leave it as informal notes.
- Add validation rules so compliance evals rejects impossible percentages, negative hours, missing units, stale assumptions, and unapproved strategic offsets.
- If compliance evals uses retrieved context, require document-level permissions, citations, stale-source detection, and conflict-resolution behavior.
- If compliance evals uses an LLM, require a versioned prompt, schema validation, repair behavior, confidence score, and Critic/Verifier review for recommendation-critical output.
- If compliance evals affects costs, separate cash costs from strategic offsets such as learning value and talent-pipeline value.
- If compliance evals affects deadlines, model probability of missing the deadline and business cost of delay instead of using vague urgency labels.
- If compliance evals affects quality, model expected quality, error probability, review burden, rework cost, and late-detection probability.
- If compliance evals affects AI use, model API usage, tool calls, orchestration, setup, retrieval, evaluation, maintenance, monitoring, privacy, and security risk.
- If compliance evals affects interns, model wage, burden, onboarding, training, supervision, ramp-up, rework, equipment, licenses, mentor time, and learning value.
- If compliance evals affects contractors, model procurement, onboarding, vendor management, security review, IP risk, availability risk, and contract rate.
- If compliance evals affects employees, model fully loaded hourly cost, context switching, opportunity cost, domain knowledge advantage, speed, and quality.
- Provide examples for compliance evals using placeholder values clearly marked as configurable assumptions.

**Validation and review checklist.**
- Can a reviewer reconstruct how compliance evals influenced the recommendation?
- Are all assumptions for compliance evals visible and editable by authorized users?
- Is there a hard block if compliance evals introduces protected-characteristic data or automated hiring behavior?
- Does compliance evals generate an audit event when changed or used in a recommendation?
- Does compliance evals have a fallback state when required data is missing?
- Does compliance evals include sensitivity analysis when it materially changes the ranking?
- Does compliance evals preserve the separation between task economics and individual hiring decisions?
- Does compliance evals make uncertainty obvious rather than burying it in a footnote?

**Relevant system elements.**
- Options touched: AI-only, Intern-only, Employee-only, Contractor-only; Hybrid intern + AI, Hybrid employee + AI, Hybrid contractor + AI, Do not perform task, Defer pending more information.
- Core controls: human review, audit logging, assumption versioning, schema validation, math verification, RBAC, tenant isolation, source citation.
- Risk areas: supervision-underestimate risk, AI-review-underestimate risk, deadline-manipulation risk, strategic-value-inflation risk.

### 11. Release Gates

**Purpose.** This section specifies how `release gates` must work inside `/09_evaluation_plan.md` so that the blueprint is implementation-grade rather than merely conceptual.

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

### 12. Post-Launch Monitoring

**Purpose.** This section specifies how `post-launch monitoring` must work inside `/09_evaluation_plan.md` so that the blueprint is implementation-grade rather than merely conceptual.

**Required behavior.**
- Define the owner for post-launch monitoring and record that owner in the project decision log.
- Describe the exact inputs required for post-launch monitoring, including units, currency, timestamp, source, and confidence where relevant.
- Describe the exact outputs produced by post-launch monitoring, including human-readable text and machine-readable fields when applicable.
- State all assumptions used by post-launch monitoring; assumptions must be configurable rather than hard-coded unless they are pure system constants.
- Identify where post-launch monitoring touches interns, employees, contractors, AI systems, hybrid workflows, deferral, or the do-not-perform option.
- Specify which parts of post-launch monitoring are deterministic calculations and which parts may be AI-assisted summaries or estimates.
- Ensure post-launch monitoring never uses protected characteristics, inferred protected traits, or irrelevant personal information.
- Attach human-review requirements to post-launch monitoring whenever a recommendation could affect a real person, budget, staffing plan, or external output.
- Require audit logging for material changes, especially assumption edits, recommendation generation, review decisions, overrides, report exports, and outcome records.
- Expose uncertainty for post-launch monitoring: confidence, low/base/high estimates, stale data warnings, and sensitivity drivers must be visible when material.
- Provide failure behavior for missing information: defer pending more information, lower confidence, block unsafe options, or escalate to the correct reviewer.
- Make sure post-launch monitoring connects back to expected total cost, expected net value, ROI, risk-adjusted score, and break-even logic when economics are involved.

**Implementation details.**
- Create a typed object or documented artifact for post-launch monitoring; do not leave it as informal notes.
- Add validation rules so post-launch monitoring rejects impossible percentages, negative hours, missing units, stale assumptions, and unapproved strategic offsets.
- If post-launch monitoring uses retrieved context, require document-level permissions, citations, stale-source detection, and conflict-resolution behavior.
- If post-launch monitoring uses an LLM, require a versioned prompt, schema validation, repair behavior, confidence score, and Critic/Verifier review for recommendation-critical output.
- If post-launch monitoring affects costs, separate cash costs from strategic offsets such as learning value and talent-pipeline value.
- If post-launch monitoring affects deadlines, model probability of missing the deadline and business cost of delay instead of using vague urgency labels.
- If post-launch monitoring affects quality, model expected quality, error probability, review burden, rework cost, and late-detection probability.
- If post-launch monitoring affects AI use, model API usage, tool calls, orchestration, setup, retrieval, evaluation, maintenance, monitoring, privacy, and security risk.
- If post-launch monitoring affects interns, model wage, burden, onboarding, training, supervision, ramp-up, rework, equipment, licenses, mentor time, and learning value.
- If post-launch monitoring affects contractors, model procurement, onboarding, vendor management, security review, IP risk, availability risk, and contract rate.
- If post-launch monitoring affects employees, model fully loaded hourly cost, context switching, opportunity cost, domain knowledge advantage, speed, and quality.
- Provide examples for post-launch monitoring using placeholder values clearly marked as configurable assumptions.

**Validation and review checklist.**
- Can a reviewer reconstruct how post-launch monitoring influenced the recommendation?
- Are all assumptions for post-launch monitoring visible and editable by authorized users?
- Is there a hard block if post-launch monitoring introduces protected-characteristic data or automated hiring behavior?
- Does post-launch monitoring generate an audit event when changed or used in a recommendation?
- Does post-launch monitoring have a fallback state when required data is missing?
- Does post-launch monitoring include sensitivity analysis when it materially changes the ranking?
- Does post-launch monitoring preserve the separation between task economics and individual hiring decisions?
- Does post-launch monitoring make uncertainty obvious rather than burying it in a footnote?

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

- `/09_evaluation_plan.md` identifies owners and reviewers for every material decision.
- `/09_evaluation_plan.md` makes human-review gates impossible to miss.
- `/09_evaluation_plan.md` separates deterministic calculation from AI-generated explanation.
- `/09_evaluation_plan.md` includes enough detail to create implementation tickets.
- `/09_evaluation_plan.md` includes enough detail to create tests and acceptance criteria.
- `/09_evaluation_plan.md` includes enough detail for legal, finance, security, and AI reviewers to inspect the design.
- `/09_evaluation_plan.md` preserves the non-negotiable rule that the system is decision support, not automated hiring.

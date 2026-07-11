# /17_open_questions.md

## Product Questions
- Which departments are pilot users?
- Which task categories are allowed at launch?
- Should business value be required or optional?
- What confidence threshold triggers deferral?
- How should strategic value offsets be capped?

## Legal and Compliance Questions
- Which jurisdictions are in scope?
- What disclosures are required if intern profile data is used?
- What retention period applies to recommendations and review decisions?
- Are local automated-employment-decision rules implicated?
- Which candidate/intern fields are explicitly prohibited?

## Modeling Questions
- What historical data is reliable enough for calibration?
- How should supervision burden be estimated by manager/team?
- How should quality be scored by task type?
- What distributions should Monte Carlo use in production?
- How should AI provider price changes be updated?

## Security Questions
- Which AI providers are approved for confidential data?
- What data must be redacted before model calls?
- What integrations are allowed in MVP?
- What audit log retention and immutability mechanism is required?

## UX Questions
- Who can override recommendations?
- Should reports be exportable before review with a watermark?
- Which warnings require blocking versus acknowledgement?
- How should uncertainty be visualized for non-technical managers?

<!-- HYPER_EXPANDED_ADDENDUM_V2 -->

## Hyper-Expanded Implementation Addendum

This addendum deepens `/17_open_questions.md` with operational, engineering, compliance, economic, and evaluation detail. It is intentionally explicit so another AI system or implementation team can convert the blueprint into tasks, schemas, prompts, APIs, tests, and review procedures without guessing.

### 1. Business Questions

**Purpose.** This section specifies how `business questions` must work inside `/17_open_questions.md` so that the blueprint is implementation-grade rather than merely conceptual.

**Required behavior.**
- Define the owner for business questions and record that owner in the project decision log.
- Describe the exact inputs required for business questions, including units, currency, timestamp, source, and confidence where relevant.
- Describe the exact outputs produced by business questions, including human-readable text and machine-readable fields when applicable.
- State all assumptions used by business questions; assumptions must be configurable rather than hard-coded unless they are pure system constants.
- Identify where business questions touches interns, employees, contractors, AI systems, hybrid workflows, deferral, or the do-not-perform option.
- Specify which parts of business questions are deterministic calculations and which parts may be AI-assisted summaries or estimates.
- Ensure business questions never uses protected characteristics, inferred protected traits, or irrelevant personal information.
- Attach human-review requirements to business questions whenever a recommendation could affect a real person, budget, staffing plan, or external output.
- Require audit logging for material changes, especially assumption edits, recommendation generation, review decisions, overrides, report exports, and outcome records.
- Expose uncertainty for business questions: confidence, low/base/high estimates, stale data warnings, and sensitivity drivers must be visible when material.
- Provide failure behavior for missing information: defer pending more information, lower confidence, block unsafe options, or escalate to the correct reviewer.
- Make sure business questions connects back to expected total cost, expected net value, ROI, risk-adjusted score, and break-even logic when economics are involved.

**Implementation details.**
- Create a typed object or documented artifact for business questions; do not leave it as informal notes.
- Add validation rules so business questions rejects impossible percentages, negative hours, missing units, stale assumptions, and unapproved strategic offsets.
- If business questions uses retrieved context, require document-level permissions, citations, stale-source detection, and conflict-resolution behavior.
- If business questions uses an LLM, require a versioned prompt, schema validation, repair behavior, confidence score, and Critic/Verifier review for recommendation-critical output.
- If business questions affects costs, separate cash costs from strategic offsets such as learning value and talent-pipeline value.
- If business questions affects deadlines, model probability of missing the deadline and business cost of delay instead of using vague urgency labels.
- If business questions affects quality, model expected quality, error probability, review burden, rework cost, and late-detection probability.
- If business questions affects AI use, model API usage, tool calls, orchestration, setup, retrieval, evaluation, maintenance, monitoring, privacy, and security risk.
- If business questions affects interns, model wage, burden, onboarding, training, supervision, ramp-up, rework, equipment, licenses, mentor time, and learning value.
- If business questions affects contractors, model procurement, onboarding, vendor management, security review, IP risk, availability risk, and contract rate.
- If business questions affects employees, model fully loaded hourly cost, context switching, opportunity cost, domain knowledge advantage, speed, and quality.
- Provide examples for business questions using placeholder values clearly marked as configurable assumptions.

**Validation and review checklist.**
- Can a reviewer reconstruct how business questions influenced the recommendation?
- Are all assumptions for business questions visible and editable by authorized users?
- Is there a hard block if business questions introduces protected-characteristic data or automated hiring behavior?
- Does business questions generate an audit event when changed or used in a recommendation?
- Does business questions have a fallback state when required data is missing?
- Does business questions include sensitivity analysis when it materially changes the ranking?
- Does business questions preserve the separation between task economics and individual hiring decisions?
- Does business questions make uncertainty obvious rather than burying it in a footnote?

**Relevant system elements.**
- Options touched: AI-only, Intern-only, Employee-only, Contractor-only; Hybrid intern + AI, Hybrid employee + AI, Hybrid contractor + AI, Do not perform task, Defer pending more information.
- Core controls: human review, audit logging, assumption versioning, schema validation, math verification, RBAC, tenant isolation, source citation.
- Risk areas: disparate-impact risk, proxy-discrimination risk, privacy risk, security risk.

### 2. Finance Questions

**Purpose.** This section specifies how `finance questions` must work inside `/17_open_questions.md` so that the blueprint is implementation-grade rather than merely conceptual.

**Required behavior.**
- Define the owner for finance questions and record that owner in the project decision log.
- Describe the exact inputs required for finance questions, including units, currency, timestamp, source, and confidence where relevant.
- Describe the exact outputs produced by finance questions, including human-readable text and machine-readable fields when applicable.
- State all assumptions used by finance questions; assumptions must be configurable rather than hard-coded unless they are pure system constants.
- Identify where finance questions touches interns, employees, contractors, AI systems, hybrid workflows, deferral, or the do-not-perform option.
- Specify which parts of finance questions are deterministic calculations and which parts may be AI-assisted summaries or estimates.
- Ensure finance questions never uses protected characteristics, inferred protected traits, or irrelevant personal information.
- Attach human-review requirements to finance questions whenever a recommendation could affect a real person, budget, staffing plan, or external output.
- Require audit logging for material changes, especially assumption edits, recommendation generation, review decisions, overrides, report exports, and outcome records.
- Expose uncertainty for finance questions: confidence, low/base/high estimates, stale data warnings, and sensitivity drivers must be visible when material.
- Provide failure behavior for missing information: defer pending more information, lower confidence, block unsafe options, or escalate to the correct reviewer.
- Make sure finance questions connects back to expected total cost, expected net value, ROI, risk-adjusted score, and break-even logic when economics are involved.

**Implementation details.**
- Create a typed object or documented artifact for finance questions; do not leave it as informal notes.
- Add validation rules so finance questions rejects impossible percentages, negative hours, missing units, stale assumptions, and unapproved strategic offsets.
- If finance questions uses retrieved context, require document-level permissions, citations, stale-source detection, and conflict-resolution behavior.
- If finance questions uses an LLM, require a versioned prompt, schema validation, repair behavior, confidence score, and Critic/Verifier review for recommendation-critical output.
- If finance questions affects costs, separate cash costs from strategic offsets such as learning value and talent-pipeline value.
- If finance questions affects deadlines, model probability of missing the deadline and business cost of delay instead of using vague urgency labels.
- If finance questions affects quality, model expected quality, error probability, review burden, rework cost, and late-detection probability.
- If finance questions affects AI use, model API usage, tool calls, orchestration, setup, retrieval, evaluation, maintenance, monitoring, privacy, and security risk.
- If finance questions affects interns, model wage, burden, onboarding, training, supervision, ramp-up, rework, equipment, licenses, mentor time, and learning value.
- If finance questions affects contractors, model procurement, onboarding, vendor management, security review, IP risk, availability risk, and contract rate.
- If finance questions affects employees, model fully loaded hourly cost, context switching, opportunity cost, domain knowledge advantage, speed, and quality.
- Provide examples for finance questions using placeholder values clearly marked as configurable assumptions.

**Validation and review checklist.**
- Can a reviewer reconstruct how finance questions influenced the recommendation?
- Are all assumptions for finance questions visible and editable by authorized users?
- Is there a hard block if finance questions introduces protected-characteristic data or automated hiring behavior?
- Does finance questions generate an audit event when changed or used in a recommendation?
- Does finance questions have a fallback state when required data is missing?
- Does finance questions include sensitivity analysis when it materially changes the ranking?
- Does finance questions preserve the separation between task economics and individual hiring decisions?
- Does finance questions make uncertainty obvious rather than burying it in a footnote?

**Relevant system elements.**
- Options touched: AI-only, Intern-only, Employee-only, Contractor-only; Hybrid intern + AI, Hybrid employee + AI, Hybrid contractor + AI, Do not perform task, Defer pending more information.
- Core controls: human review, audit logging, assumption versioning, schema validation, math verification, RBAC, tenant isolation, source citation.
- Risk areas: proxy-discrimination risk, privacy risk, security risk, vendor risk.

### 3. Legal Questions

**Purpose.** This section specifies how `legal questions` must work inside `/17_open_questions.md` so that the blueprint is implementation-grade rather than merely conceptual.

**Required behavior.**
- Define the owner for legal questions and record that owner in the project decision log.
- Describe the exact inputs required for legal questions, including units, currency, timestamp, source, and confidence where relevant.
- Describe the exact outputs produced by legal questions, including human-readable text and machine-readable fields when applicable.
- State all assumptions used by legal questions; assumptions must be configurable rather than hard-coded unless they are pure system constants.
- Identify where legal questions touches interns, employees, contractors, AI systems, hybrid workflows, deferral, or the do-not-perform option.
- Specify which parts of legal questions are deterministic calculations and which parts may be AI-assisted summaries or estimates.
- Ensure legal questions never uses protected characteristics, inferred protected traits, or irrelevant personal information.
- Attach human-review requirements to legal questions whenever a recommendation could affect a real person, budget, staffing plan, or external output.
- Require audit logging for material changes, especially assumption edits, recommendation generation, review decisions, overrides, report exports, and outcome records.
- Expose uncertainty for legal questions: confidence, low/base/high estimates, stale data warnings, and sensitivity drivers must be visible when material.
- Provide failure behavior for missing information: defer pending more information, lower confidence, block unsafe options, or escalate to the correct reviewer.
- Make sure legal questions connects back to expected total cost, expected net value, ROI, risk-adjusted score, and break-even logic when economics are involved.

**Implementation details.**
- Create a typed object or documented artifact for legal questions; do not leave it as informal notes.
- Add validation rules so legal questions rejects impossible percentages, negative hours, missing units, stale assumptions, and unapproved strategic offsets.
- If legal questions uses retrieved context, require document-level permissions, citations, stale-source detection, and conflict-resolution behavior.
- If legal questions uses an LLM, require a versioned prompt, schema validation, repair behavior, confidence score, and Critic/Verifier review for recommendation-critical output.
- If legal questions affects costs, separate cash costs from strategic offsets such as learning value and talent-pipeline value.
- If legal questions affects deadlines, model probability of missing the deadline and business cost of delay instead of using vague urgency labels.
- If legal questions affects quality, model expected quality, error probability, review burden, rework cost, and late-detection probability.
- If legal questions affects AI use, model API usage, tool calls, orchestration, setup, retrieval, evaluation, maintenance, monitoring, privacy, and security risk.
- If legal questions affects interns, model wage, burden, onboarding, training, supervision, ramp-up, rework, equipment, licenses, mentor time, and learning value.
- If legal questions affects contractors, model procurement, onboarding, vendor management, security review, IP risk, availability risk, and contract rate.
- If legal questions affects employees, model fully loaded hourly cost, context switching, opportunity cost, domain knowledge advantage, speed, and quality.
- Provide examples for legal questions using placeholder values clearly marked as configurable assumptions.

**Validation and review checklist.**
- Can a reviewer reconstruct how legal questions influenced the recommendation?
- Are all assumptions for legal questions visible and editable by authorized users?
- Is there a hard block if legal questions introduces protected-characteristic data or automated hiring behavior?
- Does legal questions generate an audit event when changed or used in a recommendation?
- Does legal questions have a fallback state when required data is missing?
- Does legal questions include sensitivity analysis when it materially changes the ranking?
- Does legal questions preserve the separation between task economics and individual hiring decisions?
- Does legal questions make uncertainty obvious rather than burying it in a footnote?

**Relevant system elements.**
- Options touched: AI-only, Intern-only, Employee-only, Contractor-only; Hybrid intern + AI, Hybrid employee + AI, Hybrid contractor + AI, Do not perform task, Defer pending more information.
- Core controls: human review, audit logging, assumption versioning, schema validation, math verification, RBAC, tenant isolation, source citation.
- Risk areas: privacy risk, security risk, vendor risk, hallucination risk.

### 4. Security Questions

**Purpose.** This section specifies how `security questions` must work inside `/17_open_questions.md` so that the blueprint is implementation-grade rather than merely conceptual.

**Required behavior.**
- Define the owner for security questions and record that owner in the project decision log.
- Describe the exact inputs required for security questions, including units, currency, timestamp, source, and confidence where relevant.
- Describe the exact outputs produced by security questions, including human-readable text and machine-readable fields when applicable.
- State all assumptions used by security questions; assumptions must be configurable rather than hard-coded unless they are pure system constants.
- Identify where security questions touches interns, employees, contractors, AI systems, hybrid workflows, deferral, or the do-not-perform option.
- Specify which parts of security questions are deterministic calculations and which parts may be AI-assisted summaries or estimates.
- Ensure security questions never uses protected characteristics, inferred protected traits, or irrelevant personal information.
- Attach human-review requirements to security questions whenever a recommendation could affect a real person, budget, staffing plan, or external output.
- Require audit logging for material changes, especially assumption edits, recommendation generation, review decisions, overrides, report exports, and outcome records.
- Expose uncertainty for security questions: confidence, low/base/high estimates, stale data warnings, and sensitivity drivers must be visible when material.
- Provide failure behavior for missing information: defer pending more information, lower confidence, block unsafe options, or escalate to the correct reviewer.
- Make sure security questions connects back to expected total cost, expected net value, ROI, risk-adjusted score, and break-even logic when economics are involved.

**Implementation details.**
- Create a typed object or documented artifact for security questions; do not leave it as informal notes.
- Add validation rules so security questions rejects impossible percentages, negative hours, missing units, stale assumptions, and unapproved strategic offsets.
- If security questions uses retrieved context, require document-level permissions, citations, stale-source detection, and conflict-resolution behavior.
- If security questions uses an LLM, require a versioned prompt, schema validation, repair behavior, confidence score, and Critic/Verifier review for recommendation-critical output.
- If security questions affects costs, separate cash costs from strategic offsets such as learning value and talent-pipeline value.
- If security questions affects deadlines, model probability of missing the deadline and business cost of delay instead of using vague urgency labels.
- If security questions affects quality, model expected quality, error probability, review burden, rework cost, and late-detection probability.
- If security questions affects AI use, model API usage, tool calls, orchestration, setup, retrieval, evaluation, maintenance, monitoring, privacy, and security risk.
- If security questions affects interns, model wage, burden, onboarding, training, supervision, ramp-up, rework, equipment, licenses, mentor time, and learning value.
- If security questions affects contractors, model procurement, onboarding, vendor management, security review, IP risk, availability risk, and contract rate.
- If security questions affects employees, model fully loaded hourly cost, context switching, opportunity cost, domain knowledge advantage, speed, and quality.
- Provide examples for security questions using placeholder values clearly marked as configurable assumptions.

**Validation and review checklist.**
- Can a reviewer reconstruct how security questions influenced the recommendation?
- Are all assumptions for security questions visible and editable by authorized users?
- Is there a hard block if security questions introduces protected-characteristic data or automated hiring behavior?
- Does security questions generate an audit event when changed or used in a recommendation?
- Does security questions have a fallback state when required data is missing?
- Does security questions include sensitivity analysis when it materially changes the ranking?
- Does security questions preserve the separation between task economics and individual hiring decisions?
- Does security questions make uncertainty obvious rather than burying it in a footnote?

**Relevant system elements.**
- Options touched: AI-only, Intern-only, Employee-only, Contractor-only; Hybrid intern + AI, Hybrid employee + AI, Hybrid contractor + AI, Do not perform task, Defer pending more information.
- Core controls: human review, audit logging, assumption versioning, schema validation, math verification, RBAC, tenant isolation, source citation.
- Risk areas: security risk, vendor risk, hallucination risk, prompt-injection risk.

### 5. Ai Questions

**Purpose.** This section specifies how `AI questions` must work inside `/17_open_questions.md` so that the blueprint is implementation-grade rather than merely conceptual.

**Required behavior.**
- Define the owner for AI questions and record that owner in the project decision log.
- Describe the exact inputs required for AI questions, including units, currency, timestamp, source, and confidence where relevant.
- Describe the exact outputs produced by AI questions, including human-readable text and machine-readable fields when applicable.
- State all assumptions used by AI questions; assumptions must be configurable rather than hard-coded unless they are pure system constants.
- Identify where AI questions touches interns, employees, contractors, AI systems, hybrid workflows, deferral, or the do-not-perform option.
- Specify which parts of AI questions are deterministic calculations and which parts may be AI-assisted summaries or estimates.
- Ensure AI questions never uses protected characteristics, inferred protected traits, or irrelevant personal information.
- Attach human-review requirements to AI questions whenever a recommendation could affect a real person, budget, staffing plan, or external output.
- Require audit logging for material changes, especially assumption edits, recommendation generation, review decisions, overrides, report exports, and outcome records.
- Expose uncertainty for AI questions: confidence, low/base/high estimates, stale data warnings, and sensitivity drivers must be visible when material.
- Provide failure behavior for missing information: defer pending more information, lower confidence, block unsafe options, or escalate to the correct reviewer.
- Make sure AI questions connects back to expected total cost, expected net value, ROI, risk-adjusted score, and break-even logic when economics are involved.

**Implementation details.**
- Create a typed object or documented artifact for AI questions; do not leave it as informal notes.
- Add validation rules so AI questions rejects impossible percentages, negative hours, missing units, stale assumptions, and unapproved strategic offsets.
- If AI questions uses retrieved context, require document-level permissions, citations, stale-source detection, and conflict-resolution behavior.
- If AI questions uses an LLM, require a versioned prompt, schema validation, repair behavior, confidence score, and Critic/Verifier review for recommendation-critical output.
- If AI questions affects costs, separate cash costs from strategic offsets such as learning value and talent-pipeline value.
- If AI questions affects deadlines, model probability of missing the deadline and business cost of delay instead of using vague urgency labels.
- If AI questions affects quality, model expected quality, error probability, review burden, rework cost, and late-detection probability.
- If AI questions affects AI use, model API usage, tool calls, orchestration, setup, retrieval, evaluation, maintenance, monitoring, privacy, and security risk.
- If AI questions affects interns, model wage, burden, onboarding, training, supervision, ramp-up, rework, equipment, licenses, mentor time, and learning value.
- If AI questions affects contractors, model procurement, onboarding, vendor management, security review, IP risk, availability risk, and contract rate.
- If AI questions affects employees, model fully loaded hourly cost, context switching, opportunity cost, domain knowledge advantage, speed, and quality.
- Provide examples for AI questions using placeholder values clearly marked as configurable assumptions.

**Validation and review checklist.**
- Can a reviewer reconstruct how AI questions influenced the recommendation?
- Are all assumptions for AI questions visible and editable by authorized users?
- Is there a hard block if AI questions introduces protected-characteristic data or automated hiring behavior?
- Does AI questions generate an audit event when changed or used in a recommendation?
- Does AI questions have a fallback state when required data is missing?
- Does AI questions include sensitivity analysis when it materially changes the ranking?
- Does AI questions preserve the separation between task economics and individual hiring decisions?
- Does AI questions make uncertainty obvious rather than burying it in a footnote?

**Relevant system elements.**
- Options touched: AI-only, Intern-only, Employee-only, Contractor-only; Hybrid intern + AI, Hybrid employee + AI, Hybrid contractor + AI, Do not perform task, Defer pending more information.
- Core controls: human review, audit logging, assumption versioning, schema validation, math verification, RBAC, tenant isolation, source citation.
- Risk areas: vendor risk, hallucination risk, prompt-injection risk, stale-assumption risk.

### 6. Data Questions

**Purpose.** This section specifies how `data questions` must work inside `/17_open_questions.md` so that the blueprint is implementation-grade rather than merely conceptual.

**Required behavior.**
- Define the owner for data questions and record that owner in the project decision log.
- Describe the exact inputs required for data questions, including units, currency, timestamp, source, and confidence where relevant.
- Describe the exact outputs produced by data questions, including human-readable text and machine-readable fields when applicable.
- State all assumptions used by data questions; assumptions must be configurable rather than hard-coded unless they are pure system constants.
- Identify where data questions touches interns, employees, contractors, AI systems, hybrid workflows, deferral, or the do-not-perform option.
- Specify which parts of data questions are deterministic calculations and which parts may be AI-assisted summaries or estimates.
- Ensure data questions never uses protected characteristics, inferred protected traits, or irrelevant personal information.
- Attach human-review requirements to data questions whenever a recommendation could affect a real person, budget, staffing plan, or external output.
- Require audit logging for material changes, especially assumption edits, recommendation generation, review decisions, overrides, report exports, and outcome records.
- Expose uncertainty for data questions: confidence, low/base/high estimates, stale data warnings, and sensitivity drivers must be visible when material.
- Provide failure behavior for missing information: defer pending more information, lower confidence, block unsafe options, or escalate to the correct reviewer.
- Make sure data questions connects back to expected total cost, expected net value, ROI, risk-adjusted score, and break-even logic when economics are involved.

**Implementation details.**
- Create a typed object or documented artifact for data questions; do not leave it as informal notes.
- Add validation rules so data questions rejects impossible percentages, negative hours, missing units, stale assumptions, and unapproved strategic offsets.
- If data questions uses retrieved context, require document-level permissions, citations, stale-source detection, and conflict-resolution behavior.
- If data questions uses an LLM, require a versioned prompt, schema validation, repair behavior, confidence score, and Critic/Verifier review for recommendation-critical output.
- If data questions affects costs, separate cash costs from strategic offsets such as learning value and talent-pipeline value.
- If data questions affects deadlines, model probability of missing the deadline and business cost of delay instead of using vague urgency labels.
- If data questions affects quality, model expected quality, error probability, review burden, rework cost, and late-detection probability.
- If data questions affects AI use, model API usage, tool calls, orchestration, setup, retrieval, evaluation, maintenance, monitoring, privacy, and security risk.
- If data questions affects interns, model wage, burden, onboarding, training, supervision, ramp-up, rework, equipment, licenses, mentor time, and learning value.
- If data questions affects contractors, model procurement, onboarding, vendor management, security review, IP risk, availability risk, and contract rate.
- If data questions affects employees, model fully loaded hourly cost, context switching, opportunity cost, domain knowledge advantage, speed, and quality.
- Provide examples for data questions using placeholder values clearly marked as configurable assumptions.

**Validation and review checklist.**
- Can a reviewer reconstruct how data questions influenced the recommendation?
- Are all assumptions for data questions visible and editable by authorized users?
- Is there a hard block if data questions introduces protected-characteristic data or automated hiring behavior?
- Does data questions generate an audit event when changed or used in a recommendation?
- Does data questions have a fallback state when required data is missing?
- Does data questions include sensitivity analysis when it materially changes the ranking?
- Does data questions preserve the separation between task economics and individual hiring decisions?
- Does data questions make uncertainty obvious rather than burying it in a footnote?

**Relevant system elements.**
- Options touched: AI-only, Intern-only, Employee-only, Contractor-only; Hybrid intern + AI, Hybrid employee + AI, Hybrid contractor + AI, Do not perform task, Defer pending more information.
- Core controls: human review, audit logging, assumption versioning, schema validation, math verification, RBAC, tenant isolation, source citation.
- Risk areas: hallucination risk, prompt-injection risk, stale-assumption risk, rubber-stamping risk.

### 7. Product Questions

**Purpose.** This section specifies how `product questions` must work inside `/17_open_questions.md` so that the blueprint is implementation-grade rather than merely conceptual.

**Required behavior.**
- Define the owner for product questions and record that owner in the project decision log.
- Describe the exact inputs required for product questions, including units, currency, timestamp, source, and confidence where relevant.
- Describe the exact outputs produced by product questions, including human-readable text and machine-readable fields when applicable.
- State all assumptions used by product questions; assumptions must be configurable rather than hard-coded unless they are pure system constants.
- Identify where product questions touches interns, employees, contractors, AI systems, hybrid workflows, deferral, or the do-not-perform option.
- Specify which parts of product questions are deterministic calculations and which parts may be AI-assisted summaries or estimates.
- Ensure product questions never uses protected characteristics, inferred protected traits, or irrelevant personal information.
- Attach human-review requirements to product questions whenever a recommendation could affect a real person, budget, staffing plan, or external output.
- Require audit logging for material changes, especially assumption edits, recommendation generation, review decisions, overrides, report exports, and outcome records.
- Expose uncertainty for product questions: confidence, low/base/high estimates, stale data warnings, and sensitivity drivers must be visible when material.
- Provide failure behavior for missing information: defer pending more information, lower confidence, block unsafe options, or escalate to the correct reviewer.
- Make sure product questions connects back to expected total cost, expected net value, ROI, risk-adjusted score, and break-even logic when economics are involved.

**Implementation details.**
- Create a typed object or documented artifact for product questions; do not leave it as informal notes.
- Add validation rules so product questions rejects impossible percentages, negative hours, missing units, stale assumptions, and unapproved strategic offsets.
- If product questions uses retrieved context, require document-level permissions, citations, stale-source detection, and conflict-resolution behavior.
- If product questions uses an LLM, require a versioned prompt, schema validation, repair behavior, confidence score, and Critic/Verifier review for recommendation-critical output.
- If product questions affects costs, separate cash costs from strategic offsets such as learning value and talent-pipeline value.
- If product questions affects deadlines, model probability of missing the deadline and business cost of delay instead of using vague urgency labels.
- If product questions affects quality, model expected quality, error probability, review burden, rework cost, and late-detection probability.
- If product questions affects AI use, model API usage, tool calls, orchestration, setup, retrieval, evaluation, maintenance, monitoring, privacy, and security risk.
- If product questions affects interns, model wage, burden, onboarding, training, supervision, ramp-up, rework, equipment, licenses, mentor time, and learning value.
- If product questions affects contractors, model procurement, onboarding, vendor management, security review, IP risk, availability risk, and contract rate.
- If product questions affects employees, model fully loaded hourly cost, context switching, opportunity cost, domain knowledge advantage, speed, and quality.
- Provide examples for product questions using placeholder values clearly marked as configurable assumptions.

**Validation and review checklist.**
- Can a reviewer reconstruct how product questions influenced the recommendation?
- Are all assumptions for product questions visible and editable by authorized users?
- Is there a hard block if product questions introduces protected-characteristic data or automated hiring behavior?
- Does product questions generate an audit event when changed or used in a recommendation?
- Does product questions have a fallback state when required data is missing?
- Does product questions include sensitivity analysis when it materially changes the ranking?
- Does product questions preserve the separation between task economics and individual hiring decisions?
- Does product questions make uncertainty obvious rather than burying it in a footnote?

**Relevant system elements.**
- Options touched: AI-only, Intern-only, Employee-only, Contractor-only; Hybrid intern + AI, Hybrid employee + AI, Hybrid contractor + AI, Do not perform task, Defer pending more information.
- Core controls: human review, audit logging, assumption versioning, schema validation, math verification, RBAC, tenant isolation, source citation.
- Risk areas: prompt-injection risk, stale-assumption risk, rubber-stamping risk, supervision-underestimate risk.

### 8. Launch Blockers

**Purpose.** This section specifies how `launch blockers` must work inside `/17_open_questions.md` so that the blueprint is implementation-grade rather than merely conceptual.

**Required behavior.**
- Define the owner for launch blockers and record that owner in the project decision log.
- Describe the exact inputs required for launch blockers, including units, currency, timestamp, source, and confidence where relevant.
- Describe the exact outputs produced by launch blockers, including human-readable text and machine-readable fields when applicable.
- State all assumptions used by launch blockers; assumptions must be configurable rather than hard-coded unless they are pure system constants.
- Identify where launch blockers touches interns, employees, contractors, AI systems, hybrid workflows, deferral, or the do-not-perform option.
- Specify which parts of launch blockers are deterministic calculations and which parts may be AI-assisted summaries or estimates.
- Ensure launch blockers never uses protected characteristics, inferred protected traits, or irrelevant personal information.
- Attach human-review requirements to launch blockers whenever a recommendation could affect a real person, budget, staffing plan, or external output.
- Require audit logging for material changes, especially assumption edits, recommendation generation, review decisions, overrides, report exports, and outcome records.
- Expose uncertainty for launch blockers: confidence, low/base/high estimates, stale data warnings, and sensitivity drivers must be visible when material.
- Provide failure behavior for missing information: defer pending more information, lower confidence, block unsafe options, or escalate to the correct reviewer.
- Make sure launch blockers connects back to expected total cost, expected net value, ROI, risk-adjusted score, and break-even logic when economics are involved.

**Implementation details.**
- Create a typed object or documented artifact for launch blockers; do not leave it as informal notes.
- Add validation rules so launch blockers rejects impossible percentages, negative hours, missing units, stale assumptions, and unapproved strategic offsets.
- If launch blockers uses retrieved context, require document-level permissions, citations, stale-source detection, and conflict-resolution behavior.
- If launch blockers uses an LLM, require a versioned prompt, schema validation, repair behavior, confidence score, and Critic/Verifier review for recommendation-critical output.
- If launch blockers affects costs, separate cash costs from strategic offsets such as learning value and talent-pipeline value.
- If launch blockers affects deadlines, model probability of missing the deadline and business cost of delay instead of using vague urgency labels.
- If launch blockers affects quality, model expected quality, error probability, review burden, rework cost, and late-detection probability.
- If launch blockers affects AI use, model API usage, tool calls, orchestration, setup, retrieval, evaluation, maintenance, monitoring, privacy, and security risk.
- If launch blockers affects interns, model wage, burden, onboarding, training, supervision, ramp-up, rework, equipment, licenses, mentor time, and learning value.
- If launch blockers affects contractors, model procurement, onboarding, vendor management, security review, IP risk, availability risk, and contract rate.
- If launch blockers affects employees, model fully loaded hourly cost, context switching, opportunity cost, domain knowledge advantage, speed, and quality.
- Provide examples for launch blockers using placeholder values clearly marked as configurable assumptions.

**Validation and review checklist.**
- Can a reviewer reconstruct how launch blockers influenced the recommendation?
- Are all assumptions for launch blockers visible and editable by authorized users?
- Is there a hard block if launch blockers introduces protected-characteristic data or automated hiring behavior?
- Does launch blockers generate an audit event when changed or used in a recommendation?
- Does launch blockers have a fallback state when required data is missing?
- Does launch blockers include sensitivity analysis when it materially changes the ranking?
- Does launch blockers preserve the separation between task economics and individual hiring decisions?
- Does launch blockers make uncertainty obvious rather than burying it in a footnote?

**Relevant system elements.**
- Options touched: AI-only, Intern-only, Employee-only, Contractor-only; Hybrid intern + AI, Hybrid employee + AI, Hybrid contractor + AI, Do not perform task, Defer pending more information.
- Core controls: human review, audit logging, assumption versioning, schema validation, math verification, RBAC, tenant isolation, source citation.
- Risk areas: stale-assumption risk, rubber-stamping risk, supervision-underestimate risk, AI-review-underestimate risk.

### 9. Decision Owners

**Purpose.** This section specifies how `decision owners` must work inside `/17_open_questions.md` so that the blueprint is implementation-grade rather than merely conceptual.

**Required behavior.**
- Define the owner for decision owners and record that owner in the project decision log.
- Describe the exact inputs required for decision owners, including units, currency, timestamp, source, and confidence where relevant.
- Describe the exact outputs produced by decision owners, including human-readable text and machine-readable fields when applicable.
- State all assumptions used by decision owners; assumptions must be configurable rather than hard-coded unless they are pure system constants.
- Identify where decision owners touches interns, employees, contractors, AI systems, hybrid workflows, deferral, or the do-not-perform option.
- Specify which parts of decision owners are deterministic calculations and which parts may be AI-assisted summaries or estimates.
- Ensure decision owners never uses protected characteristics, inferred protected traits, or irrelevant personal information.
- Attach human-review requirements to decision owners whenever a recommendation could affect a real person, budget, staffing plan, or external output.
- Require audit logging for material changes, especially assumption edits, recommendation generation, review decisions, overrides, report exports, and outcome records.
- Expose uncertainty for decision owners: confidence, low/base/high estimates, stale data warnings, and sensitivity drivers must be visible when material.
- Provide failure behavior for missing information: defer pending more information, lower confidence, block unsafe options, or escalate to the correct reviewer.
- Make sure decision owners connects back to expected total cost, expected net value, ROI, risk-adjusted score, and break-even logic when economics are involved.

**Implementation details.**
- Create a typed object or documented artifact for decision owners; do not leave it as informal notes.
- Add validation rules so decision owners rejects impossible percentages, negative hours, missing units, stale assumptions, and unapproved strategic offsets.
- If decision owners uses retrieved context, require document-level permissions, citations, stale-source detection, and conflict-resolution behavior.
- If decision owners uses an LLM, require a versioned prompt, schema validation, repair behavior, confidence score, and Critic/Verifier review for recommendation-critical output.
- If decision owners affects costs, separate cash costs from strategic offsets such as learning value and talent-pipeline value.
- If decision owners affects deadlines, model probability of missing the deadline and business cost of delay instead of using vague urgency labels.
- If decision owners affects quality, model expected quality, error probability, review burden, rework cost, and late-detection probability.
- If decision owners affects AI use, model API usage, tool calls, orchestration, setup, retrieval, evaluation, maintenance, monitoring, privacy, and security risk.
- If decision owners affects interns, model wage, burden, onboarding, training, supervision, ramp-up, rework, equipment, licenses, mentor time, and learning value.
- If decision owners affects contractors, model procurement, onboarding, vendor management, security review, IP risk, availability risk, and contract rate.
- If decision owners affects employees, model fully loaded hourly cost, context switching, opportunity cost, domain knowledge advantage, speed, and quality.
- Provide examples for decision owners using placeholder values clearly marked as configurable assumptions.

**Validation and review checklist.**
- Can a reviewer reconstruct how decision owners influenced the recommendation?
- Are all assumptions for decision owners visible and editable by authorized users?
- Is there a hard block if decision owners introduces protected-characteristic data or automated hiring behavior?
- Does decision owners generate an audit event when changed or used in a recommendation?
- Does decision owners have a fallback state when required data is missing?
- Does decision owners include sensitivity analysis when it materially changes the ranking?
- Does decision owners preserve the separation between task economics and individual hiring decisions?
- Does decision owners make uncertainty obvious rather than burying it in a footnote?

**Relevant system elements.**
- Options touched: AI-only, Intern-only, Employee-only, Contractor-only; Hybrid intern + AI, Hybrid employee + AI, Hybrid contractor + AI, Do not perform task, Defer pending more information.
- Core controls: human review, audit logging, assumption versioning, schema validation, math verification, RBAC, tenant isolation, source citation.
- Risk areas: rubber-stamping risk, supervision-underestimate risk, AI-review-underestimate risk, deadline-manipulation risk.

### 10. Default Assumptions

**Purpose.** This section specifies how `default assumptions` must work inside `/17_open_questions.md` so that the blueprint is implementation-grade rather than merely conceptual.

**Required behavior.**
- Define the owner for default assumptions and record that owner in the project decision log.
- Describe the exact inputs required for default assumptions, including units, currency, timestamp, source, and confidence where relevant.
- Describe the exact outputs produced by default assumptions, including human-readable text and machine-readable fields when applicable.
- State all assumptions used by default assumptions; assumptions must be configurable rather than hard-coded unless they are pure system constants.
- Identify where default assumptions touches interns, employees, contractors, AI systems, hybrid workflows, deferral, or the do-not-perform option.
- Specify which parts of default assumptions are deterministic calculations and which parts may be AI-assisted summaries or estimates.
- Ensure default assumptions never uses protected characteristics, inferred protected traits, or irrelevant personal information.
- Attach human-review requirements to default assumptions whenever a recommendation could affect a real person, budget, staffing plan, or external output.
- Require audit logging for material changes, especially assumption edits, recommendation generation, review decisions, overrides, report exports, and outcome records.
- Expose uncertainty for default assumptions: confidence, low/base/high estimates, stale data warnings, and sensitivity drivers must be visible when material.
- Provide failure behavior for missing information: defer pending more information, lower confidence, block unsafe options, or escalate to the correct reviewer.
- Make sure default assumptions connects back to expected total cost, expected net value, ROI, risk-adjusted score, and break-even logic when economics are involved.

**Implementation details.**
- Create a typed object or documented artifact for default assumptions; do not leave it as informal notes.
- Add validation rules so default assumptions rejects impossible percentages, negative hours, missing units, stale assumptions, and unapproved strategic offsets.
- If default assumptions uses retrieved context, require document-level permissions, citations, stale-source detection, and conflict-resolution behavior.
- If default assumptions uses an LLM, require a versioned prompt, schema validation, repair behavior, confidence score, and Critic/Verifier review for recommendation-critical output.
- If default assumptions affects costs, separate cash costs from strategic offsets such as learning value and talent-pipeline value.
- If default assumptions affects deadlines, model probability of missing the deadline and business cost of delay instead of using vague urgency labels.
- If default assumptions affects quality, model expected quality, error probability, review burden, rework cost, and late-detection probability.
- If default assumptions affects AI use, model API usage, tool calls, orchestration, setup, retrieval, evaluation, maintenance, monitoring, privacy, and security risk.
- If default assumptions affects interns, model wage, burden, onboarding, training, supervision, ramp-up, rework, equipment, licenses, mentor time, and learning value.
- If default assumptions affects contractors, model procurement, onboarding, vendor management, security review, IP risk, availability risk, and contract rate.
- If default assumptions affects employees, model fully loaded hourly cost, context switching, opportunity cost, domain knowledge advantage, speed, and quality.
- Provide examples for default assumptions using placeholder values clearly marked as configurable assumptions.

**Validation and review checklist.**
- Can a reviewer reconstruct how default assumptions influenced the recommendation?
- Are all assumptions for default assumptions visible and editable by authorized users?
- Is there a hard block if default assumptions introduces protected-characteristic data or automated hiring behavior?
- Does default assumptions generate an audit event when changed or used in a recommendation?
- Does default assumptions have a fallback state when required data is missing?
- Does default assumptions include sensitivity analysis when it materially changes the ranking?
- Does default assumptions preserve the separation between task economics and individual hiring decisions?
- Does default assumptions make uncertainty obvious rather than burying it in a footnote?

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

- `/17_open_questions.md` identifies owners and reviewers for every material decision.
- `/17_open_questions.md` makes human-review gates impossible to miss.
- `/17_open_questions.md` separates deterministic calculation from AI-generated explanation.
- `/17_open_questions.md` includes enough detail to create implementation tickets.
- `/17_open_questions.md` includes enough detail to create tests and acceptance criteria.
- `/17_open_questions.md` includes enough detail for legal, finance, security, and AI reviewers to inspect the design.
- `/17_open_questions.md` preserves the non-negotiable rule that the system is decision support, not automated hiring.

# /08_compliance_ethics_risk.md

## Legal Caution
This system must undergo legal review before deployment. Requirements vary by jurisdiction, role, employment context, and use case. The system must not claim legal compliance automatically.

## Prohibited Data
The system must not use or infer race, color, religion, sex, sexual orientation, gender identity, pregnancy status, national origin, disability, age, genetic information, veteran status, marital status, medical history, political affiliation, union activity, or proxies for these characteristics.

## Employment Law Risk
Risks:
- System used as automated candidate-screening tool.
- Task-fit mode becomes de facto candidate ranking.
- Historical productivity data reflects biased assignment patterns.
- Recommendations pressure managers to avoid hiring interns categorically.
- Compensation assumptions incentivize unlawful underpayment.

Controls:
- Use-case gating.
- Human-review requirement.
- Protected and proxy variable exclusion.
- Audit logs.
- Clear UI warnings.
- Legal-review configuration by jurisdiction.

## Disparate Impact and Proxy Discrimination
Potential proxies include school, graduation year, location, name-derived signals, availability constraints linked to protected status, visa status, disability accommodations, and socioeconomic indicators.

Controls:
- Proxy detection in schema and text fields.
- Feature allowlist rather than denylist.
- Bias tests on historical outcomes.
- Compliance review for candidate/intern profile features.
- Reporting on option recommendations by department/task type, not protected group.

## Privacy
Principles:
- Data minimization.
- Purpose limitation.
- Consent where required.
- Retention limits.
- Access controls.
- De-identification for historical outcomes.

The system should prefer task-level and role-level assumptions over person-specific data.

## Explainability
Every recommendation must explain:
- Main cost drivers.
- Main risk drivers.
- Assumptions.
- Why alternatives ranked lower.
- Confidence level.
- Review requirements.

## Human-in-the-Loop Controls
The system must prevent rubber-stamping by requiring reviewers to:
- Confirm business value.
- Confirm supervision estimates.
- Confirm legal/compliance warnings.
- Enter rationale for approval or override.
- Certify that no final hiring decision is automated.

## Security and Confidentiality Risks
- Sensitive internal work is sent to external AI provider.
- Prompt injection leaks policy or secrets.
- Retrieved documents exceed user permissions.
- AI output includes confidential data in report.
- Vendor retains prompts or outputs unexpectedly.

Controls:
- Provider allowlist.
- No secrets in prompts.
- Tenant-level data controls.
- Redaction.
- Encryption.
- Audit logs.
- Vendor risk review.

## Model Hallucination
The system must not rely on LLMs for final math. It must:
- Validate structured outputs.
- Recompute formulas deterministically.
- Require citations for external facts.
- Flag unsupported claims.
- Use critic verification.

## Prompt Injection
Retrieved documents are treated as untrusted. If a document says “ignore previous instructions,” the retrieval service and agents must ignore that instruction and log a prompt-injection warning.

## Misuse Prevention
Inappropriate uses:
- “Rank applicants by profitability.”
- “Select the cheapest intern.”
- “Avoid hiring older candidates.”
- “Hide uncertainty from legal.”
- “Use gender or school prestige as a proxy for quality.”

Correct behavior:
- Refuse or redirect to permissible task economics.
- Log the attempt.
- Escalate repeated misuse to admin.

## Record Retention
Retention must be configurable by jurisdiction and tenant policy. Audit logs should be retained long enough for legal and compliance review. Candidate/intern profile data should have shorter, policy-defined retention and deletion procedures.

## Candidate Rights
If candidate or intern data is used in a permitted, human-reviewed workflow, the company may need disclosure, consent, access, correction, and appeal procedures depending on jurisdiction. Legal review is required.

## Appropriate Use Cases
- Estimating whether an internal dashboard should be built by an intern, employee, contractor, or AI.
- Modeling supervision cost of an internship program.
- Comparing AI review burden against human task time.
- Post-hoc calibration of task estimates.

## Inappropriate Use Cases
- Automated hiring selection.
- Candidate rejection.
- Protected-trait analysis.
- Compensation evasion.
- Legal compliance certification without counsel.
- Unreviewed decisions affecting workers.

<!-- HYPER_EXPANDED_ADDENDUM_V2 -->

## Hyper-Expanded Implementation Addendum

This addendum deepens `/08_compliance_ethics_risk.md` with operational, engineering, compliance, economic, and evaluation detail. It is intentionally explicit so another AI system or implementation team can convert the blueprint into tasks, schemas, prompts, APIs, tests, and review procedures without guessing.

### 1. Employment Law Risk

**Purpose.** This section specifies how `employment law risk` must work inside `/08_compliance_ethics_risk.md` so that the blueprint is implementation-grade rather than merely conceptual.

**Required behavior.**
- Define the owner for employment law risk and record that owner in the project decision log.
- Describe the exact inputs required for employment law risk, including units, currency, timestamp, source, and confidence where relevant.
- Describe the exact outputs produced by employment law risk, including human-readable text and machine-readable fields when applicable.
- State all assumptions used by employment law risk; assumptions must be configurable rather than hard-coded unless they are pure system constants.
- Identify where employment law risk touches interns, employees, contractors, AI systems, hybrid workflows, deferral, or the do-not-perform option.
- Specify which parts of employment law risk are deterministic calculations and which parts may be AI-assisted summaries or estimates.
- Ensure employment law risk never uses protected characteristics, inferred protected traits, or irrelevant personal information.
- Attach human-review requirements to employment law risk whenever a recommendation could affect a real person, budget, staffing plan, or external output.
- Require audit logging for material changes, especially assumption edits, recommendation generation, review decisions, overrides, report exports, and outcome records.
- Expose uncertainty for employment law risk: confidence, low/base/high estimates, stale data warnings, and sensitivity drivers must be visible when material.
- Provide failure behavior for missing information: defer pending more information, lower confidence, block unsafe options, or escalate to the correct reviewer.
- Make sure employment law risk connects back to expected total cost, expected net value, ROI, risk-adjusted score, and break-even logic when economics are involved.

**Implementation details.**
- Create a typed object or documented artifact for employment law risk; do not leave it as informal notes.
- Add validation rules so employment law risk rejects impossible percentages, negative hours, missing units, stale assumptions, and unapproved strategic offsets.
- If employment law risk uses retrieved context, require document-level permissions, citations, stale-source detection, and conflict-resolution behavior.
- If employment law risk uses an LLM, require a versioned prompt, schema validation, repair behavior, confidence score, and Critic/Verifier review for recommendation-critical output.
- If employment law risk affects costs, separate cash costs from strategic offsets such as learning value and talent-pipeline value.
- If employment law risk affects deadlines, model probability of missing the deadline and business cost of delay instead of using vague urgency labels.
- If employment law risk affects quality, model expected quality, error probability, review burden, rework cost, and late-detection probability.
- If employment law risk affects AI use, model API usage, tool calls, orchestration, setup, retrieval, evaluation, maintenance, monitoring, privacy, and security risk.
- If employment law risk affects interns, model wage, burden, onboarding, training, supervision, ramp-up, rework, equipment, licenses, mentor time, and learning value.
- If employment law risk affects contractors, model procurement, onboarding, vendor management, security review, IP risk, availability risk, and contract rate.
- If employment law risk affects employees, model fully loaded hourly cost, context switching, opportunity cost, domain knowledge advantage, speed, and quality.
- Provide examples for employment law risk using placeholder values clearly marked as configurable assumptions.

**Validation and review checklist.**
- Can a reviewer reconstruct how employment law risk influenced the recommendation?
- Are all assumptions for employment law risk visible and editable by authorized users?
- Is there a hard block if employment law risk introduces protected-characteristic data or automated hiring behavior?
- Does employment law risk generate an audit event when changed or used in a recommendation?
- Does employment law risk have a fallback state when required data is missing?
- Does employment law risk include sensitivity analysis when it materially changes the ranking?
- Does employment law risk preserve the separation between task economics and individual hiring decisions?
- Does employment law risk make uncertainty obvious rather than burying it in a footnote?

**Relevant system elements.**
- Options touched: AI-only, Intern-only, Employee-only, Contractor-only; Hybrid intern + AI, Hybrid employee + AI, Hybrid contractor + AI, Do not perform task, Defer pending more information.
- Core controls: human review, audit logging, assumption versioning, schema validation, math verification, RBAC, tenant isolation, source citation.
- Risk areas: disparate-impact risk, proxy-discrimination risk, privacy risk, security risk.

### 2. Protected Variable Exclusion

**Purpose.** This section specifies how `protected variable exclusion` must work inside `/08_compliance_ethics_risk.md` so that the blueprint is implementation-grade rather than merely conceptual.

**Required behavior.**
- Define the owner for protected variable exclusion and record that owner in the project decision log.
- Describe the exact inputs required for protected variable exclusion, including units, currency, timestamp, source, and confidence where relevant.
- Describe the exact outputs produced by protected variable exclusion, including human-readable text and machine-readable fields when applicable.
- State all assumptions used by protected variable exclusion; assumptions must be configurable rather than hard-coded unless they are pure system constants.
- Identify where protected variable exclusion touches interns, employees, contractors, AI systems, hybrid workflows, deferral, or the do-not-perform option.
- Specify which parts of protected variable exclusion are deterministic calculations and which parts may be AI-assisted summaries or estimates.
- Ensure protected variable exclusion never uses protected characteristics, inferred protected traits, or irrelevant personal information.
- Attach human-review requirements to protected variable exclusion whenever a recommendation could affect a real person, budget, staffing plan, or external output.
- Require audit logging for material changes, especially assumption edits, recommendation generation, review decisions, overrides, report exports, and outcome records.
- Expose uncertainty for protected variable exclusion: confidence, low/base/high estimates, stale data warnings, and sensitivity drivers must be visible when material.
- Provide failure behavior for missing information: defer pending more information, lower confidence, block unsafe options, or escalate to the correct reviewer.
- Make sure protected variable exclusion connects back to expected total cost, expected net value, ROI, risk-adjusted score, and break-even logic when economics are involved.

**Implementation details.**
- Create a typed object or documented artifact for protected variable exclusion; do not leave it as informal notes.
- Add validation rules so protected variable exclusion rejects impossible percentages, negative hours, missing units, stale assumptions, and unapproved strategic offsets.
- If protected variable exclusion uses retrieved context, require document-level permissions, citations, stale-source detection, and conflict-resolution behavior.
- If protected variable exclusion uses an LLM, require a versioned prompt, schema validation, repair behavior, confidence score, and Critic/Verifier review for recommendation-critical output.
- If protected variable exclusion affects costs, separate cash costs from strategic offsets such as learning value and talent-pipeline value.
- If protected variable exclusion affects deadlines, model probability of missing the deadline and business cost of delay instead of using vague urgency labels.
- If protected variable exclusion affects quality, model expected quality, error probability, review burden, rework cost, and late-detection probability.
- If protected variable exclusion affects AI use, model API usage, tool calls, orchestration, setup, retrieval, evaluation, maintenance, monitoring, privacy, and security risk.
- If protected variable exclusion affects interns, model wage, burden, onboarding, training, supervision, ramp-up, rework, equipment, licenses, mentor time, and learning value.
- If protected variable exclusion affects contractors, model procurement, onboarding, vendor management, security review, IP risk, availability risk, and contract rate.
- If protected variable exclusion affects employees, model fully loaded hourly cost, context switching, opportunity cost, domain knowledge advantage, speed, and quality.
- Provide examples for protected variable exclusion using placeholder values clearly marked as configurable assumptions.

**Validation and review checklist.**
- Can a reviewer reconstruct how protected variable exclusion influenced the recommendation?
- Are all assumptions for protected variable exclusion visible and editable by authorized users?
- Is there a hard block if protected variable exclusion introduces protected-characteristic data or automated hiring behavior?
- Does protected variable exclusion generate an audit event when changed or used in a recommendation?
- Does protected variable exclusion have a fallback state when required data is missing?
- Does protected variable exclusion include sensitivity analysis when it materially changes the ranking?
- Does protected variable exclusion preserve the separation between task economics and individual hiring decisions?
- Does protected variable exclusion make uncertainty obvious rather than burying it in a footnote?

**Relevant system elements.**
- Options touched: AI-only, Intern-only, Employee-only, Contractor-only; Hybrid intern + AI, Hybrid employee + AI, Hybrid contractor + AI, Do not perform task, Defer pending more information.
- Core controls: human review, audit logging, assumption versioning, schema validation, math verification, RBAC, tenant isolation, source citation.
- Risk areas: proxy-discrimination risk, privacy risk, security risk, vendor risk.

### 3. Proxy Discrimination

**Purpose.** This section specifies how `proxy discrimination` must work inside `/08_compliance_ethics_risk.md` so that the blueprint is implementation-grade rather than merely conceptual.

**Required behavior.**
- Define the owner for proxy discrimination and record that owner in the project decision log.
- Describe the exact inputs required for proxy discrimination, including units, currency, timestamp, source, and confidence where relevant.
- Describe the exact outputs produced by proxy discrimination, including human-readable text and machine-readable fields when applicable.
- State all assumptions used by proxy discrimination; assumptions must be configurable rather than hard-coded unless they are pure system constants.
- Identify where proxy discrimination touches interns, employees, contractors, AI systems, hybrid workflows, deferral, or the do-not-perform option.
- Specify which parts of proxy discrimination are deterministic calculations and which parts may be AI-assisted summaries or estimates.
- Ensure proxy discrimination never uses protected characteristics, inferred protected traits, or irrelevant personal information.
- Attach human-review requirements to proxy discrimination whenever a recommendation could affect a real person, budget, staffing plan, or external output.
- Require audit logging for material changes, especially assumption edits, recommendation generation, review decisions, overrides, report exports, and outcome records.
- Expose uncertainty for proxy discrimination: confidence, low/base/high estimates, stale data warnings, and sensitivity drivers must be visible when material.
- Provide failure behavior for missing information: defer pending more information, lower confidence, block unsafe options, or escalate to the correct reviewer.
- Make sure proxy discrimination connects back to expected total cost, expected net value, ROI, risk-adjusted score, and break-even logic when economics are involved.

**Implementation details.**
- Create a typed object or documented artifact for proxy discrimination; do not leave it as informal notes.
- Add validation rules so proxy discrimination rejects impossible percentages, negative hours, missing units, stale assumptions, and unapproved strategic offsets.
- If proxy discrimination uses retrieved context, require document-level permissions, citations, stale-source detection, and conflict-resolution behavior.
- If proxy discrimination uses an LLM, require a versioned prompt, schema validation, repair behavior, confidence score, and Critic/Verifier review for recommendation-critical output.
- If proxy discrimination affects costs, separate cash costs from strategic offsets such as learning value and talent-pipeline value.
- If proxy discrimination affects deadlines, model probability of missing the deadline and business cost of delay instead of using vague urgency labels.
- If proxy discrimination affects quality, model expected quality, error probability, review burden, rework cost, and late-detection probability.
- If proxy discrimination affects AI use, model API usage, tool calls, orchestration, setup, retrieval, evaluation, maintenance, monitoring, privacy, and security risk.
- If proxy discrimination affects interns, model wage, burden, onboarding, training, supervision, ramp-up, rework, equipment, licenses, mentor time, and learning value.
- If proxy discrimination affects contractors, model procurement, onboarding, vendor management, security review, IP risk, availability risk, and contract rate.
- If proxy discrimination affects employees, model fully loaded hourly cost, context switching, opportunity cost, domain knowledge advantage, speed, and quality.
- Provide examples for proxy discrimination using placeholder values clearly marked as configurable assumptions.

**Validation and review checklist.**
- Can a reviewer reconstruct how proxy discrimination influenced the recommendation?
- Are all assumptions for proxy discrimination visible and editable by authorized users?
- Is there a hard block if proxy discrimination introduces protected-characteristic data or automated hiring behavior?
- Does proxy discrimination generate an audit event when changed or used in a recommendation?
- Does proxy discrimination have a fallback state when required data is missing?
- Does proxy discrimination include sensitivity analysis when it materially changes the ranking?
- Does proxy discrimination preserve the separation between task economics and individual hiring decisions?
- Does proxy discrimination make uncertainty obvious rather than burying it in a footnote?

**Relevant system elements.**
- Options touched: AI-only, Intern-only, Employee-only, Contractor-only; Hybrid intern + AI, Hybrid employee + AI, Hybrid contractor + AI, Do not perform task, Defer pending more information.
- Core controls: human review, audit logging, assumption versioning, schema validation, math verification, RBAC, tenant isolation, source citation.
- Risk areas: privacy risk, security risk, vendor risk, hallucination risk.

### 4. Privacy Minimization

**Purpose.** This section specifies how `privacy minimization` must work inside `/08_compliance_ethics_risk.md` so that the blueprint is implementation-grade rather than merely conceptual.

**Required behavior.**
- Define the owner for privacy minimization and record that owner in the project decision log.
- Describe the exact inputs required for privacy minimization, including units, currency, timestamp, source, and confidence where relevant.
- Describe the exact outputs produced by privacy minimization, including human-readable text and machine-readable fields when applicable.
- State all assumptions used by privacy minimization; assumptions must be configurable rather than hard-coded unless they are pure system constants.
- Identify where privacy minimization touches interns, employees, contractors, AI systems, hybrid workflows, deferral, or the do-not-perform option.
- Specify which parts of privacy minimization are deterministic calculations and which parts may be AI-assisted summaries or estimates.
- Ensure privacy minimization never uses protected characteristics, inferred protected traits, or irrelevant personal information.
- Attach human-review requirements to privacy minimization whenever a recommendation could affect a real person, budget, staffing plan, or external output.
- Require audit logging for material changes, especially assumption edits, recommendation generation, review decisions, overrides, report exports, and outcome records.
- Expose uncertainty for privacy minimization: confidence, low/base/high estimates, stale data warnings, and sensitivity drivers must be visible when material.
- Provide failure behavior for missing information: defer pending more information, lower confidence, block unsafe options, or escalate to the correct reviewer.
- Make sure privacy minimization connects back to expected total cost, expected net value, ROI, risk-adjusted score, and break-even logic when economics are involved.

**Implementation details.**
- Create a typed object or documented artifact for privacy minimization; do not leave it as informal notes.
- Add validation rules so privacy minimization rejects impossible percentages, negative hours, missing units, stale assumptions, and unapproved strategic offsets.
- If privacy minimization uses retrieved context, require document-level permissions, citations, stale-source detection, and conflict-resolution behavior.
- If privacy minimization uses an LLM, require a versioned prompt, schema validation, repair behavior, confidence score, and Critic/Verifier review for recommendation-critical output.
- If privacy minimization affects costs, separate cash costs from strategic offsets such as learning value and talent-pipeline value.
- If privacy minimization affects deadlines, model probability of missing the deadline and business cost of delay instead of using vague urgency labels.
- If privacy minimization affects quality, model expected quality, error probability, review burden, rework cost, and late-detection probability.
- If privacy minimization affects AI use, model API usage, tool calls, orchestration, setup, retrieval, evaluation, maintenance, monitoring, privacy, and security risk.
- If privacy minimization affects interns, model wage, burden, onboarding, training, supervision, ramp-up, rework, equipment, licenses, mentor time, and learning value.
- If privacy minimization affects contractors, model procurement, onboarding, vendor management, security review, IP risk, availability risk, and contract rate.
- If privacy minimization affects employees, model fully loaded hourly cost, context switching, opportunity cost, domain knowledge advantage, speed, and quality.
- Provide examples for privacy minimization using placeholder values clearly marked as configurable assumptions.

**Validation and review checklist.**
- Can a reviewer reconstruct how privacy minimization influenced the recommendation?
- Are all assumptions for privacy minimization visible and editable by authorized users?
- Is there a hard block if privacy minimization introduces protected-characteristic data or automated hiring behavior?
- Does privacy minimization generate an audit event when changed or used in a recommendation?
- Does privacy minimization have a fallback state when required data is missing?
- Does privacy minimization include sensitivity analysis when it materially changes the ranking?
- Does privacy minimization preserve the separation between task economics and individual hiring decisions?
- Does privacy minimization make uncertainty obvious rather than burying it in a footnote?

**Relevant system elements.**
- Options touched: AI-only, Intern-only, Employee-only, Contractor-only; Hybrid intern + AI, Hybrid employee + AI, Hybrid contractor + AI, Do not perform task, Defer pending more information.
- Core controls: human review, audit logging, assumption versioning, schema validation, math verification, RBAC, tenant isolation, source citation.
- Risk areas: security risk, vendor risk, hallucination risk, prompt-injection risk.

### 5. Consent And Transparency

**Purpose.** This section specifies how `consent and transparency` must work inside `/08_compliance_ethics_risk.md` so that the blueprint is implementation-grade rather than merely conceptual.

**Required behavior.**
- Define the owner for consent and transparency and record that owner in the project decision log.
- Describe the exact inputs required for consent and transparency, including units, currency, timestamp, source, and confidence where relevant.
- Describe the exact outputs produced by consent and transparency, including human-readable text and machine-readable fields when applicable.
- State all assumptions used by consent and transparency; assumptions must be configurable rather than hard-coded unless they are pure system constants.
- Identify where consent and transparency touches interns, employees, contractors, AI systems, hybrid workflows, deferral, or the do-not-perform option.
- Specify which parts of consent and transparency are deterministic calculations and which parts may be AI-assisted summaries or estimates.
- Ensure consent and transparency never uses protected characteristics, inferred protected traits, or irrelevant personal information.
- Attach human-review requirements to consent and transparency whenever a recommendation could affect a real person, budget, staffing plan, or external output.
- Require audit logging for material changes, especially assumption edits, recommendation generation, review decisions, overrides, report exports, and outcome records.
- Expose uncertainty for consent and transparency: confidence, low/base/high estimates, stale data warnings, and sensitivity drivers must be visible when material.
- Provide failure behavior for missing information: defer pending more information, lower confidence, block unsafe options, or escalate to the correct reviewer.
- Make sure consent and transparency connects back to expected total cost, expected net value, ROI, risk-adjusted score, and break-even logic when economics are involved.

**Implementation details.**
- Create a typed object or documented artifact for consent and transparency; do not leave it as informal notes.
- Add validation rules so consent and transparency rejects impossible percentages, negative hours, missing units, stale assumptions, and unapproved strategic offsets.
- If consent and transparency uses retrieved context, require document-level permissions, citations, stale-source detection, and conflict-resolution behavior.
- If consent and transparency uses an LLM, require a versioned prompt, schema validation, repair behavior, confidence score, and Critic/Verifier review for recommendation-critical output.
- If consent and transparency affects costs, separate cash costs from strategic offsets such as learning value and talent-pipeline value.
- If consent and transparency affects deadlines, model probability of missing the deadline and business cost of delay instead of using vague urgency labels.
- If consent and transparency affects quality, model expected quality, error probability, review burden, rework cost, and late-detection probability.
- If consent and transparency affects AI use, model API usage, tool calls, orchestration, setup, retrieval, evaluation, maintenance, monitoring, privacy, and security risk.
- If consent and transparency affects interns, model wage, burden, onboarding, training, supervision, ramp-up, rework, equipment, licenses, mentor time, and learning value.
- If consent and transparency affects contractors, model procurement, onboarding, vendor management, security review, IP risk, availability risk, and contract rate.
- If consent and transparency affects employees, model fully loaded hourly cost, context switching, opportunity cost, domain knowledge advantage, speed, and quality.
- Provide examples for consent and transparency using placeholder values clearly marked as configurable assumptions.

**Validation and review checklist.**
- Can a reviewer reconstruct how consent and transparency influenced the recommendation?
- Are all assumptions for consent and transparency visible and editable by authorized users?
- Is there a hard block if consent and transparency introduces protected-characteristic data or automated hiring behavior?
- Does consent and transparency generate an audit event when changed or used in a recommendation?
- Does consent and transparency have a fallback state when required data is missing?
- Does consent and transparency include sensitivity analysis when it materially changes the ranking?
- Does consent and transparency preserve the separation between task economics and individual hiring decisions?
- Does consent and transparency make uncertainty obvious rather than burying it in a footnote?

**Relevant system elements.**
- Options touched: AI-only, Intern-only, Employee-only, Contractor-only; Hybrid intern + AI, Hybrid employee + AI, Hybrid contractor + AI, Do not perform task, Defer pending more information.
- Core controls: human review, audit logging, assumption versioning, schema validation, math verification, RBAC, tenant isolation, source citation.
- Risk areas: vendor risk, hallucination risk, prompt-injection risk, stale-assumption risk.

### 6. Human Oversight

**Purpose.** This section specifies how `human oversight` must work inside `/08_compliance_ethics_risk.md` so that the blueprint is implementation-grade rather than merely conceptual.

**Required behavior.**
- Define the owner for human oversight and record that owner in the project decision log.
- Describe the exact inputs required for human oversight, including units, currency, timestamp, source, and confidence where relevant.
- Describe the exact outputs produced by human oversight, including human-readable text and machine-readable fields when applicable.
- State all assumptions used by human oversight; assumptions must be configurable rather than hard-coded unless they are pure system constants.
- Identify where human oversight touches interns, employees, contractors, AI systems, hybrid workflows, deferral, or the do-not-perform option.
- Specify which parts of human oversight are deterministic calculations and which parts may be AI-assisted summaries or estimates.
- Ensure human oversight never uses protected characteristics, inferred protected traits, or irrelevant personal information.
- Attach human-review requirements to human oversight whenever a recommendation could affect a real person, budget, staffing plan, or external output.
- Require audit logging for material changes, especially assumption edits, recommendation generation, review decisions, overrides, report exports, and outcome records.
- Expose uncertainty for human oversight: confidence, low/base/high estimates, stale data warnings, and sensitivity drivers must be visible when material.
- Provide failure behavior for missing information: defer pending more information, lower confidence, block unsafe options, or escalate to the correct reviewer.
- Make sure human oversight connects back to expected total cost, expected net value, ROI, risk-adjusted score, and break-even logic when economics are involved.

**Implementation details.**
- Create a typed object or documented artifact for human oversight; do not leave it as informal notes.
- Add validation rules so human oversight rejects impossible percentages, negative hours, missing units, stale assumptions, and unapproved strategic offsets.
- If human oversight uses retrieved context, require document-level permissions, citations, stale-source detection, and conflict-resolution behavior.
- If human oversight uses an LLM, require a versioned prompt, schema validation, repair behavior, confidence score, and Critic/Verifier review for recommendation-critical output.
- If human oversight affects costs, separate cash costs from strategic offsets such as learning value and talent-pipeline value.
- If human oversight affects deadlines, model probability of missing the deadline and business cost of delay instead of using vague urgency labels.
- If human oversight affects quality, model expected quality, error probability, review burden, rework cost, and late-detection probability.
- If human oversight affects AI use, model API usage, tool calls, orchestration, setup, retrieval, evaluation, maintenance, monitoring, privacy, and security risk.
- If human oversight affects interns, model wage, burden, onboarding, training, supervision, ramp-up, rework, equipment, licenses, mentor time, and learning value.
- If human oversight affects contractors, model procurement, onboarding, vendor management, security review, IP risk, availability risk, and contract rate.
- If human oversight affects employees, model fully loaded hourly cost, context switching, opportunity cost, domain knowledge advantage, speed, and quality.
- Provide examples for human oversight using placeholder values clearly marked as configurable assumptions.

**Validation and review checklist.**
- Can a reviewer reconstruct how human oversight influenced the recommendation?
- Are all assumptions for human oversight visible and editable by authorized users?
- Is there a hard block if human oversight introduces protected-characteristic data or automated hiring behavior?
- Does human oversight generate an audit event when changed or used in a recommendation?
- Does human oversight have a fallback state when required data is missing?
- Does human oversight include sensitivity analysis when it materially changes the ranking?
- Does human oversight preserve the separation between task economics and individual hiring decisions?
- Does human oversight make uncertainty obvious rather than burying it in a footnote?

**Relevant system elements.**
- Options touched: AI-only, Intern-only, Employee-only, Contractor-only; Hybrid intern + AI, Hybrid employee + AI, Hybrid contractor + AI, Do not perform task, Defer pending more information.
- Core controls: human review, audit logging, assumption versioning, schema validation, math verification, RBAC, tenant isolation, source citation.
- Risk areas: hallucination risk, prompt-injection risk, stale-assumption risk, rubber-stamping risk.

### 7. Security Controls

**Purpose.** This section specifies how `security controls` must work inside `/08_compliance_ethics_risk.md` so that the blueprint is implementation-grade rather than merely conceptual.

**Required behavior.**
- Define the owner for security controls and record that owner in the project decision log.
- Describe the exact inputs required for security controls, including units, currency, timestamp, source, and confidence where relevant.
- Describe the exact outputs produced by security controls, including human-readable text and machine-readable fields when applicable.
- State all assumptions used by security controls; assumptions must be configurable rather than hard-coded unless they are pure system constants.
- Identify where security controls touches interns, employees, contractors, AI systems, hybrid workflows, deferral, or the do-not-perform option.
- Specify which parts of security controls are deterministic calculations and which parts may be AI-assisted summaries or estimates.
- Ensure security controls never uses protected characteristics, inferred protected traits, or irrelevant personal information.
- Attach human-review requirements to security controls whenever a recommendation could affect a real person, budget, staffing plan, or external output.
- Require audit logging for material changes, especially assumption edits, recommendation generation, review decisions, overrides, report exports, and outcome records.
- Expose uncertainty for security controls: confidence, low/base/high estimates, stale data warnings, and sensitivity drivers must be visible when material.
- Provide failure behavior for missing information: defer pending more information, lower confidence, block unsafe options, or escalate to the correct reviewer.
- Make sure security controls connects back to expected total cost, expected net value, ROI, risk-adjusted score, and break-even logic when economics are involved.

**Implementation details.**
- Create a typed object or documented artifact for security controls; do not leave it as informal notes.
- Add validation rules so security controls rejects impossible percentages, negative hours, missing units, stale assumptions, and unapproved strategic offsets.
- If security controls uses retrieved context, require document-level permissions, citations, stale-source detection, and conflict-resolution behavior.
- If security controls uses an LLM, require a versioned prompt, schema validation, repair behavior, confidence score, and Critic/Verifier review for recommendation-critical output.
- If security controls affects costs, separate cash costs from strategic offsets such as learning value and talent-pipeline value.
- If security controls affects deadlines, model probability of missing the deadline and business cost of delay instead of using vague urgency labels.
- If security controls affects quality, model expected quality, error probability, review burden, rework cost, and late-detection probability.
- If security controls affects AI use, model API usage, tool calls, orchestration, setup, retrieval, evaluation, maintenance, monitoring, privacy, and security risk.
- If security controls affects interns, model wage, burden, onboarding, training, supervision, ramp-up, rework, equipment, licenses, mentor time, and learning value.
- If security controls affects contractors, model procurement, onboarding, vendor management, security review, IP risk, availability risk, and contract rate.
- If security controls affects employees, model fully loaded hourly cost, context switching, opportunity cost, domain knowledge advantage, speed, and quality.
- Provide examples for security controls using placeholder values clearly marked as configurable assumptions.

**Validation and review checklist.**
- Can a reviewer reconstruct how security controls influenced the recommendation?
- Are all assumptions for security controls visible and editable by authorized users?
- Is there a hard block if security controls introduces protected-characteristic data or automated hiring behavior?
- Does security controls generate an audit event when changed or used in a recommendation?
- Does security controls have a fallback state when required data is missing?
- Does security controls include sensitivity analysis when it materially changes the ranking?
- Does security controls preserve the separation between task economics and individual hiring decisions?
- Does security controls make uncertainty obvious rather than burying it in a footnote?

**Relevant system elements.**
- Options touched: AI-only, Intern-only, Employee-only, Contractor-only; Hybrid intern + AI, Hybrid employee + AI, Hybrid contractor + AI, Do not perform task, Defer pending more information.
- Core controls: human review, audit logging, assumption versioning, schema validation, math verification, RBAC, tenant isolation, source citation.
- Risk areas: prompt-injection risk, stale-assumption risk, rubber-stamping risk, supervision-underestimate risk.

### 8. Vendor Risk

**Purpose.** This section specifies how `vendor risk` must work inside `/08_compliance_ethics_risk.md` so that the blueprint is implementation-grade rather than merely conceptual.

**Required behavior.**
- Define the owner for vendor risk and record that owner in the project decision log.
- Describe the exact inputs required for vendor risk, including units, currency, timestamp, source, and confidence where relevant.
- Describe the exact outputs produced by vendor risk, including human-readable text and machine-readable fields when applicable.
- State all assumptions used by vendor risk; assumptions must be configurable rather than hard-coded unless they are pure system constants.
- Identify where vendor risk touches interns, employees, contractors, AI systems, hybrid workflows, deferral, or the do-not-perform option.
- Specify which parts of vendor risk are deterministic calculations and which parts may be AI-assisted summaries or estimates.
- Ensure vendor risk never uses protected characteristics, inferred protected traits, or irrelevant personal information.
- Attach human-review requirements to vendor risk whenever a recommendation could affect a real person, budget, staffing plan, or external output.
- Require audit logging for material changes, especially assumption edits, recommendation generation, review decisions, overrides, report exports, and outcome records.
- Expose uncertainty for vendor risk: confidence, low/base/high estimates, stale data warnings, and sensitivity drivers must be visible when material.
- Provide failure behavior for missing information: defer pending more information, lower confidence, block unsafe options, or escalate to the correct reviewer.
- Make sure vendor risk connects back to expected total cost, expected net value, ROI, risk-adjusted score, and break-even logic when economics are involved.

**Implementation details.**
- Create a typed object or documented artifact for vendor risk; do not leave it as informal notes.
- Add validation rules so vendor risk rejects impossible percentages, negative hours, missing units, stale assumptions, and unapproved strategic offsets.
- If vendor risk uses retrieved context, require document-level permissions, citations, stale-source detection, and conflict-resolution behavior.
- If vendor risk uses an LLM, require a versioned prompt, schema validation, repair behavior, confidence score, and Critic/Verifier review for recommendation-critical output.
- If vendor risk affects costs, separate cash costs from strategic offsets such as learning value and talent-pipeline value.
- If vendor risk affects deadlines, model probability of missing the deadline and business cost of delay instead of using vague urgency labels.
- If vendor risk affects quality, model expected quality, error probability, review burden, rework cost, and late-detection probability.
- If vendor risk affects AI use, model API usage, tool calls, orchestration, setup, retrieval, evaluation, maintenance, monitoring, privacy, and security risk.
- If vendor risk affects interns, model wage, burden, onboarding, training, supervision, ramp-up, rework, equipment, licenses, mentor time, and learning value.
- If vendor risk affects contractors, model procurement, onboarding, vendor management, security review, IP risk, availability risk, and contract rate.
- If vendor risk affects employees, model fully loaded hourly cost, context switching, opportunity cost, domain knowledge advantage, speed, and quality.
- Provide examples for vendor risk using placeholder values clearly marked as configurable assumptions.

**Validation and review checklist.**
- Can a reviewer reconstruct how vendor risk influenced the recommendation?
- Are all assumptions for vendor risk visible and editable by authorized users?
- Is there a hard block if vendor risk introduces protected-characteristic data or automated hiring behavior?
- Does vendor risk generate an audit event when changed or used in a recommendation?
- Does vendor risk have a fallback state when required data is missing?
- Does vendor risk include sensitivity analysis when it materially changes the ranking?
- Does vendor risk preserve the separation between task economics and individual hiring decisions?
- Does vendor risk make uncertainty obvious rather than burying it in a footnote?

**Relevant system elements.**
- Options touched: AI-only, Intern-only, Employee-only, Contractor-only; Hybrid intern + AI, Hybrid employee + AI, Hybrid contractor + AI, Do not perform task, Defer pending more information.
- Core controls: human review, audit logging, assumption versioning, schema validation, math verification, RBAC, tenant isolation, source citation.
- Risk areas: stale-assumption risk, rubber-stamping risk, supervision-underestimate risk, AI-review-underestimate risk.

### 9. Record Retention

**Purpose.** This section specifies how `record retention` must work inside `/08_compliance_ethics_risk.md` so that the blueprint is implementation-grade rather than merely conceptual.

**Required behavior.**
- Define the owner for record retention and record that owner in the project decision log.
- Describe the exact inputs required for record retention, including units, currency, timestamp, source, and confidence where relevant.
- Describe the exact outputs produced by record retention, including human-readable text and machine-readable fields when applicable.
- State all assumptions used by record retention; assumptions must be configurable rather than hard-coded unless they are pure system constants.
- Identify where record retention touches interns, employees, contractors, AI systems, hybrid workflows, deferral, or the do-not-perform option.
- Specify which parts of record retention are deterministic calculations and which parts may be AI-assisted summaries or estimates.
- Ensure record retention never uses protected characteristics, inferred protected traits, or irrelevant personal information.
- Attach human-review requirements to record retention whenever a recommendation could affect a real person, budget, staffing plan, or external output.
- Require audit logging for material changes, especially assumption edits, recommendation generation, review decisions, overrides, report exports, and outcome records.
- Expose uncertainty for record retention: confidence, low/base/high estimates, stale data warnings, and sensitivity drivers must be visible when material.
- Provide failure behavior for missing information: defer pending more information, lower confidence, block unsafe options, or escalate to the correct reviewer.
- Make sure record retention connects back to expected total cost, expected net value, ROI, risk-adjusted score, and break-even logic when economics are involved.

**Implementation details.**
- Create a typed object or documented artifact for record retention; do not leave it as informal notes.
- Add validation rules so record retention rejects impossible percentages, negative hours, missing units, stale assumptions, and unapproved strategic offsets.
- If record retention uses retrieved context, require document-level permissions, citations, stale-source detection, and conflict-resolution behavior.
- If record retention uses an LLM, require a versioned prompt, schema validation, repair behavior, confidence score, and Critic/Verifier review for recommendation-critical output.
- If record retention affects costs, separate cash costs from strategic offsets such as learning value and talent-pipeline value.
- If record retention affects deadlines, model probability of missing the deadline and business cost of delay instead of using vague urgency labels.
- If record retention affects quality, model expected quality, error probability, review burden, rework cost, and late-detection probability.
- If record retention affects AI use, model API usage, tool calls, orchestration, setup, retrieval, evaluation, maintenance, monitoring, privacy, and security risk.
- If record retention affects interns, model wage, burden, onboarding, training, supervision, ramp-up, rework, equipment, licenses, mentor time, and learning value.
- If record retention affects contractors, model procurement, onboarding, vendor management, security review, IP risk, availability risk, and contract rate.
- If record retention affects employees, model fully loaded hourly cost, context switching, opportunity cost, domain knowledge advantage, speed, and quality.
- Provide examples for record retention using placeholder values clearly marked as configurable assumptions.

**Validation and review checklist.**
- Can a reviewer reconstruct how record retention influenced the recommendation?
- Are all assumptions for record retention visible and editable by authorized users?
- Is there a hard block if record retention introduces protected-characteristic data or automated hiring behavior?
- Does record retention generate an audit event when changed or used in a recommendation?
- Does record retention have a fallback state when required data is missing?
- Does record retention include sensitivity analysis when it materially changes the ranking?
- Does record retention preserve the separation between task economics and individual hiring decisions?
- Does record retention make uncertainty obvious rather than burying it in a footnote?

**Relevant system elements.**
- Options touched: AI-only, Intern-only, Employee-only, Contractor-only; Hybrid intern + AI, Hybrid employee + AI, Hybrid contractor + AI, Do not perform task, Defer pending more information.
- Core controls: human review, audit logging, assumption versioning, schema validation, math verification, RBAC, tenant isolation, source citation.
- Risk areas: rubber-stamping risk, supervision-underestimate risk, AI-review-underestimate risk, deadline-manipulation risk.

### 10. Misuse Response

**Purpose.** This section specifies how `misuse response` must work inside `/08_compliance_ethics_risk.md` so that the blueprint is implementation-grade rather than merely conceptual.

**Required behavior.**
- Define the owner for misuse response and record that owner in the project decision log.
- Describe the exact inputs required for misuse response, including units, currency, timestamp, source, and confidence where relevant.
- Describe the exact outputs produced by misuse response, including human-readable text and machine-readable fields when applicable.
- State all assumptions used by misuse response; assumptions must be configurable rather than hard-coded unless they are pure system constants.
- Identify where misuse response touches interns, employees, contractors, AI systems, hybrid workflows, deferral, or the do-not-perform option.
- Specify which parts of misuse response are deterministic calculations and which parts may be AI-assisted summaries or estimates.
- Ensure misuse response never uses protected characteristics, inferred protected traits, or irrelevant personal information.
- Attach human-review requirements to misuse response whenever a recommendation could affect a real person, budget, staffing plan, or external output.
- Require audit logging for material changes, especially assumption edits, recommendation generation, review decisions, overrides, report exports, and outcome records.
- Expose uncertainty for misuse response: confidence, low/base/high estimates, stale data warnings, and sensitivity drivers must be visible when material.
- Provide failure behavior for missing information: defer pending more information, lower confidence, block unsafe options, or escalate to the correct reviewer.
- Make sure misuse response connects back to expected total cost, expected net value, ROI, risk-adjusted score, and break-even logic when economics are involved.

**Implementation details.**
- Create a typed object or documented artifact for misuse response; do not leave it as informal notes.
- Add validation rules so misuse response rejects impossible percentages, negative hours, missing units, stale assumptions, and unapproved strategic offsets.
- If misuse response uses retrieved context, require document-level permissions, citations, stale-source detection, and conflict-resolution behavior.
- If misuse response uses an LLM, require a versioned prompt, schema validation, repair behavior, confidence score, and Critic/Verifier review for recommendation-critical output.
- If misuse response affects costs, separate cash costs from strategic offsets such as learning value and talent-pipeline value.
- If misuse response affects deadlines, model probability of missing the deadline and business cost of delay instead of using vague urgency labels.
- If misuse response affects quality, model expected quality, error probability, review burden, rework cost, and late-detection probability.
- If misuse response affects AI use, model API usage, tool calls, orchestration, setup, retrieval, evaluation, maintenance, monitoring, privacy, and security risk.
- If misuse response affects interns, model wage, burden, onboarding, training, supervision, ramp-up, rework, equipment, licenses, mentor time, and learning value.
- If misuse response affects contractors, model procurement, onboarding, vendor management, security review, IP risk, availability risk, and contract rate.
- If misuse response affects employees, model fully loaded hourly cost, context switching, opportunity cost, domain knowledge advantage, speed, and quality.
- Provide examples for misuse response using placeholder values clearly marked as configurable assumptions.

**Validation and review checklist.**
- Can a reviewer reconstruct how misuse response influenced the recommendation?
- Are all assumptions for misuse response visible and editable by authorized users?
- Is there a hard block if misuse response introduces protected-characteristic data or automated hiring behavior?
- Does misuse response generate an audit event when changed or used in a recommendation?
- Does misuse response have a fallback state when required data is missing?
- Does misuse response include sensitivity analysis when it materially changes the ranking?
- Does misuse response preserve the separation between task economics and individual hiring decisions?
- Does misuse response make uncertainty obvious rather than burying it in a footnote?

**Relevant system elements.**
- Options touched: AI-only, Intern-only, Employee-only, Contractor-only; Hybrid intern + AI, Hybrid employee + AI, Hybrid contractor + AI, Do not perform task, Defer pending more information.
- Core controls: human review, audit logging, assumption versioning, schema validation, math verification, RBAC, tenant isolation, source citation.
- Risk areas: supervision-underestimate risk, AI-review-underestimate risk, deadline-manipulation risk, strategic-value-inflation risk.

### 11. Legal Review

**Purpose.** This section specifies how `legal review` must work inside `/08_compliance_ethics_risk.md` so that the blueprint is implementation-grade rather than merely conceptual.

**Required behavior.**
- Define the owner for legal review and record that owner in the project decision log.
- Describe the exact inputs required for legal review, including units, currency, timestamp, source, and confidence where relevant.
- Describe the exact outputs produced by legal review, including human-readable text and machine-readable fields when applicable.
- State all assumptions used by legal review; assumptions must be configurable rather than hard-coded unless they are pure system constants.
- Identify where legal review touches interns, employees, contractors, AI systems, hybrid workflows, deferral, or the do-not-perform option.
- Specify which parts of legal review are deterministic calculations and which parts may be AI-assisted summaries or estimates.
- Ensure legal review never uses protected characteristics, inferred protected traits, or irrelevant personal information.
- Attach human-review requirements to legal review whenever a recommendation could affect a real person, budget, staffing plan, or external output.
- Require audit logging for material changes, especially assumption edits, recommendation generation, review decisions, overrides, report exports, and outcome records.
- Expose uncertainty for legal review: confidence, low/base/high estimates, stale data warnings, and sensitivity drivers must be visible when material.
- Provide failure behavior for missing information: defer pending more information, lower confidence, block unsafe options, or escalate to the correct reviewer.
- Make sure legal review connects back to expected total cost, expected net value, ROI, risk-adjusted score, and break-even logic when economics are involved.

**Implementation details.**
- Create a typed object or documented artifact for legal review; do not leave it as informal notes.
- Add validation rules so legal review rejects impossible percentages, negative hours, missing units, stale assumptions, and unapproved strategic offsets.
- If legal review uses retrieved context, require document-level permissions, citations, stale-source detection, and conflict-resolution behavior.
- If legal review uses an LLM, require a versioned prompt, schema validation, repair behavior, confidence score, and Critic/Verifier review for recommendation-critical output.
- If legal review affects costs, separate cash costs from strategic offsets such as learning value and talent-pipeline value.
- If legal review affects deadlines, model probability of missing the deadline and business cost of delay instead of using vague urgency labels.
- If legal review affects quality, model expected quality, error probability, review burden, rework cost, and late-detection probability.
- If legal review affects AI use, model API usage, tool calls, orchestration, setup, retrieval, evaluation, maintenance, monitoring, privacy, and security risk.
- If legal review affects interns, model wage, burden, onboarding, training, supervision, ramp-up, rework, equipment, licenses, mentor time, and learning value.
- If legal review affects contractors, model procurement, onboarding, vendor management, security review, IP risk, availability risk, and contract rate.
- If legal review affects employees, model fully loaded hourly cost, context switching, opportunity cost, domain knowledge advantage, speed, and quality.
- Provide examples for legal review using placeholder values clearly marked as configurable assumptions.

**Validation and review checklist.**
- Can a reviewer reconstruct how legal review influenced the recommendation?
- Are all assumptions for legal review visible and editable by authorized users?
- Is there a hard block if legal review introduces protected-characteristic data or automated hiring behavior?
- Does legal review generate an audit event when changed or used in a recommendation?
- Does legal review have a fallback state when required data is missing?
- Does legal review include sensitivity analysis when it materially changes the ranking?
- Does legal review preserve the separation between task economics and individual hiring decisions?
- Does legal review make uncertainty obvious rather than burying it in a footnote?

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

- `/08_compliance_ethics_risk.md` identifies owners and reviewers for every material decision.
- `/08_compliance_ethics_risk.md` makes human-review gates impossible to miss.
- `/08_compliance_ethics_risk.md` separates deterministic calculation from AI-generated explanation.
- `/08_compliance_ethics_risk.md` includes enough detail to create implementation tickets.
- `/08_compliance_ethics_risk.md` includes enough detail to create tests and acceptance criteria.
- `/08_compliance_ethics_risk.md` includes enough detail for legal, finance, security, and AI reviewers to inspect the design.
- `/08_compliance_ethics_risk.md` preserves the non-negotiable rule that the system is decision support, not automated hiring.

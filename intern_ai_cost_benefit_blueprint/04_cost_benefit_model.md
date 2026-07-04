# /04_cost_benefit_model.md

## Model Philosophy
The system compares alternatives by expected economic value under uncertainty. The model separates deterministic calculation from estimated assumptions. Every value must be traceable to user input, admin assumption, historical outcome, retrieved source, or explicit placeholder.

## Core Formula
```text
Expected Total Cost(option) =
  Direct Cost
+ Setup Cost
+ Training or Prompting Cost
+ Supervision Cost
+ Review Cost
+ Expected Rework Cost
+ Expected Delay Cost
+ Expected Risk Cost
+ Maintenance Cost
- Strategic Value Offset
```

```text
Expected Net Value = Expected Business Value of Completed Task - Expected Total Cost
ROI = Expected Net Value / Expected Total Cost
Break-Even Task Value = Expected Total Cost
Break-Even Hours = Fixed Costs / Hourly Savings Compared With Alternative
```

## Intern Cost
```text
Intern Cost =
  Hourly Wage * Expected Intern Hours
+ Payroll and Benefits Burden
+ Recruiting Cost Allocation
+ Interview Cost Allocation
+ Onboarding Cost
+ Training Hours * Trainer Hourly Cost
+ Supervision Hours * Supervisor Hourly Cost
+ Equipment Cost
+ Software License Cost
+ Expected Rework Cost
+ Expected Delay Cost
- Learning Value
- Talent Pipeline Value
```

### Intern Ramp-Up
Linear placeholder:
```text
Effective Productivity(t) = Base Productivity * RampUpFactor(t)
RampUpFactor(t) = min(1, InitialProductivity + LearningRate * t)
Adjusted Hours = Raw Task Hours / Average RampUpFactor
```

Alternative nonlinear curves:
```text
Logistic: RampUpFactor(t) = 1 / (1 + exp(-k * (t - midpoint)))
Exponential: RampUpFactor(t) = 1 - exp(-learning_rate * t)
Piecewise: 0.35 weeks 1-2, 0.60 weeks 3-4, 0.80 weeks 5-6, 0.95 weeks 7+
```

## Employee Cost
```text
Employee Cost =
  Fully Loaded Hourly Cost * Expected Employee Hours
+ Context Switching Cost
+ Opportunity Cost
+ Expected Rework Cost
+ Expected Delay Cost
- Domain Knowledge Advantage Offset
```

## Contractor Cost
```text
Contractor Cost =
  Contract Rate * Expected Contractor Hours
+ Procurement Overhead
+ Onboarding Cost
+ Security Review Cost
+ Expected Rework Cost
+ Expected Delay Cost
+ IP Risk Cost
- Flexibility Value Offset
```

## AI Cost
```text
AI Cost =
  Model Usage Cost
+ Tool Usage Cost
+ Compute Cost
+ Agent Orchestration Cost
+ Workflow Setup Cost
+ Prompt Engineering Cost
+ Retrieval Setup Cost
+ Human Review Cost
+ Expected Rework Cost
+ Security Risk Cost
+ Privacy Risk Cost
+ Maintenance Cost
```

```text
Model Usage Cost =
  InputTokens / 1,000,000 * InputTokenPrice
+ OutputTokens / 1,000,000 * OutputTokenPrice
+ CachedTokens / 1,000,000 * CachedTokenPrice
```

```text
AI Review Cost = Reviewer Hourly Cost * Expected Review Hours
```

## Hybrid Cost
```text
Hybrid Cost =
  Human Cost Portion
+ AI Cost Portion
+ Coordination Cost
+ Review Cost
+ Integration Cost
+ Expected Rework Cost
+ Expected Delay Cost
- Productivity Gain
- Learning Value
```

## Deadline Penalty
```text
Expected Delay Cost = Probability of Missing Deadline * Business Cost of Delay
```

Deadline miss probability can be estimated with triangular or lognormal time distributions:
```text
P(miss) = P(CompletionTime > Deadline)
```

## Rework Cost
```text
Expected Rework Cost =
  Probability of Error
* Probability Error Is Detected Late
* Cost of Correction
```

## Supervision Cost
```text
Supervision Cost = Supervisor Hourly Cost * Expected Supervision Hours
```

Supervision hours should include:
- Task explanation.
- Daily or weekly check-ins.
- Review of intermediate work.
- Code/design/content review.
- Rework coaching.
- Final approval.

## Risk-Adjusted Score
```text
Score(option) =
  w_cost * CostScore
+ w_speed * SpeedScore
+ w_quality * QualityScore
+ w_risk * RiskScore
+ w_strategic * StrategicScore
+ w_learning * LearningValueScore
+ w_confidence * ConfidenceScore
```

Weights are configurable by tenant, department, task class, and risk policy. Scores should be normalized to 0-1. Higher is better. RiskScore should be inverted so lower risk produces a higher score.

## Strategic Value Offset
Strategic offsets are allowed but must be explicit and bounded.

Examples:
- Intern learning value.
- Talent-pipeline value.
- Employer-branding value.
- Internal knowledge retention.
- Process improvement.

Strategic values must never be used to justify unlawful treatment, protected-trait use, or bypassing review.

## Uncertainty Methods
### Low/Base/High Estimates
Every major cost and time estimate supports low/base/high values.

### Scenario Analysis
Run optimistic, expected, pessimistic, and deadline-stress scenarios.

### Sensitivity Analysis
Vary one assumption at a time and rank drivers by effect on recommendation.

### Monte Carlo Simulation
Production implementation should sample distributions for cost, time, quality, deadline miss probability, and rework.

Pseudo-process:
1. Define distributions for uncertain inputs.
2. Sample N times.
3. Compute cost, ROI, and rank each option.
4. Report median, 5th percentile, 95th percentile, and probability each option wins.

### Bayesian Updating
After outcomes are logged, update estimates for task type, department, manager, AI workflow, and review burden. Updates must exclude protected variables and proxies.

## Confidence Score
Confidence is based on:
- Completeness of input.
- Quality and recency of assumptions.
- Historical data volume.
- Agreement among estimators.
- Sensitivity concentration.
- Risk flags.

Example:
```text
Confidence = 0.30*InputCompleteness
           + 0.20*HistoricalCoverage
           + 0.20*SourceFreshness
           + 0.15*EstimatorAgreement
           + 0.15*(1 - SensitivityConcentration)
```

## Hard Gates
An option can be removed or escalated when:
- It requires protected-trait use.
- It creates unmanaged privacy/security risk.
- It cannot meet minimum quality threshold.
- It cannot meet mandatory deadline.
- It would constitute automated employment decision-making.
- Required human review is unavailable.

<!-- HYPER_EXPANDED_ADDENDUM_V2 -->

## Hyper-Expanded Implementation Addendum

This addendum deepens `/04_cost_benefit_model.md` with operational, engineering, compliance, economic, and evaluation detail. It is intentionally explicit so another AI system or implementation team can convert the blueprint into tasks, schemas, prompts, APIs, tests, and review procedures without guessing.

### 1. Expected Total Cost

**Purpose.** This section specifies how `expected total cost` must work inside `/04_cost_benefit_model.md` so that the blueprint is implementation-grade rather than merely conceptual.

**Required behavior.**
- Define the owner for expected total cost and record that owner in the project decision log.
- Describe the exact inputs required for expected total cost, including units, currency, timestamp, source, and confidence where relevant.
- Describe the exact outputs produced by expected total cost, including human-readable text and machine-readable fields when applicable.
- State all assumptions used by expected total cost; assumptions must be configurable rather than hard-coded unless they are pure system constants.
- Identify where expected total cost touches interns, employees, contractors, AI systems, hybrid workflows, deferral, or the do-not-perform option.
- Specify which parts of expected total cost are deterministic calculations and which parts may be AI-assisted summaries or estimates.
- Ensure expected total cost never uses protected characteristics, inferred protected traits, or irrelevant personal information.
- Attach human-review requirements to expected total cost whenever a recommendation could affect a real person, budget, staffing plan, or external output.
- Require audit logging for material changes, especially assumption edits, recommendation generation, review decisions, overrides, report exports, and outcome records.
- Expose uncertainty for expected total cost: confidence, low/base/high estimates, stale data warnings, and sensitivity drivers must be visible when material.
- Provide failure behavior for missing information: defer pending more information, lower confidence, block unsafe options, or escalate to the correct reviewer.
- Make sure expected total cost connects back to expected total cost, expected net value, ROI, risk-adjusted score, and break-even logic when economics are involved.

**Implementation details.**
- Create a typed object or documented artifact for expected total cost; do not leave it as informal notes.
- Add validation rules so expected total cost rejects impossible percentages, negative hours, missing units, stale assumptions, and unapproved strategic offsets.
- If expected total cost uses retrieved context, require document-level permissions, citations, stale-source detection, and conflict-resolution behavior.
- If expected total cost uses an LLM, require a versioned prompt, schema validation, repair behavior, confidence score, and Critic/Verifier review for recommendation-critical output.
- If expected total cost affects costs, separate cash costs from strategic offsets such as learning value and talent-pipeline value.
- If expected total cost affects deadlines, model probability of missing the deadline and business cost of delay instead of using vague urgency labels.
- If expected total cost affects quality, model expected quality, error probability, review burden, rework cost, and late-detection probability.
- If expected total cost affects AI use, model API usage, tool calls, orchestration, setup, retrieval, evaluation, maintenance, monitoring, privacy, and security risk.
- If expected total cost affects interns, model wage, burden, onboarding, training, supervision, ramp-up, rework, equipment, licenses, mentor time, and learning value.
- If expected total cost affects contractors, model procurement, onboarding, vendor management, security review, IP risk, availability risk, and contract rate.
- If expected total cost affects employees, model fully loaded hourly cost, context switching, opportunity cost, domain knowledge advantage, speed, and quality.
- Provide examples for expected total cost using placeholder values clearly marked as configurable assumptions.

**Validation and review checklist.**
- Can a reviewer reconstruct how expected total cost influenced the recommendation?
- Are all assumptions for expected total cost visible and editable by authorized users?
- Is there a hard block if expected total cost introduces protected-characteristic data or automated hiring behavior?
- Does expected total cost generate an audit event when changed or used in a recommendation?
- Does expected total cost have a fallback state when required data is missing?
- Does expected total cost include sensitivity analysis when it materially changes the ranking?
- Does expected total cost preserve the separation between task economics and individual hiring decisions?
- Does expected total cost make uncertainty obvious rather than burying it in a footnote?

**Relevant system elements.**
- Options touched: AI-only, Intern-only, Employee-only, Contractor-only; Hybrid intern + AI, Hybrid employee + AI, Hybrid contractor + AI, Do not perform task, Defer pending more information.
- Core controls: human review, audit logging, assumption versioning, schema validation, math verification, RBAC, tenant isolation, source citation.
- Risk areas: disparate-impact risk, proxy-discrimination risk, privacy risk, security risk.

### 2. Intern Cost

**Purpose.** This section specifies how `intern cost` must work inside `/04_cost_benefit_model.md` so that the blueprint is implementation-grade rather than merely conceptual.

**Required behavior.**
- Define the owner for intern cost and record that owner in the project decision log.
- Describe the exact inputs required for intern cost, including units, currency, timestamp, source, and confidence where relevant.
- Describe the exact outputs produced by intern cost, including human-readable text and machine-readable fields when applicable.
- State all assumptions used by intern cost; assumptions must be configurable rather than hard-coded unless they are pure system constants.
- Identify where intern cost touches interns, employees, contractors, AI systems, hybrid workflows, deferral, or the do-not-perform option.
- Specify which parts of intern cost are deterministic calculations and which parts may be AI-assisted summaries or estimates.
- Ensure intern cost never uses protected characteristics, inferred protected traits, or irrelevant personal information.
- Attach human-review requirements to intern cost whenever a recommendation could affect a real person, budget, staffing plan, or external output.
- Require audit logging for material changes, especially assumption edits, recommendation generation, review decisions, overrides, report exports, and outcome records.
- Expose uncertainty for intern cost: confidence, low/base/high estimates, stale data warnings, and sensitivity drivers must be visible when material.
- Provide failure behavior for missing information: defer pending more information, lower confidence, block unsafe options, or escalate to the correct reviewer.
- Make sure intern cost connects back to expected total cost, expected net value, ROI, risk-adjusted score, and break-even logic when economics are involved.

**Implementation details.**
- Create a typed object or documented artifact for intern cost; do not leave it as informal notes.
- Add validation rules so intern cost rejects impossible percentages, negative hours, missing units, stale assumptions, and unapproved strategic offsets.
- If intern cost uses retrieved context, require document-level permissions, citations, stale-source detection, and conflict-resolution behavior.
- If intern cost uses an LLM, require a versioned prompt, schema validation, repair behavior, confidence score, and Critic/Verifier review for recommendation-critical output.
- If intern cost affects costs, separate cash costs from strategic offsets such as learning value and talent-pipeline value.
- If intern cost affects deadlines, model probability of missing the deadline and business cost of delay instead of using vague urgency labels.
- If intern cost affects quality, model expected quality, error probability, review burden, rework cost, and late-detection probability.
- If intern cost affects AI use, model API usage, tool calls, orchestration, setup, retrieval, evaluation, maintenance, monitoring, privacy, and security risk.
- If intern cost affects interns, model wage, burden, onboarding, training, supervision, ramp-up, rework, equipment, licenses, mentor time, and learning value.
- If intern cost affects contractors, model procurement, onboarding, vendor management, security review, IP risk, availability risk, and contract rate.
- If intern cost affects employees, model fully loaded hourly cost, context switching, opportunity cost, domain knowledge advantage, speed, and quality.
- Provide examples for intern cost using placeholder values clearly marked as configurable assumptions.

**Validation and review checklist.**
- Can a reviewer reconstruct how intern cost influenced the recommendation?
- Are all assumptions for intern cost visible and editable by authorized users?
- Is there a hard block if intern cost introduces protected-characteristic data or automated hiring behavior?
- Does intern cost generate an audit event when changed or used in a recommendation?
- Does intern cost have a fallback state when required data is missing?
- Does intern cost include sensitivity analysis when it materially changes the ranking?
- Does intern cost preserve the separation between task economics and individual hiring decisions?
- Does intern cost make uncertainty obvious rather than burying it in a footnote?

**Relevant system elements.**
- Options touched: AI-only, Intern-only, Employee-only, Contractor-only; Hybrid intern + AI, Hybrid employee + AI, Hybrid contractor + AI, Do not perform task, Defer pending more information.
- Core controls: human review, audit logging, assumption versioning, schema validation, math verification, RBAC, tenant isolation, source citation.
- Risk areas: proxy-discrimination risk, privacy risk, security risk, vendor risk.

### 3. Employee Cost

**Purpose.** This section specifies how `employee cost` must work inside `/04_cost_benefit_model.md` so that the blueprint is implementation-grade rather than merely conceptual.

**Required behavior.**
- Define the owner for employee cost and record that owner in the project decision log.
- Describe the exact inputs required for employee cost, including units, currency, timestamp, source, and confidence where relevant.
- Describe the exact outputs produced by employee cost, including human-readable text and machine-readable fields when applicable.
- State all assumptions used by employee cost; assumptions must be configurable rather than hard-coded unless they are pure system constants.
- Identify where employee cost touches interns, employees, contractors, AI systems, hybrid workflows, deferral, or the do-not-perform option.
- Specify which parts of employee cost are deterministic calculations and which parts may be AI-assisted summaries or estimates.
- Ensure employee cost never uses protected characteristics, inferred protected traits, or irrelevant personal information.
- Attach human-review requirements to employee cost whenever a recommendation could affect a real person, budget, staffing plan, or external output.
- Require audit logging for material changes, especially assumption edits, recommendation generation, review decisions, overrides, report exports, and outcome records.
- Expose uncertainty for employee cost: confidence, low/base/high estimates, stale data warnings, and sensitivity drivers must be visible when material.
- Provide failure behavior for missing information: defer pending more information, lower confidence, block unsafe options, or escalate to the correct reviewer.
- Make sure employee cost connects back to expected total cost, expected net value, ROI, risk-adjusted score, and break-even logic when economics are involved.

**Implementation details.**
- Create a typed object or documented artifact for employee cost; do not leave it as informal notes.
- Add validation rules so employee cost rejects impossible percentages, negative hours, missing units, stale assumptions, and unapproved strategic offsets.
- If employee cost uses retrieved context, require document-level permissions, citations, stale-source detection, and conflict-resolution behavior.
- If employee cost uses an LLM, require a versioned prompt, schema validation, repair behavior, confidence score, and Critic/Verifier review for recommendation-critical output.
- If employee cost affects costs, separate cash costs from strategic offsets such as learning value and talent-pipeline value.
- If employee cost affects deadlines, model probability of missing the deadline and business cost of delay instead of using vague urgency labels.
- If employee cost affects quality, model expected quality, error probability, review burden, rework cost, and late-detection probability.
- If employee cost affects AI use, model API usage, tool calls, orchestration, setup, retrieval, evaluation, maintenance, monitoring, privacy, and security risk.
- If employee cost affects interns, model wage, burden, onboarding, training, supervision, ramp-up, rework, equipment, licenses, mentor time, and learning value.
- If employee cost affects contractors, model procurement, onboarding, vendor management, security review, IP risk, availability risk, and contract rate.
- If employee cost affects employees, model fully loaded hourly cost, context switching, opportunity cost, domain knowledge advantage, speed, and quality.
- Provide examples for employee cost using placeholder values clearly marked as configurable assumptions.

**Validation and review checklist.**
- Can a reviewer reconstruct how employee cost influenced the recommendation?
- Are all assumptions for employee cost visible and editable by authorized users?
- Is there a hard block if employee cost introduces protected-characteristic data or automated hiring behavior?
- Does employee cost generate an audit event when changed or used in a recommendation?
- Does employee cost have a fallback state when required data is missing?
- Does employee cost include sensitivity analysis when it materially changes the ranking?
- Does employee cost preserve the separation between task economics and individual hiring decisions?
- Does employee cost make uncertainty obvious rather than burying it in a footnote?

**Relevant system elements.**
- Options touched: AI-only, Intern-only, Employee-only, Contractor-only; Hybrid intern + AI, Hybrid employee + AI, Hybrid contractor + AI, Do not perform task, Defer pending more information.
- Core controls: human review, audit logging, assumption versioning, schema validation, math verification, RBAC, tenant isolation, source citation.
- Risk areas: privacy risk, security risk, vendor risk, hallucination risk.

### 4. Contractor Cost

**Purpose.** This section specifies how `contractor cost` must work inside `/04_cost_benefit_model.md` so that the blueprint is implementation-grade rather than merely conceptual.

**Required behavior.**
- Define the owner for contractor cost and record that owner in the project decision log.
- Describe the exact inputs required for contractor cost, including units, currency, timestamp, source, and confidence where relevant.
- Describe the exact outputs produced by contractor cost, including human-readable text and machine-readable fields when applicable.
- State all assumptions used by contractor cost; assumptions must be configurable rather than hard-coded unless they are pure system constants.
- Identify where contractor cost touches interns, employees, contractors, AI systems, hybrid workflows, deferral, or the do-not-perform option.
- Specify which parts of contractor cost are deterministic calculations and which parts may be AI-assisted summaries or estimates.
- Ensure contractor cost never uses protected characteristics, inferred protected traits, or irrelevant personal information.
- Attach human-review requirements to contractor cost whenever a recommendation could affect a real person, budget, staffing plan, or external output.
- Require audit logging for material changes, especially assumption edits, recommendation generation, review decisions, overrides, report exports, and outcome records.
- Expose uncertainty for contractor cost: confidence, low/base/high estimates, stale data warnings, and sensitivity drivers must be visible when material.
- Provide failure behavior for missing information: defer pending more information, lower confidence, block unsafe options, or escalate to the correct reviewer.
- Make sure contractor cost connects back to expected total cost, expected net value, ROI, risk-adjusted score, and break-even logic when economics are involved.

**Implementation details.**
- Create a typed object or documented artifact for contractor cost; do not leave it as informal notes.
- Add validation rules so contractor cost rejects impossible percentages, negative hours, missing units, stale assumptions, and unapproved strategic offsets.
- If contractor cost uses retrieved context, require document-level permissions, citations, stale-source detection, and conflict-resolution behavior.
- If contractor cost uses an LLM, require a versioned prompt, schema validation, repair behavior, confidence score, and Critic/Verifier review for recommendation-critical output.
- If contractor cost affects costs, separate cash costs from strategic offsets such as learning value and talent-pipeline value.
- If contractor cost affects deadlines, model probability of missing the deadline and business cost of delay instead of using vague urgency labels.
- If contractor cost affects quality, model expected quality, error probability, review burden, rework cost, and late-detection probability.
- If contractor cost affects AI use, model API usage, tool calls, orchestration, setup, retrieval, evaluation, maintenance, monitoring, privacy, and security risk.
- If contractor cost affects interns, model wage, burden, onboarding, training, supervision, ramp-up, rework, equipment, licenses, mentor time, and learning value.
- If contractor cost affects contractors, model procurement, onboarding, vendor management, security review, IP risk, availability risk, and contract rate.
- If contractor cost affects employees, model fully loaded hourly cost, context switching, opportunity cost, domain knowledge advantage, speed, and quality.
- Provide examples for contractor cost using placeholder values clearly marked as configurable assumptions.

**Validation and review checklist.**
- Can a reviewer reconstruct how contractor cost influenced the recommendation?
- Are all assumptions for contractor cost visible and editable by authorized users?
- Is there a hard block if contractor cost introduces protected-characteristic data or automated hiring behavior?
- Does contractor cost generate an audit event when changed or used in a recommendation?
- Does contractor cost have a fallback state when required data is missing?
- Does contractor cost include sensitivity analysis when it materially changes the ranking?
- Does contractor cost preserve the separation between task economics and individual hiring decisions?
- Does contractor cost make uncertainty obvious rather than burying it in a footnote?

**Relevant system elements.**
- Options touched: AI-only, Intern-only, Employee-only, Contractor-only; Hybrid intern + AI, Hybrid employee + AI, Hybrid contractor + AI, Do not perform task, Defer pending more information.
- Core controls: human review, audit logging, assumption versioning, schema validation, math verification, RBAC, tenant isolation, source citation.
- Risk areas: security risk, vendor risk, hallucination risk, prompt-injection risk.

### 5. Ai Cost

**Purpose.** This section specifies how `AI cost` must work inside `/04_cost_benefit_model.md` so that the blueprint is implementation-grade rather than merely conceptual.

**Required behavior.**
- Define the owner for AI cost and record that owner in the project decision log.
- Describe the exact inputs required for AI cost, including units, currency, timestamp, source, and confidence where relevant.
- Describe the exact outputs produced by AI cost, including human-readable text and machine-readable fields when applicable.
- State all assumptions used by AI cost; assumptions must be configurable rather than hard-coded unless they are pure system constants.
- Identify where AI cost touches interns, employees, contractors, AI systems, hybrid workflows, deferral, or the do-not-perform option.
- Specify which parts of AI cost are deterministic calculations and which parts may be AI-assisted summaries or estimates.
- Ensure AI cost never uses protected characteristics, inferred protected traits, or irrelevant personal information.
- Attach human-review requirements to AI cost whenever a recommendation could affect a real person, budget, staffing plan, or external output.
- Require audit logging for material changes, especially assumption edits, recommendation generation, review decisions, overrides, report exports, and outcome records.
- Expose uncertainty for AI cost: confidence, low/base/high estimates, stale data warnings, and sensitivity drivers must be visible when material.
- Provide failure behavior for missing information: defer pending more information, lower confidence, block unsafe options, or escalate to the correct reviewer.
- Make sure AI cost connects back to expected total cost, expected net value, ROI, risk-adjusted score, and break-even logic when economics are involved.

**Implementation details.**
- Create a typed object or documented artifact for AI cost; do not leave it as informal notes.
- Add validation rules so AI cost rejects impossible percentages, negative hours, missing units, stale assumptions, and unapproved strategic offsets.
- If AI cost uses retrieved context, require document-level permissions, citations, stale-source detection, and conflict-resolution behavior.
- If AI cost uses an LLM, require a versioned prompt, schema validation, repair behavior, confidence score, and Critic/Verifier review for recommendation-critical output.
- If AI cost affects costs, separate cash costs from strategic offsets such as learning value and talent-pipeline value.
- If AI cost affects deadlines, model probability of missing the deadline and business cost of delay instead of using vague urgency labels.
- If AI cost affects quality, model expected quality, error probability, review burden, rework cost, and late-detection probability.
- If AI cost affects AI use, model API usage, tool calls, orchestration, setup, retrieval, evaluation, maintenance, monitoring, privacy, and security risk.
- If AI cost affects interns, model wage, burden, onboarding, training, supervision, ramp-up, rework, equipment, licenses, mentor time, and learning value.
- If AI cost affects contractors, model procurement, onboarding, vendor management, security review, IP risk, availability risk, and contract rate.
- If AI cost affects employees, model fully loaded hourly cost, context switching, opportunity cost, domain knowledge advantage, speed, and quality.
- Provide examples for AI cost using placeholder values clearly marked as configurable assumptions.

**Validation and review checklist.**
- Can a reviewer reconstruct how AI cost influenced the recommendation?
- Are all assumptions for AI cost visible and editable by authorized users?
- Is there a hard block if AI cost introduces protected-characteristic data or automated hiring behavior?
- Does AI cost generate an audit event when changed or used in a recommendation?
- Does AI cost have a fallback state when required data is missing?
- Does AI cost include sensitivity analysis when it materially changes the ranking?
- Does AI cost preserve the separation between task economics and individual hiring decisions?
- Does AI cost make uncertainty obvious rather than burying it in a footnote?

**Relevant system elements.**
- Options touched: AI-only, Intern-only, Employee-only, Contractor-only; Hybrid intern + AI, Hybrid employee + AI, Hybrid contractor + AI, Do not perform task, Defer pending more information.
- Core controls: human review, audit logging, assumption versioning, schema validation, math verification, RBAC, tenant isolation, source citation.
- Risk areas: vendor risk, hallucination risk, prompt-injection risk, stale-assumption risk.

### 6. Hybrid Cost

**Purpose.** This section specifies how `hybrid cost` must work inside `/04_cost_benefit_model.md` so that the blueprint is implementation-grade rather than merely conceptual.

**Required behavior.**
- Define the owner for hybrid cost and record that owner in the project decision log.
- Describe the exact inputs required for hybrid cost, including units, currency, timestamp, source, and confidence where relevant.
- Describe the exact outputs produced by hybrid cost, including human-readable text and machine-readable fields when applicable.
- State all assumptions used by hybrid cost; assumptions must be configurable rather than hard-coded unless they are pure system constants.
- Identify where hybrid cost touches interns, employees, contractors, AI systems, hybrid workflows, deferral, or the do-not-perform option.
- Specify which parts of hybrid cost are deterministic calculations and which parts may be AI-assisted summaries or estimates.
- Ensure hybrid cost never uses protected characteristics, inferred protected traits, or irrelevant personal information.
- Attach human-review requirements to hybrid cost whenever a recommendation could affect a real person, budget, staffing plan, or external output.
- Require audit logging for material changes, especially assumption edits, recommendation generation, review decisions, overrides, report exports, and outcome records.
- Expose uncertainty for hybrid cost: confidence, low/base/high estimates, stale data warnings, and sensitivity drivers must be visible when material.
- Provide failure behavior for missing information: defer pending more information, lower confidence, block unsafe options, or escalate to the correct reviewer.
- Make sure hybrid cost connects back to expected total cost, expected net value, ROI, risk-adjusted score, and break-even logic when economics are involved.

**Implementation details.**
- Create a typed object or documented artifact for hybrid cost; do not leave it as informal notes.
- Add validation rules so hybrid cost rejects impossible percentages, negative hours, missing units, stale assumptions, and unapproved strategic offsets.
- If hybrid cost uses retrieved context, require document-level permissions, citations, stale-source detection, and conflict-resolution behavior.
- If hybrid cost uses an LLM, require a versioned prompt, schema validation, repair behavior, confidence score, and Critic/Verifier review for recommendation-critical output.
- If hybrid cost affects costs, separate cash costs from strategic offsets such as learning value and talent-pipeline value.
- If hybrid cost affects deadlines, model probability of missing the deadline and business cost of delay instead of using vague urgency labels.
- If hybrid cost affects quality, model expected quality, error probability, review burden, rework cost, and late-detection probability.
- If hybrid cost affects AI use, model API usage, tool calls, orchestration, setup, retrieval, evaluation, maintenance, monitoring, privacy, and security risk.
- If hybrid cost affects interns, model wage, burden, onboarding, training, supervision, ramp-up, rework, equipment, licenses, mentor time, and learning value.
- If hybrid cost affects contractors, model procurement, onboarding, vendor management, security review, IP risk, availability risk, and contract rate.
- If hybrid cost affects employees, model fully loaded hourly cost, context switching, opportunity cost, domain knowledge advantage, speed, and quality.
- Provide examples for hybrid cost using placeholder values clearly marked as configurable assumptions.

**Validation and review checklist.**
- Can a reviewer reconstruct how hybrid cost influenced the recommendation?
- Are all assumptions for hybrid cost visible and editable by authorized users?
- Is there a hard block if hybrid cost introduces protected-characteristic data or automated hiring behavior?
- Does hybrid cost generate an audit event when changed or used in a recommendation?
- Does hybrid cost have a fallback state when required data is missing?
- Does hybrid cost include sensitivity analysis when it materially changes the ranking?
- Does hybrid cost preserve the separation between task economics and individual hiring decisions?
- Does hybrid cost make uncertainty obvious rather than burying it in a footnote?

**Relevant system elements.**
- Options touched: AI-only, Intern-only, Employee-only, Contractor-only; Hybrid intern + AI, Hybrid employee + AI, Hybrid contractor + AI, Do not perform task, Defer pending more information.
- Core controls: human review, audit logging, assumption versioning, schema validation, math verification, RBAC, tenant isolation, source citation.
- Risk areas: hallucination risk, prompt-injection risk, stale-assumption risk, rubber-stamping risk.

### 7. Deadline Penalty

**Purpose.** This section specifies how `deadline penalty` must work inside `/04_cost_benefit_model.md` so that the blueprint is implementation-grade rather than merely conceptual.

**Required behavior.**
- Define the owner for deadline penalty and record that owner in the project decision log.
- Describe the exact inputs required for deadline penalty, including units, currency, timestamp, source, and confidence where relevant.
- Describe the exact outputs produced by deadline penalty, including human-readable text and machine-readable fields when applicable.
- State all assumptions used by deadline penalty; assumptions must be configurable rather than hard-coded unless they are pure system constants.
- Identify where deadline penalty touches interns, employees, contractors, AI systems, hybrid workflows, deferral, or the do-not-perform option.
- Specify which parts of deadline penalty are deterministic calculations and which parts may be AI-assisted summaries or estimates.
- Ensure deadline penalty never uses protected characteristics, inferred protected traits, or irrelevant personal information.
- Attach human-review requirements to deadline penalty whenever a recommendation could affect a real person, budget, staffing plan, or external output.
- Require audit logging for material changes, especially assumption edits, recommendation generation, review decisions, overrides, report exports, and outcome records.
- Expose uncertainty for deadline penalty: confidence, low/base/high estimates, stale data warnings, and sensitivity drivers must be visible when material.
- Provide failure behavior for missing information: defer pending more information, lower confidence, block unsafe options, or escalate to the correct reviewer.
- Make sure deadline penalty connects back to expected total cost, expected net value, ROI, risk-adjusted score, and break-even logic when economics are involved.

**Implementation details.**
- Create a typed object or documented artifact for deadline penalty; do not leave it as informal notes.
- Add validation rules so deadline penalty rejects impossible percentages, negative hours, missing units, stale assumptions, and unapproved strategic offsets.
- If deadline penalty uses retrieved context, require document-level permissions, citations, stale-source detection, and conflict-resolution behavior.
- If deadline penalty uses an LLM, require a versioned prompt, schema validation, repair behavior, confidence score, and Critic/Verifier review for recommendation-critical output.
- If deadline penalty affects costs, separate cash costs from strategic offsets such as learning value and talent-pipeline value.
- If deadline penalty affects deadlines, model probability of missing the deadline and business cost of delay instead of using vague urgency labels.
- If deadline penalty affects quality, model expected quality, error probability, review burden, rework cost, and late-detection probability.
- If deadline penalty affects AI use, model API usage, tool calls, orchestration, setup, retrieval, evaluation, maintenance, monitoring, privacy, and security risk.
- If deadline penalty affects interns, model wage, burden, onboarding, training, supervision, ramp-up, rework, equipment, licenses, mentor time, and learning value.
- If deadline penalty affects contractors, model procurement, onboarding, vendor management, security review, IP risk, availability risk, and contract rate.
- If deadline penalty affects employees, model fully loaded hourly cost, context switching, opportunity cost, domain knowledge advantage, speed, and quality.
- Provide examples for deadline penalty using placeholder values clearly marked as configurable assumptions.

**Validation and review checklist.**
- Can a reviewer reconstruct how deadline penalty influenced the recommendation?
- Are all assumptions for deadline penalty visible and editable by authorized users?
- Is there a hard block if deadline penalty introduces protected-characteristic data or automated hiring behavior?
- Does deadline penalty generate an audit event when changed or used in a recommendation?
- Does deadline penalty have a fallback state when required data is missing?
- Does deadline penalty include sensitivity analysis when it materially changes the ranking?
- Does deadline penalty preserve the separation between task economics and individual hiring decisions?
- Does deadline penalty make uncertainty obvious rather than burying it in a footnote?

**Relevant system elements.**
- Options touched: AI-only, Intern-only, Employee-only, Contractor-only; Hybrid intern + AI, Hybrid employee + AI, Hybrid contractor + AI, Do not perform task, Defer pending more information.
- Core controls: human review, audit logging, assumption versioning, schema validation, math verification, RBAC, tenant isolation, source citation.
- Risk areas: prompt-injection risk, stale-assumption risk, rubber-stamping risk, supervision-underestimate risk.

### 8. Rework Cost

**Purpose.** This section specifies how `rework cost` must work inside `/04_cost_benefit_model.md` so that the blueprint is implementation-grade rather than merely conceptual.

**Required behavior.**
- Define the owner for rework cost and record that owner in the project decision log.
- Describe the exact inputs required for rework cost, including units, currency, timestamp, source, and confidence where relevant.
- Describe the exact outputs produced by rework cost, including human-readable text and machine-readable fields when applicable.
- State all assumptions used by rework cost; assumptions must be configurable rather than hard-coded unless they are pure system constants.
- Identify where rework cost touches interns, employees, contractors, AI systems, hybrid workflows, deferral, or the do-not-perform option.
- Specify which parts of rework cost are deterministic calculations and which parts may be AI-assisted summaries or estimates.
- Ensure rework cost never uses protected characteristics, inferred protected traits, or irrelevant personal information.
- Attach human-review requirements to rework cost whenever a recommendation could affect a real person, budget, staffing plan, or external output.
- Require audit logging for material changes, especially assumption edits, recommendation generation, review decisions, overrides, report exports, and outcome records.
- Expose uncertainty for rework cost: confidence, low/base/high estimates, stale data warnings, and sensitivity drivers must be visible when material.
- Provide failure behavior for missing information: defer pending more information, lower confidence, block unsafe options, or escalate to the correct reviewer.
- Make sure rework cost connects back to expected total cost, expected net value, ROI, risk-adjusted score, and break-even logic when economics are involved.

**Implementation details.**
- Create a typed object or documented artifact for rework cost; do not leave it as informal notes.
- Add validation rules so rework cost rejects impossible percentages, negative hours, missing units, stale assumptions, and unapproved strategic offsets.
- If rework cost uses retrieved context, require document-level permissions, citations, stale-source detection, and conflict-resolution behavior.
- If rework cost uses an LLM, require a versioned prompt, schema validation, repair behavior, confidence score, and Critic/Verifier review for recommendation-critical output.
- If rework cost affects costs, separate cash costs from strategic offsets such as learning value and talent-pipeline value.
- If rework cost affects deadlines, model probability of missing the deadline and business cost of delay instead of using vague urgency labels.
- If rework cost affects quality, model expected quality, error probability, review burden, rework cost, and late-detection probability.
- If rework cost affects AI use, model API usage, tool calls, orchestration, setup, retrieval, evaluation, maintenance, monitoring, privacy, and security risk.
- If rework cost affects interns, model wage, burden, onboarding, training, supervision, ramp-up, rework, equipment, licenses, mentor time, and learning value.
- If rework cost affects contractors, model procurement, onboarding, vendor management, security review, IP risk, availability risk, and contract rate.
- If rework cost affects employees, model fully loaded hourly cost, context switching, opportunity cost, domain knowledge advantage, speed, and quality.
- Provide examples for rework cost using placeholder values clearly marked as configurable assumptions.

**Validation and review checklist.**
- Can a reviewer reconstruct how rework cost influenced the recommendation?
- Are all assumptions for rework cost visible and editable by authorized users?
- Is there a hard block if rework cost introduces protected-characteristic data or automated hiring behavior?
- Does rework cost generate an audit event when changed or used in a recommendation?
- Does rework cost have a fallback state when required data is missing?
- Does rework cost include sensitivity analysis when it materially changes the ranking?
- Does rework cost preserve the separation between task economics and individual hiring decisions?
- Does rework cost make uncertainty obvious rather than burying it in a footnote?

**Relevant system elements.**
- Options touched: AI-only, Intern-only, Employee-only, Contractor-only; Hybrid intern + AI, Hybrid employee + AI, Hybrid contractor + AI, Do not perform task, Defer pending more information.
- Core controls: human review, audit logging, assumption versioning, schema validation, math verification, RBAC, tenant isolation, source citation.
- Risk areas: stale-assumption risk, rubber-stamping risk, supervision-underestimate risk, AI-review-underestimate risk.

### 9. Supervision Cost

**Purpose.** This section specifies how `supervision cost` must work inside `/04_cost_benefit_model.md` so that the blueprint is implementation-grade rather than merely conceptual.

**Required behavior.**
- Define the owner for supervision cost and record that owner in the project decision log.
- Describe the exact inputs required for supervision cost, including units, currency, timestamp, source, and confidence where relevant.
- Describe the exact outputs produced by supervision cost, including human-readable text and machine-readable fields when applicable.
- State all assumptions used by supervision cost; assumptions must be configurable rather than hard-coded unless they are pure system constants.
- Identify where supervision cost touches interns, employees, contractors, AI systems, hybrid workflows, deferral, or the do-not-perform option.
- Specify which parts of supervision cost are deterministic calculations and which parts may be AI-assisted summaries or estimates.
- Ensure supervision cost never uses protected characteristics, inferred protected traits, or irrelevant personal information.
- Attach human-review requirements to supervision cost whenever a recommendation could affect a real person, budget, staffing plan, or external output.
- Require audit logging for material changes, especially assumption edits, recommendation generation, review decisions, overrides, report exports, and outcome records.
- Expose uncertainty for supervision cost: confidence, low/base/high estimates, stale data warnings, and sensitivity drivers must be visible when material.
- Provide failure behavior for missing information: defer pending more information, lower confidence, block unsafe options, or escalate to the correct reviewer.
- Make sure supervision cost connects back to expected total cost, expected net value, ROI, risk-adjusted score, and break-even logic when economics are involved.

**Implementation details.**
- Create a typed object or documented artifact for supervision cost; do not leave it as informal notes.
- Add validation rules so supervision cost rejects impossible percentages, negative hours, missing units, stale assumptions, and unapproved strategic offsets.
- If supervision cost uses retrieved context, require document-level permissions, citations, stale-source detection, and conflict-resolution behavior.
- If supervision cost uses an LLM, require a versioned prompt, schema validation, repair behavior, confidence score, and Critic/Verifier review for recommendation-critical output.
- If supervision cost affects costs, separate cash costs from strategic offsets such as learning value and talent-pipeline value.
- If supervision cost affects deadlines, model probability of missing the deadline and business cost of delay instead of using vague urgency labels.
- If supervision cost affects quality, model expected quality, error probability, review burden, rework cost, and late-detection probability.
- If supervision cost affects AI use, model API usage, tool calls, orchestration, setup, retrieval, evaluation, maintenance, monitoring, privacy, and security risk.
- If supervision cost affects interns, model wage, burden, onboarding, training, supervision, ramp-up, rework, equipment, licenses, mentor time, and learning value.
- If supervision cost affects contractors, model procurement, onboarding, vendor management, security review, IP risk, availability risk, and contract rate.
- If supervision cost affects employees, model fully loaded hourly cost, context switching, opportunity cost, domain knowledge advantage, speed, and quality.
- Provide examples for supervision cost using placeholder values clearly marked as configurable assumptions.

**Validation and review checklist.**
- Can a reviewer reconstruct how supervision cost influenced the recommendation?
- Are all assumptions for supervision cost visible and editable by authorized users?
- Is there a hard block if supervision cost introduces protected-characteristic data or automated hiring behavior?
- Does supervision cost generate an audit event when changed or used in a recommendation?
- Does supervision cost have a fallback state when required data is missing?
- Does supervision cost include sensitivity analysis when it materially changes the ranking?
- Does supervision cost preserve the separation between task economics and individual hiring decisions?
- Does supervision cost make uncertainty obvious rather than burying it in a footnote?

**Relevant system elements.**
- Options touched: AI-only, Intern-only, Employee-only, Contractor-only; Hybrid intern + AI, Hybrid employee + AI, Hybrid contractor + AI, Do not perform task, Defer pending more information.
- Core controls: human review, audit logging, assumption versioning, schema validation, math verification, RBAC, tenant isolation, source citation.
- Risk areas: rubber-stamping risk, supervision-underestimate risk, AI-review-underestimate risk, deadline-manipulation risk.

### 10. Uncertainty Modeling

**Purpose.** This section specifies how `uncertainty modeling` must work inside `/04_cost_benefit_model.md` so that the blueprint is implementation-grade rather than merely conceptual.

**Required behavior.**
- Define the owner for uncertainty modeling and record that owner in the project decision log.
- Describe the exact inputs required for uncertainty modeling, including units, currency, timestamp, source, and confidence where relevant.
- Describe the exact outputs produced by uncertainty modeling, including human-readable text and machine-readable fields when applicable.
- State all assumptions used by uncertainty modeling; assumptions must be configurable rather than hard-coded unless they are pure system constants.
- Identify where uncertainty modeling touches interns, employees, contractors, AI systems, hybrid workflows, deferral, or the do-not-perform option.
- Specify which parts of uncertainty modeling are deterministic calculations and which parts may be AI-assisted summaries or estimates.
- Ensure uncertainty modeling never uses protected characteristics, inferred protected traits, or irrelevant personal information.
- Attach human-review requirements to uncertainty modeling whenever a recommendation could affect a real person, budget, staffing plan, or external output.
- Require audit logging for material changes, especially assumption edits, recommendation generation, review decisions, overrides, report exports, and outcome records.
- Expose uncertainty for uncertainty modeling: confidence, low/base/high estimates, stale data warnings, and sensitivity drivers must be visible when material.
- Provide failure behavior for missing information: defer pending more information, lower confidence, block unsafe options, or escalate to the correct reviewer.
- Make sure uncertainty modeling connects back to expected total cost, expected net value, ROI, risk-adjusted score, and break-even logic when economics are involved.

**Implementation details.**
- Create a typed object or documented artifact for uncertainty modeling; do not leave it as informal notes.
- Add validation rules so uncertainty modeling rejects impossible percentages, negative hours, missing units, stale assumptions, and unapproved strategic offsets.
- If uncertainty modeling uses retrieved context, require document-level permissions, citations, stale-source detection, and conflict-resolution behavior.
- If uncertainty modeling uses an LLM, require a versioned prompt, schema validation, repair behavior, confidence score, and Critic/Verifier review for recommendation-critical output.
- If uncertainty modeling affects costs, separate cash costs from strategic offsets such as learning value and talent-pipeline value.
- If uncertainty modeling affects deadlines, model probability of missing the deadline and business cost of delay instead of using vague urgency labels.
- If uncertainty modeling affects quality, model expected quality, error probability, review burden, rework cost, and late-detection probability.
- If uncertainty modeling affects AI use, model API usage, tool calls, orchestration, setup, retrieval, evaluation, maintenance, monitoring, privacy, and security risk.
- If uncertainty modeling affects interns, model wage, burden, onboarding, training, supervision, ramp-up, rework, equipment, licenses, mentor time, and learning value.
- If uncertainty modeling affects contractors, model procurement, onboarding, vendor management, security review, IP risk, availability risk, and contract rate.
- If uncertainty modeling affects employees, model fully loaded hourly cost, context switching, opportunity cost, domain knowledge advantage, speed, and quality.
- Provide examples for uncertainty modeling using placeholder values clearly marked as configurable assumptions.

**Validation and review checklist.**
- Can a reviewer reconstruct how uncertainty modeling influenced the recommendation?
- Are all assumptions for uncertainty modeling visible and editable by authorized users?
- Is there a hard block if uncertainty modeling introduces protected-characteristic data or automated hiring behavior?
- Does uncertainty modeling generate an audit event when changed or used in a recommendation?
- Does uncertainty modeling have a fallback state when required data is missing?
- Does uncertainty modeling include sensitivity analysis when it materially changes the ranking?
- Does uncertainty modeling preserve the separation between task economics and individual hiring decisions?
- Does uncertainty modeling make uncertainty obvious rather than burying it in a footnote?

**Relevant system elements.**
- Options touched: AI-only, Intern-only, Employee-only, Contractor-only; Hybrid intern + AI, Hybrid employee + AI, Hybrid contractor + AI, Do not perform task, Defer pending more information.
- Core controls: human review, audit logging, assumption versioning, schema validation, math verification, RBAC, tenant isolation, source citation.
- Risk areas: supervision-underestimate risk, AI-review-underestimate risk, deadline-manipulation risk, strategic-value-inflation risk.

### 11. Sensitivity Analysis

**Purpose.** This section specifies how `sensitivity analysis` must work inside `/04_cost_benefit_model.md` so that the blueprint is implementation-grade rather than merely conceptual.

**Required behavior.**
- Define the owner for sensitivity analysis and record that owner in the project decision log.
- Describe the exact inputs required for sensitivity analysis, including units, currency, timestamp, source, and confidence where relevant.
- Describe the exact outputs produced by sensitivity analysis, including human-readable text and machine-readable fields when applicable.
- State all assumptions used by sensitivity analysis; assumptions must be configurable rather than hard-coded unless they are pure system constants.
- Identify where sensitivity analysis touches interns, employees, contractors, AI systems, hybrid workflows, deferral, or the do-not-perform option.
- Specify which parts of sensitivity analysis are deterministic calculations and which parts may be AI-assisted summaries or estimates.
- Ensure sensitivity analysis never uses protected characteristics, inferred protected traits, or irrelevant personal information.
- Attach human-review requirements to sensitivity analysis whenever a recommendation could affect a real person, budget, staffing plan, or external output.
- Require audit logging for material changes, especially assumption edits, recommendation generation, review decisions, overrides, report exports, and outcome records.
- Expose uncertainty for sensitivity analysis: confidence, low/base/high estimates, stale data warnings, and sensitivity drivers must be visible when material.
- Provide failure behavior for missing information: defer pending more information, lower confidence, block unsafe options, or escalate to the correct reviewer.
- Make sure sensitivity analysis connects back to expected total cost, expected net value, ROI, risk-adjusted score, and break-even logic when economics are involved.

**Implementation details.**
- Create a typed object or documented artifact for sensitivity analysis; do not leave it as informal notes.
- Add validation rules so sensitivity analysis rejects impossible percentages, negative hours, missing units, stale assumptions, and unapproved strategic offsets.
- If sensitivity analysis uses retrieved context, require document-level permissions, citations, stale-source detection, and conflict-resolution behavior.
- If sensitivity analysis uses an LLM, require a versioned prompt, schema validation, repair behavior, confidence score, and Critic/Verifier review for recommendation-critical output.
- If sensitivity analysis affects costs, separate cash costs from strategic offsets such as learning value and talent-pipeline value.
- If sensitivity analysis affects deadlines, model probability of missing the deadline and business cost of delay instead of using vague urgency labels.
- If sensitivity analysis affects quality, model expected quality, error probability, review burden, rework cost, and late-detection probability.
- If sensitivity analysis affects AI use, model API usage, tool calls, orchestration, setup, retrieval, evaluation, maintenance, monitoring, privacy, and security risk.
- If sensitivity analysis affects interns, model wage, burden, onboarding, training, supervision, ramp-up, rework, equipment, licenses, mentor time, and learning value.
- If sensitivity analysis affects contractors, model procurement, onboarding, vendor management, security review, IP risk, availability risk, and contract rate.
- If sensitivity analysis affects employees, model fully loaded hourly cost, context switching, opportunity cost, domain knowledge advantage, speed, and quality.
- Provide examples for sensitivity analysis using placeholder values clearly marked as configurable assumptions.

**Validation and review checklist.**
- Can a reviewer reconstruct how sensitivity analysis influenced the recommendation?
- Are all assumptions for sensitivity analysis visible and editable by authorized users?
- Is there a hard block if sensitivity analysis introduces protected-characteristic data or automated hiring behavior?
- Does sensitivity analysis generate an audit event when changed or used in a recommendation?
- Does sensitivity analysis have a fallback state when required data is missing?
- Does sensitivity analysis include sensitivity analysis when it materially changes the ranking?
- Does sensitivity analysis preserve the separation between task economics and individual hiring decisions?
- Does sensitivity analysis make uncertainty obvious rather than burying it in a footnote?

**Relevant system elements.**
- Options touched: AI-only, Intern-only, Employee-only, Contractor-only; Hybrid intern + AI, Hybrid employee + AI, Hybrid contractor + AI, Do not perform task, Defer pending more information.
- Core controls: human review, audit logging, assumption versioning, schema validation, math verification, RBAC, tenant isolation, source citation.
- Risk areas: AI-review-underestimate risk, deadline-manipulation risk, strategic-value-inflation risk.

### 12. Calibration

**Purpose.** This section specifies how `calibration` must work inside `/04_cost_benefit_model.md` so that the blueprint is implementation-grade rather than merely conceptual.

**Required behavior.**
- Define the owner for calibration and record that owner in the project decision log.
- Describe the exact inputs required for calibration, including units, currency, timestamp, source, and confidence where relevant.
- Describe the exact outputs produced by calibration, including human-readable text and machine-readable fields when applicable.
- State all assumptions used by calibration; assumptions must be configurable rather than hard-coded unless they are pure system constants.
- Identify where calibration touches interns, employees, contractors, AI systems, hybrid workflows, deferral, or the do-not-perform option.
- Specify which parts of calibration are deterministic calculations and which parts may be AI-assisted summaries or estimates.
- Ensure calibration never uses protected characteristics, inferred protected traits, or irrelevant personal information.
- Attach human-review requirements to calibration whenever a recommendation could affect a real person, budget, staffing plan, or external output.
- Require audit logging for material changes, especially assumption edits, recommendation generation, review decisions, overrides, report exports, and outcome records.
- Expose uncertainty for calibration: confidence, low/base/high estimates, stale data warnings, and sensitivity drivers must be visible when material.
- Provide failure behavior for missing information: defer pending more information, lower confidence, block unsafe options, or escalate to the correct reviewer.
- Make sure calibration connects back to expected total cost, expected net value, ROI, risk-adjusted score, and break-even logic when economics are involved.

**Implementation details.**
- Create a typed object or documented artifact for calibration; do not leave it as informal notes.
- Add validation rules so calibration rejects impossible percentages, negative hours, missing units, stale assumptions, and unapproved strategic offsets.
- If calibration uses retrieved context, require document-level permissions, citations, stale-source detection, and conflict-resolution behavior.
- If calibration uses an LLM, require a versioned prompt, schema validation, repair behavior, confidence score, and Critic/Verifier review for recommendation-critical output.
- If calibration affects costs, separate cash costs from strategic offsets such as learning value and talent-pipeline value.
- If calibration affects deadlines, model probability of missing the deadline and business cost of delay instead of using vague urgency labels.
- If calibration affects quality, model expected quality, error probability, review burden, rework cost, and late-detection probability.
- If calibration affects AI use, model API usage, tool calls, orchestration, setup, retrieval, evaluation, maintenance, monitoring, privacy, and security risk.
- If calibration affects interns, model wage, burden, onboarding, training, supervision, ramp-up, rework, equipment, licenses, mentor time, and learning value.
- If calibration affects contractors, model procurement, onboarding, vendor management, security review, IP risk, availability risk, and contract rate.
- If calibration affects employees, model fully loaded hourly cost, context switching, opportunity cost, domain knowledge advantage, speed, and quality.
- Provide examples for calibration using placeholder values clearly marked as configurable assumptions.

**Validation and review checklist.**
- Can a reviewer reconstruct how calibration influenced the recommendation?
- Are all assumptions for calibration visible and editable by authorized users?
- Is there a hard block if calibration introduces protected-characteristic data or automated hiring behavior?
- Does calibration generate an audit event when changed or used in a recommendation?
- Does calibration have a fallback state when required data is missing?
- Does calibration include sensitivity analysis when it materially changes the ranking?
- Does calibration preserve the separation between task economics and individual hiring decisions?
- Does calibration make uncertainty obvious rather than burying it in a footnote?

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

- `/04_cost_benefit_model.md` identifies owners and reviewers for every material decision.
- `/04_cost_benefit_model.md` makes human-review gates impossible to miss.
- `/04_cost_benefit_model.md` separates deterministic calculation from AI-generated explanation.
- `/04_cost_benefit_model.md` includes enough detail to create implementation tickets.
- `/04_cost_benefit_model.md` includes enough detail to create tests and acceptance criteria.
- `/04_cost_benefit_model.md` includes enough detail for legal, finance, security, and AI reviewers to inspect the design.
- `/04_cost_benefit_model.md` preserves the non-negotiable rule that the system is decision support, not automated hiring.

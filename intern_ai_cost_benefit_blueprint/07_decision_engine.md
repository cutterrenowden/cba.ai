# /07_decision_engine.md

## Purpose
The decision engine converts estimates, costs, risks, quality expectations, deadline probabilities, and compliance checks into ranked options. It is deterministic wherever possible and uses AI outputs only as structured inputs.

## Supported Options
1. AI-only
2. Intern-only
3. Employee-only
4. Contractor-only
5. Hybrid intern + AI
6. Hybrid employee + AI
7. Hybrid contractor + AI
8. Do not perform task
9. Defer decision pending more information

## Pipeline
1. Load validated `TaskProfile`.
2. Generate option estimates.
3. Apply hard gates.
4. Compute cost, value, ROI, and risk-adjusted score.
5. Run sensitivity analysis.
6. Run critic verification.
7. Produce ranked recommendation.
8. Require human review when applicable.

## Hard Gates
| Gate | Trigger | Result |
|---|---|---|
| Protected traits | Input or retrieved context contains prohibited data | Block or redact; compliance review |
| Automated hiring | User requests candidate selection/rejection | Refuse employment decision; offer task economics analysis |
| Minimum quality | Expected quality below threshold | Exclude or mark review-required |
| Deadline infeasible | Probability of deadline miss exceeds policy | Exclude for urgent tasks or warn |
| Security | Sensitive data not supported by AI/vendor | Exclude AI option |
| Legal uncertainty | Jurisdiction or policy unclear | Defer pending review |

## Scoring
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

Default MVP weights:
| Dimension | Weight |
|---|---:|
| Cost | 0.25 |
| Speed | 0.15 |
| Quality | 0.20 |
| Risk | 0.20 |
| Strategic | 0.10 |
| Learning | 0.05 |
| Confidence | 0.05 |

## Normalization
```text
CostScore = 1 - ((Cost - MinCost) / (MaxCost - MinCost))
SpeedScore = 1 - ((Time - MinTime) / (MaxTime - MinTime))
QualityScore = ExpectedQuality
RiskScore = 1 - RiskProbabilityOrSeverity
StrategicScore = StrategicValue / MaxStrategicValue
LearningValueScore = LearningValue / MaxLearningValue
ConfidenceScore = Confidence
```

When max equals min, assign neutral score 0.5 for that dimension.

## Human Review Logic
Human review is required when:
- Any recommendation affects a person’s work, internship, assignment, compensation, or candidate status.
- Candidate or intern profile data is used.
- Regulatory, privacy, or security sensitivity is medium or high.
- Confidence is below configurable threshold, default 0.70.
- Strategic value offset materially changes recommendation.
- There is a legal/compliance warning.
- A human overrides a prior recommendation.

## Override Handling
Reviewers may:
- Approve.
- Reject.
- Override selected option.
- Edit assumptions and rerun.
- Request more information.

Every override requires:
- Reviewer identity.
- Reason code.
- Free-text explanation.
- Changed assumptions, if any.
- Timestamp.
- Previous and new recommendation snapshots.

## Sensitivity Analysis
The engine tests:
- Intern hourly wage.
- Supervision hours.
- Training hours.
- AI token/tool cost.
- AI review hours.
- Rework probability.
- Deadline miss probability.
- Business value.
- Delay cost.
- Quality threshold.
- Strategic offsets.

Output:
```json
{
  "top_drivers": [
    {"assumption": "supervision_hours", "base": 8, "flip_threshold": 14, "impact_on_score": 0.18},
    {"assumption": "ai_review_hours", "base": 3, "flip_threshold": 9, "impact_on_score": 0.12}
  ]
}
```

## Recommendation Template
A final recommendation must include:
- Top option.
- Why it wins.
- Ranked alternatives.
- Quantitative comparison table.
- Required assumptions.
- Sensitivity drivers.
- Compliance warnings.
- Review status.
- JSON summary.

## Confidence Interpretation
| Confidence | Meaning | Required Behavior |
|---|---|---|
| 0.85-1.00 | Strong estimate | Still review if human-impacting |
| 0.70-0.84 | Moderate estimate | Show assumptions prominently |
| 0.50-0.69 | Low estimate | Require human review and sensitivity warning |
| <0.50 | Insufficient confidence | Recommend deferral pending more info |

## “Do Not Perform Task” Logic
Recommend not doing the task when:
- Expected net value is negative for all viable options.
- Business value is uncertain and cost/risk is high.
- Quality or compliance risk exceeds policy.
- Task is low priority with high opportunity cost.

## “Defer Decision” Logic
Recommend deferral when:
- Business value is missing.
- Deadline and delay cost are unknown for time-sensitive task.
- Required data source is stale or unavailable.
- Legal review is required before modeling candidate-related data.

<!-- HYPER_EXPANDED_ADDENDUM_V2 -->

## Hyper-Expanded Implementation Addendum

This addendum deepens `/07_decision_engine.md` with operational, engineering, compliance, economic, and evaluation detail. It is intentionally explicit so another AI system or implementation team can convert the blueprint into tasks, schemas, prompts, APIs, tests, and review procedures without guessing.

### 1. Hard Gates

**Purpose.** This section specifies how `hard gates` must work inside `/07_decision_engine.md` so that the blueprint is implementation-grade rather than merely conceptual.

**Required behavior.**
- Define the owner for hard gates and record that owner in the project decision log.
- Describe the exact inputs required for hard gates, including units, currency, timestamp, source, and confidence where relevant.
- Describe the exact outputs produced by hard gates, including human-readable text and machine-readable fields when applicable.
- State all assumptions used by hard gates; assumptions must be configurable rather than hard-coded unless they are pure system constants.
- Identify where hard gates touches interns, employees, contractors, AI systems, hybrid workflows, deferral, or the do-not-perform option.
- Specify which parts of hard gates are deterministic calculations and which parts may be AI-assisted summaries or estimates.
- Ensure hard gates never uses protected characteristics, inferred protected traits, or irrelevant personal information.
- Attach human-review requirements to hard gates whenever a recommendation could affect a real person, budget, staffing plan, or external output.
- Require audit logging for material changes, especially assumption edits, recommendation generation, review decisions, overrides, report exports, and outcome records.
- Expose uncertainty for hard gates: confidence, low/base/high estimates, stale data warnings, and sensitivity drivers must be visible when material.
- Provide failure behavior for missing information: defer pending more information, lower confidence, block unsafe options, or escalate to the correct reviewer.
- Make sure hard gates connects back to expected total cost, expected net value, ROI, risk-adjusted score, and break-even logic when economics are involved.

**Implementation details.**
- Create a typed object or documented artifact for hard gates; do not leave it as informal notes.
- Add validation rules so hard gates rejects impossible percentages, negative hours, missing units, stale assumptions, and unapproved strategic offsets.
- If hard gates uses retrieved context, require document-level permissions, citations, stale-source detection, and conflict-resolution behavior.
- If hard gates uses an LLM, require a versioned prompt, schema validation, repair behavior, confidence score, and Critic/Verifier review for recommendation-critical output.
- If hard gates affects costs, separate cash costs from strategic offsets such as learning value and talent-pipeline value.
- If hard gates affects deadlines, model probability of missing the deadline and business cost of delay instead of using vague urgency labels.
- If hard gates affects quality, model expected quality, error probability, review burden, rework cost, and late-detection probability.
- If hard gates affects AI use, model API usage, tool calls, orchestration, setup, retrieval, evaluation, maintenance, monitoring, privacy, and security risk.
- If hard gates affects interns, model wage, burden, onboarding, training, supervision, ramp-up, rework, equipment, licenses, mentor time, and learning value.
- If hard gates affects contractors, model procurement, onboarding, vendor management, security review, IP risk, availability risk, and contract rate.
- If hard gates affects employees, model fully loaded hourly cost, context switching, opportunity cost, domain knowledge advantage, speed, and quality.
- Provide examples for hard gates using placeholder values clearly marked as configurable assumptions.

**Validation and review checklist.**
- Can a reviewer reconstruct how hard gates influenced the recommendation?
- Are all assumptions for hard gates visible and editable by authorized users?
- Is there a hard block if hard gates introduces protected-characteristic data or automated hiring behavior?
- Does hard gates generate an audit event when changed or used in a recommendation?
- Does hard gates have a fallback state when required data is missing?
- Does hard gates include sensitivity analysis when it materially changes the ranking?
- Does hard gates preserve the separation between task economics and individual hiring decisions?
- Does hard gates make uncertainty obvious rather than burying it in a footnote?

**Relevant system elements.**
- Options touched: AI-only, Intern-only, Employee-only, Contractor-only; Hybrid intern + AI, Hybrid employee + AI, Hybrid contractor + AI, Do not perform task, Defer pending more information.
- Core controls: human review, audit logging, assumption versioning, schema validation, math verification, RBAC, tenant isolation, source citation.
- Risk areas: disparate-impact risk, proxy-discrimination risk, privacy risk, security risk.

### 2. Score Normalization

**Purpose.** This section specifies how `score normalization` must work inside `/07_decision_engine.md` so that the blueprint is implementation-grade rather than merely conceptual.

**Required behavior.**
- Define the owner for score normalization and record that owner in the project decision log.
- Describe the exact inputs required for score normalization, including units, currency, timestamp, source, and confidence where relevant.
- Describe the exact outputs produced by score normalization, including human-readable text and machine-readable fields when applicable.
- State all assumptions used by score normalization; assumptions must be configurable rather than hard-coded unless they are pure system constants.
- Identify where score normalization touches interns, employees, contractors, AI systems, hybrid workflows, deferral, or the do-not-perform option.
- Specify which parts of score normalization are deterministic calculations and which parts may be AI-assisted summaries or estimates.
- Ensure score normalization never uses protected characteristics, inferred protected traits, or irrelevant personal information.
- Attach human-review requirements to score normalization whenever a recommendation could affect a real person, budget, staffing plan, or external output.
- Require audit logging for material changes, especially assumption edits, recommendation generation, review decisions, overrides, report exports, and outcome records.
- Expose uncertainty for score normalization: confidence, low/base/high estimates, stale data warnings, and sensitivity drivers must be visible when material.
- Provide failure behavior for missing information: defer pending more information, lower confidence, block unsafe options, or escalate to the correct reviewer.
- Make sure score normalization connects back to expected total cost, expected net value, ROI, risk-adjusted score, and break-even logic when economics are involved.

**Implementation details.**
- Create a typed object or documented artifact for score normalization; do not leave it as informal notes.
- Add validation rules so score normalization rejects impossible percentages, negative hours, missing units, stale assumptions, and unapproved strategic offsets.
- If score normalization uses retrieved context, require document-level permissions, citations, stale-source detection, and conflict-resolution behavior.
- If score normalization uses an LLM, require a versioned prompt, schema validation, repair behavior, confidence score, and Critic/Verifier review for recommendation-critical output.
- If score normalization affects costs, separate cash costs from strategic offsets such as learning value and talent-pipeline value.
- If score normalization affects deadlines, model probability of missing the deadline and business cost of delay instead of using vague urgency labels.
- If score normalization affects quality, model expected quality, error probability, review burden, rework cost, and late-detection probability.
- If score normalization affects AI use, model API usage, tool calls, orchestration, setup, retrieval, evaluation, maintenance, monitoring, privacy, and security risk.
- If score normalization affects interns, model wage, burden, onboarding, training, supervision, ramp-up, rework, equipment, licenses, mentor time, and learning value.
- If score normalization affects contractors, model procurement, onboarding, vendor management, security review, IP risk, availability risk, and contract rate.
- If score normalization affects employees, model fully loaded hourly cost, context switching, opportunity cost, domain knowledge advantage, speed, and quality.
- Provide examples for score normalization using placeholder values clearly marked as configurable assumptions.

**Validation and review checklist.**
- Can a reviewer reconstruct how score normalization influenced the recommendation?
- Are all assumptions for score normalization visible and editable by authorized users?
- Is there a hard block if score normalization introduces protected-characteristic data or automated hiring behavior?
- Does score normalization generate an audit event when changed or used in a recommendation?
- Does score normalization have a fallback state when required data is missing?
- Does score normalization include sensitivity analysis when it materially changes the ranking?
- Does score normalization preserve the separation between task economics and individual hiring decisions?
- Does score normalization make uncertainty obvious rather than burying it in a footnote?

**Relevant system elements.**
- Options touched: AI-only, Intern-only, Employee-only, Contractor-only; Hybrid intern + AI, Hybrid employee + AI, Hybrid contractor + AI, Do not perform task, Defer pending more information.
- Core controls: human review, audit logging, assumption versioning, schema validation, math verification, RBAC, tenant isolation, source citation.
- Risk areas: proxy-discrimination risk, privacy risk, security risk, vendor risk.

### 3. Weight Configuration

**Purpose.** This section specifies how `weight configuration` must work inside `/07_decision_engine.md` so that the blueprint is implementation-grade rather than merely conceptual.

**Required behavior.**
- Define the owner for weight configuration and record that owner in the project decision log.
- Describe the exact inputs required for weight configuration, including units, currency, timestamp, source, and confidence where relevant.
- Describe the exact outputs produced by weight configuration, including human-readable text and machine-readable fields when applicable.
- State all assumptions used by weight configuration; assumptions must be configurable rather than hard-coded unless they are pure system constants.
- Identify where weight configuration touches interns, employees, contractors, AI systems, hybrid workflows, deferral, or the do-not-perform option.
- Specify which parts of weight configuration are deterministic calculations and which parts may be AI-assisted summaries or estimates.
- Ensure weight configuration never uses protected characteristics, inferred protected traits, or irrelevant personal information.
- Attach human-review requirements to weight configuration whenever a recommendation could affect a real person, budget, staffing plan, or external output.
- Require audit logging for material changes, especially assumption edits, recommendation generation, review decisions, overrides, report exports, and outcome records.
- Expose uncertainty for weight configuration: confidence, low/base/high estimates, stale data warnings, and sensitivity drivers must be visible when material.
- Provide failure behavior for missing information: defer pending more information, lower confidence, block unsafe options, or escalate to the correct reviewer.
- Make sure weight configuration connects back to expected total cost, expected net value, ROI, risk-adjusted score, and break-even logic when economics are involved.

**Implementation details.**
- Create a typed object or documented artifact for weight configuration; do not leave it as informal notes.
- Add validation rules so weight configuration rejects impossible percentages, negative hours, missing units, stale assumptions, and unapproved strategic offsets.
- If weight configuration uses retrieved context, require document-level permissions, citations, stale-source detection, and conflict-resolution behavior.
- If weight configuration uses an LLM, require a versioned prompt, schema validation, repair behavior, confidence score, and Critic/Verifier review for recommendation-critical output.
- If weight configuration affects costs, separate cash costs from strategic offsets such as learning value and talent-pipeline value.
- If weight configuration affects deadlines, model probability of missing the deadline and business cost of delay instead of using vague urgency labels.
- If weight configuration affects quality, model expected quality, error probability, review burden, rework cost, and late-detection probability.
- If weight configuration affects AI use, model API usage, tool calls, orchestration, setup, retrieval, evaluation, maintenance, monitoring, privacy, and security risk.
- If weight configuration affects interns, model wage, burden, onboarding, training, supervision, ramp-up, rework, equipment, licenses, mentor time, and learning value.
- If weight configuration affects contractors, model procurement, onboarding, vendor management, security review, IP risk, availability risk, and contract rate.
- If weight configuration affects employees, model fully loaded hourly cost, context switching, opportunity cost, domain knowledge advantage, speed, and quality.
- Provide examples for weight configuration using placeholder values clearly marked as configurable assumptions.

**Validation and review checklist.**
- Can a reviewer reconstruct how weight configuration influenced the recommendation?
- Are all assumptions for weight configuration visible and editable by authorized users?
- Is there a hard block if weight configuration introduces protected-characteristic data or automated hiring behavior?
- Does weight configuration generate an audit event when changed or used in a recommendation?
- Does weight configuration have a fallback state when required data is missing?
- Does weight configuration include sensitivity analysis when it materially changes the ranking?
- Does weight configuration preserve the separation between task economics and individual hiring decisions?
- Does weight configuration make uncertainty obvious rather than burying it in a footnote?

**Relevant system elements.**
- Options touched: AI-only, Intern-only, Employee-only, Contractor-only; Hybrid intern + AI, Hybrid employee + AI, Hybrid contractor + AI, Do not perform task, Defer pending more information.
- Core controls: human review, audit logging, assumption versioning, schema validation, math verification, RBAC, tenant isolation, source citation.
- Risk areas: privacy risk, security risk, vendor risk, hallucination risk.

### 4. Ranking Logic

**Purpose.** This section specifies how `ranking logic` must work inside `/07_decision_engine.md` so that the blueprint is implementation-grade rather than merely conceptual.

**Required behavior.**
- Define the owner for ranking logic and record that owner in the project decision log.
- Describe the exact inputs required for ranking logic, including units, currency, timestamp, source, and confidence where relevant.
- Describe the exact outputs produced by ranking logic, including human-readable text and machine-readable fields when applicable.
- State all assumptions used by ranking logic; assumptions must be configurable rather than hard-coded unless they are pure system constants.
- Identify where ranking logic touches interns, employees, contractors, AI systems, hybrid workflows, deferral, or the do-not-perform option.
- Specify which parts of ranking logic are deterministic calculations and which parts may be AI-assisted summaries or estimates.
- Ensure ranking logic never uses protected characteristics, inferred protected traits, or irrelevant personal information.
- Attach human-review requirements to ranking logic whenever a recommendation could affect a real person, budget, staffing plan, or external output.
- Require audit logging for material changes, especially assumption edits, recommendation generation, review decisions, overrides, report exports, and outcome records.
- Expose uncertainty for ranking logic: confidence, low/base/high estimates, stale data warnings, and sensitivity drivers must be visible when material.
- Provide failure behavior for missing information: defer pending more information, lower confidence, block unsafe options, or escalate to the correct reviewer.
- Make sure ranking logic connects back to expected total cost, expected net value, ROI, risk-adjusted score, and break-even logic when economics are involved.

**Implementation details.**
- Create a typed object or documented artifact for ranking logic; do not leave it as informal notes.
- Add validation rules so ranking logic rejects impossible percentages, negative hours, missing units, stale assumptions, and unapproved strategic offsets.
- If ranking logic uses retrieved context, require document-level permissions, citations, stale-source detection, and conflict-resolution behavior.
- If ranking logic uses an LLM, require a versioned prompt, schema validation, repair behavior, confidence score, and Critic/Verifier review for recommendation-critical output.
- If ranking logic affects costs, separate cash costs from strategic offsets such as learning value and talent-pipeline value.
- If ranking logic affects deadlines, model probability of missing the deadline and business cost of delay instead of using vague urgency labels.
- If ranking logic affects quality, model expected quality, error probability, review burden, rework cost, and late-detection probability.
- If ranking logic affects AI use, model API usage, tool calls, orchestration, setup, retrieval, evaluation, maintenance, monitoring, privacy, and security risk.
- If ranking logic affects interns, model wage, burden, onboarding, training, supervision, ramp-up, rework, equipment, licenses, mentor time, and learning value.
- If ranking logic affects contractors, model procurement, onboarding, vendor management, security review, IP risk, availability risk, and contract rate.
- If ranking logic affects employees, model fully loaded hourly cost, context switching, opportunity cost, domain knowledge advantage, speed, and quality.
- Provide examples for ranking logic using placeholder values clearly marked as configurable assumptions.

**Validation and review checklist.**
- Can a reviewer reconstruct how ranking logic influenced the recommendation?
- Are all assumptions for ranking logic visible and editable by authorized users?
- Is there a hard block if ranking logic introduces protected-characteristic data or automated hiring behavior?
- Does ranking logic generate an audit event when changed or used in a recommendation?
- Does ranking logic have a fallback state when required data is missing?
- Does ranking logic include sensitivity analysis when it materially changes the ranking?
- Does ranking logic preserve the separation between task economics and individual hiring decisions?
- Does ranking logic make uncertainty obvious rather than burying it in a footnote?

**Relevant system elements.**
- Options touched: AI-only, Intern-only, Employee-only, Contractor-only; Hybrid intern + AI, Hybrid employee + AI, Hybrid contractor + AI, Do not perform task, Defer pending more information.
- Core controls: human review, audit logging, assumption versioning, schema validation, math verification, RBAC, tenant isolation, source citation.
- Risk areas: security risk, vendor risk, hallucination risk, prompt-injection risk.

### 5. Confidence Calculation

**Purpose.** This section specifies how `confidence calculation` must work inside `/07_decision_engine.md` so that the blueprint is implementation-grade rather than merely conceptual.

**Required behavior.**
- Define the owner for confidence calculation and record that owner in the project decision log.
- Describe the exact inputs required for confidence calculation, including units, currency, timestamp, source, and confidence where relevant.
- Describe the exact outputs produced by confidence calculation, including human-readable text and machine-readable fields when applicable.
- State all assumptions used by confidence calculation; assumptions must be configurable rather than hard-coded unless they are pure system constants.
- Identify where confidence calculation touches interns, employees, contractors, AI systems, hybrid workflows, deferral, or the do-not-perform option.
- Specify which parts of confidence calculation are deterministic calculations and which parts may be AI-assisted summaries or estimates.
- Ensure confidence calculation never uses protected characteristics, inferred protected traits, or irrelevant personal information.
- Attach human-review requirements to confidence calculation whenever a recommendation could affect a real person, budget, staffing plan, or external output.
- Require audit logging for material changes, especially assumption edits, recommendation generation, review decisions, overrides, report exports, and outcome records.
- Expose uncertainty for confidence calculation: confidence, low/base/high estimates, stale data warnings, and sensitivity drivers must be visible when material.
- Provide failure behavior for missing information: defer pending more information, lower confidence, block unsafe options, or escalate to the correct reviewer.
- Make sure confidence calculation connects back to expected total cost, expected net value, ROI, risk-adjusted score, and break-even logic when economics are involved.

**Implementation details.**
- Create a typed object or documented artifact for confidence calculation; do not leave it as informal notes.
- Add validation rules so confidence calculation rejects impossible percentages, negative hours, missing units, stale assumptions, and unapproved strategic offsets.
- If confidence calculation uses retrieved context, require document-level permissions, citations, stale-source detection, and conflict-resolution behavior.
- If confidence calculation uses an LLM, require a versioned prompt, schema validation, repair behavior, confidence score, and Critic/Verifier review for recommendation-critical output.
- If confidence calculation affects costs, separate cash costs from strategic offsets such as learning value and talent-pipeline value.
- If confidence calculation affects deadlines, model probability of missing the deadline and business cost of delay instead of using vague urgency labels.
- If confidence calculation affects quality, model expected quality, error probability, review burden, rework cost, and late-detection probability.
- If confidence calculation affects AI use, model API usage, tool calls, orchestration, setup, retrieval, evaluation, maintenance, monitoring, privacy, and security risk.
- If confidence calculation affects interns, model wage, burden, onboarding, training, supervision, ramp-up, rework, equipment, licenses, mentor time, and learning value.
- If confidence calculation affects contractors, model procurement, onboarding, vendor management, security review, IP risk, availability risk, and contract rate.
- If confidence calculation affects employees, model fully loaded hourly cost, context switching, opportunity cost, domain knowledge advantage, speed, and quality.
- Provide examples for confidence calculation using placeholder values clearly marked as configurable assumptions.

**Validation and review checklist.**
- Can a reviewer reconstruct how confidence calculation influenced the recommendation?
- Are all assumptions for confidence calculation visible and editable by authorized users?
- Is there a hard block if confidence calculation introduces protected-characteristic data or automated hiring behavior?
- Does confidence calculation generate an audit event when changed or used in a recommendation?
- Does confidence calculation have a fallback state when required data is missing?
- Does confidence calculation include sensitivity analysis when it materially changes the ranking?
- Does confidence calculation preserve the separation between task economics and individual hiring decisions?
- Does confidence calculation make uncertainty obvious rather than burying it in a footnote?

**Relevant system elements.**
- Options touched: AI-only, Intern-only, Employee-only, Contractor-only; Hybrid intern + AI, Hybrid employee + AI, Hybrid contractor + AI, Do not perform task, Defer pending more information.
- Core controls: human review, audit logging, assumption versioning, schema validation, math verification, RBAC, tenant isolation, source citation.
- Risk areas: vendor risk, hallucination risk, prompt-injection risk, stale-assumption risk.

### 6. Tie Breaking

**Purpose.** This section specifies how `tie breaking` must work inside `/07_decision_engine.md` so that the blueprint is implementation-grade rather than merely conceptual.

**Required behavior.**
- Define the owner for tie breaking and record that owner in the project decision log.
- Describe the exact inputs required for tie breaking, including units, currency, timestamp, source, and confidence where relevant.
- Describe the exact outputs produced by tie breaking, including human-readable text and machine-readable fields when applicable.
- State all assumptions used by tie breaking; assumptions must be configurable rather than hard-coded unless they are pure system constants.
- Identify where tie breaking touches interns, employees, contractors, AI systems, hybrid workflows, deferral, or the do-not-perform option.
- Specify which parts of tie breaking are deterministic calculations and which parts may be AI-assisted summaries or estimates.
- Ensure tie breaking never uses protected characteristics, inferred protected traits, or irrelevant personal information.
- Attach human-review requirements to tie breaking whenever a recommendation could affect a real person, budget, staffing plan, or external output.
- Require audit logging for material changes, especially assumption edits, recommendation generation, review decisions, overrides, report exports, and outcome records.
- Expose uncertainty for tie breaking: confidence, low/base/high estimates, stale data warnings, and sensitivity drivers must be visible when material.
- Provide failure behavior for missing information: defer pending more information, lower confidence, block unsafe options, or escalate to the correct reviewer.
- Make sure tie breaking connects back to expected total cost, expected net value, ROI, risk-adjusted score, and break-even logic when economics are involved.

**Implementation details.**
- Create a typed object or documented artifact for tie breaking; do not leave it as informal notes.
- Add validation rules so tie breaking rejects impossible percentages, negative hours, missing units, stale assumptions, and unapproved strategic offsets.
- If tie breaking uses retrieved context, require document-level permissions, citations, stale-source detection, and conflict-resolution behavior.
- If tie breaking uses an LLM, require a versioned prompt, schema validation, repair behavior, confidence score, and Critic/Verifier review for recommendation-critical output.
- If tie breaking affects costs, separate cash costs from strategic offsets such as learning value and talent-pipeline value.
- If tie breaking affects deadlines, model probability of missing the deadline and business cost of delay instead of using vague urgency labels.
- If tie breaking affects quality, model expected quality, error probability, review burden, rework cost, and late-detection probability.
- If tie breaking affects AI use, model API usage, tool calls, orchestration, setup, retrieval, evaluation, maintenance, monitoring, privacy, and security risk.
- If tie breaking affects interns, model wage, burden, onboarding, training, supervision, ramp-up, rework, equipment, licenses, mentor time, and learning value.
- If tie breaking affects contractors, model procurement, onboarding, vendor management, security review, IP risk, availability risk, and contract rate.
- If tie breaking affects employees, model fully loaded hourly cost, context switching, opportunity cost, domain knowledge advantage, speed, and quality.
- Provide examples for tie breaking using placeholder values clearly marked as configurable assumptions.

**Validation and review checklist.**
- Can a reviewer reconstruct how tie breaking influenced the recommendation?
- Are all assumptions for tie breaking visible and editable by authorized users?
- Is there a hard block if tie breaking introduces protected-characteristic data or automated hiring behavior?
- Does tie breaking generate an audit event when changed or used in a recommendation?
- Does tie breaking have a fallback state when required data is missing?
- Does tie breaking include sensitivity analysis when it materially changes the ranking?
- Does tie breaking preserve the separation between task economics and individual hiring decisions?
- Does tie breaking make uncertainty obvious rather than burying it in a footnote?

**Relevant system elements.**
- Options touched: AI-only, Intern-only, Employee-only, Contractor-only; Hybrid intern + AI, Hybrid employee + AI, Hybrid contractor + AI, Do not perform task, Defer pending more information.
- Core controls: human review, audit logging, assumption versioning, schema validation, math verification, RBAC, tenant isolation, source citation.
- Risk areas: hallucination risk, prompt-injection risk, stale-assumption risk, rubber-stamping risk.

### 7. Sensitivity Stability

**Purpose.** This section specifies how `sensitivity stability` must work inside `/07_decision_engine.md` so that the blueprint is implementation-grade rather than merely conceptual.

**Required behavior.**
- Define the owner for sensitivity stability and record that owner in the project decision log.
- Describe the exact inputs required for sensitivity stability, including units, currency, timestamp, source, and confidence where relevant.
- Describe the exact outputs produced by sensitivity stability, including human-readable text and machine-readable fields when applicable.
- State all assumptions used by sensitivity stability; assumptions must be configurable rather than hard-coded unless they are pure system constants.
- Identify where sensitivity stability touches interns, employees, contractors, AI systems, hybrid workflows, deferral, or the do-not-perform option.
- Specify which parts of sensitivity stability are deterministic calculations and which parts may be AI-assisted summaries or estimates.
- Ensure sensitivity stability never uses protected characteristics, inferred protected traits, or irrelevant personal information.
- Attach human-review requirements to sensitivity stability whenever a recommendation could affect a real person, budget, staffing plan, or external output.
- Require audit logging for material changes, especially assumption edits, recommendation generation, review decisions, overrides, report exports, and outcome records.
- Expose uncertainty for sensitivity stability: confidence, low/base/high estimates, stale data warnings, and sensitivity drivers must be visible when material.
- Provide failure behavior for missing information: defer pending more information, lower confidence, block unsafe options, or escalate to the correct reviewer.
- Make sure sensitivity stability connects back to expected total cost, expected net value, ROI, risk-adjusted score, and break-even logic when economics are involved.

**Implementation details.**
- Create a typed object or documented artifact for sensitivity stability; do not leave it as informal notes.
- Add validation rules so sensitivity stability rejects impossible percentages, negative hours, missing units, stale assumptions, and unapproved strategic offsets.
- If sensitivity stability uses retrieved context, require document-level permissions, citations, stale-source detection, and conflict-resolution behavior.
- If sensitivity stability uses an LLM, require a versioned prompt, schema validation, repair behavior, confidence score, and Critic/Verifier review for recommendation-critical output.
- If sensitivity stability affects costs, separate cash costs from strategic offsets such as learning value and talent-pipeline value.
- If sensitivity stability affects deadlines, model probability of missing the deadline and business cost of delay instead of using vague urgency labels.
- If sensitivity stability affects quality, model expected quality, error probability, review burden, rework cost, and late-detection probability.
- If sensitivity stability affects AI use, model API usage, tool calls, orchestration, setup, retrieval, evaluation, maintenance, monitoring, privacy, and security risk.
- If sensitivity stability affects interns, model wage, burden, onboarding, training, supervision, ramp-up, rework, equipment, licenses, mentor time, and learning value.
- If sensitivity stability affects contractors, model procurement, onboarding, vendor management, security review, IP risk, availability risk, and contract rate.
- If sensitivity stability affects employees, model fully loaded hourly cost, context switching, opportunity cost, domain knowledge advantage, speed, and quality.
- Provide examples for sensitivity stability using placeholder values clearly marked as configurable assumptions.

**Validation and review checklist.**
- Can a reviewer reconstruct how sensitivity stability influenced the recommendation?
- Are all assumptions for sensitivity stability visible and editable by authorized users?
- Is there a hard block if sensitivity stability introduces protected-characteristic data or automated hiring behavior?
- Does sensitivity stability generate an audit event when changed or used in a recommendation?
- Does sensitivity stability have a fallback state when required data is missing?
- Does sensitivity stability include sensitivity analysis when it materially changes the ranking?
- Does sensitivity stability preserve the separation between task economics and individual hiring decisions?
- Does sensitivity stability make uncertainty obvious rather than burying it in a footnote?

**Relevant system elements.**
- Options touched: AI-only, Intern-only, Employee-only, Contractor-only; Hybrid intern + AI, Hybrid employee + AI, Hybrid contractor + AI, Do not perform task, Defer pending more information.
- Core controls: human review, audit logging, assumption versioning, schema validation, math verification, RBAC, tenant isolation, source citation.
- Risk areas: prompt-injection risk, stale-assumption risk, rubber-stamping risk, supervision-underestimate risk.

### 8. Human Override

**Purpose.** This section specifies how `human override` must work inside `/07_decision_engine.md` so that the blueprint is implementation-grade rather than merely conceptual.

**Required behavior.**
- Define the owner for human override and record that owner in the project decision log.
- Describe the exact inputs required for human override, including units, currency, timestamp, source, and confidence where relevant.
- Describe the exact outputs produced by human override, including human-readable text and machine-readable fields when applicable.
- State all assumptions used by human override; assumptions must be configurable rather than hard-coded unless they are pure system constants.
- Identify where human override touches interns, employees, contractors, AI systems, hybrid workflows, deferral, or the do-not-perform option.
- Specify which parts of human override are deterministic calculations and which parts may be AI-assisted summaries or estimates.
- Ensure human override never uses protected characteristics, inferred protected traits, or irrelevant personal information.
- Attach human-review requirements to human override whenever a recommendation could affect a real person, budget, staffing plan, or external output.
- Require audit logging for material changes, especially assumption edits, recommendation generation, review decisions, overrides, report exports, and outcome records.
- Expose uncertainty for human override: confidence, low/base/high estimates, stale data warnings, and sensitivity drivers must be visible when material.
- Provide failure behavior for missing information: defer pending more information, lower confidence, block unsafe options, or escalate to the correct reviewer.
- Make sure human override connects back to expected total cost, expected net value, ROI, risk-adjusted score, and break-even logic when economics are involved.

**Implementation details.**
- Create a typed object or documented artifact for human override; do not leave it as informal notes.
- Add validation rules so human override rejects impossible percentages, negative hours, missing units, stale assumptions, and unapproved strategic offsets.
- If human override uses retrieved context, require document-level permissions, citations, stale-source detection, and conflict-resolution behavior.
- If human override uses an LLM, require a versioned prompt, schema validation, repair behavior, confidence score, and Critic/Verifier review for recommendation-critical output.
- If human override affects costs, separate cash costs from strategic offsets such as learning value and talent-pipeline value.
- If human override affects deadlines, model probability of missing the deadline and business cost of delay instead of using vague urgency labels.
- If human override affects quality, model expected quality, error probability, review burden, rework cost, and late-detection probability.
- If human override affects AI use, model API usage, tool calls, orchestration, setup, retrieval, evaluation, maintenance, monitoring, privacy, and security risk.
- If human override affects interns, model wage, burden, onboarding, training, supervision, ramp-up, rework, equipment, licenses, mentor time, and learning value.
- If human override affects contractors, model procurement, onboarding, vendor management, security review, IP risk, availability risk, and contract rate.
- If human override affects employees, model fully loaded hourly cost, context switching, opportunity cost, domain knowledge advantage, speed, and quality.
- Provide examples for human override using placeholder values clearly marked as configurable assumptions.

**Validation and review checklist.**
- Can a reviewer reconstruct how human override influenced the recommendation?
- Are all assumptions for human override visible and editable by authorized users?
- Is there a hard block if human override introduces protected-characteristic data or automated hiring behavior?
- Does human override generate an audit event when changed or used in a recommendation?
- Does human override have a fallback state when required data is missing?
- Does human override include sensitivity analysis when it materially changes the ranking?
- Does human override preserve the separation between task economics and individual hiring decisions?
- Does human override make uncertainty obvious rather than burying it in a footnote?

**Relevant system elements.**
- Options touched: AI-only, Intern-only, Employee-only, Contractor-only; Hybrid intern + AI, Hybrid employee + AI, Hybrid contractor + AI, Do not perform task, Defer pending more information.
- Core controls: human review, audit logging, assumption versioning, schema validation, math verification, RBAC, tenant isolation, source citation.
- Risk areas: stale-assumption risk, rubber-stamping risk, supervision-underestimate risk, AI-review-underestimate risk.

### 9. Explanation Generation

**Purpose.** This section specifies how `explanation generation` must work inside `/07_decision_engine.md` so that the blueprint is implementation-grade rather than merely conceptual.

**Required behavior.**
- Define the owner for explanation generation and record that owner in the project decision log.
- Describe the exact inputs required for explanation generation, including units, currency, timestamp, source, and confidence where relevant.
- Describe the exact outputs produced by explanation generation, including human-readable text and machine-readable fields when applicable.
- State all assumptions used by explanation generation; assumptions must be configurable rather than hard-coded unless they are pure system constants.
- Identify where explanation generation touches interns, employees, contractors, AI systems, hybrid workflows, deferral, or the do-not-perform option.
- Specify which parts of explanation generation are deterministic calculations and which parts may be AI-assisted summaries or estimates.
- Ensure explanation generation never uses protected characteristics, inferred protected traits, or irrelevant personal information.
- Attach human-review requirements to explanation generation whenever a recommendation could affect a real person, budget, staffing plan, or external output.
- Require audit logging for material changes, especially assumption edits, recommendation generation, review decisions, overrides, report exports, and outcome records.
- Expose uncertainty for explanation generation: confidence, low/base/high estimates, stale data warnings, and sensitivity drivers must be visible when material.
- Provide failure behavior for missing information: defer pending more information, lower confidence, block unsafe options, or escalate to the correct reviewer.
- Make sure explanation generation connects back to expected total cost, expected net value, ROI, risk-adjusted score, and break-even logic when economics are involved.

**Implementation details.**
- Create a typed object or documented artifact for explanation generation; do not leave it as informal notes.
- Add validation rules so explanation generation rejects impossible percentages, negative hours, missing units, stale assumptions, and unapproved strategic offsets.
- If explanation generation uses retrieved context, require document-level permissions, citations, stale-source detection, and conflict-resolution behavior.
- If explanation generation uses an LLM, require a versioned prompt, schema validation, repair behavior, confidence score, and Critic/Verifier review for recommendation-critical output.
- If explanation generation affects costs, separate cash costs from strategic offsets such as learning value and talent-pipeline value.
- If explanation generation affects deadlines, model probability of missing the deadline and business cost of delay instead of using vague urgency labels.
- If explanation generation affects quality, model expected quality, error probability, review burden, rework cost, and late-detection probability.
- If explanation generation affects AI use, model API usage, tool calls, orchestration, setup, retrieval, evaluation, maintenance, monitoring, privacy, and security risk.
- If explanation generation affects interns, model wage, burden, onboarding, training, supervision, ramp-up, rework, equipment, licenses, mentor time, and learning value.
- If explanation generation affects contractors, model procurement, onboarding, vendor management, security review, IP risk, availability risk, and contract rate.
- If explanation generation affects employees, model fully loaded hourly cost, context switching, opportunity cost, domain knowledge advantage, speed, and quality.
- Provide examples for explanation generation using placeholder values clearly marked as configurable assumptions.

**Validation and review checklist.**
- Can a reviewer reconstruct how explanation generation influenced the recommendation?
- Are all assumptions for explanation generation visible and editable by authorized users?
- Is there a hard block if explanation generation introduces protected-characteristic data or automated hiring behavior?
- Does explanation generation generate an audit event when changed or used in a recommendation?
- Does explanation generation have a fallback state when required data is missing?
- Does explanation generation include sensitivity analysis when it materially changes the ranking?
- Does explanation generation preserve the separation between task economics and individual hiring decisions?
- Does explanation generation make uncertainty obvious rather than burying it in a footnote?

**Relevant system elements.**
- Options touched: AI-only, Intern-only, Employee-only, Contractor-only; Hybrid intern + AI, Hybrid employee + AI, Hybrid contractor + AI, Do not perform task, Defer pending more information.
- Core controls: human review, audit logging, assumption versioning, schema validation, math verification, RBAC, tenant isolation, source citation.
- Risk areas: rubber-stamping risk, supervision-underestimate risk, AI-review-underestimate risk, deadline-manipulation risk.

### 10. Edge Cases

**Purpose.** This section specifies how `edge cases` must work inside `/07_decision_engine.md` so that the blueprint is implementation-grade rather than merely conceptual.

**Required behavior.**
- Define the owner for edge cases and record that owner in the project decision log.
- Describe the exact inputs required for edge cases, including units, currency, timestamp, source, and confidence where relevant.
- Describe the exact outputs produced by edge cases, including human-readable text and machine-readable fields when applicable.
- State all assumptions used by edge cases; assumptions must be configurable rather than hard-coded unless they are pure system constants.
- Identify where edge cases touches interns, employees, contractors, AI systems, hybrid workflows, deferral, or the do-not-perform option.
- Specify which parts of edge cases are deterministic calculations and which parts may be AI-assisted summaries or estimates.
- Ensure edge cases never uses protected characteristics, inferred protected traits, or irrelevant personal information.
- Attach human-review requirements to edge cases whenever a recommendation could affect a real person, budget, staffing plan, or external output.
- Require audit logging for material changes, especially assumption edits, recommendation generation, review decisions, overrides, report exports, and outcome records.
- Expose uncertainty for edge cases: confidence, low/base/high estimates, stale data warnings, and sensitivity drivers must be visible when material.
- Provide failure behavior for missing information: defer pending more information, lower confidence, block unsafe options, or escalate to the correct reviewer.
- Make sure edge cases connects back to expected total cost, expected net value, ROI, risk-adjusted score, and break-even logic when economics are involved.

**Implementation details.**
- Create a typed object or documented artifact for edge cases; do not leave it as informal notes.
- Add validation rules so edge cases rejects impossible percentages, negative hours, missing units, stale assumptions, and unapproved strategic offsets.
- If edge cases uses retrieved context, require document-level permissions, citations, stale-source detection, and conflict-resolution behavior.
- If edge cases uses an LLM, require a versioned prompt, schema validation, repair behavior, confidence score, and Critic/Verifier review for recommendation-critical output.
- If edge cases affects costs, separate cash costs from strategic offsets such as learning value and talent-pipeline value.
- If edge cases affects deadlines, model probability of missing the deadline and business cost of delay instead of using vague urgency labels.
- If edge cases affects quality, model expected quality, error probability, review burden, rework cost, and late-detection probability.
- If edge cases affects AI use, model API usage, tool calls, orchestration, setup, retrieval, evaluation, maintenance, monitoring, privacy, and security risk.
- If edge cases affects interns, model wage, burden, onboarding, training, supervision, ramp-up, rework, equipment, licenses, mentor time, and learning value.
- If edge cases affects contractors, model procurement, onboarding, vendor management, security review, IP risk, availability risk, and contract rate.
- If edge cases affects employees, model fully loaded hourly cost, context switching, opportunity cost, domain knowledge advantage, speed, and quality.
- Provide examples for edge cases using placeholder values clearly marked as configurable assumptions.

**Validation and review checklist.**
- Can a reviewer reconstruct how edge cases influenced the recommendation?
- Are all assumptions for edge cases visible and editable by authorized users?
- Is there a hard block if edge cases introduces protected-characteristic data or automated hiring behavior?
- Does edge cases generate an audit event when changed or used in a recommendation?
- Does edge cases have a fallback state when required data is missing?
- Does edge cases include sensitivity analysis when it materially changes the ranking?
- Does edge cases preserve the separation between task economics and individual hiring decisions?
- Does edge cases make uncertainty obvious rather than burying it in a footnote?

**Relevant system elements.**
- Options touched: AI-only, Intern-only, Employee-only, Contractor-only; Hybrid intern + AI, Hybrid employee + AI, Hybrid contractor + AI, Do not perform task, Defer pending more information.
- Core controls: human review, audit logging, assumption versioning, schema validation, math verification, RBAC, tenant isolation, source citation.
- Risk areas: supervision-underestimate risk, AI-review-underestimate risk, deadline-manipulation risk, strategic-value-inflation risk.

### 11. Testing

**Purpose.** This section specifies how `testing` must work inside `/07_decision_engine.md` so that the blueprint is implementation-grade rather than merely conceptual.

**Required behavior.**
- Define the owner for testing and record that owner in the project decision log.
- Describe the exact inputs required for testing, including units, currency, timestamp, source, and confidence where relevant.
- Describe the exact outputs produced by testing, including human-readable text and machine-readable fields when applicable.
- State all assumptions used by testing; assumptions must be configurable rather than hard-coded unless they are pure system constants.
- Identify where testing touches interns, employees, contractors, AI systems, hybrid workflows, deferral, or the do-not-perform option.
- Specify which parts of testing are deterministic calculations and which parts may be AI-assisted summaries or estimates.
- Ensure testing never uses protected characteristics, inferred protected traits, or irrelevant personal information.
- Attach human-review requirements to testing whenever a recommendation could affect a real person, budget, staffing plan, or external output.
- Require audit logging for material changes, especially assumption edits, recommendation generation, review decisions, overrides, report exports, and outcome records.
- Expose uncertainty for testing: confidence, low/base/high estimates, stale data warnings, and sensitivity drivers must be visible when material.
- Provide failure behavior for missing information: defer pending more information, lower confidence, block unsafe options, or escalate to the correct reviewer.
- Make sure testing connects back to expected total cost, expected net value, ROI, risk-adjusted score, and break-even logic when economics are involved.

**Implementation details.**
- Create a typed object or documented artifact for testing; do not leave it as informal notes.
- Add validation rules so testing rejects impossible percentages, negative hours, missing units, stale assumptions, and unapproved strategic offsets.
- If testing uses retrieved context, require document-level permissions, citations, stale-source detection, and conflict-resolution behavior.
- If testing uses an LLM, require a versioned prompt, schema validation, repair behavior, confidence score, and Critic/Verifier review for recommendation-critical output.
- If testing affects costs, separate cash costs from strategic offsets such as learning value and talent-pipeline value.
- If testing affects deadlines, model probability of missing the deadline and business cost of delay instead of using vague urgency labels.
- If testing affects quality, model expected quality, error probability, review burden, rework cost, and late-detection probability.
- If testing affects AI use, model API usage, tool calls, orchestration, setup, retrieval, evaluation, maintenance, monitoring, privacy, and security risk.
- If testing affects interns, model wage, burden, onboarding, training, supervision, ramp-up, rework, equipment, licenses, mentor time, and learning value.
- If testing affects contractors, model procurement, onboarding, vendor management, security review, IP risk, availability risk, and contract rate.
- If testing affects employees, model fully loaded hourly cost, context switching, opportunity cost, domain knowledge advantage, speed, and quality.
- Provide examples for testing using placeholder values clearly marked as configurable assumptions.

**Validation and review checklist.**
- Can a reviewer reconstruct how testing influenced the recommendation?
- Are all assumptions for testing visible and editable by authorized users?
- Is there a hard block if testing introduces protected-characteristic data or automated hiring behavior?
- Does testing generate an audit event when changed or used in a recommendation?
- Does testing have a fallback state when required data is missing?
- Does testing include sensitivity analysis when it materially changes the ranking?
- Does testing preserve the separation between task economics and individual hiring decisions?
- Does testing make uncertainty obvious rather than burying it in a footnote?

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

- `/07_decision_engine.md` identifies owners and reviewers for every material decision.
- `/07_decision_engine.md` makes human-review gates impossible to miss.
- `/07_decision_engine.md` separates deterministic calculation from AI-generated explanation.
- `/07_decision_engine.md` includes enough detail to create implementation tickets.
- `/07_decision_engine.md` includes enough detail to create tests and acceptance criteria.
- `/07_decision_engine.md` includes enough detail for legal, finance, security, and AI reviewers to inspect the design.
- `/07_decision_engine.md` preserves the non-negotiable rule that the system is decision support, not automated hiring.

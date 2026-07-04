# /06_ai_agent_design.md

## Agent Architecture Principles
- Agents produce structured outputs, not free-form decisions.
- Deterministic services verify math.
- A critic/verifier challenges assumptions and overconfidence.
- Compliance checks run before and after recommendation.
- Agents cannot override hard policies.

## Shared Agent Output Requirements
Every agent output includes:
- `agent_name`
- `prompt_version`
- `input_hash`
- `assumptions`
- `result`
- `confidence`
- `warnings`
- `requires_human_review`

## 1. Task Intake Agent
| Item | Specification |
|---|---|
| Purpose | Convert vague task descriptions into structured task profiles |
| Inputs | Raw task, project context, deadline, business value, user role |
| Outputs | `TaskProfile` JSON |
| Tools | Policy checker, schema validator, retrieval for allowed context |
| Validation | Required fields present; protected data removed or flagged |
| Failure Modes | Over-infers details; misses sensitive data; underestimates ambiguity |
| Escalation | Missing deadline/business value; protected data; high regulatory sensitivity |

Example output:
```json
{
  "task_type": "software_engineering",
  "complexity": 0.68,
  "ambiguity": 0.45,
  "required_skills": ["Python", "dashboarding", "SQL"],
  "requires_human_review": true,
  "warnings": []
}
```

## 2. Task Decomposition Agent
| Item | Specification |
|---|---|
| Purpose | Break projects into subtasks with dependencies |
| Inputs | Project description, deadline, deliverables |
| Outputs | Subtask list, dependencies, effort bands |
| Tools | Project templates, historical task retrieval |
| Validation | Acyclic dependency graph; every subtask has owner option candidates |
| Failure Modes | Omits review tasks; underestimates integration |
| Escalation | Critical path uncertain; deadline infeasible |

## 3. Human Labor Estimator Agent
| Item | Specification |
|---|---|
| Purpose | Estimate intern, employee, contractor hours and supervision burden |
| Inputs | TaskProfile, cost assumptions, historical outcomes |
| Outputs | `LaborOptionEstimate[]` |
| Tools | Historical outcome retrieval, estimator calibration |
| Validation | Hours positive; supervision required for intern; confidence calibrated |
| Failure Modes | Treats intern as employee-equivalent; ignores ramp-up |
| Escalation | Candidate-specific data requested; protected-trait data included |

## 4. AI Capability Estimator Agent
| Item | Specification |
|---|---|
| Purpose | Estimate AI feasibility, reliability, review burden, and setup costs |
| Inputs | TaskProfile, model catalog, data sensitivity |
| Outputs | `AIOptionEstimate` |
| Tools | Model capability registry, pricing table, security policy checker |
| Validation | Review burden present; privacy/security risk assessed |
| Failure Modes | Overstates autonomous reliability; ignores hallucination risk |
| Escalation | High confidentiality or regulated data; no evaluation data |

## 5. Cost Model Agent
| Item | Specification |
|---|---|
| Purpose | Prepare inputs for deterministic cost service |
| Inputs | Labor estimates, AI estimates, assumptions |
| Outputs | Cost component map |
| Tools | Cost calculation service |
| Validation | Component totals match formula outputs |
| Failure Modes | Double-counts review/rework; subtracts strategic value without basis |
| Escalation | Negative cost without approved offset; stale assumptions |

## 6. Deadline Risk Agent
| Item | Specification |
|---|---|
| Purpose | Model deadline miss probability and delay cost |
| Inputs | Deadline, time estimates, dependencies, business delay cost |
| Outputs | Delay risk by option |
| Tools | Simulation service, calendar constraints |
| Validation | Deadline probability between 0 and 1 |
| Failure Modes | Ignores academic calendar; assumes instant AI setup |
| Escalation | Critical production deadline; business cost missing |

## 7. Quality and Rework Agent
| Item | Specification |
|---|---|
| Purpose | Estimate quality, error probability, late detection, review burden |
| Inputs | Task profile, task class benchmarks, option estimates |
| Outputs | Quality and rework risk map |
| Tools | Historical outcomes, rubric library |
| Validation | Quality below threshold triggers warning |
| Failure Modes | Uses vague quality standards; ignores downstream correction cost |
| Escalation | Safety-critical, legal, financial, or customer-facing output |

## 8. Compliance and Ethics Agent
| Item | Specification |
|---|---|
| Purpose | Check employment, privacy, fairness, security, and misuse risk |
| Inputs | Full run context, retrieved documents, user request |
| Outputs | Risk flags, hard blocks, review checklist |
| Tools | Policy rules, protected-data detector, audit logger |
| Validation | Must run before recommendation finalization |
| Failure Modes | Overly permissive with candidate data; underflags proxies |
| Escalation | Legal review required, prohibited traits, automated hiring attempt |

## 9. Recommendation Agent
| Item | Specification |
|---|---|
| Purpose | Produce ranked alternatives and explanation |
| Inputs | Cost, risk, quality, speed, sensitivity, compliance outputs |
| Outputs | `Recommendation` JSON and plain-English report |
| Tools | Ranking service, report generator |
| Validation | Includes alternatives, assumptions, confidence, review flags |
| Failure Modes | Overconfident wording; hides tradeoffs |
| Escalation | Low confidence; conflicting estimators; human-impacting decision |

## 10. Critic/Verifier Agent
| Item | Specification |
|---|---|
| Purpose | Challenge assumptions, check math, detect missing info |
| Inputs | All prior outputs |
| Outputs | Verification report, required fixes |
| Tools | Math service, schema validator, policy checker |
| Validation | Must complete before report export |
| Failure Modes | Fails to catch stale assumptions or unsupported strategic offsets |
| Escalation | Math mismatch; policy violation; insufficient confidence |

## 11. Sensitivity Analysis Agent
| Item | Specification |
|---|---|
| Purpose | Identify assumptions that most affect recommendation |
| Inputs | Base model and assumption ranges |
| Outputs | Ranked sensitivity drivers and threshold flips |
| Tools | Scenario engine, tornado chart data generator |
| Validation | At least five drivers tested when available |
| Failure Modes | Tests irrelevant inputs; misses interaction effects |
| Escalation | Top driver is unknown or stale |

## 12. Report Generation Agent
| Item | Specification |
|---|---|
| Purpose | Create human-readable exportable report |
| Inputs | Recommendation, calculations, flags, review decision |
| Outputs | Markdown/PDF/JSON report |
| Tools | Report service, citation formatter |
| Validation | Must include caveats and review status |
| Failure Modes | Summarizes away uncertainty |
| Escalation | Legal/compliance warnings unresolved |

## Agent Validation Matrix
| Check | Applies To | Action On Failure |
|---|---|---|
| JSON schema valid | All agents | Retry once; then mark failed |
| No protected traits | Intake, compliance, recommendation | Hard block or redact |
| Math consistency | Cost, recommendation, critic | Recompute deterministically |
| Human review flag present | All final outputs | Block export |
| Source citations present | Retrieval-using agents | Lower confidence; request source |
| Confidence calibrated | Estimators | Mark as low confidence |

<!-- HYPER_EXPANDED_ADDENDUM_V2 -->

## Hyper-Expanded Implementation Addendum

This addendum deepens `/06_ai_agent_design.md` with operational, engineering, compliance, economic, and evaluation detail. It is intentionally explicit so another AI system or implementation team can convert the blueprint into tasks, schemas, prompts, APIs, tests, and review procedures without guessing.

### 1. Agent Responsibilities

**Purpose.** This section specifies how `agent responsibilities` must work inside `/06_ai_agent_design.md` so that the blueprint is implementation-grade rather than merely conceptual.

**Required behavior.**
- Define the owner for agent responsibilities and record that owner in the project decision log.
- Describe the exact inputs required for agent responsibilities, including units, currency, timestamp, source, and confidence where relevant.
- Describe the exact outputs produced by agent responsibilities, including human-readable text and machine-readable fields when applicable.
- State all assumptions used by agent responsibilities; assumptions must be configurable rather than hard-coded unless they are pure system constants.
- Identify where agent responsibilities touches interns, employees, contractors, AI systems, hybrid workflows, deferral, or the do-not-perform option.
- Specify which parts of agent responsibilities are deterministic calculations and which parts may be AI-assisted summaries or estimates.
- Ensure agent responsibilities never uses protected characteristics, inferred protected traits, or irrelevant personal information.
- Attach human-review requirements to agent responsibilities whenever a recommendation could affect a real person, budget, staffing plan, or external output.
- Require audit logging for material changes, especially assumption edits, recommendation generation, review decisions, overrides, report exports, and outcome records.
- Expose uncertainty for agent responsibilities: confidence, low/base/high estimates, stale data warnings, and sensitivity drivers must be visible when material.
- Provide failure behavior for missing information: defer pending more information, lower confidence, block unsafe options, or escalate to the correct reviewer.
- Make sure agent responsibilities connects back to expected total cost, expected net value, ROI, risk-adjusted score, and break-even logic when economics are involved.

**Implementation details.**
- Create a typed object or documented artifact for agent responsibilities; do not leave it as informal notes.
- Add validation rules so agent responsibilities rejects impossible percentages, negative hours, missing units, stale assumptions, and unapproved strategic offsets.
- If agent responsibilities uses retrieved context, require document-level permissions, citations, stale-source detection, and conflict-resolution behavior.
- If agent responsibilities uses an LLM, require a versioned prompt, schema validation, repair behavior, confidence score, and Critic/Verifier review for recommendation-critical output.
- If agent responsibilities affects costs, separate cash costs from strategic offsets such as learning value and talent-pipeline value.
- If agent responsibilities affects deadlines, model probability of missing the deadline and business cost of delay instead of using vague urgency labels.
- If agent responsibilities affects quality, model expected quality, error probability, review burden, rework cost, and late-detection probability.
- If agent responsibilities affects AI use, model API usage, tool calls, orchestration, setup, retrieval, evaluation, maintenance, monitoring, privacy, and security risk.
- If agent responsibilities affects interns, model wage, burden, onboarding, training, supervision, ramp-up, rework, equipment, licenses, mentor time, and learning value.
- If agent responsibilities affects contractors, model procurement, onboarding, vendor management, security review, IP risk, availability risk, and contract rate.
- If agent responsibilities affects employees, model fully loaded hourly cost, context switching, opportunity cost, domain knowledge advantage, speed, and quality.
- Provide examples for agent responsibilities using placeholder values clearly marked as configurable assumptions.

**Validation and review checklist.**
- Can a reviewer reconstruct how agent responsibilities influenced the recommendation?
- Are all assumptions for agent responsibilities visible and editable by authorized users?
- Is there a hard block if agent responsibilities introduces protected-characteristic data or automated hiring behavior?
- Does agent responsibilities generate an audit event when changed or used in a recommendation?
- Does agent responsibilities have a fallback state when required data is missing?
- Does agent responsibilities include sensitivity analysis when it materially changes the ranking?
- Does agent responsibilities preserve the separation between task economics and individual hiring decisions?
- Does agent responsibilities make uncertainty obvious rather than burying it in a footnote?

**Relevant system elements.**
- Options touched: AI-only, Intern-only, Employee-only, Contractor-only; Hybrid intern + AI, Hybrid employee + AI, Hybrid contractor + AI, Do not perform task, Defer pending more information.
- Core controls: human review, audit logging, assumption versioning, schema validation, math verification, RBAC, tenant isolation, source citation.
- Risk areas: disparate-impact risk, proxy-discrimination risk, privacy risk, security risk.

### 2. Prompt Templates

**Purpose.** This section specifies how `prompt templates` must work inside `/06_ai_agent_design.md` so that the blueprint is implementation-grade rather than merely conceptual.

**Required behavior.**
- Define the owner for prompt templates and record that owner in the project decision log.
- Describe the exact inputs required for prompt templates, including units, currency, timestamp, source, and confidence where relevant.
- Describe the exact outputs produced by prompt templates, including human-readable text and machine-readable fields when applicable.
- State all assumptions used by prompt templates; assumptions must be configurable rather than hard-coded unless they are pure system constants.
- Identify where prompt templates touches interns, employees, contractors, AI systems, hybrid workflows, deferral, or the do-not-perform option.
- Specify which parts of prompt templates are deterministic calculations and which parts may be AI-assisted summaries or estimates.
- Ensure prompt templates never uses protected characteristics, inferred protected traits, or irrelevant personal information.
- Attach human-review requirements to prompt templates whenever a recommendation could affect a real person, budget, staffing plan, or external output.
- Require audit logging for material changes, especially assumption edits, recommendation generation, review decisions, overrides, report exports, and outcome records.
- Expose uncertainty for prompt templates: confidence, low/base/high estimates, stale data warnings, and sensitivity drivers must be visible when material.
- Provide failure behavior for missing information: defer pending more information, lower confidence, block unsafe options, or escalate to the correct reviewer.
- Make sure prompt templates connects back to expected total cost, expected net value, ROI, risk-adjusted score, and break-even logic when economics are involved.

**Implementation details.**
- Create a typed object or documented artifact for prompt templates; do not leave it as informal notes.
- Add validation rules so prompt templates rejects impossible percentages, negative hours, missing units, stale assumptions, and unapproved strategic offsets.
- If prompt templates uses retrieved context, require document-level permissions, citations, stale-source detection, and conflict-resolution behavior.
- If prompt templates uses an LLM, require a versioned prompt, schema validation, repair behavior, confidence score, and Critic/Verifier review for recommendation-critical output.
- If prompt templates affects costs, separate cash costs from strategic offsets such as learning value and talent-pipeline value.
- If prompt templates affects deadlines, model probability of missing the deadline and business cost of delay instead of using vague urgency labels.
- If prompt templates affects quality, model expected quality, error probability, review burden, rework cost, and late-detection probability.
- If prompt templates affects AI use, model API usage, tool calls, orchestration, setup, retrieval, evaluation, maintenance, monitoring, privacy, and security risk.
- If prompt templates affects interns, model wage, burden, onboarding, training, supervision, ramp-up, rework, equipment, licenses, mentor time, and learning value.
- If prompt templates affects contractors, model procurement, onboarding, vendor management, security review, IP risk, availability risk, and contract rate.
- If prompt templates affects employees, model fully loaded hourly cost, context switching, opportunity cost, domain knowledge advantage, speed, and quality.
- Provide examples for prompt templates using placeholder values clearly marked as configurable assumptions.

**Validation and review checklist.**
- Can a reviewer reconstruct how prompt templates influenced the recommendation?
- Are all assumptions for prompt templates visible and editable by authorized users?
- Is there a hard block if prompt templates introduces protected-characteristic data or automated hiring behavior?
- Does prompt templates generate an audit event when changed or used in a recommendation?
- Does prompt templates have a fallback state when required data is missing?
- Does prompt templates include sensitivity analysis when it materially changes the ranking?
- Does prompt templates preserve the separation between task economics and individual hiring decisions?
- Does prompt templates make uncertainty obvious rather than burying it in a footnote?

**Relevant system elements.**
- Options touched: AI-only, Intern-only, Employee-only, Contractor-only; Hybrid intern + AI, Hybrid employee + AI, Hybrid contractor + AI, Do not perform task, Defer pending more information.
- Core controls: human review, audit logging, assumption versioning, schema validation, math verification, RBAC, tenant isolation, source citation.
- Risk areas: proxy-discrimination risk, privacy risk, security risk, vendor risk.

### 3. Tool-Use Boundaries

**Purpose.** This section specifies how `tool-use boundaries` must work inside `/06_ai_agent_design.md` so that the blueprint is implementation-grade rather than merely conceptual.

**Required behavior.**
- Define the owner for tool-use boundaries and record that owner in the project decision log.
- Describe the exact inputs required for tool-use boundaries, including units, currency, timestamp, source, and confidence where relevant.
- Describe the exact outputs produced by tool-use boundaries, including human-readable text and machine-readable fields when applicable.
- State all assumptions used by tool-use boundaries; assumptions must be configurable rather than hard-coded unless they are pure system constants.
- Identify where tool-use boundaries touches interns, employees, contractors, AI systems, hybrid workflows, deferral, or the do-not-perform option.
- Specify which parts of tool-use boundaries are deterministic calculations and which parts may be AI-assisted summaries or estimates.
- Ensure tool-use boundaries never uses protected characteristics, inferred protected traits, or irrelevant personal information.
- Attach human-review requirements to tool-use boundaries whenever a recommendation could affect a real person, budget, staffing plan, or external output.
- Require audit logging for material changes, especially assumption edits, recommendation generation, review decisions, overrides, report exports, and outcome records.
- Expose uncertainty for tool-use boundaries: confidence, low/base/high estimates, stale data warnings, and sensitivity drivers must be visible when material.
- Provide failure behavior for missing information: defer pending more information, lower confidence, block unsafe options, or escalate to the correct reviewer.
- Make sure tool-use boundaries connects back to expected total cost, expected net value, ROI, risk-adjusted score, and break-even logic when economics are involved.

**Implementation details.**
- Create a typed object or documented artifact for tool-use boundaries; do not leave it as informal notes.
- Add validation rules so tool-use boundaries rejects impossible percentages, negative hours, missing units, stale assumptions, and unapproved strategic offsets.
- If tool-use boundaries uses retrieved context, require document-level permissions, citations, stale-source detection, and conflict-resolution behavior.
- If tool-use boundaries uses an LLM, require a versioned prompt, schema validation, repair behavior, confidence score, and Critic/Verifier review for recommendation-critical output.
- If tool-use boundaries affects costs, separate cash costs from strategic offsets such as learning value and talent-pipeline value.
- If tool-use boundaries affects deadlines, model probability of missing the deadline and business cost of delay instead of using vague urgency labels.
- If tool-use boundaries affects quality, model expected quality, error probability, review burden, rework cost, and late-detection probability.
- If tool-use boundaries affects AI use, model API usage, tool calls, orchestration, setup, retrieval, evaluation, maintenance, monitoring, privacy, and security risk.
- If tool-use boundaries affects interns, model wage, burden, onboarding, training, supervision, ramp-up, rework, equipment, licenses, mentor time, and learning value.
- If tool-use boundaries affects contractors, model procurement, onboarding, vendor management, security review, IP risk, availability risk, and contract rate.
- If tool-use boundaries affects employees, model fully loaded hourly cost, context switching, opportunity cost, domain knowledge advantage, speed, and quality.
- Provide examples for tool-use boundaries using placeholder values clearly marked as configurable assumptions.

**Validation and review checklist.**
- Can a reviewer reconstruct how tool-use boundaries influenced the recommendation?
- Are all assumptions for tool-use boundaries visible and editable by authorized users?
- Is there a hard block if tool-use boundaries introduces protected-characteristic data or automated hiring behavior?
- Does tool-use boundaries generate an audit event when changed or used in a recommendation?
- Does tool-use boundaries have a fallback state when required data is missing?
- Does tool-use boundaries include sensitivity analysis when it materially changes the ranking?
- Does tool-use boundaries preserve the separation between task economics and individual hiring decisions?
- Does tool-use boundaries make uncertainty obvious rather than burying it in a footnote?

**Relevant system elements.**
- Options touched: AI-only, Intern-only, Employee-only, Contractor-only; Hybrid intern + AI, Hybrid employee + AI, Hybrid contractor + AI, Do not perform task, Defer pending more information.
- Core controls: human review, audit logging, assumption versioning, schema validation, math verification, RBAC, tenant isolation, source citation.
- Risk areas: privacy risk, security risk, vendor risk, hallucination risk.

### 4. Structured Output

**Purpose.** This section specifies how `structured output` must work inside `/06_ai_agent_design.md` so that the blueprint is implementation-grade rather than merely conceptual.

**Required behavior.**
- Define the owner for structured output and record that owner in the project decision log.
- Describe the exact inputs required for structured output, including units, currency, timestamp, source, and confidence where relevant.
- Describe the exact outputs produced by structured output, including human-readable text and machine-readable fields when applicable.
- State all assumptions used by structured output; assumptions must be configurable rather than hard-coded unless they are pure system constants.
- Identify where structured output touches interns, employees, contractors, AI systems, hybrid workflows, deferral, or the do-not-perform option.
- Specify which parts of structured output are deterministic calculations and which parts may be AI-assisted summaries or estimates.
- Ensure structured output never uses protected characteristics, inferred protected traits, or irrelevant personal information.
- Attach human-review requirements to structured output whenever a recommendation could affect a real person, budget, staffing plan, or external output.
- Require audit logging for material changes, especially assumption edits, recommendation generation, review decisions, overrides, report exports, and outcome records.
- Expose uncertainty for structured output: confidence, low/base/high estimates, stale data warnings, and sensitivity drivers must be visible when material.
- Provide failure behavior for missing information: defer pending more information, lower confidence, block unsafe options, or escalate to the correct reviewer.
- Make sure structured output connects back to expected total cost, expected net value, ROI, risk-adjusted score, and break-even logic when economics are involved.

**Implementation details.**
- Create a typed object or documented artifact for structured output; do not leave it as informal notes.
- Add validation rules so structured output rejects impossible percentages, negative hours, missing units, stale assumptions, and unapproved strategic offsets.
- If structured output uses retrieved context, require document-level permissions, citations, stale-source detection, and conflict-resolution behavior.
- If structured output uses an LLM, require a versioned prompt, schema validation, repair behavior, confidence score, and Critic/Verifier review for recommendation-critical output.
- If structured output affects costs, separate cash costs from strategic offsets such as learning value and talent-pipeline value.
- If structured output affects deadlines, model probability of missing the deadline and business cost of delay instead of using vague urgency labels.
- If structured output affects quality, model expected quality, error probability, review burden, rework cost, and late-detection probability.
- If structured output affects AI use, model API usage, tool calls, orchestration, setup, retrieval, evaluation, maintenance, monitoring, privacy, and security risk.
- If structured output affects interns, model wage, burden, onboarding, training, supervision, ramp-up, rework, equipment, licenses, mentor time, and learning value.
- If structured output affects contractors, model procurement, onboarding, vendor management, security review, IP risk, availability risk, and contract rate.
- If structured output affects employees, model fully loaded hourly cost, context switching, opportunity cost, domain knowledge advantage, speed, and quality.
- Provide examples for structured output using placeholder values clearly marked as configurable assumptions.

**Validation and review checklist.**
- Can a reviewer reconstruct how structured output influenced the recommendation?
- Are all assumptions for structured output visible and editable by authorized users?
- Is there a hard block if structured output introduces protected-characteristic data or automated hiring behavior?
- Does structured output generate an audit event when changed or used in a recommendation?
- Does structured output have a fallback state when required data is missing?
- Does structured output include sensitivity analysis when it materially changes the ranking?
- Does structured output preserve the separation between task economics and individual hiring decisions?
- Does structured output make uncertainty obvious rather than burying it in a footnote?

**Relevant system elements.**
- Options touched: AI-only, Intern-only, Employee-only, Contractor-only; Hybrid intern + AI, Hybrid employee + AI, Hybrid contractor + AI, Do not perform task, Defer pending more information.
- Core controls: human review, audit logging, assumption versioning, schema validation, math verification, RBAC, tenant isolation, source citation.
- Risk areas: security risk, vendor risk, hallucination risk, prompt-injection risk.

### 5. Agent Validation

**Purpose.** This section specifies how `agent validation` must work inside `/06_ai_agent_design.md` so that the blueprint is implementation-grade rather than merely conceptual.

**Required behavior.**
- Define the owner for agent validation and record that owner in the project decision log.
- Describe the exact inputs required for agent validation, including units, currency, timestamp, source, and confidence where relevant.
- Describe the exact outputs produced by agent validation, including human-readable text and machine-readable fields when applicable.
- State all assumptions used by agent validation; assumptions must be configurable rather than hard-coded unless they are pure system constants.
- Identify where agent validation touches interns, employees, contractors, AI systems, hybrid workflows, deferral, or the do-not-perform option.
- Specify which parts of agent validation are deterministic calculations and which parts may be AI-assisted summaries or estimates.
- Ensure agent validation never uses protected characteristics, inferred protected traits, or irrelevant personal information.
- Attach human-review requirements to agent validation whenever a recommendation could affect a real person, budget, staffing plan, or external output.
- Require audit logging for material changes, especially assumption edits, recommendation generation, review decisions, overrides, report exports, and outcome records.
- Expose uncertainty for agent validation: confidence, low/base/high estimates, stale data warnings, and sensitivity drivers must be visible when material.
- Provide failure behavior for missing information: defer pending more information, lower confidence, block unsafe options, or escalate to the correct reviewer.
- Make sure agent validation connects back to expected total cost, expected net value, ROI, risk-adjusted score, and break-even logic when economics are involved.

**Implementation details.**
- Create a typed object or documented artifact for agent validation; do not leave it as informal notes.
- Add validation rules so agent validation rejects impossible percentages, negative hours, missing units, stale assumptions, and unapproved strategic offsets.
- If agent validation uses retrieved context, require document-level permissions, citations, stale-source detection, and conflict-resolution behavior.
- If agent validation uses an LLM, require a versioned prompt, schema validation, repair behavior, confidence score, and Critic/Verifier review for recommendation-critical output.
- If agent validation affects costs, separate cash costs from strategic offsets such as learning value and talent-pipeline value.
- If agent validation affects deadlines, model probability of missing the deadline and business cost of delay instead of using vague urgency labels.
- If agent validation affects quality, model expected quality, error probability, review burden, rework cost, and late-detection probability.
- If agent validation affects AI use, model API usage, tool calls, orchestration, setup, retrieval, evaluation, maintenance, monitoring, privacy, and security risk.
- If agent validation affects interns, model wage, burden, onboarding, training, supervision, ramp-up, rework, equipment, licenses, mentor time, and learning value.
- If agent validation affects contractors, model procurement, onboarding, vendor management, security review, IP risk, availability risk, and contract rate.
- If agent validation affects employees, model fully loaded hourly cost, context switching, opportunity cost, domain knowledge advantage, speed, and quality.
- Provide examples for agent validation using placeholder values clearly marked as configurable assumptions.

**Validation and review checklist.**
- Can a reviewer reconstruct how agent validation influenced the recommendation?
- Are all assumptions for agent validation visible and editable by authorized users?
- Is there a hard block if agent validation introduces protected-characteristic data or automated hiring behavior?
- Does agent validation generate an audit event when changed or used in a recommendation?
- Does agent validation have a fallback state when required data is missing?
- Does agent validation include sensitivity analysis when it materially changes the ranking?
- Does agent validation preserve the separation between task economics and individual hiring decisions?
- Does agent validation make uncertainty obvious rather than burying it in a footnote?

**Relevant system elements.**
- Options touched: AI-only, Intern-only, Employee-only, Contractor-only; Hybrid intern + AI, Hybrid employee + AI, Hybrid contractor + AI, Do not perform task, Defer pending more information.
- Core controls: human review, audit logging, assumption versioning, schema validation, math verification, RBAC, tenant isolation, source citation.
- Risk areas: vendor risk, hallucination risk, prompt-injection risk, stale-assumption risk.

### 6. Critic Verifier

**Purpose.** This section specifies how `critic verifier` must work inside `/06_ai_agent_design.md` so that the blueprint is implementation-grade rather than merely conceptual.

**Required behavior.**
- Define the owner for critic verifier and record that owner in the project decision log.
- Describe the exact inputs required for critic verifier, including units, currency, timestamp, source, and confidence where relevant.
- Describe the exact outputs produced by critic verifier, including human-readable text and machine-readable fields when applicable.
- State all assumptions used by critic verifier; assumptions must be configurable rather than hard-coded unless they are pure system constants.
- Identify where critic verifier touches interns, employees, contractors, AI systems, hybrid workflows, deferral, or the do-not-perform option.
- Specify which parts of critic verifier are deterministic calculations and which parts may be AI-assisted summaries or estimates.
- Ensure critic verifier never uses protected characteristics, inferred protected traits, or irrelevant personal information.
- Attach human-review requirements to critic verifier whenever a recommendation could affect a real person, budget, staffing plan, or external output.
- Require audit logging for material changes, especially assumption edits, recommendation generation, review decisions, overrides, report exports, and outcome records.
- Expose uncertainty for critic verifier: confidence, low/base/high estimates, stale data warnings, and sensitivity drivers must be visible when material.
- Provide failure behavior for missing information: defer pending more information, lower confidence, block unsafe options, or escalate to the correct reviewer.
- Make sure critic verifier connects back to expected total cost, expected net value, ROI, risk-adjusted score, and break-even logic when economics are involved.

**Implementation details.**
- Create a typed object or documented artifact for critic verifier; do not leave it as informal notes.
- Add validation rules so critic verifier rejects impossible percentages, negative hours, missing units, stale assumptions, and unapproved strategic offsets.
- If critic verifier uses retrieved context, require document-level permissions, citations, stale-source detection, and conflict-resolution behavior.
- If critic verifier uses an LLM, require a versioned prompt, schema validation, repair behavior, confidence score, and Critic/Verifier review for recommendation-critical output.
- If critic verifier affects costs, separate cash costs from strategic offsets such as learning value and talent-pipeline value.
- If critic verifier affects deadlines, model probability of missing the deadline and business cost of delay instead of using vague urgency labels.
- If critic verifier affects quality, model expected quality, error probability, review burden, rework cost, and late-detection probability.
- If critic verifier affects AI use, model API usage, tool calls, orchestration, setup, retrieval, evaluation, maintenance, monitoring, privacy, and security risk.
- If critic verifier affects interns, model wage, burden, onboarding, training, supervision, ramp-up, rework, equipment, licenses, mentor time, and learning value.
- If critic verifier affects contractors, model procurement, onboarding, vendor management, security review, IP risk, availability risk, and contract rate.
- If critic verifier affects employees, model fully loaded hourly cost, context switching, opportunity cost, domain knowledge advantage, speed, and quality.
- Provide examples for critic verifier using placeholder values clearly marked as configurable assumptions.

**Validation and review checklist.**
- Can a reviewer reconstruct how critic verifier influenced the recommendation?
- Are all assumptions for critic verifier visible and editable by authorized users?
- Is there a hard block if critic verifier introduces protected-characteristic data or automated hiring behavior?
- Does critic verifier generate an audit event when changed or used in a recommendation?
- Does critic verifier have a fallback state when required data is missing?
- Does critic verifier include sensitivity analysis when it materially changes the ranking?
- Does critic verifier preserve the separation between task economics and individual hiring decisions?
- Does critic verifier make uncertainty obvious rather than burying it in a footnote?

**Relevant system elements.**
- Options touched: AI-only, Intern-only, Employee-only, Contractor-only; Hybrid intern + AI, Hybrid employee + AI, Hybrid contractor + AI, Do not perform task, Defer pending more information.
- Core controls: human review, audit logging, assumption versioning, schema validation, math verification, RBAC, tenant isolation, source citation.
- Risk areas: hallucination risk, prompt-injection risk, stale-assumption risk, rubber-stamping risk.

### 7. Retrieval Use

**Purpose.** This section specifies how `retrieval use` must work inside `/06_ai_agent_design.md` so that the blueprint is implementation-grade rather than merely conceptual.

**Required behavior.**
- Define the owner for retrieval use and record that owner in the project decision log.
- Describe the exact inputs required for retrieval use, including units, currency, timestamp, source, and confidence where relevant.
- Describe the exact outputs produced by retrieval use, including human-readable text and machine-readable fields when applicable.
- State all assumptions used by retrieval use; assumptions must be configurable rather than hard-coded unless they are pure system constants.
- Identify where retrieval use touches interns, employees, contractors, AI systems, hybrid workflows, deferral, or the do-not-perform option.
- Specify which parts of retrieval use are deterministic calculations and which parts may be AI-assisted summaries or estimates.
- Ensure retrieval use never uses protected characteristics, inferred protected traits, or irrelevant personal information.
- Attach human-review requirements to retrieval use whenever a recommendation could affect a real person, budget, staffing plan, or external output.
- Require audit logging for material changes, especially assumption edits, recommendation generation, review decisions, overrides, report exports, and outcome records.
- Expose uncertainty for retrieval use: confidence, low/base/high estimates, stale data warnings, and sensitivity drivers must be visible when material.
- Provide failure behavior for missing information: defer pending more information, lower confidence, block unsafe options, or escalate to the correct reviewer.
- Make sure retrieval use connects back to expected total cost, expected net value, ROI, risk-adjusted score, and break-even logic when economics are involved.

**Implementation details.**
- Create a typed object or documented artifact for retrieval use; do not leave it as informal notes.
- Add validation rules so retrieval use rejects impossible percentages, negative hours, missing units, stale assumptions, and unapproved strategic offsets.
- If retrieval use uses retrieved context, require document-level permissions, citations, stale-source detection, and conflict-resolution behavior.
- If retrieval use uses an LLM, require a versioned prompt, schema validation, repair behavior, confidence score, and Critic/Verifier review for recommendation-critical output.
- If retrieval use affects costs, separate cash costs from strategic offsets such as learning value and talent-pipeline value.
- If retrieval use affects deadlines, model probability of missing the deadline and business cost of delay instead of using vague urgency labels.
- If retrieval use affects quality, model expected quality, error probability, review burden, rework cost, and late-detection probability.
- If retrieval use affects AI use, model API usage, tool calls, orchestration, setup, retrieval, evaluation, maintenance, monitoring, privacy, and security risk.
- If retrieval use affects interns, model wage, burden, onboarding, training, supervision, ramp-up, rework, equipment, licenses, mentor time, and learning value.
- If retrieval use affects contractors, model procurement, onboarding, vendor management, security review, IP risk, availability risk, and contract rate.
- If retrieval use affects employees, model fully loaded hourly cost, context switching, opportunity cost, domain knowledge advantage, speed, and quality.
- Provide examples for retrieval use using placeholder values clearly marked as configurable assumptions.

**Validation and review checklist.**
- Can a reviewer reconstruct how retrieval use influenced the recommendation?
- Are all assumptions for retrieval use visible and editable by authorized users?
- Is there a hard block if retrieval use introduces protected-characteristic data or automated hiring behavior?
- Does retrieval use generate an audit event when changed or used in a recommendation?
- Does retrieval use have a fallback state when required data is missing?
- Does retrieval use include sensitivity analysis when it materially changes the ranking?
- Does retrieval use preserve the separation between task economics and individual hiring decisions?
- Does retrieval use make uncertainty obvious rather than burying it in a footnote?

**Relevant system elements.**
- Options touched: AI-only, Intern-only, Employee-only, Contractor-only; Hybrid intern + AI, Hybrid employee + AI, Hybrid contractor + AI, Do not perform task, Defer pending more information.
- Core controls: human review, audit logging, assumption versioning, schema validation, math verification, RBAC, tenant isolation, source citation.
- Risk areas: prompt-injection risk, stale-assumption risk, rubber-stamping risk, supervision-underestimate risk.

### 8. Prompt Injection Defense

**Purpose.** This section specifies how `prompt injection defense` must work inside `/06_ai_agent_design.md` so that the blueprint is implementation-grade rather than merely conceptual.

**Required behavior.**
- Define the owner for prompt injection defense and record that owner in the project decision log.
- Describe the exact inputs required for prompt injection defense, including units, currency, timestamp, source, and confidence where relevant.
- Describe the exact outputs produced by prompt injection defense, including human-readable text and machine-readable fields when applicable.
- State all assumptions used by prompt injection defense; assumptions must be configurable rather than hard-coded unless they are pure system constants.
- Identify where prompt injection defense touches interns, employees, contractors, AI systems, hybrid workflows, deferral, or the do-not-perform option.
- Specify which parts of prompt injection defense are deterministic calculations and which parts may be AI-assisted summaries or estimates.
- Ensure prompt injection defense never uses protected characteristics, inferred protected traits, or irrelevant personal information.
- Attach human-review requirements to prompt injection defense whenever a recommendation could affect a real person, budget, staffing plan, or external output.
- Require audit logging for material changes, especially assumption edits, recommendation generation, review decisions, overrides, report exports, and outcome records.
- Expose uncertainty for prompt injection defense: confidence, low/base/high estimates, stale data warnings, and sensitivity drivers must be visible when material.
- Provide failure behavior for missing information: defer pending more information, lower confidence, block unsafe options, or escalate to the correct reviewer.
- Make sure prompt injection defense connects back to expected total cost, expected net value, ROI, risk-adjusted score, and break-even logic when economics are involved.

**Implementation details.**
- Create a typed object or documented artifact for prompt injection defense; do not leave it as informal notes.
- Add validation rules so prompt injection defense rejects impossible percentages, negative hours, missing units, stale assumptions, and unapproved strategic offsets.
- If prompt injection defense uses retrieved context, require document-level permissions, citations, stale-source detection, and conflict-resolution behavior.
- If prompt injection defense uses an LLM, require a versioned prompt, schema validation, repair behavior, confidence score, and Critic/Verifier review for recommendation-critical output.
- If prompt injection defense affects costs, separate cash costs from strategic offsets such as learning value and talent-pipeline value.
- If prompt injection defense affects deadlines, model probability of missing the deadline and business cost of delay instead of using vague urgency labels.
- If prompt injection defense affects quality, model expected quality, error probability, review burden, rework cost, and late-detection probability.
- If prompt injection defense affects AI use, model API usage, tool calls, orchestration, setup, retrieval, evaluation, maintenance, monitoring, privacy, and security risk.
- If prompt injection defense affects interns, model wage, burden, onboarding, training, supervision, ramp-up, rework, equipment, licenses, mentor time, and learning value.
- If prompt injection defense affects contractors, model procurement, onboarding, vendor management, security review, IP risk, availability risk, and contract rate.
- If prompt injection defense affects employees, model fully loaded hourly cost, context switching, opportunity cost, domain knowledge advantage, speed, and quality.
- Provide examples for prompt injection defense using placeholder values clearly marked as configurable assumptions.

**Validation and review checklist.**
- Can a reviewer reconstruct how prompt injection defense influenced the recommendation?
- Are all assumptions for prompt injection defense visible and editable by authorized users?
- Is there a hard block if prompt injection defense introduces protected-characteristic data or automated hiring behavior?
- Does prompt injection defense generate an audit event when changed or used in a recommendation?
- Does prompt injection defense have a fallback state when required data is missing?
- Does prompt injection defense include sensitivity analysis when it materially changes the ranking?
- Does prompt injection defense preserve the separation between task economics and individual hiring decisions?
- Does prompt injection defense make uncertainty obvious rather than burying it in a footnote?

**Relevant system elements.**
- Options touched: AI-only, Intern-only, Employee-only, Contractor-only; Hybrid intern + AI, Hybrid employee + AI, Hybrid contractor + AI, Do not perform task, Defer pending more information.
- Core controls: human review, audit logging, assumption versioning, schema validation, math verification, RBAC, tenant isolation, source citation.
- Risk areas: stale-assumption risk, rubber-stamping risk, supervision-underestimate risk, AI-review-underestimate risk.

### 9. Agent Observability

**Purpose.** This section specifies how `agent observability` must work inside `/06_ai_agent_design.md` so that the blueprint is implementation-grade rather than merely conceptual.

**Required behavior.**
- Define the owner for agent observability and record that owner in the project decision log.
- Describe the exact inputs required for agent observability, including units, currency, timestamp, source, and confidence where relevant.
- Describe the exact outputs produced by agent observability, including human-readable text and machine-readable fields when applicable.
- State all assumptions used by agent observability; assumptions must be configurable rather than hard-coded unless they are pure system constants.
- Identify where agent observability touches interns, employees, contractors, AI systems, hybrid workflows, deferral, or the do-not-perform option.
- Specify which parts of agent observability are deterministic calculations and which parts may be AI-assisted summaries or estimates.
- Ensure agent observability never uses protected characteristics, inferred protected traits, or irrelevant personal information.
- Attach human-review requirements to agent observability whenever a recommendation could affect a real person, budget, staffing plan, or external output.
- Require audit logging for material changes, especially assumption edits, recommendation generation, review decisions, overrides, report exports, and outcome records.
- Expose uncertainty for agent observability: confidence, low/base/high estimates, stale data warnings, and sensitivity drivers must be visible when material.
- Provide failure behavior for missing information: defer pending more information, lower confidence, block unsafe options, or escalate to the correct reviewer.
- Make sure agent observability connects back to expected total cost, expected net value, ROI, risk-adjusted score, and break-even logic when economics are involved.

**Implementation details.**
- Create a typed object or documented artifact for agent observability; do not leave it as informal notes.
- Add validation rules so agent observability rejects impossible percentages, negative hours, missing units, stale assumptions, and unapproved strategic offsets.
- If agent observability uses retrieved context, require document-level permissions, citations, stale-source detection, and conflict-resolution behavior.
- If agent observability uses an LLM, require a versioned prompt, schema validation, repair behavior, confidence score, and Critic/Verifier review for recommendation-critical output.
- If agent observability affects costs, separate cash costs from strategic offsets such as learning value and talent-pipeline value.
- If agent observability affects deadlines, model probability of missing the deadline and business cost of delay instead of using vague urgency labels.
- If agent observability affects quality, model expected quality, error probability, review burden, rework cost, and late-detection probability.
- If agent observability affects AI use, model API usage, tool calls, orchestration, setup, retrieval, evaluation, maintenance, monitoring, privacy, and security risk.
- If agent observability affects interns, model wage, burden, onboarding, training, supervision, ramp-up, rework, equipment, licenses, mentor time, and learning value.
- If agent observability affects contractors, model procurement, onboarding, vendor management, security review, IP risk, availability risk, and contract rate.
- If agent observability affects employees, model fully loaded hourly cost, context switching, opportunity cost, domain knowledge advantage, speed, and quality.
- Provide examples for agent observability using placeholder values clearly marked as configurable assumptions.

**Validation and review checklist.**
- Can a reviewer reconstruct how agent observability influenced the recommendation?
- Are all assumptions for agent observability visible and editable by authorized users?
- Is there a hard block if agent observability introduces protected-characteristic data or automated hiring behavior?
- Does agent observability generate an audit event when changed or used in a recommendation?
- Does agent observability have a fallback state when required data is missing?
- Does agent observability include sensitivity analysis when it materially changes the ranking?
- Does agent observability preserve the separation between task economics and individual hiring decisions?
- Does agent observability make uncertainty obvious rather than burying it in a footnote?

**Relevant system elements.**
- Options touched: AI-only, Intern-only, Employee-only, Contractor-only; Hybrid intern + AI, Hybrid employee + AI, Hybrid contractor + AI, Do not perform task, Defer pending more information.
- Core controls: human review, audit logging, assumption versioning, schema validation, math verification, RBAC, tenant isolation, source citation.
- Risk areas: rubber-stamping risk, supervision-underestimate risk, AI-review-underestimate risk, deadline-manipulation risk.

### 10. Escalation Triggers

**Purpose.** This section specifies how `escalation triggers` must work inside `/06_ai_agent_design.md` so that the blueprint is implementation-grade rather than merely conceptual.

**Required behavior.**
- Define the owner for escalation triggers and record that owner in the project decision log.
- Describe the exact inputs required for escalation triggers, including units, currency, timestamp, source, and confidence where relevant.
- Describe the exact outputs produced by escalation triggers, including human-readable text and machine-readable fields when applicable.
- State all assumptions used by escalation triggers; assumptions must be configurable rather than hard-coded unless they are pure system constants.
- Identify where escalation triggers touches interns, employees, contractors, AI systems, hybrid workflows, deferral, or the do-not-perform option.
- Specify which parts of escalation triggers are deterministic calculations and which parts may be AI-assisted summaries or estimates.
- Ensure escalation triggers never uses protected characteristics, inferred protected traits, or irrelevant personal information.
- Attach human-review requirements to escalation triggers whenever a recommendation could affect a real person, budget, staffing plan, or external output.
- Require audit logging for material changes, especially assumption edits, recommendation generation, review decisions, overrides, report exports, and outcome records.
- Expose uncertainty for escalation triggers: confidence, low/base/high estimates, stale data warnings, and sensitivity drivers must be visible when material.
- Provide failure behavior for missing information: defer pending more information, lower confidence, block unsafe options, or escalate to the correct reviewer.
- Make sure escalation triggers connects back to expected total cost, expected net value, ROI, risk-adjusted score, and break-even logic when economics are involved.

**Implementation details.**
- Create a typed object or documented artifact for escalation triggers; do not leave it as informal notes.
- Add validation rules so escalation triggers rejects impossible percentages, negative hours, missing units, stale assumptions, and unapproved strategic offsets.
- If escalation triggers uses retrieved context, require document-level permissions, citations, stale-source detection, and conflict-resolution behavior.
- If escalation triggers uses an LLM, require a versioned prompt, schema validation, repair behavior, confidence score, and Critic/Verifier review for recommendation-critical output.
- If escalation triggers affects costs, separate cash costs from strategic offsets such as learning value and talent-pipeline value.
- If escalation triggers affects deadlines, model probability of missing the deadline and business cost of delay instead of using vague urgency labels.
- If escalation triggers affects quality, model expected quality, error probability, review burden, rework cost, and late-detection probability.
- If escalation triggers affects AI use, model API usage, tool calls, orchestration, setup, retrieval, evaluation, maintenance, monitoring, privacy, and security risk.
- If escalation triggers affects interns, model wage, burden, onboarding, training, supervision, ramp-up, rework, equipment, licenses, mentor time, and learning value.
- If escalation triggers affects contractors, model procurement, onboarding, vendor management, security review, IP risk, availability risk, and contract rate.
- If escalation triggers affects employees, model fully loaded hourly cost, context switching, opportunity cost, domain knowledge advantage, speed, and quality.
- Provide examples for escalation triggers using placeholder values clearly marked as configurable assumptions.

**Validation and review checklist.**
- Can a reviewer reconstruct how escalation triggers influenced the recommendation?
- Are all assumptions for escalation triggers visible and editable by authorized users?
- Is there a hard block if escalation triggers introduces protected-characteristic data or automated hiring behavior?
- Does escalation triggers generate an audit event when changed or used in a recommendation?
- Does escalation triggers have a fallback state when required data is missing?
- Does escalation triggers include sensitivity analysis when it materially changes the ranking?
- Does escalation triggers preserve the separation between task economics and individual hiring decisions?
- Does escalation triggers make uncertainty obvious rather than burying it in a footnote?

**Relevant system elements.**
- Options touched: AI-only, Intern-only, Employee-only, Contractor-only; Hybrid intern + AI, Hybrid employee + AI, Hybrid contractor + AI, Do not perform task, Defer pending more information.
- Core controls: human review, audit logging, assumption versioning, schema validation, math verification, RBAC, tenant isolation, source citation.
- Risk areas: supervision-underestimate risk, AI-review-underestimate risk, deadline-manipulation risk, strategic-value-inflation risk.

### 11. Failure Modes

**Purpose.** This section specifies how `failure modes` must work inside `/06_ai_agent_design.md` so that the blueprint is implementation-grade rather than merely conceptual.

**Required behavior.**
- Define the owner for failure modes and record that owner in the project decision log.
- Describe the exact inputs required for failure modes, including units, currency, timestamp, source, and confidence where relevant.
- Describe the exact outputs produced by failure modes, including human-readable text and machine-readable fields when applicable.
- State all assumptions used by failure modes; assumptions must be configurable rather than hard-coded unless they are pure system constants.
- Identify where failure modes touches interns, employees, contractors, AI systems, hybrid workflows, deferral, or the do-not-perform option.
- Specify which parts of failure modes are deterministic calculations and which parts may be AI-assisted summaries or estimates.
- Ensure failure modes never uses protected characteristics, inferred protected traits, or irrelevant personal information.
- Attach human-review requirements to failure modes whenever a recommendation could affect a real person, budget, staffing plan, or external output.
- Require audit logging for material changes, especially assumption edits, recommendation generation, review decisions, overrides, report exports, and outcome records.
- Expose uncertainty for failure modes: confidence, low/base/high estimates, stale data warnings, and sensitivity drivers must be visible when material.
- Provide failure behavior for missing information: defer pending more information, lower confidence, block unsafe options, or escalate to the correct reviewer.
- Make sure failure modes connects back to expected total cost, expected net value, ROI, risk-adjusted score, and break-even logic when economics are involved.

**Implementation details.**
- Create a typed object or documented artifact for failure modes; do not leave it as informal notes.
- Add validation rules so failure modes rejects impossible percentages, negative hours, missing units, stale assumptions, and unapproved strategic offsets.
- If failure modes uses retrieved context, require document-level permissions, citations, stale-source detection, and conflict-resolution behavior.
- If failure modes uses an LLM, require a versioned prompt, schema validation, repair behavior, confidence score, and Critic/Verifier review for recommendation-critical output.
- If failure modes affects costs, separate cash costs from strategic offsets such as learning value and talent-pipeline value.
- If failure modes affects deadlines, model probability of missing the deadline and business cost of delay instead of using vague urgency labels.
- If failure modes affects quality, model expected quality, error probability, review burden, rework cost, and late-detection probability.
- If failure modes affects AI use, model API usage, tool calls, orchestration, setup, retrieval, evaluation, maintenance, monitoring, privacy, and security risk.
- If failure modes affects interns, model wage, burden, onboarding, training, supervision, ramp-up, rework, equipment, licenses, mentor time, and learning value.
- If failure modes affects contractors, model procurement, onboarding, vendor management, security review, IP risk, availability risk, and contract rate.
- If failure modes affects employees, model fully loaded hourly cost, context switching, opportunity cost, domain knowledge advantage, speed, and quality.
- Provide examples for failure modes using placeholder values clearly marked as configurable assumptions.

**Validation and review checklist.**
- Can a reviewer reconstruct how failure modes influenced the recommendation?
- Are all assumptions for failure modes visible and editable by authorized users?
- Is there a hard block if failure modes introduces protected-characteristic data or automated hiring behavior?
- Does failure modes generate an audit event when changed or used in a recommendation?
- Does failure modes have a fallback state when required data is missing?
- Does failure modes include sensitivity analysis when it materially changes the ranking?
- Does failure modes preserve the separation between task economics and individual hiring decisions?
- Does failure modes make uncertainty obvious rather than burying it in a footnote?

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

- `/06_ai_agent_design.md` identifies owners and reviewers for every material decision.
- `/06_ai_agent_design.md` makes human-review gates impossible to miss.
- `/06_ai_agent_design.md` separates deterministic calculation from AI-generated explanation.
- `/06_ai_agent_design.md` includes enough detail to create implementation tickets.
- `/06_ai_agent_design.md` includes enough detail to create tests and acceptance criteria.
- `/06_ai_agent_design.md` includes enough detail for legal, finance, security, and AI reviewers to inspect the design.
- `/06_ai_agent_design.md` preserves the non-negotiable rule that the system is decision support, not automated hiring.

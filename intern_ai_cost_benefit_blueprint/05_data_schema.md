# /05_data_schema.md

## Schema Principles
- Store only data necessary for task economics and review.
- Classify each field by privacy sensitivity.
- Exclude protected characteristics and proxies.
- Version assumptions, prompts, models, and recommendations.
- Preserve auditability for every recommendation and override.

## Privacy Classifications
| Classification | Meaning |
|---|---|
| Public | Non-sensitive public data |
| Internal | Business data available to authorized users |
| Confidential | Sensitive business, cost, or project data |
| Restricted | PII, employment-related, security-sensitive data |
| Prohibited | Protected traits, proxies, irrelevant personal information |

## Core Entities
### Company
| Field | Type | Required | Description | Example | Privacy | Retention | Indexing |
|---|---|---:|---|---|---|---|---|
| company_id | UUID | yes | Tenant identifier | `co_123` | Internal | Contract + 7y | primary |
| name | text | yes | Company name | `Acme Inc.` | Internal | Contract + 7y | unique |
| jurisdiction_policy | jsonb | yes | Enabled legal regions | `{"US-CA":true}` | Confidential | Contract + 7y | gin |
| created_at | timestamp | yes | Created time | `2026-01-01T00:00Z` | Internal | Contract + 7y | btree |

### User
| Field | Type | Required | Description | Example | Privacy | Retention | Indexing |
|---|---|---:|---|---|---|---|---|
| user_id | UUID | yes | User identifier | `usr_123` | Restricted | Contract + 7y | primary |
| company_id | UUID | yes | Tenant | `co_123` | Internal | Contract + 7y | composite |
| email | text | yes | Work email | `pm@acme.com` | Restricted | Contract + 7y | unique |
| role_id | UUID | yes | RBAC role | `role_mgr` | Confidential | Contract + 7y | btree |
| department_id | UUID | optional | Department | `dep_eng` | Internal | Contract + 7y | btree |

### Task
| Field | Type | Required | Description | Example | Privacy | Retention | Indexing |
|---|---|---:|---|---|---|---|---|
| task_id | UUID | yes | Task identifier | `task_001` | Internal | 7y | primary |
| title | text | yes | Short task title | `Build dashboard` | Internal | 7y | text |
| description | text | yes | User-provided task description | `Create internal KPI dashboard` | Confidential | 7y | text |
| task_type | enum | yes | Category | `software_engineering` | Internal | 7y | btree |
| complexity | decimal | yes | 0-1 complexity | `0.65` | Internal | 7y | btree |
| ambiguity | decimal | yes | 0-1 ambiguity | `0.50` | Internal | 7y | btree |
| deadline_at | timestamp | optional | Deadline | `2026-08-01T17:00Z` | Internal | 7y | btree |
| business_value | numeric | optional | Expected value | `10000` | Confidential | 7y | btree |
| quality_threshold | decimal | yes | Required score | `0.85` | Internal | 7y | btree |
| regulatory_sensitivity | enum | yes | none/low/medium/high | `low` | Confidential | 7y | btree |
| security_sensitivity | enum | yes | none/low/medium/high | `medium` | Confidential | 7y | btree |
| prohibited_data_detected | boolean | yes | Protected data present | `false` | Restricted | 7y | btree |

### CandidateOrInternProfile
Use only for already-approved interns or human-reviewed task-fit support. Never use for automated hiring.

| Field | Type | Required | Description | Example | Privacy | Retention | Indexing |
|---|---|---:|---|---|---|---|---|
| profile_id | UUID | yes | Profile identifier | `prof_123` | Restricted | policy-defined | primary |
| company_id | UUID | yes | Tenant | `co_123` | Internal | policy-defined | composite |
| status | enum | yes | approved_intern/employee/contractor | `approved_intern` | Restricted | policy-defined | btree |
| skills | jsonb | optional | Skill tags and levels | `{"python":0.7}` | Restricted | policy-defined | gin |
| availability_hours_per_week | decimal | optional | Availability | `20` | Restricted | policy-defined | btree |
| protected_fields_excluded | boolean | yes | Compliance marker | `true` | Restricted | policy-defined | btree |

### CostAssumption
| Field | Type | Required | Description | Example | Privacy | Retention | Indexing |
|---|---|---:|---|---|---|---|---|
| assumption_id | UUID | yes | Assumption identifier | `assump_1` | Internal | 7y | primary |
| company_id | UUID | yes | Tenant | `co_123` | Internal | 7y | composite |
| scope | enum | yes | global/department/task_type | `department` | Internal | 7y | btree |
| key | text | yes | Assumption key | `intern_hourly_wage` | Confidential | 7y | btree |
| low_value | numeric | optional | Low estimate | `20` | Confidential | 7y | btree |
| base_value | numeric | yes | Base estimate | `25` | Confidential | 7y | btree |
| high_value | numeric | optional | High estimate | `35` | Confidential | 7y | btree |
| unit | text | yes | Unit | `USD/hour` | Internal | 7y | btree |
| source | text | optional | Source label | `Finance FY2026` | Confidential | 7y | text |
| effective_at | timestamp | yes | Start date | `2026-01-01T00:00Z` | Internal | 7y | btree |
| stale_after_days | integer | yes | Staleness threshold | `90` | Internal | 7y | btree |

### AnalysisRun
| Field | Type | Required | Description | Example | Privacy | Retention | Indexing |
|---|---|---:|---|---|---|---|---|
| analysis_run_id | UUID | yes | Run identifier | `run_456` | Internal | 7y | primary |
| task_id | UUID | optional | Related task | `task_001` | Confidential | 7y | btree |
| project_id | UUID | optional | Related project | `proj_001` | Confidential | 7y | btree |
| initiated_by | UUID | yes | User id | `usr_123` | Restricted | 7y | btree |
| model_versions | jsonb | yes | Agent/model versions | `{"cost_agent":"v1"}` | Confidential | 7y | gin |
| status | enum | yes | pending/running/complete/failed/review_required | `complete` | Internal | 7y | btree |
| created_at | timestamp | yes | Created time | `2026-01-01T00:00Z` | Internal | 7y | btree |

### Recommendation
| Field | Type | Required | Description | Example | Privacy | Retention | Indexing |
|---|---|---:|---|---|---|---|---|
| recommendation_id | UUID | yes | Recommendation id | `rec_123` | Internal | 7y | primary |
| analysis_run_id | UUID | yes | Parent run | `run_456` | Internal | 7y | btree |
| recommended_option | enum | yes | Option type | `hybrid_intern_ai` | Confidential | 7y | btree |
| ranked_options | jsonb | yes | Ranked alternatives | `[...]` | Confidential | 7y | gin |
| confidence | decimal | yes | 0-1 confidence | `0.68` | Internal | 7y | btree |
| requires_human_review | boolean | yes | Review gate | `true` | Internal | 7y | btree |
| explanation | text | yes | Plain explanation | `Hybrid is best...` | Confidential | 7y | text |
| created_at | timestamp | yes | Created time | `2026-01-01T00:00Z` | Internal | 7y | btree |

### ReviewDecision
| Field | Type | Required | Description | Example | Privacy | Retention | Indexing |
|---|---|---:|---|---|---|---|---|
| review_decision_id | UUID | yes | Review id | `rev_123` | Internal | 7y | primary |
| recommendation_id | UUID | yes | Recommendation | `rec_123` | Confidential | 7y | btree |
| reviewer_id | UUID | yes | Human reviewer | `usr_legal` | Restricted | 7y | btree |
| decision | enum | yes | approve/reject/override/request_info | `override` | Confidential | 7y | btree |
| reason | text | yes | Required rationale | `Deadline risk understated` | Confidential | 7y | text |
| created_at | timestamp | yes | Time | `2026-01-01T00:00Z` | Internal | 7y | btree |

### AuditLogEntry
| Field | Type | Required | Description | Example | Privacy | Retention | Indexing |
|---|---|---:|---|---|---|---|---|
| audit_log_id | UUID | yes | Entry id | `audit_1` | Internal | 7y+ | primary |
| company_id | UUID | yes | Tenant | `co_123` | Internal | 7y+ | btree |
| actor_id | UUID | optional | Actor | `usr_123` | Restricted | 7y+ | btree |
| event_type | text | yes | Event | `recommendation.generated` | Internal | 7y+ | btree |
| target_id | UUID | optional | Entity id | `rec_123` | Confidential | 7y+ | btree |
| payload_hash | text | yes | Tamper-evidence hash | `sha256:...` | Internal | 7y+ | btree |
| event_payload | jsonb | yes | Event details | `{}` | Confidential | 7y+ | gin |
| created_at | timestamp | yes | Time | `2026-01-01T00:00Z` | Internal | 7y+ | btree |

## JSON Schemas
### TaskProfile
```json
{
  "type": "object",
  "required": ["task_id", "task_type", "description", "complexity", "deadline", "quality_threshold", "requires_human_review"],
  "properties": {
    "task_id": {"type": "string"},
    "task_type": {"type": "string"},
    "description": {"type": "string"},
    "complexity": {"type": "number", "minimum": 0, "maximum": 1},
    "ambiguity": {"type": "number", "minimum": 0, "maximum": 1},
    "required_skills": {"type": "array", "items": {"type": "string"}},
    "business_value_usd": {"type": ["number", "null"]},
    "deadline": {"type": ["string", "null"], "format": "date-time"},
    "quality_threshold": {"type": "number", "minimum": 0, "maximum": 1},
    "security_sensitivity": {"type": "string", "enum": ["none", "low", "medium", "high"]},
    "regulatory_sensitivity": {"type": "string", "enum": ["none", "low", "medium", "high"]},
    "prohibited_data_detected": {"type": "boolean"},
    "requires_human_review": {"type": "boolean"}
  }
}
```

### Recommendation
```json
{
  "recommendation_id": "rec_123",
  "analysis_run_id": "run_456",
  "ranked_options": [
    {
      "option_type": "hybrid_intern_ai",
      "expected_cost": 1250.0,
      "expected_time_hours": 42,
      "expected_quality_score": 0.82,
      "risk_score": 0.31,
      "expected_roi": 1.7,
      "confidence": 0.68,
      "requires_human_review": true,
      "main_drivers": ["high supervision cost", "moderate AI review burden", "low deadline pressure"]
    }
  ],
  "compliance_warnings": [],
  "human_review_checklist_id": "hrc_789"
}
```

### OutcomeRecord
```json
{
  "type": "object",
  "required": ["outcome_id", "analysis_run_id", "actual_cost", "actual_time_hours", "actual_quality_score", "logged_by"],
  "properties": {
    "outcome_id": {"type": "string"},
    "analysis_run_id": {"type": "string"},
    "actual_cost": {"type": "number"},
    "actual_time_hours": {"type": "number"},
    "actual_quality_score": {"type": "number"},
    "actual_rework_hours": {"type": "number"},
    "actual_supervision_hours": {"type": "number"},
    "actual_ai_review_hours": {"type": "number"},
    "deadline_met": {"type": "boolean"},
    "notes": {"type": "string"},
    "logged_by": {"type": "string"}
  }
}
```

## Additional Required Entities
The database must also implement Department, Role, Permission, Project, Skill, TaskSkillRequirement, LaborOption, AIOption, HybridOption, ModelProvider, RiskAssessment, FeedbackRecord, PromptVersion, EvaluationRun, and RetrievedDocument with the same field-level privacy, retention, and indexing discipline.

<!-- HYPER_EXPANDED_ADDENDUM_V2 -->

## Hyper-Expanded Implementation Addendum

This addendum deepens `/05_data_schema.md` with operational, engineering, compliance, economic, and evaluation detail. It is intentionally explicit so another AI system or implementation team can convert the blueprint into tasks, schemas, prompts, APIs, tests, and review procedures without guessing.

### 1. Entity Modeling

**Purpose.** This section specifies how `entity modeling` must work inside `/05_data_schema.md` so that the blueprint is implementation-grade rather than merely conceptual.

**Required behavior.**
- Define the owner for entity modeling and record that owner in the project decision log.
- Describe the exact inputs required for entity modeling, including units, currency, timestamp, source, and confidence where relevant.
- Describe the exact outputs produced by entity modeling, including human-readable text and machine-readable fields when applicable.
- State all assumptions used by entity modeling; assumptions must be configurable rather than hard-coded unless they are pure system constants.
- Identify where entity modeling touches interns, employees, contractors, AI systems, hybrid workflows, deferral, or the do-not-perform option.
- Specify which parts of entity modeling are deterministic calculations and which parts may be AI-assisted summaries or estimates.
- Ensure entity modeling never uses protected characteristics, inferred protected traits, or irrelevant personal information.
- Attach human-review requirements to entity modeling whenever a recommendation could affect a real person, budget, staffing plan, or external output.
- Require audit logging for material changes, especially assumption edits, recommendation generation, review decisions, overrides, report exports, and outcome records.
- Expose uncertainty for entity modeling: confidence, low/base/high estimates, stale data warnings, and sensitivity drivers must be visible when material.
- Provide failure behavior for missing information: defer pending more information, lower confidence, block unsafe options, or escalate to the correct reviewer.
- Make sure entity modeling connects back to expected total cost, expected net value, ROI, risk-adjusted score, and break-even logic when economics are involved.

**Implementation details.**
- Create a typed object or documented artifact for entity modeling; do not leave it as informal notes.
- Add validation rules so entity modeling rejects impossible percentages, negative hours, missing units, stale assumptions, and unapproved strategic offsets.
- If entity modeling uses retrieved context, require document-level permissions, citations, stale-source detection, and conflict-resolution behavior.
- If entity modeling uses an LLM, require a versioned prompt, schema validation, repair behavior, confidence score, and Critic/Verifier review for recommendation-critical output.
- If entity modeling affects costs, separate cash costs from strategic offsets such as learning value and talent-pipeline value.
- If entity modeling affects deadlines, model probability of missing the deadline and business cost of delay instead of using vague urgency labels.
- If entity modeling affects quality, model expected quality, error probability, review burden, rework cost, and late-detection probability.
- If entity modeling affects AI use, model API usage, tool calls, orchestration, setup, retrieval, evaluation, maintenance, monitoring, privacy, and security risk.
- If entity modeling affects interns, model wage, burden, onboarding, training, supervision, ramp-up, rework, equipment, licenses, mentor time, and learning value.
- If entity modeling affects contractors, model procurement, onboarding, vendor management, security review, IP risk, availability risk, and contract rate.
- If entity modeling affects employees, model fully loaded hourly cost, context switching, opportunity cost, domain knowledge advantage, speed, and quality.
- Provide examples for entity modeling using placeholder values clearly marked as configurable assumptions.

**Validation and review checklist.**
- Can a reviewer reconstruct how entity modeling influenced the recommendation?
- Are all assumptions for entity modeling visible and editable by authorized users?
- Is there a hard block if entity modeling introduces protected-characteristic data or automated hiring behavior?
- Does entity modeling generate an audit event when changed or used in a recommendation?
- Does entity modeling have a fallback state when required data is missing?
- Does entity modeling include sensitivity analysis when it materially changes the ranking?
- Does entity modeling preserve the separation between task economics and individual hiring decisions?
- Does entity modeling make uncertainty obvious rather than burying it in a footnote?

**Relevant system elements.**
- Options touched: AI-only, Intern-only, Employee-only, Contractor-only; Hybrid intern + AI, Hybrid employee + AI, Hybrid contractor + AI, Do not perform task, Defer pending more information.
- Core controls: human review, audit logging, assumption versioning, schema validation, math verification, RBAC, tenant isolation, source citation.
- Risk areas: disparate-impact risk, proxy-discrimination risk, privacy risk, security risk.

### 2. Privacy Classification

**Purpose.** This section specifies how `privacy classification` must work inside `/05_data_schema.md` so that the blueprint is implementation-grade rather than merely conceptual.

**Required behavior.**
- Define the owner for privacy classification and record that owner in the project decision log.
- Describe the exact inputs required for privacy classification, including units, currency, timestamp, source, and confidence where relevant.
- Describe the exact outputs produced by privacy classification, including human-readable text and machine-readable fields when applicable.
- State all assumptions used by privacy classification; assumptions must be configurable rather than hard-coded unless they are pure system constants.
- Identify where privacy classification touches interns, employees, contractors, AI systems, hybrid workflows, deferral, or the do-not-perform option.
- Specify which parts of privacy classification are deterministic calculations and which parts may be AI-assisted summaries or estimates.
- Ensure privacy classification never uses protected characteristics, inferred protected traits, or irrelevant personal information.
- Attach human-review requirements to privacy classification whenever a recommendation could affect a real person, budget, staffing plan, or external output.
- Require audit logging for material changes, especially assumption edits, recommendation generation, review decisions, overrides, report exports, and outcome records.
- Expose uncertainty for privacy classification: confidence, low/base/high estimates, stale data warnings, and sensitivity drivers must be visible when material.
- Provide failure behavior for missing information: defer pending more information, lower confidence, block unsafe options, or escalate to the correct reviewer.
- Make sure privacy classification connects back to expected total cost, expected net value, ROI, risk-adjusted score, and break-even logic when economics are involved.

**Implementation details.**
- Create a typed object or documented artifact for privacy classification; do not leave it as informal notes.
- Add validation rules so privacy classification rejects impossible percentages, negative hours, missing units, stale assumptions, and unapproved strategic offsets.
- If privacy classification uses retrieved context, require document-level permissions, citations, stale-source detection, and conflict-resolution behavior.
- If privacy classification uses an LLM, require a versioned prompt, schema validation, repair behavior, confidence score, and Critic/Verifier review for recommendation-critical output.
- If privacy classification affects costs, separate cash costs from strategic offsets such as learning value and talent-pipeline value.
- If privacy classification affects deadlines, model probability of missing the deadline and business cost of delay instead of using vague urgency labels.
- If privacy classification affects quality, model expected quality, error probability, review burden, rework cost, and late-detection probability.
- If privacy classification affects AI use, model API usage, tool calls, orchestration, setup, retrieval, evaluation, maintenance, monitoring, privacy, and security risk.
- If privacy classification affects interns, model wage, burden, onboarding, training, supervision, ramp-up, rework, equipment, licenses, mentor time, and learning value.
- If privacy classification affects contractors, model procurement, onboarding, vendor management, security review, IP risk, availability risk, and contract rate.
- If privacy classification affects employees, model fully loaded hourly cost, context switching, opportunity cost, domain knowledge advantage, speed, and quality.
- Provide examples for privacy classification using placeholder values clearly marked as configurable assumptions.

**Validation and review checklist.**
- Can a reviewer reconstruct how privacy classification influenced the recommendation?
- Are all assumptions for privacy classification visible and editable by authorized users?
- Is there a hard block if privacy classification introduces protected-characteristic data or automated hiring behavior?
- Does privacy classification generate an audit event when changed or used in a recommendation?
- Does privacy classification have a fallback state when required data is missing?
- Does privacy classification include sensitivity analysis when it materially changes the ranking?
- Does privacy classification preserve the separation between task economics and individual hiring decisions?
- Does privacy classification make uncertainty obvious rather than burying it in a footnote?

**Relevant system elements.**
- Options touched: AI-only, Intern-only, Employee-only, Contractor-only; Hybrid intern + AI, Hybrid employee + AI, Hybrid contractor + AI, Do not perform task, Defer pending more information.
- Core controls: human review, audit logging, assumption versioning, schema validation, math verification, RBAC, tenant isolation, source citation.
- Risk areas: proxy-discrimination risk, privacy risk, security risk, vendor risk.

### 3. Retention Policy

**Purpose.** This section specifies how `retention policy` must work inside `/05_data_schema.md` so that the blueprint is implementation-grade rather than merely conceptual.

**Required behavior.**
- Define the owner for retention policy and record that owner in the project decision log.
- Describe the exact inputs required for retention policy, including units, currency, timestamp, source, and confidence where relevant.
- Describe the exact outputs produced by retention policy, including human-readable text and machine-readable fields when applicable.
- State all assumptions used by retention policy; assumptions must be configurable rather than hard-coded unless they are pure system constants.
- Identify where retention policy touches interns, employees, contractors, AI systems, hybrid workflows, deferral, or the do-not-perform option.
- Specify which parts of retention policy are deterministic calculations and which parts may be AI-assisted summaries or estimates.
- Ensure retention policy never uses protected characteristics, inferred protected traits, or irrelevant personal information.
- Attach human-review requirements to retention policy whenever a recommendation could affect a real person, budget, staffing plan, or external output.
- Require audit logging for material changes, especially assumption edits, recommendation generation, review decisions, overrides, report exports, and outcome records.
- Expose uncertainty for retention policy: confidence, low/base/high estimates, stale data warnings, and sensitivity drivers must be visible when material.
- Provide failure behavior for missing information: defer pending more information, lower confidence, block unsafe options, or escalate to the correct reviewer.
- Make sure retention policy connects back to expected total cost, expected net value, ROI, risk-adjusted score, and break-even logic when economics are involved.

**Implementation details.**
- Create a typed object or documented artifact for retention policy; do not leave it as informal notes.
- Add validation rules so retention policy rejects impossible percentages, negative hours, missing units, stale assumptions, and unapproved strategic offsets.
- If retention policy uses retrieved context, require document-level permissions, citations, stale-source detection, and conflict-resolution behavior.
- If retention policy uses an LLM, require a versioned prompt, schema validation, repair behavior, confidence score, and Critic/Verifier review for recommendation-critical output.
- If retention policy affects costs, separate cash costs from strategic offsets such as learning value and talent-pipeline value.
- If retention policy affects deadlines, model probability of missing the deadline and business cost of delay instead of using vague urgency labels.
- If retention policy affects quality, model expected quality, error probability, review burden, rework cost, and late-detection probability.
- If retention policy affects AI use, model API usage, tool calls, orchestration, setup, retrieval, evaluation, maintenance, monitoring, privacy, and security risk.
- If retention policy affects interns, model wage, burden, onboarding, training, supervision, ramp-up, rework, equipment, licenses, mentor time, and learning value.
- If retention policy affects contractors, model procurement, onboarding, vendor management, security review, IP risk, availability risk, and contract rate.
- If retention policy affects employees, model fully loaded hourly cost, context switching, opportunity cost, domain knowledge advantage, speed, and quality.
- Provide examples for retention policy using placeholder values clearly marked as configurable assumptions.

**Validation and review checklist.**
- Can a reviewer reconstruct how retention policy influenced the recommendation?
- Are all assumptions for retention policy visible and editable by authorized users?
- Is there a hard block if retention policy introduces protected-characteristic data or automated hiring behavior?
- Does retention policy generate an audit event when changed or used in a recommendation?
- Does retention policy have a fallback state when required data is missing?
- Does retention policy include sensitivity analysis when it materially changes the ranking?
- Does retention policy preserve the separation between task economics and individual hiring decisions?
- Does retention policy make uncertainty obvious rather than burying it in a footnote?

**Relevant system elements.**
- Options touched: AI-only, Intern-only, Employee-only, Contractor-only; Hybrid intern + AI, Hybrid employee + AI, Hybrid contractor + AI, Do not perform task, Defer pending more information.
- Core controls: human review, audit logging, assumption versioning, schema validation, math verification, RBAC, tenant isolation, source citation.
- Risk areas: privacy risk, security risk, vendor risk, hallucination risk.

### 4. Indexing Strategy

**Purpose.** This section specifies how `indexing strategy` must work inside `/05_data_schema.md` so that the blueprint is implementation-grade rather than merely conceptual.

**Required behavior.**
- Define the owner for indexing strategy and record that owner in the project decision log.
- Describe the exact inputs required for indexing strategy, including units, currency, timestamp, source, and confidence where relevant.
- Describe the exact outputs produced by indexing strategy, including human-readable text and machine-readable fields when applicable.
- State all assumptions used by indexing strategy; assumptions must be configurable rather than hard-coded unless they are pure system constants.
- Identify where indexing strategy touches interns, employees, contractors, AI systems, hybrid workflows, deferral, or the do-not-perform option.
- Specify which parts of indexing strategy are deterministic calculations and which parts may be AI-assisted summaries or estimates.
- Ensure indexing strategy never uses protected characteristics, inferred protected traits, or irrelevant personal information.
- Attach human-review requirements to indexing strategy whenever a recommendation could affect a real person, budget, staffing plan, or external output.
- Require audit logging for material changes, especially assumption edits, recommendation generation, review decisions, overrides, report exports, and outcome records.
- Expose uncertainty for indexing strategy: confidence, low/base/high estimates, stale data warnings, and sensitivity drivers must be visible when material.
- Provide failure behavior for missing information: defer pending more information, lower confidence, block unsafe options, or escalate to the correct reviewer.
- Make sure indexing strategy connects back to expected total cost, expected net value, ROI, risk-adjusted score, and break-even logic when economics are involved.

**Implementation details.**
- Create a typed object or documented artifact for indexing strategy; do not leave it as informal notes.
- Add validation rules so indexing strategy rejects impossible percentages, negative hours, missing units, stale assumptions, and unapproved strategic offsets.
- If indexing strategy uses retrieved context, require document-level permissions, citations, stale-source detection, and conflict-resolution behavior.
- If indexing strategy uses an LLM, require a versioned prompt, schema validation, repair behavior, confidence score, and Critic/Verifier review for recommendation-critical output.
- If indexing strategy affects costs, separate cash costs from strategic offsets such as learning value and talent-pipeline value.
- If indexing strategy affects deadlines, model probability of missing the deadline and business cost of delay instead of using vague urgency labels.
- If indexing strategy affects quality, model expected quality, error probability, review burden, rework cost, and late-detection probability.
- If indexing strategy affects AI use, model API usage, tool calls, orchestration, setup, retrieval, evaluation, maintenance, monitoring, privacy, and security risk.
- If indexing strategy affects interns, model wage, burden, onboarding, training, supervision, ramp-up, rework, equipment, licenses, mentor time, and learning value.
- If indexing strategy affects contractors, model procurement, onboarding, vendor management, security review, IP risk, availability risk, and contract rate.
- If indexing strategy affects employees, model fully loaded hourly cost, context switching, opportunity cost, domain knowledge advantage, speed, and quality.
- Provide examples for indexing strategy using placeholder values clearly marked as configurable assumptions.

**Validation and review checklist.**
- Can a reviewer reconstruct how indexing strategy influenced the recommendation?
- Are all assumptions for indexing strategy visible and editable by authorized users?
- Is there a hard block if indexing strategy introduces protected-characteristic data or automated hiring behavior?
- Does indexing strategy generate an audit event when changed or used in a recommendation?
- Does indexing strategy have a fallback state when required data is missing?
- Does indexing strategy include sensitivity analysis when it materially changes the ranking?
- Does indexing strategy preserve the separation between task economics and individual hiring decisions?
- Does indexing strategy make uncertainty obvious rather than burying it in a footnote?

**Relevant system elements.**
- Options touched: AI-only, Intern-only, Employee-only, Contractor-only; Hybrid intern + AI, Hybrid employee + AI, Hybrid contractor + AI, Do not perform task, Defer pending more information.
- Core controls: human review, audit logging, assumption versioning, schema validation, math verification, RBAC, tenant isolation, source citation.
- Risk areas: security risk, vendor risk, hallucination risk, prompt-injection risk.

### 5. Json Contracts

**Purpose.** This section specifies how `JSON contracts` must work inside `/05_data_schema.md` so that the blueprint is implementation-grade rather than merely conceptual.

**Required behavior.**
- Define the owner for JSON contracts and record that owner in the project decision log.
- Describe the exact inputs required for JSON contracts, including units, currency, timestamp, source, and confidence where relevant.
- Describe the exact outputs produced by JSON contracts, including human-readable text and machine-readable fields when applicable.
- State all assumptions used by JSON contracts; assumptions must be configurable rather than hard-coded unless they are pure system constants.
- Identify where JSON contracts touches interns, employees, contractors, AI systems, hybrid workflows, deferral, or the do-not-perform option.
- Specify which parts of JSON contracts are deterministic calculations and which parts may be AI-assisted summaries or estimates.
- Ensure JSON contracts never uses protected characteristics, inferred protected traits, or irrelevant personal information.
- Attach human-review requirements to JSON contracts whenever a recommendation could affect a real person, budget, staffing plan, or external output.
- Require audit logging for material changes, especially assumption edits, recommendation generation, review decisions, overrides, report exports, and outcome records.
- Expose uncertainty for JSON contracts: confidence, low/base/high estimates, stale data warnings, and sensitivity drivers must be visible when material.
- Provide failure behavior for missing information: defer pending more information, lower confidence, block unsafe options, or escalate to the correct reviewer.
- Make sure JSON contracts connects back to expected total cost, expected net value, ROI, risk-adjusted score, and break-even logic when economics are involved.

**Implementation details.**
- Create a typed object or documented artifact for JSON contracts; do not leave it as informal notes.
- Add validation rules so JSON contracts rejects impossible percentages, negative hours, missing units, stale assumptions, and unapproved strategic offsets.
- If JSON contracts uses retrieved context, require document-level permissions, citations, stale-source detection, and conflict-resolution behavior.
- If JSON contracts uses an LLM, require a versioned prompt, schema validation, repair behavior, confidence score, and Critic/Verifier review for recommendation-critical output.
- If JSON contracts affects costs, separate cash costs from strategic offsets such as learning value and talent-pipeline value.
- If JSON contracts affects deadlines, model probability of missing the deadline and business cost of delay instead of using vague urgency labels.
- If JSON contracts affects quality, model expected quality, error probability, review burden, rework cost, and late-detection probability.
- If JSON contracts affects AI use, model API usage, tool calls, orchestration, setup, retrieval, evaluation, maintenance, monitoring, privacy, and security risk.
- If JSON contracts affects interns, model wage, burden, onboarding, training, supervision, ramp-up, rework, equipment, licenses, mentor time, and learning value.
- If JSON contracts affects contractors, model procurement, onboarding, vendor management, security review, IP risk, availability risk, and contract rate.
- If JSON contracts affects employees, model fully loaded hourly cost, context switching, opportunity cost, domain knowledge advantage, speed, and quality.
- Provide examples for JSON contracts using placeholder values clearly marked as configurable assumptions.

**Validation and review checklist.**
- Can a reviewer reconstruct how JSON contracts influenced the recommendation?
- Are all assumptions for JSON contracts visible and editable by authorized users?
- Is there a hard block if JSON contracts introduces protected-characteristic data or automated hiring behavior?
- Does JSON contracts generate an audit event when changed or used in a recommendation?
- Does JSON contracts have a fallback state when required data is missing?
- Does JSON contracts include sensitivity analysis when it materially changes the ranking?
- Does JSON contracts preserve the separation between task economics and individual hiring decisions?
- Does JSON contracts make uncertainty obvious rather than burying it in a footnote?

**Relevant system elements.**
- Options touched: AI-only, Intern-only, Employee-only, Contractor-only; Hybrid intern + AI, Hybrid employee + AI, Hybrid contractor + AI, Do not perform task, Defer pending more information.
- Core controls: human review, audit logging, assumption versioning, schema validation, math verification, RBAC, tenant isolation, source citation.
- Risk areas: vendor risk, hallucination risk, prompt-injection risk, stale-assumption risk.

### 6. Audit Trail Schema

**Purpose.** This section specifies how `audit trail schema` must work inside `/05_data_schema.md` so that the blueprint is implementation-grade rather than merely conceptual.

**Required behavior.**
- Define the owner for audit trail schema and record that owner in the project decision log.
- Describe the exact inputs required for audit trail schema, including units, currency, timestamp, source, and confidence where relevant.
- Describe the exact outputs produced by audit trail schema, including human-readable text and machine-readable fields when applicable.
- State all assumptions used by audit trail schema; assumptions must be configurable rather than hard-coded unless they are pure system constants.
- Identify where audit trail schema touches interns, employees, contractors, AI systems, hybrid workflows, deferral, or the do-not-perform option.
- Specify which parts of audit trail schema are deterministic calculations and which parts may be AI-assisted summaries or estimates.
- Ensure audit trail schema never uses protected characteristics, inferred protected traits, or irrelevant personal information.
- Attach human-review requirements to audit trail schema whenever a recommendation could affect a real person, budget, staffing plan, or external output.
- Require audit logging for material changes, especially assumption edits, recommendation generation, review decisions, overrides, report exports, and outcome records.
- Expose uncertainty for audit trail schema: confidence, low/base/high estimates, stale data warnings, and sensitivity drivers must be visible when material.
- Provide failure behavior for missing information: defer pending more information, lower confidence, block unsafe options, or escalate to the correct reviewer.
- Make sure audit trail schema connects back to expected total cost, expected net value, ROI, risk-adjusted score, and break-even logic when economics are involved.

**Implementation details.**
- Create a typed object or documented artifact for audit trail schema; do not leave it as informal notes.
- Add validation rules so audit trail schema rejects impossible percentages, negative hours, missing units, stale assumptions, and unapproved strategic offsets.
- If audit trail schema uses retrieved context, require document-level permissions, citations, stale-source detection, and conflict-resolution behavior.
- If audit trail schema uses an LLM, require a versioned prompt, schema validation, repair behavior, confidence score, and Critic/Verifier review for recommendation-critical output.
- If audit trail schema affects costs, separate cash costs from strategic offsets such as learning value and talent-pipeline value.
- If audit trail schema affects deadlines, model probability of missing the deadline and business cost of delay instead of using vague urgency labels.
- If audit trail schema affects quality, model expected quality, error probability, review burden, rework cost, and late-detection probability.
- If audit trail schema affects AI use, model API usage, tool calls, orchestration, setup, retrieval, evaluation, maintenance, monitoring, privacy, and security risk.
- If audit trail schema affects interns, model wage, burden, onboarding, training, supervision, ramp-up, rework, equipment, licenses, mentor time, and learning value.
- If audit trail schema affects contractors, model procurement, onboarding, vendor management, security review, IP risk, availability risk, and contract rate.
- If audit trail schema affects employees, model fully loaded hourly cost, context switching, opportunity cost, domain knowledge advantage, speed, and quality.
- Provide examples for audit trail schema using placeholder values clearly marked as configurable assumptions.

**Validation and review checklist.**
- Can a reviewer reconstruct how audit trail schema influenced the recommendation?
- Are all assumptions for audit trail schema visible and editable by authorized users?
- Is there a hard block if audit trail schema introduces protected-characteristic data or automated hiring behavior?
- Does audit trail schema generate an audit event when changed or used in a recommendation?
- Does audit trail schema have a fallback state when required data is missing?
- Does audit trail schema include sensitivity analysis when it materially changes the ranking?
- Does audit trail schema preserve the separation between task economics and individual hiring decisions?
- Does audit trail schema make uncertainty obvious rather than burying it in a footnote?

**Relevant system elements.**
- Options touched: AI-only, Intern-only, Employee-only, Contractor-only; Hybrid intern + AI, Hybrid employee + AI, Hybrid contractor + AI, Do not perform task, Defer pending more information.
- Core controls: human review, audit logging, assumption versioning, schema validation, math verification, RBAC, tenant isolation, source citation.
- Risk areas: hallucination risk, prompt-injection risk, stale-assumption risk, rubber-stamping risk.

### 7. Recommendation Schema

**Purpose.** This section specifies how `recommendation schema` must work inside `/05_data_schema.md` so that the blueprint is implementation-grade rather than merely conceptual.

**Required behavior.**
- Define the owner for recommendation schema and record that owner in the project decision log.
- Describe the exact inputs required for recommendation schema, including units, currency, timestamp, source, and confidence where relevant.
- Describe the exact outputs produced by recommendation schema, including human-readable text and machine-readable fields when applicable.
- State all assumptions used by recommendation schema; assumptions must be configurable rather than hard-coded unless they are pure system constants.
- Identify where recommendation schema touches interns, employees, contractors, AI systems, hybrid workflows, deferral, or the do-not-perform option.
- Specify which parts of recommendation schema are deterministic calculations and which parts may be AI-assisted summaries or estimates.
- Ensure recommendation schema never uses protected characteristics, inferred protected traits, or irrelevant personal information.
- Attach human-review requirements to recommendation schema whenever a recommendation could affect a real person, budget, staffing plan, or external output.
- Require audit logging for material changes, especially assumption edits, recommendation generation, review decisions, overrides, report exports, and outcome records.
- Expose uncertainty for recommendation schema: confidence, low/base/high estimates, stale data warnings, and sensitivity drivers must be visible when material.
- Provide failure behavior for missing information: defer pending more information, lower confidence, block unsafe options, or escalate to the correct reviewer.
- Make sure recommendation schema connects back to expected total cost, expected net value, ROI, risk-adjusted score, and break-even logic when economics are involved.

**Implementation details.**
- Create a typed object or documented artifact for recommendation schema; do not leave it as informal notes.
- Add validation rules so recommendation schema rejects impossible percentages, negative hours, missing units, stale assumptions, and unapproved strategic offsets.
- If recommendation schema uses retrieved context, require document-level permissions, citations, stale-source detection, and conflict-resolution behavior.
- If recommendation schema uses an LLM, require a versioned prompt, schema validation, repair behavior, confidence score, and Critic/Verifier review for recommendation-critical output.
- If recommendation schema affects costs, separate cash costs from strategic offsets such as learning value and talent-pipeline value.
- If recommendation schema affects deadlines, model probability of missing the deadline and business cost of delay instead of using vague urgency labels.
- If recommendation schema affects quality, model expected quality, error probability, review burden, rework cost, and late-detection probability.
- If recommendation schema affects AI use, model API usage, tool calls, orchestration, setup, retrieval, evaluation, maintenance, monitoring, privacy, and security risk.
- If recommendation schema affects interns, model wage, burden, onboarding, training, supervision, ramp-up, rework, equipment, licenses, mentor time, and learning value.
- If recommendation schema affects contractors, model procurement, onboarding, vendor management, security review, IP risk, availability risk, and contract rate.
- If recommendation schema affects employees, model fully loaded hourly cost, context switching, opportunity cost, domain knowledge advantage, speed, and quality.
- Provide examples for recommendation schema using placeholder values clearly marked as configurable assumptions.

**Validation and review checklist.**
- Can a reviewer reconstruct how recommendation schema influenced the recommendation?
- Are all assumptions for recommendation schema visible and editable by authorized users?
- Is there a hard block if recommendation schema introduces protected-characteristic data or automated hiring behavior?
- Does recommendation schema generate an audit event when changed or used in a recommendation?
- Does recommendation schema have a fallback state when required data is missing?
- Does recommendation schema include sensitivity analysis when it materially changes the ranking?
- Does recommendation schema preserve the separation between task economics and individual hiring decisions?
- Does recommendation schema make uncertainty obvious rather than burying it in a footnote?

**Relevant system elements.**
- Options touched: AI-only, Intern-only, Employee-only, Contractor-only; Hybrid intern + AI, Hybrid employee + AI, Hybrid contractor + AI, Do not perform task, Defer pending more information.
- Core controls: human review, audit logging, assumption versioning, schema validation, math verification, RBAC, tenant isolation, source citation.
- Risk areas: prompt-injection risk, stale-assumption risk, rubber-stamping risk, supervision-underestimate risk.

### 8. Outcome Schema

**Purpose.** This section specifies how `outcome schema` must work inside `/05_data_schema.md` so that the blueprint is implementation-grade rather than merely conceptual.

**Required behavior.**
- Define the owner for outcome schema and record that owner in the project decision log.
- Describe the exact inputs required for outcome schema, including units, currency, timestamp, source, and confidence where relevant.
- Describe the exact outputs produced by outcome schema, including human-readable text and machine-readable fields when applicable.
- State all assumptions used by outcome schema; assumptions must be configurable rather than hard-coded unless they are pure system constants.
- Identify where outcome schema touches interns, employees, contractors, AI systems, hybrid workflows, deferral, or the do-not-perform option.
- Specify which parts of outcome schema are deterministic calculations and which parts may be AI-assisted summaries or estimates.
- Ensure outcome schema never uses protected characteristics, inferred protected traits, or irrelevant personal information.
- Attach human-review requirements to outcome schema whenever a recommendation could affect a real person, budget, staffing plan, or external output.
- Require audit logging for material changes, especially assumption edits, recommendation generation, review decisions, overrides, report exports, and outcome records.
- Expose uncertainty for outcome schema: confidence, low/base/high estimates, stale data warnings, and sensitivity drivers must be visible when material.
- Provide failure behavior for missing information: defer pending more information, lower confidence, block unsafe options, or escalate to the correct reviewer.
- Make sure outcome schema connects back to expected total cost, expected net value, ROI, risk-adjusted score, and break-even logic when economics are involved.

**Implementation details.**
- Create a typed object or documented artifact for outcome schema; do not leave it as informal notes.
- Add validation rules so outcome schema rejects impossible percentages, negative hours, missing units, stale assumptions, and unapproved strategic offsets.
- If outcome schema uses retrieved context, require document-level permissions, citations, stale-source detection, and conflict-resolution behavior.
- If outcome schema uses an LLM, require a versioned prompt, schema validation, repair behavior, confidence score, and Critic/Verifier review for recommendation-critical output.
- If outcome schema affects costs, separate cash costs from strategic offsets such as learning value and talent-pipeline value.
- If outcome schema affects deadlines, model probability of missing the deadline and business cost of delay instead of using vague urgency labels.
- If outcome schema affects quality, model expected quality, error probability, review burden, rework cost, and late-detection probability.
- If outcome schema affects AI use, model API usage, tool calls, orchestration, setup, retrieval, evaluation, maintenance, monitoring, privacy, and security risk.
- If outcome schema affects interns, model wage, burden, onboarding, training, supervision, ramp-up, rework, equipment, licenses, mentor time, and learning value.
- If outcome schema affects contractors, model procurement, onboarding, vendor management, security review, IP risk, availability risk, and contract rate.
- If outcome schema affects employees, model fully loaded hourly cost, context switching, opportunity cost, domain knowledge advantage, speed, and quality.
- Provide examples for outcome schema using placeholder values clearly marked as configurable assumptions.

**Validation and review checklist.**
- Can a reviewer reconstruct how outcome schema influenced the recommendation?
- Are all assumptions for outcome schema visible and editable by authorized users?
- Is there a hard block if outcome schema introduces protected-characteristic data or automated hiring behavior?
- Does outcome schema generate an audit event when changed or used in a recommendation?
- Does outcome schema have a fallback state when required data is missing?
- Does outcome schema include sensitivity analysis when it materially changes the ranking?
- Does outcome schema preserve the separation between task economics and individual hiring decisions?
- Does outcome schema make uncertainty obvious rather than burying it in a footnote?

**Relevant system elements.**
- Options touched: AI-only, Intern-only, Employee-only, Contractor-only; Hybrid intern + AI, Hybrid employee + AI, Hybrid contractor + AI, Do not perform task, Defer pending more information.
- Core controls: human review, audit logging, assumption versioning, schema validation, math verification, RBAC, tenant isolation, source citation.
- Risk areas: stale-assumption risk, rubber-stamping risk, supervision-underestimate risk, AI-review-underestimate risk.

### 9. Prompt Version Schema

**Purpose.** This section specifies how `prompt version schema` must work inside `/05_data_schema.md` so that the blueprint is implementation-grade rather than merely conceptual.

**Required behavior.**
- Define the owner for prompt version schema and record that owner in the project decision log.
- Describe the exact inputs required for prompt version schema, including units, currency, timestamp, source, and confidence where relevant.
- Describe the exact outputs produced by prompt version schema, including human-readable text and machine-readable fields when applicable.
- State all assumptions used by prompt version schema; assumptions must be configurable rather than hard-coded unless they are pure system constants.
- Identify where prompt version schema touches interns, employees, contractors, AI systems, hybrid workflows, deferral, or the do-not-perform option.
- Specify which parts of prompt version schema are deterministic calculations and which parts may be AI-assisted summaries or estimates.
- Ensure prompt version schema never uses protected characteristics, inferred protected traits, or irrelevant personal information.
- Attach human-review requirements to prompt version schema whenever a recommendation could affect a real person, budget, staffing plan, or external output.
- Require audit logging for material changes, especially assumption edits, recommendation generation, review decisions, overrides, report exports, and outcome records.
- Expose uncertainty for prompt version schema: confidence, low/base/high estimates, stale data warnings, and sensitivity drivers must be visible when material.
- Provide failure behavior for missing information: defer pending more information, lower confidence, block unsafe options, or escalate to the correct reviewer.
- Make sure prompt version schema connects back to expected total cost, expected net value, ROI, risk-adjusted score, and break-even logic when economics are involved.

**Implementation details.**
- Create a typed object or documented artifact for prompt version schema; do not leave it as informal notes.
- Add validation rules so prompt version schema rejects impossible percentages, negative hours, missing units, stale assumptions, and unapproved strategic offsets.
- If prompt version schema uses retrieved context, require document-level permissions, citations, stale-source detection, and conflict-resolution behavior.
- If prompt version schema uses an LLM, require a versioned prompt, schema validation, repair behavior, confidence score, and Critic/Verifier review for recommendation-critical output.
- If prompt version schema affects costs, separate cash costs from strategic offsets such as learning value and talent-pipeline value.
- If prompt version schema affects deadlines, model probability of missing the deadline and business cost of delay instead of using vague urgency labels.
- If prompt version schema affects quality, model expected quality, error probability, review burden, rework cost, and late-detection probability.
- If prompt version schema affects AI use, model API usage, tool calls, orchestration, setup, retrieval, evaluation, maintenance, monitoring, privacy, and security risk.
- If prompt version schema affects interns, model wage, burden, onboarding, training, supervision, ramp-up, rework, equipment, licenses, mentor time, and learning value.
- If prompt version schema affects contractors, model procurement, onboarding, vendor management, security review, IP risk, availability risk, and contract rate.
- If prompt version schema affects employees, model fully loaded hourly cost, context switching, opportunity cost, domain knowledge advantage, speed, and quality.
- Provide examples for prompt version schema using placeholder values clearly marked as configurable assumptions.

**Validation and review checklist.**
- Can a reviewer reconstruct how prompt version schema influenced the recommendation?
- Are all assumptions for prompt version schema visible and editable by authorized users?
- Is there a hard block if prompt version schema introduces protected-characteristic data or automated hiring behavior?
- Does prompt version schema generate an audit event when changed or used in a recommendation?
- Does prompt version schema have a fallback state when required data is missing?
- Does prompt version schema include sensitivity analysis when it materially changes the ranking?
- Does prompt version schema preserve the separation between task economics and individual hiring decisions?
- Does prompt version schema make uncertainty obvious rather than burying it in a footnote?

**Relevant system elements.**
- Options touched: AI-only, Intern-only, Employee-only, Contractor-only; Hybrid intern + AI, Hybrid employee + AI, Hybrid contractor + AI, Do not perform task, Defer pending more information.
- Core controls: human review, audit logging, assumption versioning, schema validation, math verification, RBAC, tenant isolation, source citation.
- Risk areas: rubber-stamping risk, supervision-underestimate risk, AI-review-underestimate risk, deadline-manipulation risk.

### 10. Retrieved Document Schema

**Purpose.** This section specifies how `retrieved document schema` must work inside `/05_data_schema.md` so that the blueprint is implementation-grade rather than merely conceptual.

**Required behavior.**
- Define the owner for retrieved document schema and record that owner in the project decision log.
- Describe the exact inputs required for retrieved document schema, including units, currency, timestamp, source, and confidence where relevant.
- Describe the exact outputs produced by retrieved document schema, including human-readable text and machine-readable fields when applicable.
- State all assumptions used by retrieved document schema; assumptions must be configurable rather than hard-coded unless they are pure system constants.
- Identify where retrieved document schema touches interns, employees, contractors, AI systems, hybrid workflows, deferral, or the do-not-perform option.
- Specify which parts of retrieved document schema are deterministic calculations and which parts may be AI-assisted summaries or estimates.
- Ensure retrieved document schema never uses protected characteristics, inferred protected traits, or irrelevant personal information.
- Attach human-review requirements to retrieved document schema whenever a recommendation could affect a real person, budget, staffing plan, or external output.
- Require audit logging for material changes, especially assumption edits, recommendation generation, review decisions, overrides, report exports, and outcome records.
- Expose uncertainty for retrieved document schema: confidence, low/base/high estimates, stale data warnings, and sensitivity drivers must be visible when material.
- Provide failure behavior for missing information: defer pending more information, lower confidence, block unsafe options, or escalate to the correct reviewer.
- Make sure retrieved document schema connects back to expected total cost, expected net value, ROI, risk-adjusted score, and break-even logic when economics are involved.

**Implementation details.**
- Create a typed object or documented artifact for retrieved document schema; do not leave it as informal notes.
- Add validation rules so retrieved document schema rejects impossible percentages, negative hours, missing units, stale assumptions, and unapproved strategic offsets.
- If retrieved document schema uses retrieved context, require document-level permissions, citations, stale-source detection, and conflict-resolution behavior.
- If retrieved document schema uses an LLM, require a versioned prompt, schema validation, repair behavior, confidence score, and Critic/Verifier review for recommendation-critical output.
- If retrieved document schema affects costs, separate cash costs from strategic offsets such as learning value and talent-pipeline value.
- If retrieved document schema affects deadlines, model probability of missing the deadline and business cost of delay instead of using vague urgency labels.
- If retrieved document schema affects quality, model expected quality, error probability, review burden, rework cost, and late-detection probability.
- If retrieved document schema affects AI use, model API usage, tool calls, orchestration, setup, retrieval, evaluation, maintenance, monitoring, privacy, and security risk.
- If retrieved document schema affects interns, model wage, burden, onboarding, training, supervision, ramp-up, rework, equipment, licenses, mentor time, and learning value.
- If retrieved document schema affects contractors, model procurement, onboarding, vendor management, security review, IP risk, availability risk, and contract rate.
- If retrieved document schema affects employees, model fully loaded hourly cost, context switching, opportunity cost, domain knowledge advantage, speed, and quality.
- Provide examples for retrieved document schema using placeholder values clearly marked as configurable assumptions.

**Validation and review checklist.**
- Can a reviewer reconstruct how retrieved document schema influenced the recommendation?
- Are all assumptions for retrieved document schema visible and editable by authorized users?
- Is there a hard block if retrieved document schema introduces protected-characteristic data or automated hiring behavior?
- Does retrieved document schema generate an audit event when changed or used in a recommendation?
- Does retrieved document schema have a fallback state when required data is missing?
- Does retrieved document schema include sensitivity analysis when it materially changes the ranking?
- Does retrieved document schema preserve the separation between task economics and individual hiring decisions?
- Does retrieved document schema make uncertainty obvious rather than burying it in a footnote?

**Relevant system elements.**
- Options touched: AI-only, Intern-only, Employee-only, Contractor-only; Hybrid intern + AI, Hybrid employee + AI, Hybrid contractor + AI, Do not perform task, Defer pending more information.
- Core controls: human review, audit logging, assumption versioning, schema validation, math verification, RBAC, tenant isolation, source citation.
- Risk areas: supervision-underestimate risk, AI-review-underestimate risk, deadline-manipulation risk, strategic-value-inflation risk.

### 11. Migration Governance

**Purpose.** This section specifies how `migration governance` must work inside `/05_data_schema.md` so that the blueprint is implementation-grade rather than merely conceptual.

**Required behavior.**
- Define the owner for migration governance and record that owner in the project decision log.
- Describe the exact inputs required for migration governance, including units, currency, timestamp, source, and confidence where relevant.
- Describe the exact outputs produced by migration governance, including human-readable text and machine-readable fields when applicable.
- State all assumptions used by migration governance; assumptions must be configurable rather than hard-coded unless they are pure system constants.
- Identify where migration governance touches interns, employees, contractors, AI systems, hybrid workflows, deferral, or the do-not-perform option.
- Specify which parts of migration governance are deterministic calculations and which parts may be AI-assisted summaries or estimates.
- Ensure migration governance never uses protected characteristics, inferred protected traits, or irrelevant personal information.
- Attach human-review requirements to migration governance whenever a recommendation could affect a real person, budget, staffing plan, or external output.
- Require audit logging for material changes, especially assumption edits, recommendation generation, review decisions, overrides, report exports, and outcome records.
- Expose uncertainty for migration governance: confidence, low/base/high estimates, stale data warnings, and sensitivity drivers must be visible when material.
- Provide failure behavior for missing information: defer pending more information, lower confidence, block unsafe options, or escalate to the correct reviewer.
- Make sure migration governance connects back to expected total cost, expected net value, ROI, risk-adjusted score, and break-even logic when economics are involved.

**Implementation details.**
- Create a typed object or documented artifact for migration governance; do not leave it as informal notes.
- Add validation rules so migration governance rejects impossible percentages, negative hours, missing units, stale assumptions, and unapproved strategic offsets.
- If migration governance uses retrieved context, require document-level permissions, citations, stale-source detection, and conflict-resolution behavior.
- If migration governance uses an LLM, require a versioned prompt, schema validation, repair behavior, confidence score, and Critic/Verifier review for recommendation-critical output.
- If migration governance affects costs, separate cash costs from strategic offsets such as learning value and talent-pipeline value.
- If migration governance affects deadlines, model probability of missing the deadline and business cost of delay instead of using vague urgency labels.
- If migration governance affects quality, model expected quality, error probability, review burden, rework cost, and late-detection probability.
- If migration governance affects AI use, model API usage, tool calls, orchestration, setup, retrieval, evaluation, maintenance, monitoring, privacy, and security risk.
- If migration governance affects interns, model wage, burden, onboarding, training, supervision, ramp-up, rework, equipment, licenses, mentor time, and learning value.
- If migration governance affects contractors, model procurement, onboarding, vendor management, security review, IP risk, availability risk, and contract rate.
- If migration governance affects employees, model fully loaded hourly cost, context switching, opportunity cost, domain knowledge advantage, speed, and quality.
- Provide examples for migration governance using placeholder values clearly marked as configurable assumptions.

**Validation and review checklist.**
- Can a reviewer reconstruct how migration governance influenced the recommendation?
- Are all assumptions for migration governance visible and editable by authorized users?
- Is there a hard block if migration governance introduces protected-characteristic data or automated hiring behavior?
- Does migration governance generate an audit event when changed or used in a recommendation?
- Does migration governance have a fallback state when required data is missing?
- Does migration governance include sensitivity analysis when it materially changes the ranking?
- Does migration governance preserve the separation between task economics and individual hiring decisions?
- Does migration governance make uncertainty obvious rather than burying it in a footnote?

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

- `/05_data_schema.md` identifies owners and reviewers for every material decision.
- `/05_data_schema.md` makes human-review gates impossible to miss.
- `/05_data_schema.md` separates deterministic calculation from AI-generated explanation.
- `/05_data_schema.md` includes enough detail to create implementation tickets.
- `/05_data_schema.md` includes enough detail to create tests and acceptance criteria.
- `/05_data_schema.md` includes enough detail for legal, finance, security, and AI reviewers to inspect the design.
- `/05_data_schema.md` preserves the non-negotiable rule that the system is decision support, not automated hiring.

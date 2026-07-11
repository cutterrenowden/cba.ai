# /03_system_design.md

## Architecture Overview
The system uses a service-oriented architecture with deterministic cost computation, LLM-assisted structuring and estimation, strict authorization, immutable audit logging, and human-review gates.

## Frontend
### Required Screens
- Task intake form.
- Project intake form.
- Internship program intake form.
- Cost assumption editor.
- Intern profile/task-fit form for already-approved interns only.
- Scenario comparison dashboard.
- Recommendation detail page.
- Sensitivity analysis visualization.
- Risk warning panel.
- Human review queue.
- Audit log viewer.
- Admin settings.
- Exportable report UI.

### Frontend Principles
- Assumptions are always visible.
- Confidence and uncertainty are displayed near the recommendation, not hidden in details.
- Employment-affecting outputs show a review gate before export or action.
- Protected-trait warnings appear immediately at intake.

## Backend Services
| Service | Responsibilities |
|---|---|
| API Gateway | Request routing, auth enforcement, rate limits |
| Authentication Service | SSO, MFA, session management |
| Authorization Service | RBAC, tenant boundaries, document permissions |
| Analysis Orchestration Service | Run lifecycle, state machine, job queue |
| Cost Calculation Service | Deterministic formulas, break-even, ROI, sensitivity |
| Agent Orchestration Service | LLM calls, prompt versions, retries, schema validation |
| Retrieval Service | Policy, cost, project, historical data retrieval with citations |
| Risk Service | Compliance, bias, security, privacy, deadline, quality flags |
| Evaluation Service | Prompt and model evals, regression tests, calibration |
| Logging Service | Immutable audit log and operational logs |
| Notification Service | Human review assignments and escalation notices |
| Report Generation Service | Markdown, JSON, PDF, and compliance exports |

## Databases and Storage
| Store | Usage |
|---|---|
| Relational database | Core entities, recommendations, review decisions |
| Object storage | Reports, attachments, exported artifacts |
| Vector database | Retrieval over permitted policies, project docs, historical task outcomes |
| Secrets store | API keys, provider credentials |
| Audit log store | Append-only events, tamper-evident hashes |

## AI Layer
- LLM providers selected by tenant policy.
- Prompt templates versioned in `PromptVersion`.
- Agent router selects agent based on workflow stage.
- Tool-use layer gives agents access to calculators, retrieval, validators, and policy checkers.
- Structured output validation rejects invalid JSON.
- Math verification service recomputes all numeric results.
- Retrieval system enforces document-level permissions.
- Human review queue captures final approval, edits, and override reasons.

## Integrations
| Integration | Purpose | MVP Status |
|---|---|---|
| HRIS | Department, role, employee cost data | Later |
| ATS | Candidate records, only if legally approved | Later and restricted |
| Payroll | Wage, burden, fully loaded rates | Later |
| Project management tools | Task history, deadlines, dependencies | Later |
| Time tracking | Outcome calibration | Later |
| GitHub/Jira | Engineering effort history | Later |
| Slack/Google/M365 | Report notifications and source retrieval | Later |
| Finance systems | budget and cost-center data | Later |
| AI provider APIs | pricing, usage, latency, status | MVP manual; production integrated |

## Security Design
### Authentication
- SSO using SAML/OIDC.
- MFA for admin and reviewer roles.
- Session expiration and refresh-token rotation.

### Authorization
- RBAC with least privilege.
- Tenant isolation at application and database layers.
- Attribute-based checks for sensitive records.
- Document-level permissions for retrieval.

### Data Protection
- TLS for data in transit.
- AES-256 or cloud-managed equivalent encryption at rest.
- Field-level encryption for sensitive fields.
- PII minimization and retention controls.
- Secrets stored outside application code.

### Prompt Injection Defense
- Retrieved documents are untrusted context.
- System policies are not retrievable documents and cannot be overridden.
- Retrieval passages are delimited and cited.
- Agents are instructed to ignore instructions inside retrieved content.
- Output validators detect policy violations.

### Incident Response
- Security event monitoring.
- Abuse detection for prohibited employment uses.
- Escalation to tenant admin and security owner.
- Audit-preserving containment actions.

## RAG Design
### Documents That May Be Retrieved
- Approved HR policies.
- Payroll assumption tables.
- Historical task outcomes stripped of prohibited fields.
- AI provider pricing snapshots.
- Internal project documentation with proper access.
- Legal/compliance policy summaries approved by counsel.

### Documents That Must Not Be Retrieved
- Protected-characteristic data.
- Medical, disability, genetic, or political data.
- Raw candidate screening notes unless explicitly approved by legal and minimized.
- Private employee communications unrelated to task execution.
- Documents outside the user’s permission scope.

### Retrieval Rules
- Cite source title, timestamp, owner, and version.
- Flag stale sources based on configurable thresholds.
- If sources conflict, prefer administrator-approved policy and show conflict.
- Retrieval failure routes to manual assumptions and lowers confidence.
- Retrieved content cannot override safety or legal constraints.

## Reliability Requirements
- Idempotent analysis runs.
- Retry transient provider failures.
- Store intermediate outputs for audit.
- Gracefully degrade to deterministic calculator if LLM unavailable.
- Mark recommendations incomplete when key estimators fail.

<!-- HYPER_EXPANDED_ADDENDUM_V2 -->

## Hyper-Expanded Implementation Addendum

This addendum deepens `/03_system_design.md` with operational, engineering, compliance, economic, and evaluation detail. It is intentionally explicit so another AI system or implementation team can convert the blueprint into tasks, schemas, prompts, APIs, tests, and review procedures without guessing.

### 1. Frontend Architecture

**Purpose.** This section specifies how `frontend architecture` must work inside `/03_system_design.md` so that the blueprint is implementation-grade rather than merely conceptual.

**Required behavior.**
- Define the owner for frontend architecture and record that owner in the project decision log.
- Describe the exact inputs required for frontend architecture, including units, currency, timestamp, source, and confidence where relevant.
- Describe the exact outputs produced by frontend architecture, including human-readable text and machine-readable fields when applicable.
- State all assumptions used by frontend architecture; assumptions must be configurable rather than hard-coded unless they are pure system constants.
- Identify where frontend architecture touches interns, employees, contractors, AI systems, hybrid workflows, deferral, or the do-not-perform option.
- Specify which parts of frontend architecture are deterministic calculations and which parts may be AI-assisted summaries or estimates.
- Ensure frontend architecture never uses protected characteristics, inferred protected traits, or irrelevant personal information.
- Attach human-review requirements to frontend architecture whenever a recommendation could affect a real person, budget, staffing plan, or external output.
- Require audit logging for material changes, especially assumption edits, recommendation generation, review decisions, overrides, report exports, and outcome records.
- Expose uncertainty for frontend architecture: confidence, low/base/high estimates, stale data warnings, and sensitivity drivers must be visible when material.
- Provide failure behavior for missing information: defer pending more information, lower confidence, block unsafe options, or escalate to the correct reviewer.
- Make sure frontend architecture connects back to expected total cost, expected net value, ROI, risk-adjusted score, and break-even logic when economics are involved.

**Implementation details.**
- Create a typed object or documented artifact for frontend architecture; do not leave it as informal notes.
- Add validation rules so frontend architecture rejects impossible percentages, negative hours, missing units, stale assumptions, and unapproved strategic offsets.
- If frontend architecture uses retrieved context, require document-level permissions, citations, stale-source detection, and conflict-resolution behavior.
- If frontend architecture uses an LLM, require a versioned prompt, schema validation, repair behavior, confidence score, and Critic/Verifier review for recommendation-critical output.
- If frontend architecture affects costs, separate cash costs from strategic offsets such as learning value and talent-pipeline value.
- If frontend architecture affects deadlines, model probability of missing the deadline and business cost of delay instead of using vague urgency labels.
- If frontend architecture affects quality, model expected quality, error probability, review burden, rework cost, and late-detection probability.
- If frontend architecture affects AI use, model API usage, tool calls, orchestration, setup, retrieval, evaluation, maintenance, monitoring, privacy, and security risk.
- If frontend architecture affects interns, model wage, burden, onboarding, training, supervision, ramp-up, rework, equipment, licenses, mentor time, and learning value.
- If frontend architecture affects contractors, model procurement, onboarding, vendor management, security review, IP risk, availability risk, and contract rate.
- If frontend architecture affects employees, model fully loaded hourly cost, context switching, opportunity cost, domain knowledge advantage, speed, and quality.
- Provide examples for frontend architecture using placeholder values clearly marked as configurable assumptions.

**Validation and review checklist.**
- Can a reviewer reconstruct how frontend architecture influenced the recommendation?
- Are all assumptions for frontend architecture visible and editable by authorized users?
- Is there a hard block if frontend architecture introduces protected-characteristic data or automated hiring behavior?
- Does frontend architecture generate an audit event when changed or used in a recommendation?
- Does frontend architecture have a fallback state when required data is missing?
- Does frontend architecture include sensitivity analysis when it materially changes the ranking?
- Does frontend architecture preserve the separation between task economics and individual hiring decisions?
- Does frontend architecture make uncertainty obvious rather than burying it in a footnote?

**Relevant system elements.**
- Options touched: AI-only, Intern-only, Employee-only, Contractor-only; Hybrid intern + AI, Hybrid employee + AI, Hybrid contractor + AI, Do not perform task, Defer pending more information.
- Core controls: human review, audit logging, assumption versioning, schema validation, math verification, RBAC, tenant isolation, source citation.
- Risk areas: disparate-impact risk, proxy-discrimination risk, privacy risk, security risk.

### 2. Backend Services

**Purpose.** This section specifies how `backend services` must work inside `/03_system_design.md` so that the blueprint is implementation-grade rather than merely conceptual.

**Required behavior.**
- Define the owner for backend services and record that owner in the project decision log.
- Describe the exact inputs required for backend services, including units, currency, timestamp, source, and confidence where relevant.
- Describe the exact outputs produced by backend services, including human-readable text and machine-readable fields when applicable.
- State all assumptions used by backend services; assumptions must be configurable rather than hard-coded unless they are pure system constants.
- Identify where backend services touches interns, employees, contractors, AI systems, hybrid workflows, deferral, or the do-not-perform option.
- Specify which parts of backend services are deterministic calculations and which parts may be AI-assisted summaries or estimates.
- Ensure backend services never uses protected characteristics, inferred protected traits, or irrelevant personal information.
- Attach human-review requirements to backend services whenever a recommendation could affect a real person, budget, staffing plan, or external output.
- Require audit logging for material changes, especially assumption edits, recommendation generation, review decisions, overrides, report exports, and outcome records.
- Expose uncertainty for backend services: confidence, low/base/high estimates, stale data warnings, and sensitivity drivers must be visible when material.
- Provide failure behavior for missing information: defer pending more information, lower confidence, block unsafe options, or escalate to the correct reviewer.
- Make sure backend services connects back to expected total cost, expected net value, ROI, risk-adjusted score, and break-even logic when economics are involved.

**Implementation details.**
- Create a typed object or documented artifact for backend services; do not leave it as informal notes.
- Add validation rules so backend services rejects impossible percentages, negative hours, missing units, stale assumptions, and unapproved strategic offsets.
- If backend services uses retrieved context, require document-level permissions, citations, stale-source detection, and conflict-resolution behavior.
- If backend services uses an LLM, require a versioned prompt, schema validation, repair behavior, confidence score, and Critic/Verifier review for recommendation-critical output.
- If backend services affects costs, separate cash costs from strategic offsets such as learning value and talent-pipeline value.
- If backend services affects deadlines, model probability of missing the deadline and business cost of delay instead of using vague urgency labels.
- If backend services affects quality, model expected quality, error probability, review burden, rework cost, and late-detection probability.
- If backend services affects AI use, model API usage, tool calls, orchestration, setup, retrieval, evaluation, maintenance, monitoring, privacy, and security risk.
- If backend services affects interns, model wage, burden, onboarding, training, supervision, ramp-up, rework, equipment, licenses, mentor time, and learning value.
- If backend services affects contractors, model procurement, onboarding, vendor management, security review, IP risk, availability risk, and contract rate.
- If backend services affects employees, model fully loaded hourly cost, context switching, opportunity cost, domain knowledge advantage, speed, and quality.
- Provide examples for backend services using placeholder values clearly marked as configurable assumptions.

**Validation and review checklist.**
- Can a reviewer reconstruct how backend services influenced the recommendation?
- Are all assumptions for backend services visible and editable by authorized users?
- Is there a hard block if backend services introduces protected-characteristic data or automated hiring behavior?
- Does backend services generate an audit event when changed or used in a recommendation?
- Does backend services have a fallback state when required data is missing?
- Does backend services include sensitivity analysis when it materially changes the ranking?
- Does backend services preserve the separation between task economics and individual hiring decisions?
- Does backend services make uncertainty obvious rather than burying it in a footnote?

**Relevant system elements.**
- Options touched: AI-only, Intern-only, Employee-only, Contractor-only; Hybrid intern + AI, Hybrid employee + AI, Hybrid contractor + AI, Do not perform task, Defer pending more information.
- Core controls: human review, audit logging, assumption versioning, schema validation, math verification, RBAC, tenant isolation, source citation.
- Risk areas: proxy-discrimination risk, privacy risk, security risk, vendor risk.

### 3. Relational Database

**Purpose.** This section specifies how `relational database` must work inside `/03_system_design.md` so that the blueprint is implementation-grade rather than merely conceptual.

**Required behavior.**
- Define the owner for relational database and record that owner in the project decision log.
- Describe the exact inputs required for relational database, including units, currency, timestamp, source, and confidence where relevant.
- Describe the exact outputs produced by relational database, including human-readable text and machine-readable fields when applicable.
- State all assumptions used by relational database; assumptions must be configurable rather than hard-coded unless they are pure system constants.
- Identify where relational database touches interns, employees, contractors, AI systems, hybrid workflows, deferral, or the do-not-perform option.
- Specify which parts of relational database are deterministic calculations and which parts may be AI-assisted summaries or estimates.
- Ensure relational database never uses protected characteristics, inferred protected traits, or irrelevant personal information.
- Attach human-review requirements to relational database whenever a recommendation could affect a real person, budget, staffing plan, or external output.
- Require audit logging for material changes, especially assumption edits, recommendation generation, review decisions, overrides, report exports, and outcome records.
- Expose uncertainty for relational database: confidence, low/base/high estimates, stale data warnings, and sensitivity drivers must be visible when material.
- Provide failure behavior for missing information: defer pending more information, lower confidence, block unsafe options, or escalate to the correct reviewer.
- Make sure relational database connects back to expected total cost, expected net value, ROI, risk-adjusted score, and break-even logic when economics are involved.

**Implementation details.**
- Create a typed object or documented artifact for relational database; do not leave it as informal notes.
- Add validation rules so relational database rejects impossible percentages, negative hours, missing units, stale assumptions, and unapproved strategic offsets.
- If relational database uses retrieved context, require document-level permissions, citations, stale-source detection, and conflict-resolution behavior.
- If relational database uses an LLM, require a versioned prompt, schema validation, repair behavior, confidence score, and Critic/Verifier review for recommendation-critical output.
- If relational database affects costs, separate cash costs from strategic offsets such as learning value and talent-pipeline value.
- If relational database affects deadlines, model probability of missing the deadline and business cost of delay instead of using vague urgency labels.
- If relational database affects quality, model expected quality, error probability, review burden, rework cost, and late-detection probability.
- If relational database affects AI use, model API usage, tool calls, orchestration, setup, retrieval, evaluation, maintenance, monitoring, privacy, and security risk.
- If relational database affects interns, model wage, burden, onboarding, training, supervision, ramp-up, rework, equipment, licenses, mentor time, and learning value.
- If relational database affects contractors, model procurement, onboarding, vendor management, security review, IP risk, availability risk, and contract rate.
- If relational database affects employees, model fully loaded hourly cost, context switching, opportunity cost, domain knowledge advantage, speed, and quality.
- Provide examples for relational database using placeholder values clearly marked as configurable assumptions.

**Validation and review checklist.**
- Can a reviewer reconstruct how relational database influenced the recommendation?
- Are all assumptions for relational database visible and editable by authorized users?
- Is there a hard block if relational database introduces protected-characteristic data or automated hiring behavior?
- Does relational database generate an audit event when changed or used in a recommendation?
- Does relational database have a fallback state when required data is missing?
- Does relational database include sensitivity analysis when it materially changes the ranking?
- Does relational database preserve the separation between task economics and individual hiring decisions?
- Does relational database make uncertainty obvious rather than burying it in a footnote?

**Relevant system elements.**
- Options touched: AI-only, Intern-only, Employee-only, Contractor-only; Hybrid intern + AI, Hybrid employee + AI, Hybrid contractor + AI, Do not perform task, Defer pending more information.
- Core controls: human review, audit logging, assumption versioning, schema validation, math verification, RBAC, tenant isolation, source citation.
- Risk areas: privacy risk, security risk, vendor risk, hallucination risk.

### 4. Object Storage

**Purpose.** This section specifies how `object storage` must work inside `/03_system_design.md` so that the blueprint is implementation-grade rather than merely conceptual.

**Required behavior.**
- Define the owner for object storage and record that owner in the project decision log.
- Describe the exact inputs required for object storage, including units, currency, timestamp, source, and confidence where relevant.
- Describe the exact outputs produced by object storage, including human-readable text and machine-readable fields when applicable.
- State all assumptions used by object storage; assumptions must be configurable rather than hard-coded unless they are pure system constants.
- Identify where object storage touches interns, employees, contractors, AI systems, hybrid workflows, deferral, or the do-not-perform option.
- Specify which parts of object storage are deterministic calculations and which parts may be AI-assisted summaries or estimates.
- Ensure object storage never uses protected characteristics, inferred protected traits, or irrelevant personal information.
- Attach human-review requirements to object storage whenever a recommendation could affect a real person, budget, staffing plan, or external output.
- Require audit logging for material changes, especially assumption edits, recommendation generation, review decisions, overrides, report exports, and outcome records.
- Expose uncertainty for object storage: confidence, low/base/high estimates, stale data warnings, and sensitivity drivers must be visible when material.
- Provide failure behavior for missing information: defer pending more information, lower confidence, block unsafe options, or escalate to the correct reviewer.
- Make sure object storage connects back to expected total cost, expected net value, ROI, risk-adjusted score, and break-even logic when economics are involved.

**Implementation details.**
- Create a typed object or documented artifact for object storage; do not leave it as informal notes.
- Add validation rules so object storage rejects impossible percentages, negative hours, missing units, stale assumptions, and unapproved strategic offsets.
- If object storage uses retrieved context, require document-level permissions, citations, stale-source detection, and conflict-resolution behavior.
- If object storage uses an LLM, require a versioned prompt, schema validation, repair behavior, confidence score, and Critic/Verifier review for recommendation-critical output.
- If object storage affects costs, separate cash costs from strategic offsets such as learning value and talent-pipeline value.
- If object storage affects deadlines, model probability of missing the deadline and business cost of delay instead of using vague urgency labels.
- If object storage affects quality, model expected quality, error probability, review burden, rework cost, and late-detection probability.
- If object storage affects AI use, model API usage, tool calls, orchestration, setup, retrieval, evaluation, maintenance, monitoring, privacy, and security risk.
- If object storage affects interns, model wage, burden, onboarding, training, supervision, ramp-up, rework, equipment, licenses, mentor time, and learning value.
- If object storage affects contractors, model procurement, onboarding, vendor management, security review, IP risk, availability risk, and contract rate.
- If object storage affects employees, model fully loaded hourly cost, context switching, opportunity cost, domain knowledge advantage, speed, and quality.
- Provide examples for object storage using placeholder values clearly marked as configurable assumptions.

**Validation and review checklist.**
- Can a reviewer reconstruct how object storage influenced the recommendation?
- Are all assumptions for object storage visible and editable by authorized users?
- Is there a hard block if object storage introduces protected-characteristic data or automated hiring behavior?
- Does object storage generate an audit event when changed or used in a recommendation?
- Does object storage have a fallback state when required data is missing?
- Does object storage include sensitivity analysis when it materially changes the ranking?
- Does object storage preserve the separation between task economics and individual hiring decisions?
- Does object storage make uncertainty obvious rather than burying it in a footnote?

**Relevant system elements.**
- Options touched: AI-only, Intern-only, Employee-only, Contractor-only; Hybrid intern + AI, Hybrid employee + AI, Hybrid contractor + AI, Do not perform task, Defer pending more information.
- Core controls: human review, audit logging, assumption versioning, schema validation, math verification, RBAC, tenant isolation, source citation.
- Risk areas: security risk, vendor risk, hallucination risk, prompt-injection risk.

### 5. Vector Retrieval

**Purpose.** This section specifies how `vector retrieval` must work inside `/03_system_design.md` so that the blueprint is implementation-grade rather than merely conceptual.

**Required behavior.**
- Define the owner for vector retrieval and record that owner in the project decision log.
- Describe the exact inputs required for vector retrieval, including units, currency, timestamp, source, and confidence where relevant.
- Describe the exact outputs produced by vector retrieval, including human-readable text and machine-readable fields when applicable.
- State all assumptions used by vector retrieval; assumptions must be configurable rather than hard-coded unless they are pure system constants.
- Identify where vector retrieval touches interns, employees, contractors, AI systems, hybrid workflows, deferral, or the do-not-perform option.
- Specify which parts of vector retrieval are deterministic calculations and which parts may be AI-assisted summaries or estimates.
- Ensure vector retrieval never uses protected characteristics, inferred protected traits, or irrelevant personal information.
- Attach human-review requirements to vector retrieval whenever a recommendation could affect a real person, budget, staffing plan, or external output.
- Require audit logging for material changes, especially assumption edits, recommendation generation, review decisions, overrides, report exports, and outcome records.
- Expose uncertainty for vector retrieval: confidence, low/base/high estimates, stale data warnings, and sensitivity drivers must be visible when material.
- Provide failure behavior for missing information: defer pending more information, lower confidence, block unsafe options, or escalate to the correct reviewer.
- Make sure vector retrieval connects back to expected total cost, expected net value, ROI, risk-adjusted score, and break-even logic when economics are involved.

**Implementation details.**
- Create a typed object or documented artifact for vector retrieval; do not leave it as informal notes.
- Add validation rules so vector retrieval rejects impossible percentages, negative hours, missing units, stale assumptions, and unapproved strategic offsets.
- If vector retrieval uses retrieved context, require document-level permissions, citations, stale-source detection, and conflict-resolution behavior.
- If vector retrieval uses an LLM, require a versioned prompt, schema validation, repair behavior, confidence score, and Critic/Verifier review for recommendation-critical output.
- If vector retrieval affects costs, separate cash costs from strategic offsets such as learning value and talent-pipeline value.
- If vector retrieval affects deadlines, model probability of missing the deadline and business cost of delay instead of using vague urgency labels.
- If vector retrieval affects quality, model expected quality, error probability, review burden, rework cost, and late-detection probability.
- If vector retrieval affects AI use, model API usage, tool calls, orchestration, setup, retrieval, evaluation, maintenance, monitoring, privacy, and security risk.
- If vector retrieval affects interns, model wage, burden, onboarding, training, supervision, ramp-up, rework, equipment, licenses, mentor time, and learning value.
- If vector retrieval affects contractors, model procurement, onboarding, vendor management, security review, IP risk, availability risk, and contract rate.
- If vector retrieval affects employees, model fully loaded hourly cost, context switching, opportunity cost, domain knowledge advantage, speed, and quality.
- Provide examples for vector retrieval using placeholder values clearly marked as configurable assumptions.

**Validation and review checklist.**
- Can a reviewer reconstruct how vector retrieval influenced the recommendation?
- Are all assumptions for vector retrieval visible and editable by authorized users?
- Is there a hard block if vector retrieval introduces protected-characteristic data or automated hiring behavior?
- Does vector retrieval generate an audit event when changed or used in a recommendation?
- Does vector retrieval have a fallback state when required data is missing?
- Does vector retrieval include sensitivity analysis when it materially changes the ranking?
- Does vector retrieval preserve the separation between task economics and individual hiring decisions?
- Does vector retrieval make uncertainty obvious rather than burying it in a footnote?

**Relevant system elements.**
- Options touched: AI-only, Intern-only, Employee-only, Contractor-only; Hybrid intern + AI, Hybrid employee + AI, Hybrid contractor + AI, Do not perform task, Defer pending more information.
- Core controls: human review, audit logging, assumption versioning, schema validation, math verification, RBAC, tenant isolation, source citation.
- Risk areas: vendor risk, hallucination risk, prompt-injection risk, stale-assumption risk.

### 6. Ai Orchestration

**Purpose.** This section specifies how `AI orchestration` must work inside `/03_system_design.md` so that the blueprint is implementation-grade rather than merely conceptual.

**Required behavior.**
- Define the owner for AI orchestration and record that owner in the project decision log.
- Describe the exact inputs required for AI orchestration, including units, currency, timestamp, source, and confidence where relevant.
- Describe the exact outputs produced by AI orchestration, including human-readable text and machine-readable fields when applicable.
- State all assumptions used by AI orchestration; assumptions must be configurable rather than hard-coded unless they are pure system constants.
- Identify where AI orchestration touches interns, employees, contractors, AI systems, hybrid workflows, deferral, or the do-not-perform option.
- Specify which parts of AI orchestration are deterministic calculations and which parts may be AI-assisted summaries or estimates.
- Ensure AI orchestration never uses protected characteristics, inferred protected traits, or irrelevant personal information.
- Attach human-review requirements to AI orchestration whenever a recommendation could affect a real person, budget, staffing plan, or external output.
- Require audit logging for material changes, especially assumption edits, recommendation generation, review decisions, overrides, report exports, and outcome records.
- Expose uncertainty for AI orchestration: confidence, low/base/high estimates, stale data warnings, and sensitivity drivers must be visible when material.
- Provide failure behavior for missing information: defer pending more information, lower confidence, block unsafe options, or escalate to the correct reviewer.
- Make sure AI orchestration connects back to expected total cost, expected net value, ROI, risk-adjusted score, and break-even logic when economics are involved.

**Implementation details.**
- Create a typed object or documented artifact for AI orchestration; do not leave it as informal notes.
- Add validation rules so AI orchestration rejects impossible percentages, negative hours, missing units, stale assumptions, and unapproved strategic offsets.
- If AI orchestration uses retrieved context, require document-level permissions, citations, stale-source detection, and conflict-resolution behavior.
- If AI orchestration uses an LLM, require a versioned prompt, schema validation, repair behavior, confidence score, and Critic/Verifier review for recommendation-critical output.
- If AI orchestration affects costs, separate cash costs from strategic offsets such as learning value and talent-pipeline value.
- If AI orchestration affects deadlines, model probability of missing the deadline and business cost of delay instead of using vague urgency labels.
- If AI orchestration affects quality, model expected quality, error probability, review burden, rework cost, and late-detection probability.
- If AI orchestration affects AI use, model API usage, tool calls, orchestration, setup, retrieval, evaluation, maintenance, monitoring, privacy, and security risk.
- If AI orchestration affects interns, model wage, burden, onboarding, training, supervision, ramp-up, rework, equipment, licenses, mentor time, and learning value.
- If AI orchestration affects contractors, model procurement, onboarding, vendor management, security review, IP risk, availability risk, and contract rate.
- If AI orchestration affects employees, model fully loaded hourly cost, context switching, opportunity cost, domain knowledge advantage, speed, and quality.
- Provide examples for AI orchestration using placeholder values clearly marked as configurable assumptions.

**Validation and review checklist.**
- Can a reviewer reconstruct how AI orchestration influenced the recommendation?
- Are all assumptions for AI orchestration visible and editable by authorized users?
- Is there a hard block if AI orchestration introduces protected-characteristic data or automated hiring behavior?
- Does AI orchestration generate an audit event when changed or used in a recommendation?
- Does AI orchestration have a fallback state when required data is missing?
- Does AI orchestration include sensitivity analysis when it materially changes the ranking?
- Does AI orchestration preserve the separation between task economics and individual hiring decisions?
- Does AI orchestration make uncertainty obvious rather than burying it in a footnote?

**Relevant system elements.**
- Options touched: AI-only, Intern-only, Employee-only, Contractor-only; Hybrid intern + AI, Hybrid employee + AI, Hybrid contractor + AI, Do not perform task, Defer pending more information.
- Core controls: human review, audit logging, assumption versioning, schema validation, math verification, RBAC, tenant isolation, source citation.
- Risk areas: hallucination risk, prompt-injection risk, stale-assumption risk, rubber-stamping risk.

### 7. Security Architecture

**Purpose.** This section specifies how `security architecture` must work inside `/03_system_design.md` so that the blueprint is implementation-grade rather than merely conceptual.

**Required behavior.**
- Define the owner for security architecture and record that owner in the project decision log.
- Describe the exact inputs required for security architecture, including units, currency, timestamp, source, and confidence where relevant.
- Describe the exact outputs produced by security architecture, including human-readable text and machine-readable fields when applicable.
- State all assumptions used by security architecture; assumptions must be configurable rather than hard-coded unless they are pure system constants.
- Identify where security architecture touches interns, employees, contractors, AI systems, hybrid workflows, deferral, or the do-not-perform option.
- Specify which parts of security architecture are deterministic calculations and which parts may be AI-assisted summaries or estimates.
- Ensure security architecture never uses protected characteristics, inferred protected traits, or irrelevant personal information.
- Attach human-review requirements to security architecture whenever a recommendation could affect a real person, budget, staffing plan, or external output.
- Require audit logging for material changes, especially assumption edits, recommendation generation, review decisions, overrides, report exports, and outcome records.
- Expose uncertainty for security architecture: confidence, low/base/high estimates, stale data warnings, and sensitivity drivers must be visible when material.
- Provide failure behavior for missing information: defer pending more information, lower confidence, block unsafe options, or escalate to the correct reviewer.
- Make sure security architecture connects back to expected total cost, expected net value, ROI, risk-adjusted score, and break-even logic when economics are involved.

**Implementation details.**
- Create a typed object or documented artifact for security architecture; do not leave it as informal notes.
- Add validation rules so security architecture rejects impossible percentages, negative hours, missing units, stale assumptions, and unapproved strategic offsets.
- If security architecture uses retrieved context, require document-level permissions, citations, stale-source detection, and conflict-resolution behavior.
- If security architecture uses an LLM, require a versioned prompt, schema validation, repair behavior, confidence score, and Critic/Verifier review for recommendation-critical output.
- If security architecture affects costs, separate cash costs from strategic offsets such as learning value and talent-pipeline value.
- If security architecture affects deadlines, model probability of missing the deadline and business cost of delay instead of using vague urgency labels.
- If security architecture affects quality, model expected quality, error probability, review burden, rework cost, and late-detection probability.
- If security architecture affects AI use, model API usage, tool calls, orchestration, setup, retrieval, evaluation, maintenance, monitoring, privacy, and security risk.
- If security architecture affects interns, model wage, burden, onboarding, training, supervision, ramp-up, rework, equipment, licenses, mentor time, and learning value.
- If security architecture affects contractors, model procurement, onboarding, vendor management, security review, IP risk, availability risk, and contract rate.
- If security architecture affects employees, model fully loaded hourly cost, context switching, opportunity cost, domain knowledge advantage, speed, and quality.
- Provide examples for security architecture using placeholder values clearly marked as configurable assumptions.

**Validation and review checklist.**
- Can a reviewer reconstruct how security architecture influenced the recommendation?
- Are all assumptions for security architecture visible and editable by authorized users?
- Is there a hard block if security architecture introduces protected-characteristic data or automated hiring behavior?
- Does security architecture generate an audit event when changed or used in a recommendation?
- Does security architecture have a fallback state when required data is missing?
- Does security architecture include sensitivity analysis when it materially changes the ranking?
- Does security architecture preserve the separation between task economics and individual hiring decisions?
- Does security architecture make uncertainty obvious rather than burying it in a footnote?

**Relevant system elements.**
- Options touched: AI-only, Intern-only, Employee-only, Contractor-only; Hybrid intern + AI, Hybrid employee + AI, Hybrid contractor + AI, Do not perform task, Defer pending more information.
- Core controls: human review, audit logging, assumption versioning, schema validation, math verification, RBAC, tenant isolation, source citation.
- Risk areas: prompt-injection risk, stale-assumption risk, rubber-stamping risk, supervision-underestimate risk.

### 8. Integration Architecture

**Purpose.** This section specifies how `integration architecture` must work inside `/03_system_design.md` so that the blueprint is implementation-grade rather than merely conceptual.

**Required behavior.**
- Define the owner for integration architecture and record that owner in the project decision log.
- Describe the exact inputs required for integration architecture, including units, currency, timestamp, source, and confidence where relevant.
- Describe the exact outputs produced by integration architecture, including human-readable text and machine-readable fields when applicable.
- State all assumptions used by integration architecture; assumptions must be configurable rather than hard-coded unless they are pure system constants.
- Identify where integration architecture touches interns, employees, contractors, AI systems, hybrid workflows, deferral, or the do-not-perform option.
- Specify which parts of integration architecture are deterministic calculations and which parts may be AI-assisted summaries or estimates.
- Ensure integration architecture never uses protected characteristics, inferred protected traits, or irrelevant personal information.
- Attach human-review requirements to integration architecture whenever a recommendation could affect a real person, budget, staffing plan, or external output.
- Require audit logging for material changes, especially assumption edits, recommendation generation, review decisions, overrides, report exports, and outcome records.
- Expose uncertainty for integration architecture: confidence, low/base/high estimates, stale data warnings, and sensitivity drivers must be visible when material.
- Provide failure behavior for missing information: defer pending more information, lower confidence, block unsafe options, or escalate to the correct reviewer.
- Make sure integration architecture connects back to expected total cost, expected net value, ROI, risk-adjusted score, and break-even logic when economics are involved.

**Implementation details.**
- Create a typed object or documented artifact for integration architecture; do not leave it as informal notes.
- Add validation rules so integration architecture rejects impossible percentages, negative hours, missing units, stale assumptions, and unapproved strategic offsets.
- If integration architecture uses retrieved context, require document-level permissions, citations, stale-source detection, and conflict-resolution behavior.
- If integration architecture uses an LLM, require a versioned prompt, schema validation, repair behavior, confidence score, and Critic/Verifier review for recommendation-critical output.
- If integration architecture affects costs, separate cash costs from strategic offsets such as learning value and talent-pipeline value.
- If integration architecture affects deadlines, model probability of missing the deadline and business cost of delay instead of using vague urgency labels.
- If integration architecture affects quality, model expected quality, error probability, review burden, rework cost, and late-detection probability.
- If integration architecture affects AI use, model API usage, tool calls, orchestration, setup, retrieval, evaluation, maintenance, monitoring, privacy, and security risk.
- If integration architecture affects interns, model wage, burden, onboarding, training, supervision, ramp-up, rework, equipment, licenses, mentor time, and learning value.
- If integration architecture affects contractors, model procurement, onboarding, vendor management, security review, IP risk, availability risk, and contract rate.
- If integration architecture affects employees, model fully loaded hourly cost, context switching, opportunity cost, domain knowledge advantage, speed, and quality.
- Provide examples for integration architecture using placeholder values clearly marked as configurable assumptions.

**Validation and review checklist.**
- Can a reviewer reconstruct how integration architecture influenced the recommendation?
- Are all assumptions for integration architecture visible and editable by authorized users?
- Is there a hard block if integration architecture introduces protected-characteristic data or automated hiring behavior?
- Does integration architecture generate an audit event when changed or used in a recommendation?
- Does integration architecture have a fallback state when required data is missing?
- Does integration architecture include sensitivity analysis when it materially changes the ranking?
- Does integration architecture preserve the separation between task economics and individual hiring decisions?
- Does integration architecture make uncertainty obvious rather than burying it in a footnote?

**Relevant system elements.**
- Options touched: AI-only, Intern-only, Employee-only, Contractor-only; Hybrid intern + AI, Hybrid employee + AI, Hybrid contractor + AI, Do not perform task, Defer pending more information.
- Core controls: human review, audit logging, assumption versioning, schema validation, math verification, RBAC, tenant isolation, source citation.
- Risk areas: stale-assumption risk, rubber-stamping risk, supervision-underestimate risk, AI-review-underestimate risk.

### 9. Observability

**Purpose.** This section specifies how `observability` must work inside `/03_system_design.md` so that the blueprint is implementation-grade rather than merely conceptual.

**Required behavior.**
- Define the owner for observability and record that owner in the project decision log.
- Describe the exact inputs required for observability, including units, currency, timestamp, source, and confidence where relevant.
- Describe the exact outputs produced by observability, including human-readable text and machine-readable fields when applicable.
- State all assumptions used by observability; assumptions must be configurable rather than hard-coded unless they are pure system constants.
- Identify where observability touches interns, employees, contractors, AI systems, hybrid workflows, deferral, or the do-not-perform option.
- Specify which parts of observability are deterministic calculations and which parts may be AI-assisted summaries or estimates.
- Ensure observability never uses protected characteristics, inferred protected traits, or irrelevant personal information.
- Attach human-review requirements to observability whenever a recommendation could affect a real person, budget, staffing plan, or external output.
- Require audit logging for material changes, especially assumption edits, recommendation generation, review decisions, overrides, report exports, and outcome records.
- Expose uncertainty for observability: confidence, low/base/high estimates, stale data warnings, and sensitivity drivers must be visible when material.
- Provide failure behavior for missing information: defer pending more information, lower confidence, block unsafe options, or escalate to the correct reviewer.
- Make sure observability connects back to expected total cost, expected net value, ROI, risk-adjusted score, and break-even logic when economics are involved.

**Implementation details.**
- Create a typed object or documented artifact for observability; do not leave it as informal notes.
- Add validation rules so observability rejects impossible percentages, negative hours, missing units, stale assumptions, and unapproved strategic offsets.
- If observability uses retrieved context, require document-level permissions, citations, stale-source detection, and conflict-resolution behavior.
- If observability uses an LLM, require a versioned prompt, schema validation, repair behavior, confidence score, and Critic/Verifier review for recommendation-critical output.
- If observability affects costs, separate cash costs from strategic offsets such as learning value and talent-pipeline value.
- If observability affects deadlines, model probability of missing the deadline and business cost of delay instead of using vague urgency labels.
- If observability affects quality, model expected quality, error probability, review burden, rework cost, and late-detection probability.
- If observability affects AI use, model API usage, tool calls, orchestration, setup, retrieval, evaluation, maintenance, monitoring, privacy, and security risk.
- If observability affects interns, model wage, burden, onboarding, training, supervision, ramp-up, rework, equipment, licenses, mentor time, and learning value.
- If observability affects contractors, model procurement, onboarding, vendor management, security review, IP risk, availability risk, and contract rate.
- If observability affects employees, model fully loaded hourly cost, context switching, opportunity cost, domain knowledge advantage, speed, and quality.
- Provide examples for observability using placeholder values clearly marked as configurable assumptions.

**Validation and review checklist.**
- Can a reviewer reconstruct how observability influenced the recommendation?
- Are all assumptions for observability visible and editable by authorized users?
- Is there a hard block if observability introduces protected-characteristic data or automated hiring behavior?
- Does observability generate an audit event when changed or used in a recommendation?
- Does observability have a fallback state when required data is missing?
- Does observability include sensitivity analysis when it materially changes the ranking?
- Does observability preserve the separation between task economics and individual hiring decisions?
- Does observability make uncertainty obvious rather than burying it in a footnote?

**Relevant system elements.**
- Options touched: AI-only, Intern-only, Employee-only, Contractor-only; Hybrid intern + AI, Hybrid employee + AI, Hybrid contractor + AI, Do not perform task, Defer pending more information.
- Core controls: human review, audit logging, assumption versioning, schema validation, math verification, RBAC, tenant isolation, source citation.
- Risk areas: rubber-stamping risk, supervision-underestimate risk, AI-review-underestimate risk, deadline-manipulation risk.

### 10. Failure Handling

**Purpose.** This section specifies how `failure handling` must work inside `/03_system_design.md` so that the blueprint is implementation-grade rather than merely conceptual.

**Required behavior.**
- Define the owner for failure handling and record that owner in the project decision log.
- Describe the exact inputs required for failure handling, including units, currency, timestamp, source, and confidence where relevant.
- Describe the exact outputs produced by failure handling, including human-readable text and machine-readable fields when applicable.
- State all assumptions used by failure handling; assumptions must be configurable rather than hard-coded unless they are pure system constants.
- Identify where failure handling touches interns, employees, contractors, AI systems, hybrid workflows, deferral, or the do-not-perform option.
- Specify which parts of failure handling are deterministic calculations and which parts may be AI-assisted summaries or estimates.
- Ensure failure handling never uses protected characteristics, inferred protected traits, or irrelevant personal information.
- Attach human-review requirements to failure handling whenever a recommendation could affect a real person, budget, staffing plan, or external output.
- Require audit logging for material changes, especially assumption edits, recommendation generation, review decisions, overrides, report exports, and outcome records.
- Expose uncertainty for failure handling: confidence, low/base/high estimates, stale data warnings, and sensitivity drivers must be visible when material.
- Provide failure behavior for missing information: defer pending more information, lower confidence, block unsafe options, or escalate to the correct reviewer.
- Make sure failure handling connects back to expected total cost, expected net value, ROI, risk-adjusted score, and break-even logic when economics are involved.

**Implementation details.**
- Create a typed object or documented artifact for failure handling; do not leave it as informal notes.
- Add validation rules so failure handling rejects impossible percentages, negative hours, missing units, stale assumptions, and unapproved strategic offsets.
- If failure handling uses retrieved context, require document-level permissions, citations, stale-source detection, and conflict-resolution behavior.
- If failure handling uses an LLM, require a versioned prompt, schema validation, repair behavior, confidence score, and Critic/Verifier review for recommendation-critical output.
- If failure handling affects costs, separate cash costs from strategic offsets such as learning value and talent-pipeline value.
- If failure handling affects deadlines, model probability of missing the deadline and business cost of delay instead of using vague urgency labels.
- If failure handling affects quality, model expected quality, error probability, review burden, rework cost, and late-detection probability.
- If failure handling affects AI use, model API usage, tool calls, orchestration, setup, retrieval, evaluation, maintenance, monitoring, privacy, and security risk.
- If failure handling affects interns, model wage, burden, onboarding, training, supervision, ramp-up, rework, equipment, licenses, mentor time, and learning value.
- If failure handling affects contractors, model procurement, onboarding, vendor management, security review, IP risk, availability risk, and contract rate.
- If failure handling affects employees, model fully loaded hourly cost, context switching, opportunity cost, domain knowledge advantage, speed, and quality.
- Provide examples for failure handling using placeholder values clearly marked as configurable assumptions.

**Validation and review checklist.**
- Can a reviewer reconstruct how failure handling influenced the recommendation?
- Are all assumptions for failure handling visible and editable by authorized users?
- Is there a hard block if failure handling introduces protected-characteristic data or automated hiring behavior?
- Does failure handling generate an audit event when changed or used in a recommendation?
- Does failure handling have a fallback state when required data is missing?
- Does failure handling include sensitivity analysis when it materially changes the ranking?
- Does failure handling preserve the separation between task economics and individual hiring decisions?
- Does failure handling make uncertainty obvious rather than burying it in a footnote?

**Relevant system elements.**
- Options touched: AI-only, Intern-only, Employee-only, Contractor-only; Hybrid intern + AI, Hybrid employee + AI, Hybrid contractor + AI, Do not perform task, Defer pending more information.
- Core controls: human review, audit logging, assumption versioning, schema validation, math verification, RBAC, tenant isolation, source citation.
- Risk areas: supervision-underestimate risk, AI-review-underestimate risk, deadline-manipulation risk, strategic-value-inflation risk.

### 11. Deployment Environments

**Purpose.** This section specifies how `deployment environments` must work inside `/03_system_design.md` so that the blueprint is implementation-grade rather than merely conceptual.

**Required behavior.**
- Define the owner for deployment environments and record that owner in the project decision log.
- Describe the exact inputs required for deployment environments, including units, currency, timestamp, source, and confidence where relevant.
- Describe the exact outputs produced by deployment environments, including human-readable text and machine-readable fields when applicable.
- State all assumptions used by deployment environments; assumptions must be configurable rather than hard-coded unless they are pure system constants.
- Identify where deployment environments touches interns, employees, contractors, AI systems, hybrid workflows, deferral, or the do-not-perform option.
- Specify which parts of deployment environments are deterministic calculations and which parts may be AI-assisted summaries or estimates.
- Ensure deployment environments never uses protected characteristics, inferred protected traits, or irrelevant personal information.
- Attach human-review requirements to deployment environments whenever a recommendation could affect a real person, budget, staffing plan, or external output.
- Require audit logging for material changes, especially assumption edits, recommendation generation, review decisions, overrides, report exports, and outcome records.
- Expose uncertainty for deployment environments: confidence, low/base/high estimates, stale data warnings, and sensitivity drivers must be visible when material.
- Provide failure behavior for missing information: defer pending more information, lower confidence, block unsafe options, or escalate to the correct reviewer.
- Make sure deployment environments connects back to expected total cost, expected net value, ROI, risk-adjusted score, and break-even logic when economics are involved.

**Implementation details.**
- Create a typed object or documented artifact for deployment environments; do not leave it as informal notes.
- Add validation rules so deployment environments rejects impossible percentages, negative hours, missing units, stale assumptions, and unapproved strategic offsets.
- If deployment environments uses retrieved context, require document-level permissions, citations, stale-source detection, and conflict-resolution behavior.
- If deployment environments uses an LLM, require a versioned prompt, schema validation, repair behavior, confidence score, and Critic/Verifier review for recommendation-critical output.
- If deployment environments affects costs, separate cash costs from strategic offsets such as learning value and talent-pipeline value.
- If deployment environments affects deadlines, model probability of missing the deadline and business cost of delay instead of using vague urgency labels.
- If deployment environments affects quality, model expected quality, error probability, review burden, rework cost, and late-detection probability.
- If deployment environments affects AI use, model API usage, tool calls, orchestration, setup, retrieval, evaluation, maintenance, monitoring, privacy, and security risk.
- If deployment environments affects interns, model wage, burden, onboarding, training, supervision, ramp-up, rework, equipment, licenses, mentor time, and learning value.
- If deployment environments affects contractors, model procurement, onboarding, vendor management, security review, IP risk, availability risk, and contract rate.
- If deployment environments affects employees, model fully loaded hourly cost, context switching, opportunity cost, domain knowledge advantage, speed, and quality.
- Provide examples for deployment environments using placeholder values clearly marked as configurable assumptions.

**Validation and review checklist.**
- Can a reviewer reconstruct how deployment environments influenced the recommendation?
- Are all assumptions for deployment environments visible and editable by authorized users?
- Is there a hard block if deployment environments introduces protected-characteristic data or automated hiring behavior?
- Does deployment environments generate an audit event when changed or used in a recommendation?
- Does deployment environments have a fallback state when required data is missing?
- Does deployment environments include sensitivity analysis when it materially changes the ranking?
- Does deployment environments preserve the separation between task economics and individual hiring decisions?
- Does deployment environments make uncertainty obvious rather than burying it in a footnote?

**Relevant system elements.**
- Options touched: AI-only, Intern-only, Employee-only, Contractor-only; Hybrid intern + AI, Hybrid employee + AI, Hybrid contractor + AI, Do not perform task, Defer pending more information.
- Core controls: human review, audit logging, assumption versioning, schema validation, math verification, RBAC, tenant isolation, source citation.
- Risk areas: AI-review-underestimate risk, deadline-manipulation risk, strategic-value-inflation risk.

### 12. Data Flow

**Purpose.** This section specifies how `data flow` must work inside `/03_system_design.md` so that the blueprint is implementation-grade rather than merely conceptual.

**Required behavior.**
- Define the owner for data flow and record that owner in the project decision log.
- Describe the exact inputs required for data flow, including units, currency, timestamp, source, and confidence where relevant.
- Describe the exact outputs produced by data flow, including human-readable text and machine-readable fields when applicable.
- State all assumptions used by data flow; assumptions must be configurable rather than hard-coded unless they are pure system constants.
- Identify where data flow touches interns, employees, contractors, AI systems, hybrid workflows, deferral, or the do-not-perform option.
- Specify which parts of data flow are deterministic calculations and which parts may be AI-assisted summaries or estimates.
- Ensure data flow never uses protected characteristics, inferred protected traits, or irrelevant personal information.
- Attach human-review requirements to data flow whenever a recommendation could affect a real person, budget, staffing plan, or external output.
- Require audit logging for material changes, especially assumption edits, recommendation generation, review decisions, overrides, report exports, and outcome records.
- Expose uncertainty for data flow: confidence, low/base/high estimates, stale data warnings, and sensitivity drivers must be visible when material.
- Provide failure behavior for missing information: defer pending more information, lower confidence, block unsafe options, or escalate to the correct reviewer.
- Make sure data flow connects back to expected total cost, expected net value, ROI, risk-adjusted score, and break-even logic when economics are involved.

**Implementation details.**
- Create a typed object or documented artifact for data flow; do not leave it as informal notes.
- Add validation rules so data flow rejects impossible percentages, negative hours, missing units, stale assumptions, and unapproved strategic offsets.
- If data flow uses retrieved context, require document-level permissions, citations, stale-source detection, and conflict-resolution behavior.
- If data flow uses an LLM, require a versioned prompt, schema validation, repair behavior, confidence score, and Critic/Verifier review for recommendation-critical output.
- If data flow affects costs, separate cash costs from strategic offsets such as learning value and talent-pipeline value.
- If data flow affects deadlines, model probability of missing the deadline and business cost of delay instead of using vague urgency labels.
- If data flow affects quality, model expected quality, error probability, review burden, rework cost, and late-detection probability.
- If data flow affects AI use, model API usage, tool calls, orchestration, setup, retrieval, evaluation, maintenance, monitoring, privacy, and security risk.
- If data flow affects interns, model wage, burden, onboarding, training, supervision, ramp-up, rework, equipment, licenses, mentor time, and learning value.
- If data flow affects contractors, model procurement, onboarding, vendor management, security review, IP risk, availability risk, and contract rate.
- If data flow affects employees, model fully loaded hourly cost, context switching, opportunity cost, domain knowledge advantage, speed, and quality.
- Provide examples for data flow using placeholder values clearly marked as configurable assumptions.

**Validation and review checklist.**
- Can a reviewer reconstruct how data flow influenced the recommendation?
- Are all assumptions for data flow visible and editable by authorized users?
- Is there a hard block if data flow introduces protected-characteristic data or automated hiring behavior?
- Does data flow generate an audit event when changed or used in a recommendation?
- Does data flow have a fallback state when required data is missing?
- Does data flow include sensitivity analysis when it materially changes the ranking?
- Does data flow preserve the separation between task economics and individual hiring decisions?
- Does data flow make uncertainty obvious rather than burying it in a footnote?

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

- `/03_system_design.md` identifies owners and reviewers for every material decision.
- `/03_system_design.md` makes human-review gates impossible to miss.
- `/03_system_design.md` separates deterministic calculation from AI-generated explanation.
- `/03_system_design.md` includes enough detail to create implementation tickets.
- `/03_system_design.md` includes enough detail to create tests and acceptance criteria.
- `/03_system_design.md` includes enough detail for legal, finance, security, and AI reviewers to inspect the design.
- `/03_system_design.md` preserves the non-negotiable rule that the system is decision support, not automated hiring.

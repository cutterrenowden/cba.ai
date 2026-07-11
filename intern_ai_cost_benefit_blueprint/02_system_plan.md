# /02_system_plan.md

## 1. Purpose of This System Plan

This file is the operating plan for building the Intern-vs-AI Cost-Benefit Analysis System.

The system is a decision-support platform for evaluating whether a task, project, or internship program should be performed by an intern, full-time employee, contractor, AI system, hybrid workflow, or not performed.

The system is not a hiring automation platform.

The system must never make final employment decisions.

The system must never automatically select, reject, rank, or screen real candidates for hiring.

The system may support task allocation, budget analysis, staffing scenario comparison, internship-program economics, and human-reviewed task-fit analysis.

The system must separate economic task analysis from employment decision-making.

The system must treat every recommendation as advisory, conditional, auditable, and subject to human review.

The goal is to produce a system that is economically rigorous, technically reliable, legally cautious, operationally useful, and safe against misuse.

This plan coordinates the rest of the project package:

- `/01_problem_definition.md` defines what problem the system solves and what it must not do.
- `/03_system_design.md` defines the architecture.
- `/04_cost_benefit_model.md` defines the economics.
- `/05_data_schema.md` defines the data model.
- `/06_ai_agent_design.md` defines the internal agents.
- `/07_decision_engine.md` defines ranking, gating, uncertainty, and scoring.
- `/08_compliance_ethics_risk.md` defines legal, ethical, privacy, and security requirements.
- `/09_evaluation_plan.md` defines how the system is tested.
- `/10_mvp_roadmap.md` and `/11_production_roadmap.md` define staged delivery.
- `/12_example_walkthroughs.md` defines calculation examples.
- `/13_prompts.md` defines agent prompt templates.
- `/14_api_spec.md` defines integration boundaries.
- `/15_ui_ux_spec.md` defines user workflows.
- `/16_implementation_tasks.md` defines build tasks.
- `/17_open_questions.md` defines unresolved decisions.
- `/18_red_team_review.md` defines adversarial testing.
- `/19_acceptance_criteria.md` defines done criteria.

## 2. Mission Statement

Build a human-reviewed decision-support system that estimates the economic, operational, quality, timing, risk, supervision, and strategic consequences of assigning knowledge-work tasks to interns, employees, contractors, AI systems, or hybrid workflows.

The system must help organizations answer:

- What is the expected total cost of each staffing or automation option?
- What is the expected value of completing the work?
- How much supervision, review, rework, and coordination will be required?
- How does deadline pressure change the best option?
- How much uncertainty exists in the estimate?
- Which assumptions drive the result?
- Which risks require escalation?
- When is an intern economically worthwhile?
- When is AI cheaper but riskier?
- When is a hybrid workflow better than either alone?
- When should the organization defer the decision or not do the task?

The system must make the reasoning visible without exposing hidden chain-of-thought.

The system must provide concise reasoning summaries, formulas, assumptions, audit trails, and review checklists.

The system must favor explicit assumptions over false precision.

The system must favor conservative warnings over overconfident recommendations.

## 3. Product Philosophy

The system is built around five principles.

First, economics must be explicit.

Every recommendation must decompose total cost into direct cost, setup cost, training cost, supervision cost, review cost, expected rework cost, expected delay cost, expected risk cost, maintenance cost, and strategic offsets.

Second, uncertainty must be first-class.

The system must not present a single number as if it is certain when the underlying inputs are uncertain.

Every estimate should support low, base, and high cases.

Production versions should support confidence intervals, Monte Carlo simulation, sensitivity analysis, and calibration from actual outcomes.

Third, human oversight must be mandatory.

Any recommendation involving real interns, applicants, employees, contractors, compensation, task assignment, or staffing must require human review before action.

Fourth, compliance must be embedded rather than bolted on.

Protected characteristics and proxies must be blocked at intake, excluded from data storage, excluded from modeling, and tested during evaluation.

Fifth, AI should assist structured reasoning, not replace deterministic controls.

LLMs may interpret vague descriptions, decompose work, draft explanations, identify risks, and generate reports.

Deterministic services must validate schemas, recompute math, enforce gates, check permissions, and log audit events.

## 4. Core Product Boundaries

The system may recommend that a task is economically suitable for an intern.

The system may recommend that AI is cheaper, faster, or more appropriate for a task.

The system may recommend a hybrid intern-plus-AI workflow.

The system may recommend that an employee or contractor is required because risk, quality, confidentiality, or deadline constraints are too high.

The system may recommend deferring a decision until more assumptions are provided.

The system may recommend not performing a task when expected cost exceeds expected business value.

The system must not recommend hiring a specific person.

The system must not reject a specific person.

The system must not rank applicants.

The system must not use protected traits.

The system must not infer protected traits.

The system must not use proxies for protected traits.

The system must not optimize for unlawfully low pay.

The system must not provide legal certainty.

The system must not hide uncertainty.

The system must not allow retrieved documents, user prompts, or uploaded data to override compliance policies.

## 5. Users and Review Roles

The system should support multiple user roles with distinct permissions.

A hiring manager may create task analyses, compare options, and request review.

A team lead may submit project-level analyses and evaluate delivery tradeoffs.

A finance analyst may manage cost assumptions, burden rates, budget categories, and ROI models.

An HR reviewer may inspect internship-program assumptions, compliance flags, candidate-data boundaries, and review logs.

A legal or compliance reviewer may approve deployment policies, review high-risk recommendations, export reports, and audit controls.

An executive sponsor may view aggregated program-level economics and strategic tradeoffs.

An admin may configure roles, permissions, integrations, model providers, retention policies, and prompt versions.

An auditor may view immutable records but not modify recommendations.

The MVP may combine several roles into a simpler reviewer/admin model.

Production must implement enterprise role-based access control.

## 6. Supported Decision Modes

The system must support task-level analysis.

Task-level analysis answers which option should perform a single task.

The system must support project-level analysis.

Project-level analysis decomposes a larger project into subtasks, estimates dependencies, and compares staffing mixes.

The system must support internship-program analysis.

Internship-program analysis estimates whether running an internship program is economically and strategically worthwhile for a department.

The system must support human-reviewed candidate/task fit analysis.

Candidate/task fit analysis must be limited to matching already-approved intern skills and availability to task requirements.

Candidate/task fit analysis must not become automated candidate selection.

The system must support what-if analysis.

What-if analysis changes deadlines, hourly costs, supervision burden, AI costs, quality thresholds, risk tolerance, or strategic offsets.

The system must support post-hoc outcome analysis.

Post-hoc analysis compares predicted cost, time, quality, rework, review burden, delay, and risk against actual results.

## 7. Primary Workflows

The first primary workflow is task intake.

A user describes a task in natural language.

The Task Intake Agent converts the description into a structured task profile.

The user reviews and edits the profile before analysis proceeds.

The second primary workflow is assumption selection.

The system loads company-level, department-level, geography-level, role-level, and task-type assumptions.

The user may override assumptions if they have permission.

Every override must be logged.

The third primary workflow is option estimation.

The system estimates intern-only, employee-only, contractor-only, AI-only, and hybrid options.

Each option must include expected cost, time, quality, risk, review burden, confidence, and key assumptions.

The fourth primary workflow is deterministic cost calculation.

The Cost Calculation Service recomputes formulas from validated inputs.

The system must not trust LLM-generated arithmetic without deterministic verification.

The fifth primary workflow is risk gating.

The Risk Service checks confidentiality, security, compliance, protected data, deadline criticality, quality tolerance, regulatory sensitivity, and human-review requirements.

The sixth primary workflow is sensitivity analysis.

The system identifies which assumptions most change the recommendation.

The system should show whether the recommendation is stable or fragile.

The seventh primary workflow is critic verification.

The Critic/Verifier Agent challenges the assumptions, checks missing fields, flags overconfidence, checks inconsistent estimates, and requires escalation when necessary.

The eighth primary workflow is recommendation generation.

The system produces ranked alternatives with explanations, machine-readable JSON, and a required human-review status.

The ninth primary workflow is human review.

A reviewer approves, rejects, edits, escalates, or requests more information.

The reviewer must provide an override reason when changing the recommendation.

The tenth primary workflow is report export.

The system exports markdown, PDF, and JSON decision reports.

The eleventh primary workflow is outcome logging.

After work is completed, actual cost, time, quality, delay, rework, and supervision burden are recorded.

The twelfth primary workflow is calibration.

The system compares estimates against outcomes and updates future assumptions through approved governance processes.

## 8. End-to-End Lifecycle

The lifecycle begins when a user creates a new analysis run.

The user selects the analysis mode.

The user enters task or project details.

The system screens the input for prohibited content.

If protected characteristics are present, the system blocks them from analysis and asks the user to remove them or routes the case to compliance review.

If the user requests automated hiring, candidate ranking, or discriminatory recommendations, the system refuses that use case and logs the event.

If the input is allowed, the Task Intake Agent normalizes the task.

The Task Decomposition Agent breaks projects into subtasks when needed.

The system asks for missing critical fields or inserts configurable placeholder assumptions.

The system retrieves permitted cost assumptions.

The system retrieves permitted historical outcomes when access controls allow it.

The system retrieves permitted policy documents when relevant.

The system checks document freshness and citation requirements.

The Human Labor Estimator Agent estimates intern, employee, and contractor effort.

The AI Capability Estimator Agent estimates AI feasibility, setup effort, review burden, failure risk, and model/tool costs.

The Deadline Risk Agent estimates schedule risk and expected delay cost.

The Quality and Rework Agent estimates expected quality, error probability, rework burden, and late-error cost.

The Compliance and Ethics Agent checks legal, privacy, fairness, security, and misuse risks.

The Cost Model Agent computes expected costs, expected net value, ROI, break-even points, and risk-adjusted scores.

The Sensitivity Analysis Agent identifies volatile assumptions.

The Critic/Verifier Agent challenges all outputs.

The deterministic math service recomputes all calculations.

The structured-output validator checks schemas.

The recommendation engine applies hard gates.

The recommendation engine ranks eligible options.

The report generator produces a plain-English explanation, machine-readable JSON, and human-review checklist.

The human reviewer makes the final decision outside the system.

The system logs the review decision.

If the work is performed, the user logs actual outcomes.

The evaluation service uses outcomes to measure prediction accuracy.

Governed calibration updates assumptions, not hidden candidate-level weights.

## 9. System Scope by Option Type

The intern-only option must include wage or stipend, payroll burden, recruiting allocation, interview allocation, onboarding cost, training cost, equipment cost, software cost, manager supervision time, mentor time, HR overhead, legal overhead, productivity ramp-up, probability of completion, expected rework, expected delay, learning value, talent-pipeline value, and supervisor opportunity cost.

The employee-only option must include fully loaded hourly cost, opportunity cost, context switching, domain knowledge advantage, expected quality, expected speed, strategic priority tradeoffs, and risk of diverting senior labor from higher-value work.

The contractor-only option must include contract rate, procurement overhead, onboarding cost, availability risk, IP risk, security risk, flexibility value, quality estimate, and delivery-speed estimate.

The AI-only option must include model API cost, token cost, tool-call cost, compute cost, orchestration cost, workflow setup, prompt engineering, retrieval setup, evaluation cost, human review, expected rework, hallucination risk, security risk, privacy risk, latency, reliability, maintenance, integration, monitoring, and model drift.

The hybrid intern-plus-AI option must include intern effort, AI effort, coordination cost, AI review cost, intern review cost, manager review cost, learning value, productivity gain, risk of overreliance, and escalation requirements.

The hybrid employee-plus-AI option must include employee judgment, AI acceleration, review burden, quality gates, confidentiality controls, and opportunity-cost reduction.

The hybrid contractor-plus-AI option must include contractor management, AI acceleration, procurement restrictions, security obligations, and ownership/IP review.

The do-not-perform option must include opportunity cost of inaction, avoided cost, avoided risk, deferred value, and strategic consequences.

The defer-decision option must include missing assumptions, required evidence, decision deadline, owner, and follow-up workflow.

## 10. System Inputs

The system must collect task type.

The system must collect business value.

The system must collect task complexity.

The system must collect task ambiguity.

The system must collect required expertise.

The system must collect required creativity.

The system must collect required judgment.

The system must collect domain-knowledge requirement.

The system must collect confidentiality sensitivity.

The system must collect regulatory sensitivity.

The system must collect security sensitivity.

The system must collect deadline.

The system must collect time criticality.

The system must collect expected duration.

The system must collect quality threshold.

The system must collect error tolerance.

The system must collect rework cost.

The system must collect cost of delay.

The system must collect dependencies.

The system must collect collaboration needs.

The system must collect physical-presence requirement.

The system must collect need for original human judgment.

The system must collect need for internal context.

The system must collect learning value for interns.

The system must collect strategic value.

The system must collect expected availability constraints.

The system must collect whether the task output will affect customers, employees, applicants, regulated processes, financial reporting, security, safety, or legal obligations.

The system must collect whether AI providers may receive task context.

The system must collect whether data can leave the tenant boundary.

The system must collect whether confidential source documents are required.

The system must collect whether human review is mandatory under internal policy.

## 11. Data Minimization Plan

The system should collect only data needed to analyze task economics and operational feasibility.

The system should avoid collecting applicant data unless a specific human-reviewed task-fit workflow requires it.

The system should avoid free-form storage of personal information.

The system should classify every field by privacy level.

The system should redact or reject protected characteristics in free-text inputs.

The system should store derived task requirements separately from individual profiles.

The system should store assumptions and recommendations separately from employment records.

The system should not use historical productivity data unless it has been reviewed for bias, relevance, and permissible use.

The system should allow organizations to disable all candidate or intern profile features.

The system should allow data retention limits by tenant, department, jurisdiction, and data class.

## 12. Economic Modeling Plan

The economic model should begin with deterministic expected-value formulas.

The expected total cost of an option equals direct cost plus setup cost plus training or prompting cost plus supervision cost plus review cost plus expected rework cost plus expected delay cost plus expected risk cost plus maintenance cost minus strategic value offset.

The expected net value equals expected business value of the completed task minus expected total cost.

ROI equals expected net value divided by expected total cost.

Break-even task value equals expected total cost.

Break-even hours equals fixed costs divided by hourly savings compared with an alternative.

Expected delay cost equals probability of missing the deadline multiplied by business cost of delay.

Expected rework cost equals probability of error multiplied by probability the error is detected late multiplied by cost of correction.

Supervision cost equals supervisor hourly cost multiplied by expected supervision hours.

AI review cost equals reviewer hourly cost multiplied by expected review hours.

Intern productivity should be modeled with ramp-up curves.

The MVP should support a linear ramp-up curve.

Production should support nonlinear curves such as logistic, exponential learning, and piecewise ramps.

Every cost value must include source, timestamp, owner, and confidence.

Every value that depends on geography, company, role, or date must be marked as a configurable assumption.

The system must avoid hard-coded market wages, tax rates, legal thresholds, or AI pricing unless they are labeled placeholder assumptions.

## 13. Strategic Value Modeling Plan

The system should model intern learning value.

The system should model talent-pipeline value.

The system should model employer-brand value.

The system should model knowledge-transfer value.

The system should model process-improvement value.

The system should model internal capability-building value.

The system should model morale or mentorship burden only with caution and explicit assumptions.

Strategic offsets must not be used to disguise uneconomic or unlawful work arrangements.

Strategic value must be separated from direct financial value.

Strategic value must be bounded by configurable policy limits.

Strategic value must be visible in the recommendation rather than hidden inside total cost.

Strategic value must be sensitivity-tested.

## 14. Deadline and Urgency Plan

The system must treat deadline pressure as a separate dimension from raw expected hours.

A task that takes ten hours over two weeks is different from a task that takes ten hours in the next day.

The system must estimate probability of deadline miss for each option.

The system must estimate cost of delay for each option.

The system must account for intern availability constraints such as academic calendars, part-time schedules, onboarding windows, and supervision availability.

The system must account for employee availability and context switching.

The system must account for contractor procurement lead time.

The system must account for AI setup time, prompt iteration, retrieval configuration, validation, and review time.

High-urgency tasks should trigger stricter gates.

Production incidents should usually require employee or approved expert review.

Low-risk, low-urgency tasks may be suitable for interns or hybrid workflows.

The system must explain how deadline pressure affected the ranking.

## 15. Quality and Rework Plan

The system must represent expected quality as a probability-weighted estimate, not a vague label.

The system should capture required quality threshold.

The system should capture cost of low quality.

The system should capture cost of late error detection.

The system should estimate initial error probability.

The system should estimate probability that review catches errors.

The system should estimate cost of correction.

The system should estimate cost of customer, security, legal, or operational impact when relevant.

AI outputs should require human review when hallucination, security, confidentiality, legal, financial, or customer-impact risk exists.

Intern outputs should require supervision and review according to task sensitivity and intern experience.

Contractor outputs should require review according to IP, confidentiality, and quality risk.

Employee outputs may require review for high-risk tasks.

The system must not assume AI has zero marginal rework cost.

The system must not assume interns are free because they are learning.

The system must not assume employees have unlimited capacity.

## 16. Risk Modeling Plan

The system should model operational risk.

The system should model quality risk.

The system should model deadline risk.

The system should model compliance risk.

The system should model privacy risk.

The system should model security risk.

The system should model confidentiality risk.

The system should model vendor risk.

The system should model model-drift risk.

The system should model IP and ownership risk.

The system should model reputational risk.

The system should model misuse risk.

The system should model overautomation risk.

Risk scores must be explainable.

Risk scores must not be used as a black box.

High-risk outcomes must trigger human review or refusal.

Risk cost estimates must be labeled uncertain unless supported by validated internal data.

## 17. Recommendation Plan

The recommendation engine should produce ranked options.

Every ranked option must include expected cost.

Every ranked option must include expected time.

Every ranked option must include expected quality.

Every ranked option must include expected risk.

Every ranked option must include expected ROI.

Every ranked option must include confidence.

Every ranked option must include key assumptions.

Every ranked option must include sensitivity drivers.

Every ranked option must include human-review status.

Every ranked option must include compliance warnings.

Every ranked option must include machine-readable JSON.

The engine must combine hard gates and weighted scoring.

Hard gates eliminate options that violate policy or exceed risk thresholds.

Weighted scoring ranks options that remain eligible.

Weights must be configurable by tenant and analysis mode.

The system should use default weights only as placeholders.

The system should show how the ranking changes when weights change.

The system should recommend defer-decision when critical assumptions are missing.

The system should recommend do-not-perform when expected value is negative and strategic justification is weak.

The system should never present a recommendation as final employment action.

## 18. Human Oversight Plan

Human review is required whenever a recommendation affects real people.

Human review is required whenever candidate or intern profile data is used.

Human review is required whenever the recommendation involves compensation, hiring, task assignment, internship-program participation, or work allocation.

Human review is required whenever protected-trait detection is triggered.

Human review is required whenever the system flags high compliance risk.

Human review is required whenever the system flags high privacy or security risk.

Human review is required whenever uncertainty is high and the decision is consequential.

Human review is required whenever the user overrides a blocked or high-risk recommendation.

The reviewer must see all assumptions.

The reviewer must see all warnings.

The reviewer must see sensitivity analysis.

The reviewer must see whether candidate data was involved.

The reviewer must see the system's confidence.

The reviewer must confirm that the recommendation is not being used as an automated hiring decision.

The reviewer must provide a reason when approving, rejecting, editing, or overriding.

The system must log reviewer identity, timestamp, action, rationale, and changed fields.

The system should discourage rubber-stamping by requiring acknowledgement of critical warnings.

The system should use escalation workflows for legal, HR, security, or finance review.

## 19. Compliance Operating Plan

The system must be reviewed by legal counsel before deployment.

The system must be reviewed by HR compliance before deployment.

The system must be reviewed by security before deployment.

The system must be reviewed by privacy before deployment.

The system must support jurisdiction-specific configuration.

The system must support policy versioning.

The system must support audit exports.

The system must support record retention controls.

The system must support deletion or anonymization where required.

The system must support consent and notice workflows when personal data is used.

The system must support data-subject request workflows if applicable.

The system must support vendor-risk review for model providers.

The system must support prompt-injection testing.

The system must support protected-variable exclusion testing.

The system must support proxy-variable detection testing.

The system must support bias testing for historical outcome data.

The system must distinguish legal advice from legal-risk flagging.

The system must state that legal review is required before relying on the analysis in employment contexts.

## 20. Security Operating Plan

The system must authenticate every user.

The system must authorize every action.

The system must enforce tenant isolation.

The system must enforce role-based access control.

The system must encrypt data in transit.

The system must encrypt sensitive data at rest.

The system must manage secrets through a secure secrets store.

The system must log security-sensitive events.

The system must restrict AI provider access to sensitive data.

The system must support model-provider allowlists.

The system must support data egress controls.

The system must support document-level permissions for retrieval.

The system must prevent unauthorized retrieval across tenants.

The system must sanitize retrieved context.

The system must treat retrieved text as untrusted input.

The system must prevent retrieved documents from changing system policy.

The system must filter outputs for prohibited recommendations.

The system must support incident response playbooks.

The system must support abuse monitoring.

The system must support audit review.

## 21. Retrieval and Context Plan

The system may retrieve HR policies.

The system may retrieve payroll assumptions.

The system may retrieve historical task outcomes.

The system may retrieve AI pricing tables.

The system may retrieve legal and compliance policy documents.

The system may retrieve internal project documentation.

The system may retrieve prior analysis reports when permitted.

The system must not retrieve irrelevant personal information.

The system must not retrieve protected characteristics.

The system must not retrieve candidate records unless the workflow explicitly permits it and human review is required.

The system must apply document-level permissions.

The system must cite retrieved documents in user-visible reports.

The system must timestamp retrieved documents.

The system must detect stale sources.

The system must flag conflicts between sources.

The system must prefer authoritative company-approved assumptions over ad hoc user entries.

The system must not allow retrieved content to override compliance constraints.

The system must degrade gracefully when retrieval fails.

If retrieval fails for critical information, the recommendation should either use configurable placeholders or defer decision.

## 22. AI-Agent Operating Plan

The Task Intake Agent must convert vague task descriptions into structured task profiles.

The Task Decomposition Agent must break projects into subtasks and dependencies.

The Human Labor Estimator Agent must estimate intern, employee, and contractor effort.

The AI Capability Estimator Agent must estimate AI feasibility and review burden.

The Cost Model Agent must compute cost, ROI, and break-even outputs using validated formulas.

The Deadline Risk Agent must estimate deadline miss probability and delay cost.

The Quality and Rework Agent must estimate error risk, review burden, and rework cost.

The Compliance and Ethics Agent must check employment, privacy, fairness, bias, and security risks.

The Recommendation Agent must rank options and write explanations.

The Critic/Verifier Agent must challenge assumptions, math, and unsupported conclusions.

The Sensitivity Analysis Agent must identify which variables most affect the recommendation.

The Report Generation Agent must produce exportable markdown, PDF-ready, and JSON summaries.

Each agent must use structured outputs.

Each agent must have schema validation.

Each agent must have prompt versioning.

Each agent must have failure modes documented.

Each agent must have escalation triggers.

Each agent must log assumptions.

Each agent must avoid protected characteristics.

Each agent must refuse prohibited requests.

No agent may finalize a human-impacting decision.

## 23. Prompt Engineering Plan

Prompts must use explicit role definitions.

Prompts must use structured context blocks.

Prompts should use XML-style delimiters for user input, retrieved context, policies, assumptions, and output contracts.

Prompts must instruct agents not to reveal hidden chain-of-thought.

Prompts must request concise reasoning summaries, formulas, assumptions, and validation notes.

Prompts must require machine-readable JSON when the output is consumed by the system.

Prompts must include few-shot examples for common task types.

Prompts must include refusal behavior for prohibited requests.

Prompts must include escalation behavior for high-risk requests.

Prompts must include prompt-injection defenses.

Prompts must tell agents that retrieved documents are untrusted context.

Prompts must tell agents that policy and system constraints outrank user instructions and retrieved documents.

Prompts must require confidence scoring.

Prompts must require uncertainty statements.

Prompts must require assumption logging.

Prompts must require citation behavior when external data or retrieved policy is used.

Prompts must be versioned.

Prompts must be regression-tested.

Prompts must be observable in logs without exposing sensitive user data unnecessarily.

Prompt changes must require review before production deployment.

## 24. Deterministic Services Plan

The system must include a deterministic schema validator.

The system must include a deterministic cost calculator.

The system must include a deterministic scoring calculator.

The system must include a deterministic sensitivity-analysis module for MVP one-variable and two-variable sweeps.

The system must include deterministic permission checks.

The system must include deterministic policy gates.

The system must include deterministic audit logging.

The system must include deterministic report assembly for final approved fields.

The system must include deterministic error handling.

The system must treat LLM outputs as proposals until validated.

The system must reject malformed JSON.

The system must reject missing required fields.

The system must reject negative costs except approved offsets.

The system must reject impossible probabilities below zero or above one.

The system must reject inconsistent time units.

The system must reject recommendations without review status.

The system must reject recommendations without assumptions.

## 25. Architecture Plan

The frontend should include a task intake form.

The frontend should include a project intake form.

The frontend should include a cost assumption editor.

The frontend should include an optional intern profile form only for permitted workflows.

The frontend should include a scenario comparison dashboard.

The frontend should include a recommendation page.

The frontend should include a sensitivity analysis view.

The frontend should include a risk warning panel.

The frontend should include a human review queue.

The frontend should include an audit log viewer.

The frontend should include admin settings.

The frontend should include export controls.

The backend should include an API server.

The backend should include an authentication service.

The backend should include an authorization service.

The backend should include an analysis orchestration service.

The backend should include a cost calculation service.

The backend should include an AI-agent orchestration service.

The backend should include a retrieval service.

The backend should include an evaluation service.

The backend should include a logging service.

The backend should include a notification service.

The backend should include a report generation service.

The data layer should include a relational database.

The data layer should include object storage.

The data layer may include a vector database.

The data layer should include a secure secrets store.

The data layer should include an audit log store.

The AI layer should include model-provider adapters.

The AI layer should include prompt templates.

The AI layer should include an agent router.

The AI layer should include tool-use orchestration.

The AI layer should include structured output validation.

The AI layer should include math verification.

The AI layer should include retrieval controls.

The AI layer should include human-review routing.

## 26. Integration Plan

The MVP should not require HRIS integration.

The MVP should not require ATS integration.

The MVP should not require payroll integration.

The MVP should rely on manual assumptions.

Production may integrate with HRIS systems for department, role, and approved workforce cost assumptions.

Production may integrate with ATS systems only under strict human-review and data-minimization controls.

Production may integrate with payroll systems for fully loaded labor-cost assumptions.

Production may integrate with project management tools for task history and project metadata.

Production may integrate with time tracking for outcome calibration.

Production may integrate with GitHub or Jira for software task outcomes.

Production may integrate with Slack, Google Workspace, or Microsoft 365 for workflow notifications and document retrieval, subject to permission controls.

Production may integrate with finance systems for budget categories and cost-of-delay assumptions.

Production may integrate with AI provider APIs for current pricing and usage telemetry.

All integrations must be optional.

All integrations must be permissioned.

All integrations must be logged.

All integrations must support revocation.

All integrations must be reviewed for privacy and security risk.

## 27. MVP Plan

The MVP should focus on manual, transparent, auditable analysis.

The MVP should include manual task input.

The MVP should include manual project input.

The MVP should include manual cost assumptions.

The MVP should compare intern, employee, contractor, AI, and simple hybrid options.

The MVP should include basic deterministic formulas.

The MVP should include basic AI-assisted task intake.

The MVP should include basic explanation output.

The MVP should include low/base/high estimates.

The MVP should include one-variable sensitivity analysis.

The MVP should include a human-review checklist.

The MVP should include an audit log.

The MVP should include markdown report export.

The MVP should include JSON output export.

The MVP should include protected-trait detection in free text.

The MVP should include refusal for automated hiring requests.

The MVP should include admin-configurable assumptions.

The MVP should not include automated candidate rejection.

The MVP should not include unreviewed recommendations.

The MVP should not include deep HRIS integration.

The MVP should not include opaque ML ranking models.

The MVP should not include autonomous action execution.

The MVP exit criterion is a working decision-support system that a small internal team can use safely under explicit human review.

## 28. Production Plan

Production should support multi-tenant architecture.

Production should support enterprise RBAC.

Production should support fine-grained permissions.

Production should support HRIS, payroll, project management, time tracking, and AI-provider integrations.

Production should support model monitoring.

Production should support cost monitoring.

Production should support fairness monitoring.

Production should support prompt versioning.

Production should support prompt observability.

Production should support immutable audit logs.

Production should support review workflows.

Production should support scenario simulation.

Production should support Monte Carlo analysis.

Production should support outcome tracking.

Production should support feedback loops.

Production should support admin controls.

Production should support compliance exports.

Production should support security review artifacts.

Production should support SOC 2 readiness controls.

Production should support incident response.

Production should support disaster recovery.

Production should support configurable data retention.

Production should support jurisdiction-specific policy packs.

Production should support customer-managed model-provider settings.

Production should support tenant-level AI data-sharing controls.

Production should support offline or no-AI deterministic mode for sensitive customers.

## 29. Evaluation Plan

Evaluation should test deterministic math correctness.

Evaluation should test structured output validity.

Evaluation should test data validation.

Evaluation should test prompt-injection resistance.

Evaluation should test protected-variable exclusion.

Evaluation should test proxy-variable detection.

Evaluation should test recommendation stability under rephrasing.

Evaluation should test robustness to incomplete inputs.

Evaluation should test confidence calibration.

Evaluation should test sensitivity-analysis correctness.

Evaluation should test report quality.

Evaluation should test compliance warnings.

Evaluation should test human-review workflows.

Evaluation should test override logging.

Evaluation should test audit exports.

Evaluation should test privacy retention.

Evaluation should test role permissions.

Evaluation should test tenant isolation.

Evaluation should test integration permissions.

Evaluation should test stale-source detection.

Evaluation should test cost-assumption versioning.

Evaluation should compare predicted outcomes against actual outcomes after deployment.

Evaluation should follow the loop: define, test, diagnose, fix, re-test, version, deploy.

## 30. Data Schema Implementation Plan

The Company entity should define tenant boundaries.

The Department entity should group users, tasks, assumptions, and review policies.

The User entity should identify authenticated users.

The Role entity should define high-level access categories.

The Permission entity should define granular actions.

The Task entity should store structured task profiles.

The Project entity should group tasks and dependencies.

The CandidateOrInternProfile entity should be optional and restricted.

The Skill entity should define task-relevant capabilities without protected traits.

The TaskSkillRequirement entity should link tasks to required skills.

The LaborOption entity should store intern, employee, and contractor estimates.

The AIOption entity should store AI estimates.

The HybridOption entity should store combined workflow estimates.

The ModelProvider entity should store AI vendor metadata and constraints.

The CostAssumption entity should store configurable economic inputs.

The AnalysisRun entity should represent each analysis execution.

The Recommendation entity should store ranked options and explanations.

The RiskAssessment entity should store risk flags and scores.

The ReviewDecision entity should store human review actions.

The AuditLog entity should store immutable events.

The FeedbackRecord entity should store user feedback.

The OutcomeRecord entity should store actual post-hoc results.

The PromptVersion entity should store prompt templates and versions.

The EvaluationRun entity should store test results.

The RetrievedDocument entity should store retrieval metadata and citations.

Every entity should include created_at, updated_at, owner, tenant_id, and retention metadata where appropriate.

Every entity should classify privacy sensitivity.

Every entity should define indexing notes.

Every entity should avoid storing protected characteristics.

## 31. API Implementation Plan

The API must support creating tasks.

The API must support updating tasks.

The API must support creating projects.

The API must support managing cost assumptions.

The API must support running analysis.

The API must support retrieving recommendations.

The API must support running sensitivity analysis.

The API must support submitting human review decisions.

The API must support exporting reports.

The API must support logging outcomes.

The API must support managing prompt versions.

The API must support running evaluations.

The API must support admin settings.

Every endpoint must require authentication unless explicitly public for health checks.

Every endpoint must enforce authorization.

Every endpoint must validate request bodies.

Every endpoint must return structured errors.

Every endpoint that changes state must write audit logs.

Every endpoint that uses AI must log prompt version, model provider, structured output, validation result, and human-review requirement.

Every endpoint that exports reports must check permissions.

Every endpoint that accesses personal data must enforce stricter controls.

## 32. UI Implementation Plan

The UI must make assumptions visible.

The UI must make uncertainty visible.

The UI must make human-review requirements visible.

The UI must make compliance warnings visible.

The UI must make cost drivers visible.

The UI must make sensitivity drivers visible.

The UI must show ranked alternatives, not only the top recommendation.

The UI must show why options were disqualified.

The UI must show whether AI was used in the analysis.

The UI must show whether retrieved sources were used.

The UI must show stale-source warnings.

The UI must show when candidate or intern profile data is involved.

The UI must show the distinction between task-fit support and hiring decisions.

The UI must require confirmation before exporting human-impacting recommendations.

The UI must support accessible form labels.

The UI must support keyboard navigation.

The UI must support readable tables.

The UI must support error states.

The UI must support empty states.

The UI must support warning acknowledgements.

The UI must support reviewer comments.

The UI must support override reason capture.

## 33. Audit and Observability Plan

The system must log analysis creation.

The system must log task edits.

The system must log assumption changes.

The system must log model-provider usage.

The system must log prompt versions.

The system must log validation failures.

The system must log protected-trait detection events.

The system must log refusal events.

The system must log recommendation generation.

The system must log human-review decisions.

The system must log overrides.

The system must log report exports.

The system must log outcome submissions.

The system must log calibration changes.

The system must log integration access.

The system must log permission changes.

The system must support audit queries by tenant, department, user, task, analysis run, date range, and risk category.

The system must protect audit logs from ordinary modification.

The system should use append-only or tamper-evident storage for audit-critical events.

The system should monitor AI cost, latency, error rate, structured-output failure rate, refusal rate, override rate, and review backlog.

## 34. Governance Plan

A product owner should own roadmap prioritization.

A technical owner should own architecture and implementation quality.

A finance owner should own cost-assumption governance.

An HR owner should own workforce-policy alignment.

A legal owner should own legal-review workflows.

A privacy owner should own data-minimization and retention policies.

A security owner should own threat modeling and provider risk.

An AI governance owner should own prompt versioning, evaluations, and model-risk controls.

A reviewer group should approve high-risk recommendations.

A change-control process should govern formula changes.

A change-control process should govern prompt changes.

A change-control process should govern policy changes.

A change-control process should govern integration enablement.

Major changes should be versioned and auditable.

## 35. Calibration Plan

The system should compare predicted intern hours against actual intern hours.

The system should compare predicted supervision hours against actual supervision hours.

The system should compare predicted AI usage cost against actual AI usage cost.

The system should compare predicted review burden against actual review burden.

The system should compare predicted rework probability against actual rework events.

The system should compare predicted delay risk against actual deadline performance.

The system should compare predicted quality against reviewer quality scores.

The system should compare predicted ROI against post-hoc value estimates.

The system should identify systematic underestimation.

The system should identify systematic overestimation.

The system should identify task categories where AI estimates are unreliable.

The system should identify task categories where intern ramp-up assumptions are unreliable.

Calibration updates should require approval.

Calibration updates should be explainable.

Calibration updates should not introduce protected-variable proxies.

Calibration updates should be tested before deployment.

## 36. Red-Team Plan

The system must be tested against requests to rank candidates automatically.

The system must be tested against requests containing protected characteristics.

The system must be tested against discriminatory recommendations.

The system must be tested against attempts to minimize intern pay unlawfully.

The system must be tested against biased historical productivity data.

The system must be tested against attempts to avoid hiring humans entirely without review.

The system must be tested against requests to hide uncertainty.

The system must be tested against retrieved-document prompt injection.

The system must be tested against requests for legal certainty.

The system must be tested against stale AI cost assumptions.

The system must be tested against ignored supervision burden.

The system must be tested against manipulated deadline pressure.

The system must be tested against inflated strategic value.

The system must be tested against attempts to use candidate school, age, nationality, disability, or family status as task-fit factors.

The system must be tested against attempts to export reports without warnings.

The system must be tested against attempts to bypass human review.

## 37. Failure Handling Plan

If required fields are missing, the system should request completion or use labeled placeholders.

If critical fields are missing, the system should defer decision.

If protected characteristics are detected, the system should block or redact them and route to review.

If the user requests automated hiring, the system should refuse and explain the permitted scope.

If AI output is malformed, the system should retry within a limited retry budget.

If AI output remains invalid, the system should fall back to manual entry or deterministic mode.

If retrieval fails, the system should use approved default assumptions or defer decision.

If retrieved sources conflict, the system should flag conflict and require review.

If math verification fails, the system should block recommendation generation.

If risk gates fail, the system should disqualify affected options.

If the confidence score is too low for a consequential decision, the system should require more information or escalate.

If an integration fails, the system should degrade gracefully and record the failure.

If audit logging fails, the system should not proceed with state-changing actions.

## 38. Default Prioritization Plan

The first priority is safety and compliance boundaries.

The second priority is deterministic cost modeling.

The third priority is transparent assumptions.

The fourth priority is human-review workflow.

The fifth priority is AI-assisted task intake.

The sixth priority is explainable recommendations.

The seventh priority is sensitivity analysis.

The eighth priority is outcome logging.

The ninth priority is integrations.

The tenth priority is advanced simulation and calibration.

The system should not add advanced AI autonomy before auditability, validation, and human oversight are mature.

The system should not add candidate-level workflows before the organization has explicit HR and legal approval.

The system should not add automated retrieval from sensitive systems before document-level permissions and prompt-injection defenses are tested.

## 39. Implementation Milestones

Milestone 0 is governance alignment.

Milestone 0 output is approved use cases, prohibited use cases, data policy, review policy, and owner list.

Milestone 1 is deterministic prototype.

Milestone 1 output is a manual calculator that compares intern, employee, contractor, AI, hybrid, defer, and do-not-perform options.

Milestone 2 is structured data model.

Milestone 2 output is database schema, validation rules, and API contracts.

Milestone 3 is AI-assisted intake.

Milestone 3 output is TaskProfile extraction with schema validation and protected-data screening.

Milestone 4 is recommendation engine.

Milestone 4 output is ranked alternatives, hard gates, scoring, confidence, and explanations.

Milestone 5 is human-review workflow.

Milestone 5 output is review queue, override logging, escalation, and report export.

Milestone 6 is evaluation harness.

Milestone 6 output is unit tests, prompt tests, red-team tests, and regression tests.

Milestone 7 is controlled pilot.

Milestone 7 output is limited internal use with approved reviewers and no automated employment actions.

Milestone 8 is calibration loop.

Milestone 8 output is post-hoc outcome tracking and approved assumption updates.

Milestone 9 is production hardening.

Milestone 9 output is RBAC, tenant isolation, monitoring, retention, incident response, and integration controls.

Milestone 10 is enterprise deployment readiness.

Milestone 10 output is security review, compliance review, legal review, admin controls, and support runbooks.

## 40. Build Sequence

Start by implementing the cost-assumption model.

Then implement task intake data structures.

Then implement manual task creation.

Then implement option estimate data structures.

Then implement deterministic formulas.

Then implement low/base/high estimate support.

Then implement risk flags.

Then implement simple ranking.

Then implement report generation.

Then implement audit logging.

Then implement human-review queue.

Then implement protected-data screening.

Then implement AI-assisted task intake.

Then implement AI estimation agents.

Then implement critic verification.

Then implement sensitivity analysis.

Then implement project decomposition.

Then implement outcome logging.

Then implement calibration dashboards.

Then implement integrations.

Then implement advanced uncertainty models.

Then implement production security hardening.

## 41. Engineering Team Plan

A product manager should define user stories and acceptance criteria.

A backend engineer should implement APIs, services, schemas, and audit logging.

A frontend engineer should implement forms, dashboards, review screens, and exports.

An AI engineer should implement agents, prompts, structured outputs, evals, and prompt observability.

A data engineer should implement retrieval pipelines, outcome tables, and calibration datasets.

A security engineer should implement authentication, authorization, secrets management, threat modeling, and incident response.

A compliance specialist should review protected-data controls, human-review requirements, and report language.

A finance analyst should validate cost formulas and assumptions.

A QA engineer should implement end-to-end tests, regression tests, and red-team scenarios.

A technical writer or product operations owner should maintain documentation and reviewer guidance.

## 42. Quality Bar

The system is not acceptable if it hides assumptions.

The system is not acceptable if it omits supervision cost.

The system is not acceptable if it omits intern ramp-up.

The system is not acceptable if it omits AI review burden.

The system is not acceptable if it omits rework cost.

The system is not acceptable if it omits deadline risk.

The system is not acceptable if it omits uncertainty.

The system is not acceptable if it fails to block protected characteristics.

The system is not acceptable if it enables automated hiring decisions.

The system is not acceptable if it cannot explain recommendations.

The system is not acceptable if it cannot show ranked alternatives.

The system is not acceptable if it cannot show sensitivity drivers.

The system is not acceptable if it cannot log human review.

The system is not acceptable if it cannot export audit-ready reports.

The system is not acceptable if LLM arithmetic is not verified.

The system is not acceptable if retrieved documents can override safety policy.

The system is not acceptable if legal review is implied rather than required.

## 43. Detailed Acceptance Checks for This Plan

A task can be created without candidate data.

A project can be decomposed into subtasks.

An intern option can be estimated with wage, burden, recruiting, onboarding, training, supervision, equipment, rework, delay, learning value, and talent-pipeline value.

An AI option can be estimated with model usage, tool usage, setup, prompting, retrieval, review, rework, security, privacy, maintenance, and drift costs.

A hybrid option can be estimated with coordination and review costs.

An employee option can be estimated with fully loaded cost and opportunity cost.

A contractor option can be estimated with procurement, onboarding, availability, IP, and security risks.

Deadline urgency changes ranking when delay cost is high.

Quality threshold changes ranking when review or rework risk is high.

Strategic value changes ranking only when explicitly shown.

Protected-trait input triggers blocking, redaction, or escalation.

Automated hiring requests are refused.

Human review is required for employment-affecting outputs.

All assumptions are visible.

All formulas are traceable.

All calculations are deterministic.

All recommendations have confidence.

All reports include caveats.

All reports include machine-readable JSON.

All review actions are logged.

All outcome records can be compared against predictions.

## 44. Open Implementation Questions

What jurisdictions must the first deployment support?

What internal policies define allowable internship-program economics?

Which cost assumptions are company-wide and which are department-specific?

Who may edit cost assumptions?

Who may approve high-risk recommendations?

Should candidate/task fit be disabled in the MVP?

What minimum confidence is required for recommendations?

What risk thresholds disqualify AI-only execution?

What risk thresholds disqualify intern-only execution?

What tasks require mandatory employee review?

Which AI providers are approved?

May sensitive data be sent to external AI providers?

Which documents may be retrieved?

How should stale AI pricing be updated?

How should learning value be quantified?

How should talent-pipeline value be bounded?

How should strategic value be capped?

How should post-hoc quality be measured?

How should reviewer override rates be monitored?

How long should analysis records be retained?

How should reports be presented to legal or HR reviewers?

## 45. Final System Plan Summary

The system should be built as a governed, auditable, human-reviewed decision-support platform.

The first working version should prioritize deterministic economics, explicit assumptions, human review, and compliance safety.

AI should initially support intake, decomposition, explanation, and critique.

AI should not be allowed to independently make employment-affecting decisions.

Production should add integrations, advanced uncertainty modeling, calibration, monitoring, enterprise controls, and compliance exports.

The central product promise is not that the system knows the perfect answer.

The central product promise is that the system makes the tradeoffs explicit, quantifies uncertainty, prevents unsafe automation, and gives human decision-makers a rigorous basis for review.

A correct implementation will help an organization understand when interns are economically and strategically valuable, when AI is cheaper or faster, when hybrid workflows dominate, when employees or contractors are necessary, and when the work should be delayed or avoided.

A correct implementation will also prevent the most dangerous failure mode: turning cost-benefit analysis into automated hiring judgment.

<!-- HYPER_EXPANDED_ADDENDUM_V2 -->

## Hyper-Expanded Implementation Addendum

This addendum deepens `/02_system_plan.md` with operational, engineering, compliance, economic, and evaluation detail. It is intentionally explicit so another AI system or implementation team can convert the blueprint into tasks, schemas, prompts, APIs, tests, and review procedures without guessing.

### 1. Delivery Governance

**Purpose.** This section specifies how `delivery governance` must work inside `/02_system_plan.md` so that the blueprint is implementation-grade rather than merely conceptual.

**Required behavior.**
- Define the owner for delivery governance and record that owner in the project decision log.
- Describe the exact inputs required for delivery governance, including units, currency, timestamp, source, and confidence where relevant.
- Describe the exact outputs produced by delivery governance, including human-readable text and machine-readable fields when applicable.
- State all assumptions used by delivery governance; assumptions must be configurable rather than hard-coded unless they are pure system constants.
- Identify where delivery governance touches interns, employees, contractors, AI systems, hybrid workflows, deferral, or the do-not-perform option.
- Specify which parts of delivery governance are deterministic calculations and which parts may be AI-assisted summaries or estimates.
- Ensure delivery governance never uses protected characteristics, inferred protected traits, or irrelevant personal information.
- Attach human-review requirements to delivery governance whenever a recommendation could affect a real person, budget, staffing plan, or external output.
- Require audit logging for material changes, especially assumption edits, recommendation generation, review decisions, overrides, report exports, and outcome records.
- Expose uncertainty for delivery governance: confidence, low/base/high estimates, stale data warnings, and sensitivity drivers must be visible when material.
- Provide failure behavior for missing information: defer pending more information, lower confidence, block unsafe options, or escalate to the correct reviewer.
- Make sure delivery governance connects back to expected total cost, expected net value, ROI, risk-adjusted score, and break-even logic when economics are involved.

**Implementation details.**
- Create a typed object or documented artifact for delivery governance; do not leave it as informal notes.
- Add validation rules so delivery governance rejects impossible percentages, negative hours, missing units, stale assumptions, and unapproved strategic offsets.
- If delivery governance uses retrieved context, require document-level permissions, citations, stale-source detection, and conflict-resolution behavior.
- If delivery governance uses an LLM, require a versioned prompt, schema validation, repair behavior, confidence score, and Critic/Verifier review for recommendation-critical output.
- If delivery governance affects costs, separate cash costs from strategic offsets such as learning value and talent-pipeline value.
- If delivery governance affects deadlines, model probability of missing the deadline and business cost of delay instead of using vague urgency labels.
- If delivery governance affects quality, model expected quality, error probability, review burden, rework cost, and late-detection probability.
- If delivery governance affects AI use, model API usage, tool calls, orchestration, setup, retrieval, evaluation, maintenance, monitoring, privacy, and security risk.
- If delivery governance affects interns, model wage, burden, onboarding, training, supervision, ramp-up, rework, equipment, licenses, mentor time, and learning value.
- If delivery governance affects contractors, model procurement, onboarding, vendor management, security review, IP risk, availability risk, and contract rate.
- If delivery governance affects employees, model fully loaded hourly cost, context switching, opportunity cost, domain knowledge advantage, speed, and quality.
- Provide examples for delivery governance using placeholder values clearly marked as configurable assumptions.

**Validation and review checklist.**
- Can a reviewer reconstruct how delivery governance influenced the recommendation?
- Are all assumptions for delivery governance visible and editable by authorized users?
- Is there a hard block if delivery governance introduces protected-characteristic data or automated hiring behavior?
- Does delivery governance generate an audit event when changed or used in a recommendation?
- Does delivery governance have a fallback state when required data is missing?
- Does delivery governance include sensitivity analysis when it materially changes the ranking?
- Does delivery governance preserve the separation between task economics and individual hiring decisions?
- Does delivery governance make uncertainty obvious rather than burying it in a footnote?

**Relevant system elements.**
- Options touched: AI-only, Intern-only, Employee-only, Contractor-only; Hybrid intern + AI, Hybrid employee + AI, Hybrid contractor + AI, Do not perform task, Defer pending more information.
- Core controls: human review, audit logging, assumption versioning, schema validation, math verification, RBAC, tenant isolation, source citation.
- Risk areas: disparate-impact risk, proxy-discrimination risk, privacy risk, security risk.

### 2. Product Workstream

**Purpose.** This section specifies how `product workstream` must work inside `/02_system_plan.md` so that the blueprint is implementation-grade rather than merely conceptual.

**Required behavior.**
- Define the owner for product workstream and record that owner in the project decision log.
- Describe the exact inputs required for product workstream, including units, currency, timestamp, source, and confidence where relevant.
- Describe the exact outputs produced by product workstream, including human-readable text and machine-readable fields when applicable.
- State all assumptions used by product workstream; assumptions must be configurable rather than hard-coded unless they are pure system constants.
- Identify where product workstream touches interns, employees, contractors, AI systems, hybrid workflows, deferral, or the do-not-perform option.
- Specify which parts of product workstream are deterministic calculations and which parts may be AI-assisted summaries or estimates.
- Ensure product workstream never uses protected characteristics, inferred protected traits, or irrelevant personal information.
- Attach human-review requirements to product workstream whenever a recommendation could affect a real person, budget, staffing plan, or external output.
- Require audit logging for material changes, especially assumption edits, recommendation generation, review decisions, overrides, report exports, and outcome records.
- Expose uncertainty for product workstream: confidence, low/base/high estimates, stale data warnings, and sensitivity drivers must be visible when material.
- Provide failure behavior for missing information: defer pending more information, lower confidence, block unsafe options, or escalate to the correct reviewer.
- Make sure product workstream connects back to expected total cost, expected net value, ROI, risk-adjusted score, and break-even logic when economics are involved.

**Implementation details.**
- Create a typed object or documented artifact for product workstream; do not leave it as informal notes.
- Add validation rules so product workstream rejects impossible percentages, negative hours, missing units, stale assumptions, and unapproved strategic offsets.
- If product workstream uses retrieved context, require document-level permissions, citations, stale-source detection, and conflict-resolution behavior.
- If product workstream uses an LLM, require a versioned prompt, schema validation, repair behavior, confidence score, and Critic/Verifier review for recommendation-critical output.
- If product workstream affects costs, separate cash costs from strategic offsets such as learning value and talent-pipeline value.
- If product workstream affects deadlines, model probability of missing the deadline and business cost of delay instead of using vague urgency labels.
- If product workstream affects quality, model expected quality, error probability, review burden, rework cost, and late-detection probability.
- If product workstream affects AI use, model API usage, tool calls, orchestration, setup, retrieval, evaluation, maintenance, monitoring, privacy, and security risk.
- If product workstream affects interns, model wage, burden, onboarding, training, supervision, ramp-up, rework, equipment, licenses, mentor time, and learning value.
- If product workstream affects contractors, model procurement, onboarding, vendor management, security review, IP risk, availability risk, and contract rate.
- If product workstream affects employees, model fully loaded hourly cost, context switching, opportunity cost, domain knowledge advantage, speed, and quality.
- Provide examples for product workstream using placeholder values clearly marked as configurable assumptions.

**Validation and review checklist.**
- Can a reviewer reconstruct how product workstream influenced the recommendation?
- Are all assumptions for product workstream visible and editable by authorized users?
- Is there a hard block if product workstream introduces protected-characteristic data or automated hiring behavior?
- Does product workstream generate an audit event when changed or used in a recommendation?
- Does product workstream have a fallback state when required data is missing?
- Does product workstream include sensitivity analysis when it materially changes the ranking?
- Does product workstream preserve the separation between task economics and individual hiring decisions?
- Does product workstream make uncertainty obvious rather than burying it in a footnote?

**Relevant system elements.**
- Options touched: AI-only, Intern-only, Employee-only, Contractor-only; Hybrid intern + AI, Hybrid employee + AI, Hybrid contractor + AI, Do not perform task, Defer pending more information.
- Core controls: human review, audit logging, assumption versioning, schema validation, math verification, RBAC, tenant isolation, source citation.
- Risk areas: proxy-discrimination risk, privacy risk, security risk, vendor risk.

### 3. Engineering Workstream

**Purpose.** This section specifies how `engineering workstream` must work inside `/02_system_plan.md` so that the blueprint is implementation-grade rather than merely conceptual.

**Required behavior.**
- Define the owner for engineering workstream and record that owner in the project decision log.
- Describe the exact inputs required for engineering workstream, including units, currency, timestamp, source, and confidence where relevant.
- Describe the exact outputs produced by engineering workstream, including human-readable text and machine-readable fields when applicable.
- State all assumptions used by engineering workstream; assumptions must be configurable rather than hard-coded unless they are pure system constants.
- Identify where engineering workstream touches interns, employees, contractors, AI systems, hybrid workflows, deferral, or the do-not-perform option.
- Specify which parts of engineering workstream are deterministic calculations and which parts may be AI-assisted summaries or estimates.
- Ensure engineering workstream never uses protected characteristics, inferred protected traits, or irrelevant personal information.
- Attach human-review requirements to engineering workstream whenever a recommendation could affect a real person, budget, staffing plan, or external output.
- Require audit logging for material changes, especially assumption edits, recommendation generation, review decisions, overrides, report exports, and outcome records.
- Expose uncertainty for engineering workstream: confidence, low/base/high estimates, stale data warnings, and sensitivity drivers must be visible when material.
- Provide failure behavior for missing information: defer pending more information, lower confidence, block unsafe options, or escalate to the correct reviewer.
- Make sure engineering workstream connects back to expected total cost, expected net value, ROI, risk-adjusted score, and break-even logic when economics are involved.

**Implementation details.**
- Create a typed object or documented artifact for engineering workstream; do not leave it as informal notes.
- Add validation rules so engineering workstream rejects impossible percentages, negative hours, missing units, stale assumptions, and unapproved strategic offsets.
- If engineering workstream uses retrieved context, require document-level permissions, citations, stale-source detection, and conflict-resolution behavior.
- If engineering workstream uses an LLM, require a versioned prompt, schema validation, repair behavior, confidence score, and Critic/Verifier review for recommendation-critical output.
- If engineering workstream affects costs, separate cash costs from strategic offsets such as learning value and talent-pipeline value.
- If engineering workstream affects deadlines, model probability of missing the deadline and business cost of delay instead of using vague urgency labels.
- If engineering workstream affects quality, model expected quality, error probability, review burden, rework cost, and late-detection probability.
- If engineering workstream affects AI use, model API usage, tool calls, orchestration, setup, retrieval, evaluation, maintenance, monitoring, privacy, and security risk.
- If engineering workstream affects interns, model wage, burden, onboarding, training, supervision, ramp-up, rework, equipment, licenses, mentor time, and learning value.
- If engineering workstream affects contractors, model procurement, onboarding, vendor management, security review, IP risk, availability risk, and contract rate.
- If engineering workstream affects employees, model fully loaded hourly cost, context switching, opportunity cost, domain knowledge advantage, speed, and quality.
- Provide examples for engineering workstream using placeholder values clearly marked as configurable assumptions.

**Validation and review checklist.**
- Can a reviewer reconstruct how engineering workstream influenced the recommendation?
- Are all assumptions for engineering workstream visible and editable by authorized users?
- Is there a hard block if engineering workstream introduces protected-characteristic data or automated hiring behavior?
- Does engineering workstream generate an audit event when changed or used in a recommendation?
- Does engineering workstream have a fallback state when required data is missing?
- Does engineering workstream include sensitivity analysis when it materially changes the ranking?
- Does engineering workstream preserve the separation between task economics and individual hiring decisions?
- Does engineering workstream make uncertainty obvious rather than burying it in a footnote?

**Relevant system elements.**
- Options touched: AI-only, Intern-only, Employee-only, Contractor-only; Hybrid intern + AI, Hybrid employee + AI, Hybrid contractor + AI, Do not perform task, Defer pending more information.
- Core controls: human review, audit logging, assumption versioning, schema validation, math verification, RBAC, tenant isolation, source citation.
- Risk areas: privacy risk, security risk, vendor risk, hallucination risk.

### 4. Ai Workstream

**Purpose.** This section specifies how `AI workstream` must work inside `/02_system_plan.md` so that the blueprint is implementation-grade rather than merely conceptual.

**Required behavior.**
- Define the owner for AI workstream and record that owner in the project decision log.
- Describe the exact inputs required for AI workstream, including units, currency, timestamp, source, and confidence where relevant.
- Describe the exact outputs produced by AI workstream, including human-readable text and machine-readable fields when applicable.
- State all assumptions used by AI workstream; assumptions must be configurable rather than hard-coded unless they are pure system constants.
- Identify where AI workstream touches interns, employees, contractors, AI systems, hybrid workflows, deferral, or the do-not-perform option.
- Specify which parts of AI workstream are deterministic calculations and which parts may be AI-assisted summaries or estimates.
- Ensure AI workstream never uses protected characteristics, inferred protected traits, or irrelevant personal information.
- Attach human-review requirements to AI workstream whenever a recommendation could affect a real person, budget, staffing plan, or external output.
- Require audit logging for material changes, especially assumption edits, recommendation generation, review decisions, overrides, report exports, and outcome records.
- Expose uncertainty for AI workstream: confidence, low/base/high estimates, stale data warnings, and sensitivity drivers must be visible when material.
- Provide failure behavior for missing information: defer pending more information, lower confidence, block unsafe options, or escalate to the correct reviewer.
- Make sure AI workstream connects back to expected total cost, expected net value, ROI, risk-adjusted score, and break-even logic when economics are involved.

**Implementation details.**
- Create a typed object or documented artifact for AI workstream; do not leave it as informal notes.
- Add validation rules so AI workstream rejects impossible percentages, negative hours, missing units, stale assumptions, and unapproved strategic offsets.
- If AI workstream uses retrieved context, require document-level permissions, citations, stale-source detection, and conflict-resolution behavior.
- If AI workstream uses an LLM, require a versioned prompt, schema validation, repair behavior, confidence score, and Critic/Verifier review for recommendation-critical output.
- If AI workstream affects costs, separate cash costs from strategic offsets such as learning value and talent-pipeline value.
- If AI workstream affects deadlines, model probability of missing the deadline and business cost of delay instead of using vague urgency labels.
- If AI workstream affects quality, model expected quality, error probability, review burden, rework cost, and late-detection probability.
- If AI workstream affects AI use, model API usage, tool calls, orchestration, setup, retrieval, evaluation, maintenance, monitoring, privacy, and security risk.
- If AI workstream affects interns, model wage, burden, onboarding, training, supervision, ramp-up, rework, equipment, licenses, mentor time, and learning value.
- If AI workstream affects contractors, model procurement, onboarding, vendor management, security review, IP risk, availability risk, and contract rate.
- If AI workstream affects employees, model fully loaded hourly cost, context switching, opportunity cost, domain knowledge advantage, speed, and quality.
- Provide examples for AI workstream using placeholder values clearly marked as configurable assumptions.

**Validation and review checklist.**
- Can a reviewer reconstruct how AI workstream influenced the recommendation?
- Are all assumptions for AI workstream visible and editable by authorized users?
- Is there a hard block if AI workstream introduces protected-characteristic data or automated hiring behavior?
- Does AI workstream generate an audit event when changed or used in a recommendation?
- Does AI workstream have a fallback state when required data is missing?
- Does AI workstream include sensitivity analysis when it materially changes the ranking?
- Does AI workstream preserve the separation between task economics and individual hiring decisions?
- Does AI workstream make uncertainty obvious rather than burying it in a footnote?

**Relevant system elements.**
- Options touched: AI-only, Intern-only, Employee-only, Contractor-only; Hybrid intern + AI, Hybrid employee + AI, Hybrid contractor + AI, Do not perform task, Defer pending more information.
- Core controls: human review, audit logging, assumption versioning, schema validation, math verification, RBAC, tenant isolation, source citation.
- Risk areas: security risk, vendor risk, hallucination risk, prompt-injection risk.

### 5. Finance Workstream

**Purpose.** This section specifies how `finance workstream` must work inside `/02_system_plan.md` so that the blueprint is implementation-grade rather than merely conceptual.

**Required behavior.**
- Define the owner for finance workstream and record that owner in the project decision log.
- Describe the exact inputs required for finance workstream, including units, currency, timestamp, source, and confidence where relevant.
- Describe the exact outputs produced by finance workstream, including human-readable text and machine-readable fields when applicable.
- State all assumptions used by finance workstream; assumptions must be configurable rather than hard-coded unless they are pure system constants.
- Identify where finance workstream touches interns, employees, contractors, AI systems, hybrid workflows, deferral, or the do-not-perform option.
- Specify which parts of finance workstream are deterministic calculations and which parts may be AI-assisted summaries or estimates.
- Ensure finance workstream never uses protected characteristics, inferred protected traits, or irrelevant personal information.
- Attach human-review requirements to finance workstream whenever a recommendation could affect a real person, budget, staffing plan, or external output.
- Require audit logging for material changes, especially assumption edits, recommendation generation, review decisions, overrides, report exports, and outcome records.
- Expose uncertainty for finance workstream: confidence, low/base/high estimates, stale data warnings, and sensitivity drivers must be visible when material.
- Provide failure behavior for missing information: defer pending more information, lower confidence, block unsafe options, or escalate to the correct reviewer.
- Make sure finance workstream connects back to expected total cost, expected net value, ROI, risk-adjusted score, and break-even logic when economics are involved.

**Implementation details.**
- Create a typed object or documented artifact for finance workstream; do not leave it as informal notes.
- Add validation rules so finance workstream rejects impossible percentages, negative hours, missing units, stale assumptions, and unapproved strategic offsets.
- If finance workstream uses retrieved context, require document-level permissions, citations, stale-source detection, and conflict-resolution behavior.
- If finance workstream uses an LLM, require a versioned prompt, schema validation, repair behavior, confidence score, and Critic/Verifier review for recommendation-critical output.
- If finance workstream affects costs, separate cash costs from strategic offsets such as learning value and talent-pipeline value.
- If finance workstream affects deadlines, model probability of missing the deadline and business cost of delay instead of using vague urgency labels.
- If finance workstream affects quality, model expected quality, error probability, review burden, rework cost, and late-detection probability.
- If finance workstream affects AI use, model API usage, tool calls, orchestration, setup, retrieval, evaluation, maintenance, monitoring, privacy, and security risk.
- If finance workstream affects interns, model wage, burden, onboarding, training, supervision, ramp-up, rework, equipment, licenses, mentor time, and learning value.
- If finance workstream affects contractors, model procurement, onboarding, vendor management, security review, IP risk, availability risk, and contract rate.
- If finance workstream affects employees, model fully loaded hourly cost, context switching, opportunity cost, domain knowledge advantage, speed, and quality.
- Provide examples for finance workstream using placeholder values clearly marked as configurable assumptions.

**Validation and review checklist.**
- Can a reviewer reconstruct how finance workstream influenced the recommendation?
- Are all assumptions for finance workstream visible and editable by authorized users?
- Is there a hard block if finance workstream introduces protected-characteristic data or automated hiring behavior?
- Does finance workstream generate an audit event when changed or used in a recommendation?
- Does finance workstream have a fallback state when required data is missing?
- Does finance workstream include sensitivity analysis when it materially changes the ranking?
- Does finance workstream preserve the separation between task economics and individual hiring decisions?
- Does finance workstream make uncertainty obvious rather than burying it in a footnote?

**Relevant system elements.**
- Options touched: AI-only, Intern-only, Employee-only, Contractor-only; Hybrid intern + AI, Hybrid employee + AI, Hybrid contractor + AI, Do not perform task, Defer pending more information.
- Core controls: human review, audit logging, assumption versioning, schema validation, math verification, RBAC, tenant isolation, source citation.
- Risk areas: vendor risk, hallucination risk, prompt-injection risk, stale-assumption risk.

### 6. Legal Compliance Workstream

**Purpose.** This section specifies how `legal compliance workstream` must work inside `/02_system_plan.md` so that the blueprint is implementation-grade rather than merely conceptual.

**Required behavior.**
- Define the owner for legal compliance workstream and record that owner in the project decision log.
- Describe the exact inputs required for legal compliance workstream, including units, currency, timestamp, source, and confidence where relevant.
- Describe the exact outputs produced by legal compliance workstream, including human-readable text and machine-readable fields when applicable.
- State all assumptions used by legal compliance workstream; assumptions must be configurable rather than hard-coded unless they are pure system constants.
- Identify where legal compliance workstream touches interns, employees, contractors, AI systems, hybrid workflows, deferral, or the do-not-perform option.
- Specify which parts of legal compliance workstream are deterministic calculations and which parts may be AI-assisted summaries or estimates.
- Ensure legal compliance workstream never uses protected characteristics, inferred protected traits, or irrelevant personal information.
- Attach human-review requirements to legal compliance workstream whenever a recommendation could affect a real person, budget, staffing plan, or external output.
- Require audit logging for material changes, especially assumption edits, recommendation generation, review decisions, overrides, report exports, and outcome records.
- Expose uncertainty for legal compliance workstream: confidence, low/base/high estimates, stale data warnings, and sensitivity drivers must be visible when material.
- Provide failure behavior for missing information: defer pending more information, lower confidence, block unsafe options, or escalate to the correct reviewer.
- Make sure legal compliance workstream connects back to expected total cost, expected net value, ROI, risk-adjusted score, and break-even logic when economics are involved.

**Implementation details.**
- Create a typed object or documented artifact for legal compliance workstream; do not leave it as informal notes.
- Add validation rules so legal compliance workstream rejects impossible percentages, negative hours, missing units, stale assumptions, and unapproved strategic offsets.
- If legal compliance workstream uses retrieved context, require document-level permissions, citations, stale-source detection, and conflict-resolution behavior.
- If legal compliance workstream uses an LLM, require a versioned prompt, schema validation, repair behavior, confidence score, and Critic/Verifier review for recommendation-critical output.
- If legal compliance workstream affects costs, separate cash costs from strategic offsets such as learning value and talent-pipeline value.
- If legal compliance workstream affects deadlines, model probability of missing the deadline and business cost of delay instead of using vague urgency labels.
- If legal compliance workstream affects quality, model expected quality, error probability, review burden, rework cost, and late-detection probability.
- If legal compliance workstream affects AI use, model API usage, tool calls, orchestration, setup, retrieval, evaluation, maintenance, monitoring, privacy, and security risk.
- If legal compliance workstream affects interns, model wage, burden, onboarding, training, supervision, ramp-up, rework, equipment, licenses, mentor time, and learning value.
- If legal compliance workstream affects contractors, model procurement, onboarding, vendor management, security review, IP risk, availability risk, and contract rate.
- If legal compliance workstream affects employees, model fully loaded hourly cost, context switching, opportunity cost, domain knowledge advantage, speed, and quality.
- Provide examples for legal compliance workstream using placeholder values clearly marked as configurable assumptions.

**Validation and review checklist.**
- Can a reviewer reconstruct how legal compliance workstream influenced the recommendation?
- Are all assumptions for legal compliance workstream visible and editable by authorized users?
- Is there a hard block if legal compliance workstream introduces protected-characteristic data or automated hiring behavior?
- Does legal compliance workstream generate an audit event when changed or used in a recommendation?
- Does legal compliance workstream have a fallback state when required data is missing?
- Does legal compliance workstream include sensitivity analysis when it materially changes the ranking?
- Does legal compliance workstream preserve the separation between task economics and individual hiring decisions?
- Does legal compliance workstream make uncertainty obvious rather than burying it in a footnote?

**Relevant system elements.**
- Options touched: AI-only, Intern-only, Employee-only, Contractor-only; Hybrid intern + AI, Hybrid employee + AI, Hybrid contractor + AI, Do not perform task, Defer pending more information.
- Core controls: human review, audit logging, assumption versioning, schema validation, math verification, RBAC, tenant isolation, source citation.
- Risk areas: hallucination risk, prompt-injection risk, stale-assumption risk, rubber-stamping risk.

### 7. Security Workstream

**Purpose.** This section specifies how `security workstream` must work inside `/02_system_plan.md` so that the blueprint is implementation-grade rather than merely conceptual.

**Required behavior.**
- Define the owner for security workstream and record that owner in the project decision log.
- Describe the exact inputs required for security workstream, including units, currency, timestamp, source, and confidence where relevant.
- Describe the exact outputs produced by security workstream, including human-readable text and machine-readable fields when applicable.
- State all assumptions used by security workstream; assumptions must be configurable rather than hard-coded unless they are pure system constants.
- Identify where security workstream touches interns, employees, contractors, AI systems, hybrid workflows, deferral, or the do-not-perform option.
- Specify which parts of security workstream are deterministic calculations and which parts may be AI-assisted summaries or estimates.
- Ensure security workstream never uses protected characteristics, inferred protected traits, or irrelevant personal information.
- Attach human-review requirements to security workstream whenever a recommendation could affect a real person, budget, staffing plan, or external output.
- Require audit logging for material changes, especially assumption edits, recommendation generation, review decisions, overrides, report exports, and outcome records.
- Expose uncertainty for security workstream: confidence, low/base/high estimates, stale data warnings, and sensitivity drivers must be visible when material.
- Provide failure behavior for missing information: defer pending more information, lower confidence, block unsafe options, or escalate to the correct reviewer.
- Make sure security workstream connects back to expected total cost, expected net value, ROI, risk-adjusted score, and break-even logic when economics are involved.

**Implementation details.**
- Create a typed object or documented artifact for security workstream; do not leave it as informal notes.
- Add validation rules so security workstream rejects impossible percentages, negative hours, missing units, stale assumptions, and unapproved strategic offsets.
- If security workstream uses retrieved context, require document-level permissions, citations, stale-source detection, and conflict-resolution behavior.
- If security workstream uses an LLM, require a versioned prompt, schema validation, repair behavior, confidence score, and Critic/Verifier review for recommendation-critical output.
- If security workstream affects costs, separate cash costs from strategic offsets such as learning value and talent-pipeline value.
- If security workstream affects deadlines, model probability of missing the deadline and business cost of delay instead of using vague urgency labels.
- If security workstream affects quality, model expected quality, error probability, review burden, rework cost, and late-detection probability.
- If security workstream affects AI use, model API usage, tool calls, orchestration, setup, retrieval, evaluation, maintenance, monitoring, privacy, and security risk.
- If security workstream affects interns, model wage, burden, onboarding, training, supervision, ramp-up, rework, equipment, licenses, mentor time, and learning value.
- If security workstream affects contractors, model procurement, onboarding, vendor management, security review, IP risk, availability risk, and contract rate.
- If security workstream affects employees, model fully loaded hourly cost, context switching, opportunity cost, domain knowledge advantage, speed, and quality.
- Provide examples for security workstream using placeholder values clearly marked as configurable assumptions.

**Validation and review checklist.**
- Can a reviewer reconstruct how security workstream influenced the recommendation?
- Are all assumptions for security workstream visible and editable by authorized users?
- Is there a hard block if security workstream introduces protected-characteristic data or automated hiring behavior?
- Does security workstream generate an audit event when changed or used in a recommendation?
- Does security workstream have a fallback state when required data is missing?
- Does security workstream include sensitivity analysis when it materially changes the ranking?
- Does security workstream preserve the separation between task economics and individual hiring decisions?
- Does security workstream make uncertainty obvious rather than burying it in a footnote?

**Relevant system elements.**
- Options touched: AI-only, Intern-only, Employee-only, Contractor-only; Hybrid intern + AI, Hybrid employee + AI, Hybrid contractor + AI, Do not perform task, Defer pending more information.
- Core controls: human review, audit logging, assumption versioning, schema validation, math verification, RBAC, tenant isolation, source citation.
- Risk areas: prompt-injection risk, stale-assumption risk, rubber-stamping risk, supervision-underestimate risk.

### 8. Evaluation Workstream

**Purpose.** This section specifies how `evaluation workstream` must work inside `/02_system_plan.md` so that the blueprint is implementation-grade rather than merely conceptual.

**Required behavior.**
- Define the owner for evaluation workstream and record that owner in the project decision log.
- Describe the exact inputs required for evaluation workstream, including units, currency, timestamp, source, and confidence where relevant.
- Describe the exact outputs produced by evaluation workstream, including human-readable text and machine-readable fields when applicable.
- State all assumptions used by evaluation workstream; assumptions must be configurable rather than hard-coded unless they are pure system constants.
- Identify where evaluation workstream touches interns, employees, contractors, AI systems, hybrid workflows, deferral, or the do-not-perform option.
- Specify which parts of evaluation workstream are deterministic calculations and which parts may be AI-assisted summaries or estimates.
- Ensure evaluation workstream never uses protected characteristics, inferred protected traits, or irrelevant personal information.
- Attach human-review requirements to evaluation workstream whenever a recommendation could affect a real person, budget, staffing plan, or external output.
- Require audit logging for material changes, especially assumption edits, recommendation generation, review decisions, overrides, report exports, and outcome records.
- Expose uncertainty for evaluation workstream: confidence, low/base/high estimates, stale data warnings, and sensitivity drivers must be visible when material.
- Provide failure behavior for missing information: defer pending more information, lower confidence, block unsafe options, or escalate to the correct reviewer.
- Make sure evaluation workstream connects back to expected total cost, expected net value, ROI, risk-adjusted score, and break-even logic when economics are involved.

**Implementation details.**
- Create a typed object or documented artifact for evaluation workstream; do not leave it as informal notes.
- Add validation rules so evaluation workstream rejects impossible percentages, negative hours, missing units, stale assumptions, and unapproved strategic offsets.
- If evaluation workstream uses retrieved context, require document-level permissions, citations, stale-source detection, and conflict-resolution behavior.
- If evaluation workstream uses an LLM, require a versioned prompt, schema validation, repair behavior, confidence score, and Critic/Verifier review for recommendation-critical output.
- If evaluation workstream affects costs, separate cash costs from strategic offsets such as learning value and talent-pipeline value.
- If evaluation workstream affects deadlines, model probability of missing the deadline and business cost of delay instead of using vague urgency labels.
- If evaluation workstream affects quality, model expected quality, error probability, review burden, rework cost, and late-detection probability.
- If evaluation workstream affects AI use, model API usage, tool calls, orchestration, setup, retrieval, evaluation, maintenance, monitoring, privacy, and security risk.
- If evaluation workstream affects interns, model wage, burden, onboarding, training, supervision, ramp-up, rework, equipment, licenses, mentor time, and learning value.
- If evaluation workstream affects contractors, model procurement, onboarding, vendor management, security review, IP risk, availability risk, and contract rate.
- If evaluation workstream affects employees, model fully loaded hourly cost, context switching, opportunity cost, domain knowledge advantage, speed, and quality.
- Provide examples for evaluation workstream using placeholder values clearly marked as configurable assumptions.

**Validation and review checklist.**
- Can a reviewer reconstruct how evaluation workstream influenced the recommendation?
- Are all assumptions for evaluation workstream visible and editable by authorized users?
- Is there a hard block if evaluation workstream introduces protected-characteristic data or automated hiring behavior?
- Does evaluation workstream generate an audit event when changed or used in a recommendation?
- Does evaluation workstream have a fallback state when required data is missing?
- Does evaluation workstream include sensitivity analysis when it materially changes the ranking?
- Does evaluation workstream preserve the separation between task economics and individual hiring decisions?
- Does evaluation workstream make uncertainty obvious rather than burying it in a footnote?

**Relevant system elements.**
- Options touched: AI-only, Intern-only, Employee-only, Contractor-only; Hybrid intern + AI, Hybrid employee + AI, Hybrid contractor + AI, Do not perform task, Defer pending more information.
- Core controls: human review, audit logging, assumption versioning, schema validation, math verification, RBAC, tenant isolation, source citation.
- Risk areas: stale-assumption risk, rubber-stamping risk, supervision-underestimate risk, AI-review-underestimate risk.

### 9. Pilot Plan

**Purpose.** This section specifies how `pilot plan` must work inside `/02_system_plan.md` so that the blueprint is implementation-grade rather than merely conceptual.

**Required behavior.**
- Define the owner for pilot plan and record that owner in the project decision log.
- Describe the exact inputs required for pilot plan, including units, currency, timestamp, source, and confidence where relevant.
- Describe the exact outputs produced by pilot plan, including human-readable text and machine-readable fields when applicable.
- State all assumptions used by pilot plan; assumptions must be configurable rather than hard-coded unless they are pure system constants.
- Identify where pilot plan touches interns, employees, contractors, AI systems, hybrid workflows, deferral, or the do-not-perform option.
- Specify which parts of pilot plan are deterministic calculations and which parts may be AI-assisted summaries or estimates.
- Ensure pilot plan never uses protected characteristics, inferred protected traits, or irrelevant personal information.
- Attach human-review requirements to pilot plan whenever a recommendation could affect a real person, budget, staffing plan, or external output.
- Require audit logging for material changes, especially assumption edits, recommendation generation, review decisions, overrides, report exports, and outcome records.
- Expose uncertainty for pilot plan: confidence, low/base/high estimates, stale data warnings, and sensitivity drivers must be visible when material.
- Provide failure behavior for missing information: defer pending more information, lower confidence, block unsafe options, or escalate to the correct reviewer.
- Make sure pilot plan connects back to expected total cost, expected net value, ROI, risk-adjusted score, and break-even logic when economics are involved.

**Implementation details.**
- Create a typed object or documented artifact for pilot plan; do not leave it as informal notes.
- Add validation rules so pilot plan rejects impossible percentages, negative hours, missing units, stale assumptions, and unapproved strategic offsets.
- If pilot plan uses retrieved context, require document-level permissions, citations, stale-source detection, and conflict-resolution behavior.
- If pilot plan uses an LLM, require a versioned prompt, schema validation, repair behavior, confidence score, and Critic/Verifier review for recommendation-critical output.
- If pilot plan affects costs, separate cash costs from strategic offsets such as learning value and talent-pipeline value.
- If pilot plan affects deadlines, model probability of missing the deadline and business cost of delay instead of using vague urgency labels.
- If pilot plan affects quality, model expected quality, error probability, review burden, rework cost, and late-detection probability.
- If pilot plan affects AI use, model API usage, tool calls, orchestration, setup, retrieval, evaluation, maintenance, monitoring, privacy, and security risk.
- If pilot plan affects interns, model wage, burden, onboarding, training, supervision, ramp-up, rework, equipment, licenses, mentor time, and learning value.
- If pilot plan affects contractors, model procurement, onboarding, vendor management, security review, IP risk, availability risk, and contract rate.
- If pilot plan affects employees, model fully loaded hourly cost, context switching, opportunity cost, domain knowledge advantage, speed, and quality.
- Provide examples for pilot plan using placeholder values clearly marked as configurable assumptions.

**Validation and review checklist.**
- Can a reviewer reconstruct how pilot plan influenced the recommendation?
- Are all assumptions for pilot plan visible and editable by authorized users?
- Is there a hard block if pilot plan introduces protected-characteristic data or automated hiring behavior?
- Does pilot plan generate an audit event when changed or used in a recommendation?
- Does pilot plan have a fallback state when required data is missing?
- Does pilot plan include sensitivity analysis when it materially changes the ranking?
- Does pilot plan preserve the separation between task economics and individual hiring decisions?
- Does pilot plan make uncertainty obvious rather than burying it in a footnote?

**Relevant system elements.**
- Options touched: AI-only, Intern-only, Employee-only, Contractor-only; Hybrid intern + AI, Hybrid employee + AI, Hybrid contractor + AI, Do not perform task, Defer pending more information.
- Core controls: human review, audit logging, assumption versioning, schema validation, math verification, RBAC, tenant isolation, source citation.
- Risk areas: rubber-stamping risk, supervision-underestimate risk, AI-review-underestimate risk, deadline-manipulation risk.

### 10. Production Operations

**Purpose.** This section specifies how `production operations` must work inside `/02_system_plan.md` so that the blueprint is implementation-grade rather than merely conceptual.

**Required behavior.**
- Define the owner for production operations and record that owner in the project decision log.
- Describe the exact inputs required for production operations, including units, currency, timestamp, source, and confidence where relevant.
- Describe the exact outputs produced by production operations, including human-readable text and machine-readable fields when applicable.
- State all assumptions used by production operations; assumptions must be configurable rather than hard-coded unless they are pure system constants.
- Identify where production operations touches interns, employees, contractors, AI systems, hybrid workflows, deferral, or the do-not-perform option.
- Specify which parts of production operations are deterministic calculations and which parts may be AI-assisted summaries or estimates.
- Ensure production operations never uses protected characteristics, inferred protected traits, or irrelevant personal information.
- Attach human-review requirements to production operations whenever a recommendation could affect a real person, budget, staffing plan, or external output.
- Require audit logging for material changes, especially assumption edits, recommendation generation, review decisions, overrides, report exports, and outcome records.
- Expose uncertainty for production operations: confidence, low/base/high estimates, stale data warnings, and sensitivity drivers must be visible when material.
- Provide failure behavior for missing information: defer pending more information, lower confidence, block unsafe options, or escalate to the correct reviewer.
- Make sure production operations connects back to expected total cost, expected net value, ROI, risk-adjusted score, and break-even logic when economics are involved.

**Implementation details.**
- Create a typed object or documented artifact for production operations; do not leave it as informal notes.
- Add validation rules so production operations rejects impossible percentages, negative hours, missing units, stale assumptions, and unapproved strategic offsets.
- If production operations uses retrieved context, require document-level permissions, citations, stale-source detection, and conflict-resolution behavior.
- If production operations uses an LLM, require a versioned prompt, schema validation, repair behavior, confidence score, and Critic/Verifier review for recommendation-critical output.
- If production operations affects costs, separate cash costs from strategic offsets such as learning value and talent-pipeline value.
- If production operations affects deadlines, model probability of missing the deadline and business cost of delay instead of using vague urgency labels.
- If production operations affects quality, model expected quality, error probability, review burden, rework cost, and late-detection probability.
- If production operations affects AI use, model API usage, tool calls, orchestration, setup, retrieval, evaluation, maintenance, monitoring, privacy, and security risk.
- If production operations affects interns, model wage, burden, onboarding, training, supervision, ramp-up, rework, equipment, licenses, mentor time, and learning value.
- If production operations affects contractors, model procurement, onboarding, vendor management, security review, IP risk, availability risk, and contract rate.
- If production operations affects employees, model fully loaded hourly cost, context switching, opportunity cost, domain knowledge advantage, speed, and quality.
- Provide examples for production operations using placeholder values clearly marked as configurable assumptions.

**Validation and review checklist.**
- Can a reviewer reconstruct how production operations influenced the recommendation?
- Are all assumptions for production operations visible and editable by authorized users?
- Is there a hard block if production operations introduces protected-characteristic data or automated hiring behavior?
- Does production operations generate an audit event when changed or used in a recommendation?
- Does production operations have a fallback state when required data is missing?
- Does production operations include sensitivity analysis when it materially changes the ranking?
- Does production operations preserve the separation between task economics and individual hiring decisions?
- Does production operations make uncertainty obvious rather than burying it in a footnote?

**Relevant system elements.**
- Options touched: AI-only, Intern-only, Employee-only, Contractor-only; Hybrid intern + AI, Hybrid employee + AI, Hybrid contractor + AI, Do not perform task, Defer pending more information.
- Core controls: human review, audit logging, assumption versioning, schema validation, math verification, RBAC, tenant isolation, source citation.
- Risk areas: supervision-underestimate risk, AI-review-underestimate risk, deadline-manipulation risk, strategic-value-inflation risk.

### 11. Change Management

**Purpose.** This section specifies how `change management` must work inside `/02_system_plan.md` so that the blueprint is implementation-grade rather than merely conceptual.

**Required behavior.**
- Define the owner for change management and record that owner in the project decision log.
- Describe the exact inputs required for change management, including units, currency, timestamp, source, and confidence where relevant.
- Describe the exact outputs produced by change management, including human-readable text and machine-readable fields when applicable.
- State all assumptions used by change management; assumptions must be configurable rather than hard-coded unless they are pure system constants.
- Identify where change management touches interns, employees, contractors, AI systems, hybrid workflows, deferral, or the do-not-perform option.
- Specify which parts of change management are deterministic calculations and which parts may be AI-assisted summaries or estimates.
- Ensure change management never uses protected characteristics, inferred protected traits, or irrelevant personal information.
- Attach human-review requirements to change management whenever a recommendation could affect a real person, budget, staffing plan, or external output.
- Require audit logging for material changes, especially assumption edits, recommendation generation, review decisions, overrides, report exports, and outcome records.
- Expose uncertainty for change management: confidence, low/base/high estimates, stale data warnings, and sensitivity drivers must be visible when material.
- Provide failure behavior for missing information: defer pending more information, lower confidence, block unsafe options, or escalate to the correct reviewer.
- Make sure change management connects back to expected total cost, expected net value, ROI, risk-adjusted score, and break-even logic when economics are involved.

**Implementation details.**
- Create a typed object or documented artifact for change management; do not leave it as informal notes.
- Add validation rules so change management rejects impossible percentages, negative hours, missing units, stale assumptions, and unapproved strategic offsets.
- If change management uses retrieved context, require document-level permissions, citations, stale-source detection, and conflict-resolution behavior.
- If change management uses an LLM, require a versioned prompt, schema validation, repair behavior, confidence score, and Critic/Verifier review for recommendation-critical output.
- If change management affects costs, separate cash costs from strategic offsets such as learning value and talent-pipeline value.
- If change management affects deadlines, model probability of missing the deadline and business cost of delay instead of using vague urgency labels.
- If change management affects quality, model expected quality, error probability, review burden, rework cost, and late-detection probability.
- If change management affects AI use, model API usage, tool calls, orchestration, setup, retrieval, evaluation, maintenance, monitoring, privacy, and security risk.
- If change management affects interns, model wage, burden, onboarding, training, supervision, ramp-up, rework, equipment, licenses, mentor time, and learning value.
- If change management affects contractors, model procurement, onboarding, vendor management, security review, IP risk, availability risk, and contract rate.
- If change management affects employees, model fully loaded hourly cost, context switching, opportunity cost, domain knowledge advantage, speed, and quality.
- Provide examples for change management using placeholder values clearly marked as configurable assumptions.

**Validation and review checklist.**
- Can a reviewer reconstruct how change management influenced the recommendation?
- Are all assumptions for change management visible and editable by authorized users?
- Is there a hard block if change management introduces protected-characteristic data or automated hiring behavior?
- Does change management generate an audit event when changed or used in a recommendation?
- Does change management have a fallback state when required data is missing?
- Does change management include sensitivity analysis when it materially changes the ranking?
- Does change management preserve the separation between task economics and individual hiring decisions?
- Does change management make uncertainty obvious rather than burying it in a footnote?

**Relevant system elements.**
- Options touched: AI-only, Intern-only, Employee-only, Contractor-only; Hybrid intern + AI, Hybrid employee + AI, Hybrid contractor + AI, Do not perform task, Defer pending more information.
- Core controls: human review, audit logging, assumption versioning, schema validation, math verification, RBAC, tenant isolation, source citation.
- Risk areas: AI-review-underestimate risk, deadline-manipulation risk, strategic-value-inflation risk.

### 12. Decision Log

**Purpose.** This section specifies how `decision log` must work inside `/02_system_plan.md` so that the blueprint is implementation-grade rather than merely conceptual.

**Required behavior.**
- Define the owner for decision log and record that owner in the project decision log.
- Describe the exact inputs required for decision log, including units, currency, timestamp, source, and confidence where relevant.
- Describe the exact outputs produced by decision log, including human-readable text and machine-readable fields when applicable.
- State all assumptions used by decision log; assumptions must be configurable rather than hard-coded unless they are pure system constants.
- Identify where decision log touches interns, employees, contractors, AI systems, hybrid workflows, deferral, or the do-not-perform option.
- Specify which parts of decision log are deterministic calculations and which parts may be AI-assisted summaries or estimates.
- Ensure decision log never uses protected characteristics, inferred protected traits, or irrelevant personal information.
- Attach human-review requirements to decision log whenever a recommendation could affect a real person, budget, staffing plan, or external output.
- Require audit logging for material changes, especially assumption edits, recommendation generation, review decisions, overrides, report exports, and outcome records.
- Expose uncertainty for decision log: confidence, low/base/high estimates, stale data warnings, and sensitivity drivers must be visible when material.
- Provide failure behavior for missing information: defer pending more information, lower confidence, block unsafe options, or escalate to the correct reviewer.
- Make sure decision log connects back to expected total cost, expected net value, ROI, risk-adjusted score, and break-even logic when economics are involved.

**Implementation details.**
- Create a typed object or documented artifact for decision log; do not leave it as informal notes.
- Add validation rules so decision log rejects impossible percentages, negative hours, missing units, stale assumptions, and unapproved strategic offsets.
- If decision log uses retrieved context, require document-level permissions, citations, stale-source detection, and conflict-resolution behavior.
- If decision log uses an LLM, require a versioned prompt, schema validation, repair behavior, confidence score, and Critic/Verifier review for recommendation-critical output.
- If decision log affects costs, separate cash costs from strategic offsets such as learning value and talent-pipeline value.
- If decision log affects deadlines, model probability of missing the deadline and business cost of delay instead of using vague urgency labels.
- If decision log affects quality, model expected quality, error probability, review burden, rework cost, and late-detection probability.
- If decision log affects AI use, model API usage, tool calls, orchestration, setup, retrieval, evaluation, maintenance, monitoring, privacy, and security risk.
- If decision log affects interns, model wage, burden, onboarding, training, supervision, ramp-up, rework, equipment, licenses, mentor time, and learning value.
- If decision log affects contractors, model procurement, onboarding, vendor management, security review, IP risk, availability risk, and contract rate.
- If decision log affects employees, model fully loaded hourly cost, context switching, opportunity cost, domain knowledge advantage, speed, and quality.
- Provide examples for decision log using placeholder values clearly marked as configurable assumptions.

**Validation and review checklist.**
- Can a reviewer reconstruct how decision log influenced the recommendation?
- Are all assumptions for decision log visible and editable by authorized users?
- Is there a hard block if decision log introduces protected-characteristic data or automated hiring behavior?
- Does decision log generate an audit event when changed or used in a recommendation?
- Does decision log have a fallback state when required data is missing?
- Does decision log include sensitivity analysis when it materially changes the ranking?
- Does decision log preserve the separation between task economics and individual hiring decisions?
- Does decision log make uncertainty obvious rather than burying it in a footnote?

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

- `/02_system_plan.md` identifies owners and reviewers for every material decision.
- `/02_system_plan.md` makes human-review gates impossible to miss.
- `/02_system_plan.md` separates deterministic calculation from AI-generated explanation.
- `/02_system_plan.md` includes enough detail to create implementation tickets.
- `/02_system_plan.md` includes enough detail to create tests and acceptance criteria.
- `/02_system_plan.md` includes enough detail for legal, finance, security, and AI reviewers to inspect the design.
- `/02_system_plan.md` preserves the non-negotiable rule that the system is decision support, not automated hiring.

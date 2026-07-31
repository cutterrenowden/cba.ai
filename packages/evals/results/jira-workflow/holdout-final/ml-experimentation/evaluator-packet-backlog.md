# Planning analysis — SYNTHETIC — Vantage Freight — ETA model platform

Goal: Have v4 candidates in shadow with the platform pieces landed before the Q1 review.
Constraints: budget $240,000, deadline none, risk tolerance medium.

# Have v4 candidates in shadow with the platform pieces landed before the Q1 review.

> Decision support only — staffing recommendations require human review. Not an automated hiring or employment decision.

## Decision
**Engineer-led — 70% scope** — expected cost $52,938, expected duration 9.21w. Overall confidence 0.72 (Moderate).

Why this plan: the balanced pick across cost, schedule, and risk at your risk tolerance. Timeline includes resource waits: some packets are delayed by resource contention, not dependencies.

Primary tradeoff: **Engineer-led** costs $22,688 more and is 3.95w slower, at risk 0.09 vs 0.09. Full comparison below.

Next action: none — approved by Eval Admin on Jul 29, 2026 (reason code: capacity_confirmed).

## Ranked options
Recommended first; the rest ordered by expected cost. Ranking follows the organization's risk tolerance.

| Rank | Option | Expected cost | Cost range (optimistic–pessimistic) | Expected duration | Risk | Plan confidence |
| --- | --- | --- | --- | --- | --- | --- |
| 1 (recommended) | Engineer-led — 70% scope | $52,938 | $29,014 – $96,493 | 9.21w | 0.09 | 0.63 |
| 2 | Engineer-led | $75,626 | $41,448 – $137,847 | 13.16w | 0.09 | 0.63 |

## Cost breakdown — Engineer-led — 70% scope
| Cost bucket | Optimistic | Expected | Pessimistic |
| --- | --- | --- | --- |
| Engineering labor | $22,470 | $41,026 | $74,756 |
| AI usage (tokens) | $0 | $0 | $0 |
| Mentoring time | $0 | $0 | $0 |
| Reviewer time | $4,890 | $8,977 | $16,501 |
| QA time | $0 | $0 | $0 |
| Security review | $0 | $0 | $0 |
| Coordination overhead | $306 | $474 | $751 |
| Rework | $1,348 | $2,461 | $4,485 |
| **Total** | **$29,014** | **$52,938** | **$96,493** |

## Sensitivity
- No tested variable flips the recommendation within the tested range.

| Variable | Description | Flip multiplier | Max cost impact | Max duration impact |
| --- | --- | --- | --- | --- |
| effort estimates | Work-packet effort estimates | No flip within tested range | 100% | 100% |
| labor rates | Loaded hourly labor rates | No flip within tested range | 100% | 0% |
| reviewer capacity | Available reviewer hours per week | No flip within tested range | 1% | 97% |
| ai model price | AI model token pricing | No flip within tested range | 0% | 0% |
| ai suitability | Share of work suitable for AI execution | No flip within tested range | 0% | 0% |
| mentor capacity | Available mentor hours per week | No flip within tested range | 0% | 0% |
| uncertainty spread | Estimate uncertainty spread | No flip within tested range | 0% | 0% |

## Assumptions
- Effort estimates are uncalibrated defaults (0 of 3 required logged outcomes). Log actual outcomes to calibrate. — configured assumption
- Rework probability 0.2 taken from company history. — historical measurement
- Coordination overhead: k=0.05 across 5 people at avg $103/h. — calculated
- Missing context fact: work.items (defaults applied, confidence lowered). — configured assumption

## Warnings
- Security sensitivity raised from declared "none" to "low" based on task content.
- Security sensitivity raised from declared "none" to "low" based on task content.
- Security sensitivity raised from declared "none" to "low" based on task content.
- Security sensitivity raised from declared "low" to "medium" based on task content.
- Security sensitivity raised from declared "low" to "medium" based on task content.
- Security sensitivity raised from declared "medium" to "high" based on task content.
- Security sensitivity raised from declared "low" to "medium" based on task content.
- Security sensitivity raised from declared "low" to "medium" based on task content.
- Security sensitivity raised from declared "none" to "low" based on task content.
- Security sensitivity raised from declared "none" to "low" based on task content.
- Security sensitivity raised from declared "none" to "low" based on task content.
- Security sensitivity raised from declared "low" to "medium" based on task content.
- Security sensitivity raised from declared "low" to "medium" based on task content.
- Security sensitivity raised from declared "none" to "medium" based on task content.
- Security sensitivity raised from declared "low" to "medium" based on task content.
- Security sensitivity raised from declared "none" to "low" based on task content.
- Security sensitivity raised from declared "none" to "low" based on task content.
- Security sensitivity raised from declared "low" to "medium" based on task content.
- Timeline includes resource waits: some packets are delayed by resource contention, not dependencies.

## Review decision history
- Jul 29, 2026 — Approved by Eval Admin. Reason code: capacity_confirmed. Synthetic evaluation approval to exercise the review-gated export path.

## Provenance
- Exported Jul 29, 2026 by Eval Admin (eval-ml-experimentation-1785375618263@eval.local)
- Analysis created Jul 29, 2026 (id `cms6uot7g00d1sf8cvcdxzxn7`)
- Version: original analysis (no recompute overrides)
- Overall confidence 0.72 blends inputs completeness (0.85, weighted 40%) with the recommended option's plan confidence (0.63, weighted 60%).


## Open clarification questions the product surfaced
- Provide work.items in company context.
- MLX-801: What specific metrics should be included in the error analysis beyond MAE?
- MLX-803: What are the success criteria for the quantile heads experiment to be considered 'proven out'?
- MLX-810: What is the timeline for completing the label quality audit relative to v4 training start?
- MLX-811: What is the target p99 latency value for the batch scoring API?
- MLX-815: What is the timeline for deprecating v2 endpoints? Are there migration deadlines for the 3 consumers?
- MLX-817: What is the expected timeline for MLX-803 completion to unblock this work?
- MLX-818: What specific conditions should trigger ad-hoc retraining beyond the scheduled cadence?
- Definition of 'lane' in this context (geographic routes, specific corridors, etc.) ("ETA model v4: error analysis on cold-chain lanes", MLX-801)
- Number of lanes, carriers, or seasons to analyze ("ETA model v4: error analysis on cold-chain lanes", MLX-801)
- Data sources and availability for the analysis ("ETA model v4: error analysis on cold-chain lanes", MLX-801)
- Specific metrics beyond MAE to include in error analysis ("ETA model v4: error analysis on cold-chain lanes", MLX-801)
- Threshold or criteria for what constitutes acceptable performance ("ETA model v4: error analysis on cold-chain lanes", MLX-801)
- Format or deliverable expected (report, dashboard, presentation) ("ETA model v4: error analysis on cold-chain lanes", MLX-801)
- Timeline or deadline for completion ("ETA model v4: error analysis on cold-chain lanes", MLX-801)
- What 'v3' refers to (previous model version details) ("ETA model v4: error analysis on cold-chain lanes", MLX-801)
- Baseline performance metrics for comparison ("ETA model v4: error analysis on cold-chain lanes", MLX-801)
- Confirm whether "ETA model v4: error analysis on cold-chain lanes" (MLX-801) depends on "ETA model v4".
- Confirm whether "ETA model v4: error analysis on cold-chain lanes" (MLX-801) depends on "v3".
- Volume of shipment records (how many rows over 2 years) ("Feature backfill: weather joins for 2 years of shipments", MLX-802)
- Current performance characteristics of existing join logic ("Feature backfill: weather joins for 2 years of shipments", MLX-802)
- Target completion time or throughput requirements ("Feature backfill: weather joins for 2 years of shipments", MLX-802)
- Infrastructure constraints (compute budget, storage limits) ("Feature backfill: weather joins for 2 years of shipments", MLX-802)
- Definition of 'correctness' for verification (acceptable error rates, sample size) ("Feature backfill: weather joins for 2 years of shipments", MLX-802)
- Whether backfill must run without impacting production workloads ("Feature backfill: weather joins for 2 years of shipments", MLX-802)
- Format and location of archived NOAA grids ("Feature backfill: weather joins for 2 years of shipments", MLX-802)
- Whether incremental backfill is acceptable or must be atomic ("Feature backfill: weather joins for 2 years of shipments", MLX-802)
- Monitoring and alerting requirements during backfill ("Feature backfill: weather joins for 2 years of shipments", MLX-802)
- Confirm whether "Feature backfill: weather joins for 2 years of shipments" (MLX-802) depends on "the join logic exists".
- What is the current point estimate approach/model being used ("Try gradient-boosted quantile heads vs the current point estimate", MLX-803)
- What dataset or problem domain this applies to ("Try gradient-boosted quantile heads vs the current point estimate", MLX-803)
- What performance metrics should be used for comparison ("Try gradient-boosted quantile heads vs the current point estimate", MLX-803)
- What quantile levels should be estimated (e.g., 0.1, 0.5, 0.9) ("Try gradient-boosted quantile heads vs the current point estimate", MLX-803)
- What gradient boosting library/framework is preferred ("Try gradient-boosted quantile heads vs the current point estimate", MLX-803)
- What constitutes acceptable performance improvement to adopt the new approach ("Try gradient-boosted quantile heads vs the current point estimate", MLX-803)
- Are there computational/latency constraints for the model ("Try gradient-boosted quantile heads vs the current point estimate", MLX-803)
- What is the expected timeline or iteration budget for the experiment ("Try gradient-boosted quantile heads vs the current point estimate", MLX-803)
- Confirm whether "Try gradient-boosted quantile heads vs the current point estimate" (MLX-803) depends on "current point estimate".
- Which workflow orchestrator platform is being used (Airflow, Prefect, Temporal, Argo, etc.) ("Training pipeline: migrate to the workflow orchestrator", MLX-804)
- What the 9 steps of the training DAG are and their dependencies ("Training pipeline: migrate to the workflow orchestrator", MLX-804)
- What programming language the current cron scripts are written in ("Training pipeline: migrate to the workflow orchestrator", MLX-804)
- What artifact storage system is used and how lineage should be tracked ("Training pipeline: migrate to the workflow orchestrator", MLX-804)
- Retry policy requirements (max attempts, backoff strategy, which failures are retryable) ("Training pipeline: migrate to the workflow orchestrator", MLX-804)
- Whether the training pipeline processes sensitive data or models ("Training pipeline: migrate to the workflow orchestrator", MLX-804)
- Performance or SLA requirements for the pipeline ("Training pipeline: migrate to the workflow orchestrator", MLX-804)
- Testing strategy for validating migration correctness ("Training pipeline: migrate to the workflow orchestrator", MLX-804)
- Number and types of features to be tested ("Feature store: online/offline parity tests", MLX-805)
- Specific feature store technology/platform being used (e.g., Feast, Tecton, custom) ("Feature store: online/offline parity tests", MLX-805)
- Acceptable tolerance levels for numerical feature comparisons ("Feature store: online/offline parity tests", MLX-805)
- Expected data volume and performance requirements for tests ("Feature store: online/offline parity tests", MLX-805)
- Existing test infrastructure and frameworks in use ("Feature store: online/offline parity tests", MLX-805)
- Definition of 'discrepancy' - what constitutes a failure vs. acceptable variance ("Feature store: online/offline parity tests", MLX-805)
- Reporting mechanism for discrepancies (logs, alerts, dashboards) ("Feature store: online/offline parity tests", MLX-805)
- Frequency of test execution in CI/CD ("Feature store: online/offline parity tests", MLX-805)
- Whether this covers only feature values or also metadata, schemas, and latency ("Feature store: online/offline parity tests", MLX-805)
- What is the existing model registry technology/platform being integrated with ("Model registry: promote/rollback workflow with approvals", MLX-806)
- What approval gate requirements exist (number of approvers, roles, conditions) ("Model registry: promote/rollback workflow with approvals", MLX-806)
- What constitutes a valid promotion (staging to production, dev to staging, etc.) ("Model registry: promote/rollback workflow with approvals", MLX-806)
- What rollback constraints exist (time windows, version limits) ("Model registry: promote/rollback workflow with approvals", MLX-806)
- What audit trail retention and compliance requirements apply ("Model registry: promote/rollback workflow with approvals", MLX-806)
- What authentication/authorization system should be used for approvals ("Model registry: promote/rollback workflow with approvals", MLX-806)
- What notification mechanisms are needed for approval requests ("Model registry: promote/rollback workflow with approvals", MLX-806)
- What happens to dependent systems when a model is rolled back ("Model registry: promote/rollback workflow with approvals", MLX-806)
- Performance requirements for the workflow system ("Model registry: promote/rollback workflow with approvals", MLX-806)
- Whether this needs to support multiple environments or tenants ("Model registry: promote/rollback workflow with approvals", MLX-806)
- Confirm whether "Model registry: promote/rollback workflow with approvals" (MLX-806) depends on "existing model registry".
- Which specific drift detection algorithms or statistical tests should be used (KS test, PSI, KL divergence, etc.) ("Drift monitoring: input distribution alerts", MLX-807)
- What constitutes 'significant drift' - specific metrics or percentage thresholds ("Drift monitoring: input distribution alerts", MLX-807)
- What is the existing monitoring infrastructure to integrate with (Prometheus, Datadog, CloudWatch, etc.) ("Drift monitoring: input distribution alerts", MLX-807)
- What input features or data types need to be monitored ("Drift monitoring: input distribution alerts", MLX-807)
- Expected data volume and monitoring frequency (real-time, hourly, daily) ("Drift monitoring: input distribution alerts", MLX-807)
- Alert delivery mechanism (email, Slack, PagerDuty, etc.) ("Drift monitoring: input distribution alerts", MLX-807)
- Baseline period for establishing normal distribution ("Drift monitoring: input distribution alerts", MLX-807)
- Whether this applies to model inputs, raw data inputs, or both ("Drift monitoring: input distribution alerts", MLX-807)
- Confirm whether "Drift monitoring: input distribution alerts" (MLX-807) depends on "existing monitoring infrastructure".
- What is the ETA v4 model (type, size, serving requirements) ("Shadow deployment harness for v4 candidates", MLX-808)
- Current production deployment architecture and technology stack ("Shadow deployment harness for v4 candidates", MLX-808)
- Traffic volume and performance requirements ("Shadow deployment harness for v4 candidates", MLX-808)
- Specific comparison metrics to be collected ("Shadow deployment harness for v4 candidates", MLX-808)
- How results should be made accessible (dashboard, API, database) ("Shadow deployment harness for v4 candidates", MLX-808)
- Resource constraints for shadow deployment (compute, memory, cost limits) ("Shadow deployment harness for v4 candidates", MLX-808)
- Data privacy requirements for shadowed traffic ("Shadow deployment harness for v4 candidates", MLX-808)
- Rollback and safety mechanisms required ("Shadow deployment harness for v4 candidates", MLX-808)
- Integration points with existing deployment pipeline ("Shadow deployment harness for v4 candidates", MLX-808)
- Expected latency tolerance for shadow requests ("Shadow deployment harness for v4 candidates", MLX-808)
- Confirm whether "Shadow deployment harness for v4 candidates" (MLX-808) depends on "v4 model candidates".
- Confirm whether "Shadow deployment harness for v4 candidates" (MLX-808) depends on "production".
- What specific metrics need to be computed ("Evaluation harness: lane-stratified metrics with confidence intervals", MLX-809)
- What constitutes a 'lane' in the stratification context ("Evaluation harness: lane-stratified metrics with confidence intervals", MLX-809)
- What confidence level is required for the confidence intervals (e.g., 95%, 99%) ("Evaluation harness: lane-stratified metrics with confidence intervals", MLX-809)
- What statistical method should be used for confidence intervals (bootstrap, parametric, etc.) ("Evaluation harness: lane-stratified metrics with confidence intervals", MLX-809)
- What format the report card should take (JSON, HTML, PDF, etc.) ("Evaluation harness: lane-stratified metrics with confidence intervals", MLX-809)
- What the input dataset structure looks like ("Evaluation harness: lane-stratified metrics with confidence intervals", MLX-809)
- How many candidate models are expected ("Evaluation harness: lane-stratified metrics with confidence intervals", MLX-809)
- What the existing evaluation infrastructure looks like ("Evaluation harness: lane-stratified metrics with confidence intervals", MLX-809)
- Performance requirements for the evaluation runs ("Evaluation harness: lane-stratified metrics with confidence intervals", MLX-809)
- Definition of 'late delivery' threshold or criteria ("Label quality: audit late-delivery ground truth", MLX-810)
- Size of dataset to be audited ("Label quality: audit late-delivery ground truth", MLX-810)
- Specific depot scan systems or data sources to examine ("Label quality: audit late-delivery ground truth", MLX-810)
- Timeline or deadline for when v4 training begins ("Label quality: audit late-delivery ground truth", MLX-810)
- Acceptable bias threshold or quality metrics ("Label quality: audit late-delivery ground truth", MLX-810)
- Access requirements or data location ("Label quality: audit late-delivery ground truth", MLX-810)
- Stakeholders who need to approve recommendations ("Label quality: audit late-delivery ground truth", MLX-810)
- Format or detail level expected for the analysis report ("Label quality: audit late-delivery ground truth", MLX-810)
- Confirm whether "Label quality: audit late-delivery ground truth" (MLX-810) depends on "v4 training".
- What is the target p99 latency value (e.g., 500ms, 2s)? ("Serving: p99 latency budget for the batch scoring API", MLX-811)
- What is the current p99 latency baseline? ("Serving: p99 latency budget for the batch scoring API", MLX-811)
- What monitoring/observability stack is in use (Prometheus, Datadog, etc.)? ("Serving: p99 latency budget for the batch scoring API", MLX-811)
- What alerting system should be used? ("Serving: p99 latency budget for the batch scoring API", MLX-811)
- What constitutes a 'budget violation' threshold for alerts? ("Serving: p99 latency budget for the batch scoring API", MLX-811)
- What is the expected batch size and throughput for the scoring API? ("Serving: p99 latency budget for the batch scoring API", MLX-811)
- Are there existing performance requirements or SLAs? ("Serving: p99 latency budget for the batch scoring API", MLX-811)
- What infrastructure does the batch scoring API run on? ("Serving: p99 latency budget for the batch scoring API", MLX-811)
- Who are the stakeholders to approve the latency budget? ("Serving: p99 latency budget for the batch scoring API", MLX-811)
- Which orchestration system is being used (Airflow, Prefect, Kubeflow, etc.) ("Notebook-to-pipeline conversion for the pricing experiment", MLX-812)
- Current notebook location or repository path ("Notebook-to-pipeline conversion for the pricing experiment", MLX-812)
- What the pricing experiment does or what data it processes ("Notebook-to-pipeline conversion for the pricing experiment", MLX-812)
- Performance or scalability requirements for the production pipeline ("Notebook-to-pipeline conversion for the pricing experiment", MLX-812)
- Data volume and processing frequency expectations ("Notebook-to-pipeline conversion for the pricing experiment", MLX-812)
- Whether the notebook has external dependencies or credentials ("Notebook-to-pipeline conversion for the pricing experiment", MLX-812)
- Existing pipeline standards or templates to follow ("Notebook-to-pipeline conversion for the pricing experiment", MLX-812)
- Monitoring and alerting requirements ("Notebook-to-pipeline conversion for the pricing experiment", MLX-812)
- Who will maintain the pipeline after conversion ("Notebook-to-pipeline conversion for the pricing experiment", MLX-812)
- Confirm whether "Notebook-to-pipeline conversion for the pricing experiment" (MLX-812) depends on "pricing experiment notebook".
- What carrier event data fields are required ("Data contracts with the ingestion team for carrier events", MLX-813)
- Current data format or schema being used by ingestion team ("Data contracts with the ingestion team for carrier events", MLX-813)
- Volume and frequency of carrier events ("Data contracts with the ingestion team for carrier events", MLX-813)
- Downstream consumers of this data ("Data contracts with the ingestion team for carrier events", MLX-813)
- Existing data contract tooling or framework in use ("Data contracts with the ingestion team for carrier events", MLX-813)
- SLA requirements for contract violations ("Data contracts with the ingestion team for carrier events", MLX-813)
- Backward compatibility requirements ("Data contracts with the ingestion team for carrier events", MLX-813)
- Who specifically on the ingestion team needs to approve ("Data contracts with the ingestion team for carrier events", MLX-813)
- What monitoring/alerting infrastructure is available ("Data contracts with the ingestion team for carrier events", MLX-813)
- Which cloud provider or infrastructure platform is being used ("GPU spend report and quota alerts", MLX-814)
- What monitoring/alerting system should be used (e.g., Prometheus, CloudWatch, Datadog) ("GPU spend report and quota alerts", MLX-814)
- Definition of 'regularly' for report generation frequency ("GPU spend report and quota alerts", MLX-814)
- Specific quota limit thresholds that should trigger alerts ("GPU spend report and quota alerts", MLX-814)
- Who are the 'relevant stakeholders' and how should reports be delivered ("GPU spend report and quota alerts", MLX-814)
- Format requirements for the spend report (dashboard, email, PDF, etc.) ("GPU spend report and quota alerts", MLX-814)
- Whether this integrates with existing cost management or monitoring infrastructure ("GPU spend report and quota alerts", MLX-814)
- Budget or quota limits that need to be monitored ("GPU spend report and quota alerts", MLX-814)
- Which specific v2 endpoints are being deprecated ("Deprecate the v2 model endpoints (3 internal consumers)", MLX-815)
- What the 'newer version' is (v3, v4, etc.) ("Deprecate the v2 model endpoints (3 internal consumers)", MLX-815)
- Identity or contact information for the 3 internal consumers ("Deprecate the v2 model endpoints (3 internal consumers)", MLX-815)
- Timeline or deadline for deprecation ("Deprecate the v2 model endpoints (3 internal consumers)", MLX-815)
- Backward compatibility requirements during migration period ("Deprecate the v2 model endpoints (3 internal consumers)", MLX-815)
- Whether deprecation warnings will be added before removal ("Deprecate the v2 model endpoints (3 internal consumers)", MLX-815)
- Grace period between deprecation announcement and removal ("Deprecate the v2 model endpoints (3 internal consumers)", MLX-815)
- Rollback plan if migration issues arise ("Deprecate the v2 model endpoints (3 internal consumers)", MLX-815)
- Testing requirements for consumer migrations ("Deprecate the v2 model endpoints (3 internal consumers)", MLX-815)
- Documentation location for newer endpoints ("Deprecate the v2 model endpoints (3 internal consumers)", MLX-815)
- Which experiment tracking system is being used (MLflow, Weights & Biases, Neptune, custom solution) ("Experiment tracking hygiene: enforce run metadata", MLX-816)
- What specific metadata fields should be required (model parameters, dataset versions, environment info, etc.) ("Experiment tracking hygiene: enforce run metadata", MLX-816)
- Where validation should be enforced (client-side, server-side, pre-commit hooks) ("Experiment tracking hygiene: enforce run metadata", MLX-816)
- How many existing runs need to be audited ("Experiment tracking hygiene: enforce run metadata", MLX-816)
- What should happen when validation fails (block run, warn, log) ("Experiment tracking hygiene: enforce run metadata", MLX-816)
- Performance requirements for validation overhead ("Experiment tracking hygiene: enforce run metadata", MLX-816)
- Whether this applies to all teams or specific projects ("Experiment tracking hygiene: enforce run metadata", MLX-816)
- What does 'quantile-head spike proving out' specifically mean (success criteria, timeline, current status) ("Customer-facing ETA confidence bands in the tracking UI", MLX-817)
- Specific UI design requirements or mockups ("Customer-facing ETA confidence bands in the tracking UI", MLX-817)
- Which tracking UI component/page needs modification ("Customer-facing ETA confidence bands in the tracking UI", MLX-817)
- API endpoint specifications for retrieving P10/P90 data ("Customer-facing ETA confidence bands in the tracking UI", MLX-817)
- Performance requirements for confidence band calculations ("Customer-facing ETA confidence bands in the tracking UI", MLX-817)
- Browser/device compatibility requirements ("Customer-facing ETA confidence bands in the tracking UI", MLX-817)
- Localization/internationalization needs ("Customer-facing ETA confidence bands in the tracking UI", MLX-817)
- Error handling requirements when confidence data is unavailable ("Customer-facing ETA confidence bands in the tracking UI", MLX-817)
- A/B testing or rollout strategy ("Customer-facing ETA confidence bands in the tracking UI", MLX-817)
- Confirm whether "Customer-facing ETA confidence bands in the tracking UI" (MLX-817) depends on "quantile-head spike".
- Which specific model(s) require retraining automation ("Retraining cadence policy and automation", MLX-818)
- Current retraining process or baseline to improve upon ("Retraining cadence policy and automation", MLX-818)
- Stakeholder list or approval process requirements ("Retraining cadence policy and automation", MLX-818)
- Existing drift monitoring system or tool to integrate with ("Retraining cadence policy and automation", MLX-818)
- Scheduling infrastructure or platform to use for automation ("Retraining cadence policy and automation", MLX-818)
- Performance or drift thresholds that should trigger retraining ("Retraining cadence policy and automation", MLX-818)
- Compliance or regulatory requirements affecting retraining policy ("Retraining cadence policy and automation", MLX-818)
- Resource constraints or budget for retraining operations ("Retraining cadence policy and automation", MLX-818)
- Expected retraining frequency range (daily, weekly, monthly) ("Retraining cadence policy and automation", MLX-818)
- Data availability and freshness requirements ("Retraining cadence policy and automation", MLX-818)
- Confirm whether "Retraining cadence policy and automation" (MLX-818) depends on "Drift monitoring".
- Estimate effort for "ETA model v4: error analysis on cold-chain lanes" (MLX-801).
- Estimate effort for "Try gradient-boosted quantile heads vs the current point estimate" (MLX-803).
- Estimate effort for "Label quality: audit late-delivery ground truth" (MLX-810).

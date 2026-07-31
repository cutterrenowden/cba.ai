# Planning analysis — SYNTHETIC — Cobalt Retail — order-platform extraction

Goal: Finish the extraction inside the $300k program budget; the date can flex.
Constraints: budget $300,000, deadline none, risk tolerance medium.

# Finish the extraction inside the $300k program budget; the date can flex.

Decision Support Report

> Decision support only. Not an automated hiring or employment decision.

- **Exported:** Jul 29, 2026 by Eval Admin (eval-data-migration-1785371030605@eval.local)
- **Analysis:** created Jul 29, 2026 (id `cms6s05ea00kisf30jmqtalu2`)
- **Decision:** Approved by Eval Admin on Jul 29, 2026 — reason code: capacity_confirmed
  - Rationale: Synthetic evaluation approval to exercise the review-gated export path.
- **Version:** original analysis (no recompute overrides)
- **Overall confidence:** 0.72 (Moderate) — blends inputs completeness (0.80, weighted 40%) with the recommended option's plan confidence (0.66, weighted 60%).

## Recommendation
**Engineer-led — 70% scope** — Engineer-led delivery (scope 70%, lowest-priority work deferred). Expected cost $79,107 (optimistic $45,078 – pessimistic $140,057), expected duration 9.02w (6.01w–13.53w). Plan confidence 0.66 (Low).

Decision support only: staffing recommendations require human review.

## Ranked options
Recommended option first; remaining options ordered by expected cost. The recommendation is the engine's balanced pick across expected cost, duration, and risk on the Pareto front (weights follow the organization's risk tolerance).

| Rank | Option | Expected cost | Cost range (optimistic–pessimistic) | Expected duration | Risk | Plan confidence |
| --- | --- | --- | --- | --- | --- | --- |
| 1 (recommended) | Engineer-led — 70% scope | $79,107 | $45,078 – $140,057 | 9.02w | 0.07 | 0.66 |
| 2 | Contractor boost — 70% scope | $101,047 | $58,915 – $175,928 | 12.53w | 0.07 | 0.67 |
| 3 | Engineer-led | $113,009 | $64,397 – $200,080 | 12.88w | 0.07 | 0.66 |
| 4 | Contractor boost | $144,352 | $84,164 – $251,325 | 17.89w | 0.07 | 0.67 |

## Cost breakdown — Engineer-led — 70% scope
| Cost bucket | Optimistic | Expected | Pessimistic |
| --- | --- | --- | --- |
| Engineering labor | $34,843 | $61,488 | $109,526 |
| AI usage (tokens) | $0 | $0 | $0 |
| Mentoring time | $0 | $0 | $0 |
| Reviewer time | $8,285 | $14,390 | $25,117 |
| QA time | $0 | $0 | $0 |
| Security review | $0 | $0 | $0 |
| Coordination overhead | $800 | $1,200 | $1,800 |
| Rework | $1,150 | $2,029 | $3,614 |
| **Total** | **$45,078** | **$79,107** | **$140,057** |

## Sensitivity
- No tested variable flips the recommendation within the tested range.

| Variable | Description | Flip multiplier | Max cost impact | Max duration impact |
| --- | --- | --- | --- | --- |
| effort estimates | Work-packet effort estimates | No flip within tested range | 100% | 100% |
| labor rates | Loaded hourly labor rates | No flip within tested range | 100% | 0% |
| reviewer capacity | Available reviewer hours per week | No flip within tested range | 1% | 95% |
| ai model price | AI model token pricing | No flip within tested range | 0% | 0% |
| ai suitability | Share of work suitable for AI execution | No flip within tested range | 0% | 0% |
| mentor capacity | Available mentor hours per week | No flip within tested range | 0% | 0% |
| uncertainty spread | Estimate uncertainty spread | No flip within tested range | 0% | 0% |

## Assumptions
- Effort estimates are uncalibrated defaults (0 of 3 required logged outcomes). Log actual outcomes to calibrate. — configured assumption
- Rework probability 0.11 taken from company history. — historical measurement
- Coordination overhead: k=0.05 across 8 people at avg $95/h. — calculated
- Missing context fact: org.deadlines (defaults applied, confidence lowered). — configured assumption
- Missing context fact: work.items (defaults applied, confidence lowered). — configured assumption

## Warnings
- Security sensitivity raised from declared "none" to "medium" based on task content.
- Security sensitivity raised from declared "none" to "medium" based on task content.
- Security sensitivity raised from declared "none" to "medium" based on task content.
- Security sensitivity raised from declared "none" to "high" based on task content.
- Security sensitivity raised from declared "none" to "medium" based on task content.
- Security sensitivity raised from declared "none" to "medium" based on task content.
- Security sensitivity raised from declared "none" to "medium" based on task content.
- Security sensitivity raised from declared "none" to "high" based on task content.
- Security sensitivity raised from declared "none" to "medium" based on task content.
- Security sensitivity raised from declared "none" to "medium" based on task content.
- Security sensitivity raised from declared "none" to "medium" based on task content.
- Security sensitivity raised from declared "none" to "medium" based on task content.
- Security sensitivity raised from declared "none" to "medium" based on task content.
- Security sensitivity raised from declared "none" to "medium" based on task content.
- Security sensitivity raised from declared "none" to "medium" based on task content.
- Security sensitivity raised from declared "none" to "low" based on task content.
- Security sensitivity raised from declared "none" to "medium" based on task content.
- Security sensitivity raised from declared "none" to "medium" based on task content.
- Security sensitivity raised from declared "none" to "medium" based on task content.
- Security sensitivity raised from declared "none" to "medium" based on task content.
- Security sensitivity raised from declared "none" to "high" based on task content.
- Security sensitivity raised from declared "none" to "low" based on task content.
- Security sensitivity raised from declared "none" to "medium" based on task content.
- Security sensitivity raised from declared "none" to "medium" based on task content.
- Security sensitivity raised from declared "none" to "high" based on task content.
- Security sensitivity raised from declared "none" to "medium" based on task content.
- Timeline is reviewer-bound, not effort-bound: review capacity delays packets more than execution does. The plan stays feasible — the schedule stretches to fit review capacity.

## Review decision history
- Jul 29, 2026 — Approved by Eval Admin. Reason code: capacity_confirmed. Synthetic evaluation approval to exercise the review-gated export path.


## Open clarification questions the product surfaced
- Provide org.deadlines in company context.
- Provide work.items in company context.
- MIG-201: What is the definition of 'Highest' priority? Should this be mapped to 'critical'?
- MIG-203, MIG-204, MIG-212, MIG-213, MIG-214, MIG-215, MIG-216, MIG-218, MIG-219, MIG-220, MIG-222, MIG-223, MIG-224, MIG-226: No priority specified. Should these default to 'medium' or be left unspecified?
- All items: No blast radius specified. Should this be inferred or left unspecified?
- MIG-217: What is the process for product review of the 4 undocumented business rules?
- MIG-208: What constitutes acceptable drift in the sampled diff for finance sign-off?
- Current monolith technology stack and language ("Extract order-service: define service boundary and contract", MIG-201)
- Scope and boundaries of the 'order aggregate' domain concept ("Extract order-service: define service boundary and contract", MIG-201)
- Which specific 41 tables are involved ("Extract order-service: define service boundary and contract", MIG-201)
- Current database architecture (single DB, multiple schemas, etc.) ("Extract order-service: define service boundary and contract", MIG-201)
- Expected API surface area or key operations for the service contract ("Extract order-service: define service boundary and contract", MIG-201)
- Performance or scalability requirements driving the extraction ("Extract order-service: define service boundary and contract", MIG-201)
- Timeline or phasing constraints for the strangler migration ("Extract order-service: define service boundary and contract", MIG-201)
- Existing documentation of the order domain model ("Extract order-service: define service boundary and contract", MIG-201)
- Dependencies between order aggregate and other bounded contexts ("Extract order-service: define service boundary and contract", MIG-201)
- Team familiarity with protobuf and microservices patterns ("Extract order-service: define service boundary and contract", MIG-201)
- Which database technology is used in the monolith ("Dual-write layer for orders (monolith + service)", MIG-202)
- What messaging system or transport layer connects monolith to service ("Dual-write layer for orders (monolith + service)", MIG-202)
- Definition of 'divergence' - what constitutes a divergence event ("Dual-write layer for orders (monolith + service)", MIG-202)
- Expected order volume or throughput requirements ("Dual-write layer for orders (monolith + service)", MIG-202)
- Retry and failure handling policies for the consumer ("Dual-write layer for orders (monolith + service)", MIG-202)
- Schema or structure of order data being dual-written ("Dual-write layer for orders (monolith + service)", MIG-202)
- Location and technology stack of the parity dashboard ("Dual-write layer for orders (monolith + service)", MIG-202)
- Whether this is a migration step or permanent dual-write architecture ("Dual-write layer for orders (monolith + service)", MIG-202)
- SLAs or consistency requirements between the two systems ("Dual-write layer for orders (monolith + service)", MIG-202)
- Confirm whether "Dual-write layer for orders (monolith + service)" (MIG-202) depends on "parity dashboard".
- What is the current read-path implementation being replaced or modified ("Order read-path cutover behind flag", MIG-203)
- What is the new/target read-path implementation ("Order read-path cutover behind flag", MIG-203)
- Which specific order data or endpoints are affected ("Order read-path cutover behind flag", MIG-203)
- What feature flag system/framework should be used ("Order read-path cutover behind flag", MIG-203)
- What are the rollback requirements ("Order read-path cutover behind flag", MIG-203)
- What testing strategy is required (unit, integration, canary) ("Order read-path cutover behind flag", MIG-203)
- What monitoring or observability requirements exist for the cutover ("Order read-path cutover behind flag", MIG-203)
- Are there performance or latency requirements ("Order read-path cutover behind flag", MIG-203)
- What percentage rollout strategy should be supported ("Order read-path cutover behind flag", MIG-203)
- Are there any data consistency or synchronization requirements between old and new paths ("Order read-path cutover behind flag", MIG-203)
- Which specific monolith tables need to be frozen ("Order write-path cutover and monolith table freeze", MIG-204)
- What the new write-path target system is (microservice, new database, etc.) ("Order write-path cutover and monolith table freeze", MIG-204)
- Rollback criteria and procedures ("Order write-path cutover and monolith table freeze", MIG-204)
- Data validation requirements between old and new paths ("Order write-path cutover and monolith table freeze", MIG-204)
- Expected downtime or maintenance window ("Order write-path cutover and monolith table freeze", MIG-204)
- Traffic volume and performance requirements ("Order write-path cutover and monolith table freeze", MIG-204)
- Dual-write strategy or direct cutover approach ("Order write-path cutover and monolith table freeze", MIG-204)
- Dependencies on other migration phases or work items ("Order write-path cutover and monolith table freeze", MIG-204)
- Monitoring and alerting requirements ("Order write-path cutover and monolith table freeze", MIG-204)
- Team coordination requirements (who owns monolith vs new system) ("Order write-path cutover and monolith table freeze", MIG-204)
- Data reconciliation procedures ("Order write-path cutover and monolith table freeze", MIG-204)
- Success metrics and validation criteria beyond 'completed' and 'frozen' ("Order write-path cutover and monolith table freeze", MIG-204)
- What is the 'standard checklist' referenced for verification ("Inventory schema migration: split reservations from stock levels", MIG-205)
- What constitutes a 'batch' for rollback script purposes ("Inventory schema migration: split reservations from stock levels", MIG-205)
- What database system is being used ("Inventory schema migration: split reservations from stock levels", MIG-205)
- Are there any data volume or performance constraints ("Inventory schema migration: split reservations from stock levels", MIG-205)
- What is the current schema structure for the 18 tables ("Inventory schema migration: split reservations from stock levels", MIG-205)
- What is the target schema structure after splitting reservations from stock levels ("Inventory schema migration: split reservations from stock levels", MIG-205)
- Are there any foreign key dependencies or constraints to consider ("Inventory schema migration: split reservations from stock levels", MIG-205)
- What is the migration execution strategy (downtime required, online migration, etc.) ("Inventory schema migration: split reservations from stock levels", MIG-205)
- Are there any specific data validation requirements beyond the standard checklist ("Inventory schema migration: split reservations from stock levels", MIG-205)
- What is the source schema structure for reservation history ("Backfill reservation history into the new schema", MIG-206)
- What is the target new schema structure ("Backfill reservation history into the new schema", MIG-206)
- What defines 'off-peak windows' (specific time ranges, days, timezone) ("Backfill reservation history into the new schema", MIG-206)
- What database system is being used ("Backfill reservation history into the new schema", MIG-206)
- What is the acceptable duration for the entire migration ("Backfill reservation history into the new schema", MIG-206)
- What are the data transformation rules between old and new schema ("Backfill reservation history into the new schema", MIG-206)
- What monitoring or alerting is required ("Backfill reservation history into the new schema", MIG-206)
- What rollback strategy is needed if issues are discovered ("Backfill reservation history into the new schema", MIG-206)
- Are there any data validation requirements ("Backfill reservation history into the new schema", MIG-206)
- What happens to new reservations created during the backfill period ("Backfill reservation history into the new schema", MIG-206)
- What performance impact is acceptable on the production system ("Backfill reservation history into the new schema", MIG-206)
- Where should checkpoints be stored ("Backfill reservation history into the new schema", MIG-206)
- What error handling strategy should be used for failed rows ("Backfill reservation history into the new schema", MIG-206)
- Confirm whether "Backfill reservation history into the new schema" (MIG-206) depends on "new schema".
- Volume of production reads to replay (sample size, percentage, or specific criteria) ("Parity test harness: order totals monolith vs service", MIG-207)
- Data anonymization or masking requirements for production data ("Parity test harness: order totals monolith vs service", MIG-207)
- Expected mismatch tolerance thresholds or acceptable differences ("Parity test harness: order totals monolith vs service", MIG-207)
- Notification/alerting mechanism when mismatches are detected ("Parity test harness: order totals monolith vs service", MIG-207)
- Performance impact constraints on production systems during replay ("Parity test harness: order totals monolith vs service", MIG-207)
- Retention period for mismatch reports ("Parity test harness: order totals monolith vs service", MIG-207)
- Which CI system is being used ("Parity test harness: order totals monolith vs service", MIG-207)
- Authentication/authorization requirements for accessing both monolith and service ("Parity test harness: order totals monolith vs service", MIG-207)
- Whether replay should be read-only or if it needs to handle side effects ("Parity test harness: order totals monolith vs service", MIG-207)
- Format and destination of the field-level mismatch report ("Parity test harness: order totals monolith vs service", MIG-207)
- Confirm whether "Parity test harness: order totals monolith vs service" (MIG-207) depends on "monolith".
- Confirm whether "Parity test harness: order totals monolith vs service" (MIG-207) depends on "service".
- Volume of split shipments affected over the 14-month period ("Billing reconciliation backfill for split shipments", MIG-208)
- Definition of 'split shipment' and how to identify them in the data ("Billing reconciliation backfill for split shipments", MIG-208)
- Current invoice line structure vs. desired structure ("Billing reconciliation backfill for split shipments", MIG-208)
- Sampling methodology and sample size required for finance sign-off ("Billing reconciliation backfill for split shipments", MIG-208)
- Rollback strategy if issues are discovered post-migration ("Billing reconciliation backfill for split shipments", MIG-208)
- Whether this is a one-time backfill or requires ongoing process changes ("Billing reconciliation backfill for split shipments", MIG-208)
- Data sources and systems involved (which database/tables) ("Billing reconciliation backfill for split shipments", MIG-208)
- Performance requirements and acceptable downtime window ("Billing reconciliation backfill for split shipments", MIG-208)
- Validation criteria for determining correctness of rebuilt invoice lines ("Billing reconciliation backfill for split shipments", MIG-208)
- Impact on downstream systems or reports that consume invoice data ("Billing reconciliation backfill for split shipments", MIG-208)
- Data sources: which ledger system and which orders system to reconcile ("Nightly ledger-vs-orders reconciliation report", MIG-209)
- Definition of 'drift': absolute difference, percentage difference, or specific calculation method ("Nightly ledger-vs-orders reconciliation report", MIG-209)
- Volume of data: number of transactions, currencies, time retention ("Nightly ledger-vs-orders reconciliation report", MIG-209)
- Delivery mechanism: email, dashboard, Slack, PagerDuty, etc. for alerts ("Nightly ledger-vs-orders reconciliation report", MIG-209)
- Drill-down requirements: what level of detail, which dimensions, UI or API ("Nightly ledger-vs-orders reconciliation report", MIG-209)
- Scheduling mechanism: existing job scheduler, cron, orchestration platform ("Nightly ledger-vs-orders reconciliation report", MIG-209)
- Performance requirements: acceptable query time, freshness of data ("Nightly ledger-vs-orders reconciliation report", MIG-209)
- Access control: who can view the report and drill-down data ("Nightly ledger-vs-orders reconciliation report", MIG-209)
- Historical data requirements: how far back should reconciliation run ("Nightly ledger-vs-orders reconciliation report", MIG-209)
- Which specific consumers of order-service exist and need contract tests ("Contract tests for order-service consumers", MIG-210)
- What contract testing framework or tool should be used (Pact, Spring Cloud Contract, etc.) ("Contract tests for order-service consumers", MIG-210)
- Current state: are any contract tests already in place ("Contract tests for order-service consumers", MIG-210)
- What communication protocols are used (REST, gRPC, messaging) ("Contract tests for order-service consumers", MIG-210)
- What specific contract scenarios need to be covered ("Contract tests for order-service consumers", MIG-210)
- Where contract tests should be executed (consumer side, provider side, or both) ("Contract tests for order-service consumers", MIG-210)
- Integration with existing CI/CD pipeline requirements ("Contract tests for order-service consumers", MIG-210)
- Performance or SLA requirements for the contract tests ("Contract tests for order-service consumers", MIG-210)
- Who maintains the consumer services (same team, different teams, external) ("Contract tests for order-service consumers", MIG-210)
- Which schema definition language or format is used (e.g., JSON Schema, Protobuf, SQL DDL) ("Generate repository layer for the new order schema", MIG-211)
- What code generation tool or framework is employed ("Generate repository layer for the new order schema", MIG-211)
- What programming language the repository layer should be generated in ("Generate repository layer for the new order schema", MIG-211)
- Location or identifier of the 'new order schema' ("Generate repository layer for the new order schema", MIG-211)
- Location or identifier of the 'team's templates' ("Generate repository layer for the new order schema", MIG-211)
- Specific review criteria or checklist for the generated code ("Generate repository layer for the new order schema", MIG-211)
- Whether this is a new repository layer or replacing an existing one ("Generate repository layer for the new order schema", MIG-211)
- Database technology or ORM framework the repository layer targets ("Generate repository layer for the new order schema", MIG-211)
- Confirm whether "Generate repository layer for the new order schema" (MIG-211) depends on "new order schema".
- What is the current indexing mechanism being migrated from ("Migrate order search indexing to the service events", MIG-212)
- Which specific service events should trigger indexing ("Migrate order search indexing to the service events", MIG-212)
- What search technology/platform is being used (Elasticsearch, Solr, etc.) ("Migrate order search indexing to the service events", MIG-212)
- What is the event schema or event bus technology ("Migrate order search indexing to the service events", MIG-212)
- Are there data consistency requirements during migration ("Migrate order search indexing to the service events", MIG-212)
- Should this be a gradual migration or big-bang cutover ("Migrate order search indexing to the service events", MIG-212)
- What happens to existing indexed data ("Migrate order search indexing to the service events", MIG-212)
- Are there performance or latency requirements for the new indexing ("Migrate order search indexing to the service events", MIG-212)
- What monitoring or validation is needed to confirm successful migration ("Migrate order search indexing to the service events", MIG-212)
- Are there any backward compatibility requirements ("Migrate order search indexing to the service events", MIG-212)
- What system or service is being cut over ("Cutover runbook and rollback drill (game day)", MIG-213)
- What the write-path cutover entails specifically ("Cutover runbook and rollback drill (game day)", MIG-213)
- Current state vs. target state of the write path ("Cutover runbook and rollback drill (game day)", MIG-213)
- Scope and duration of each rehearsal ("Cutover runbook and rollback drill (game day)", MIG-213)
- Success criteria for rehearsals beyond completion ("Cutover runbook and rollback drill (game day)", MIG-213)
- Number of people in on-call rotation ("Cutover runbook and rollback drill (game day)", MIG-213)
- Timeline or deadline for completion ("Cutover runbook and rollback drill (game day)", MIG-213)
- What systems/services need rollback procedures ("Cutover runbook and rollback drill (game day)", MIG-213)
- Dependencies on other infrastructure work ("Cutover runbook and rollback drill (game day)", MIG-213)
- Monitoring and alerting requirements during cutover ("Cutover runbook and rollback drill (game day)", MIG-213)
- Confirm whether "Cutover runbook and rollback drill (game day)" (MIG-213) depends on "write-path cutover".
- Which specific service tables need to be read ("Update warehouse ETL to read from service tables", MIG-214)
- Current data source for the warehouse ETL ("Update warehouse ETL to read from service tables", MIG-214)
- Required data transformations or mappings ("Update warehouse ETL to read from service tables", MIG-214)
- Expected data volume and performance requirements ("Update warehouse ETL to read from service tables", MIG-214)
- Schedule/frequency of ETL runs ("Update warehouse ETL to read from service tables", MIG-214)
- Data quality validation requirements ("Update warehouse ETL to read from service tables", MIG-214)
- Error handling and retry logic specifications ("Update warehouse ETL to read from service tables", MIG-214)
- Whether this is a migration from existing sources or net-new integration ("Update warehouse ETL to read from service tables", MIG-214)
- Service table schema details and access patterns ("Update warehouse ETL to read from service tables", MIG-214)
- Impact on existing downstream consumers ("Update warehouse ETL to read from service tables", MIG-214)
- Rollback strategy if issues occur ("Update warehouse ETL to read from service tables", MIG-214)
- Which specific cron jobs need to be decommissioned ("Decommission monolith order cron jobs", MIG-215)
- How many cron jobs are involved ("Decommission monolith order cron jobs", MIG-215)
- Whether replacement services/jobs exist in the new architecture ("Decommission monolith order cron jobs", MIG-215)
- What monitoring or alerting is currently tied to these jobs ("Decommission monolith order cron jobs", MIG-215)
- Whether there are downstream dependencies on these jobs ("Decommission monolith order cron jobs", MIG-215)
- Rollback plan if decommissioning causes issues ("Decommission monolith order cron jobs", MIG-215)
- Whether this is part of a broader monolith migration effort ("Decommission monolith order cron jobs", MIG-215)
- Timeline or phasing requirements ("Decommission monolith order cron jobs", MIG-215)
- What verification steps are needed to confirm safe decommissioning ("Decommission monolith order cron jobs", MIG-215)
- Whether data migration or archival is required before decommissioning ("Decommission monolith order cron jobs", MIG-215)
- Which specific partner feeds are affected ("Order CSV export: preserve column order for partner feeds", MIG-216)
- What is the current column ordering behavior (random, alphabetical, insertion order) ("Order CSV export: preserve column order for partner feeds", MIG-216)
- What is the required/expected column order ("Order CSV export: preserve column order for partner feeds", MIG-216)
- Are there multiple partner feeds with different column order requirements ("Order CSV export: preserve column order for partner feeds", MIG-216)
- Which system/service generates the CSV export ("Order CSV export: preserve column order for partner feeds", MIG-216)
- Programming language and CSV library currently in use ("Order CSV export: preserve column order for partner feeds", MIG-216)
- Whether this is a bug fix or new feature ("Order CSV export: preserve column order for partner feeds", MIG-216)
- How partner feeds consume these CSVs (automated parsing, manual review) ("Order CSV export: preserve column order for partner feeds", MIG-216)
- Whether there are existing tests for CSV export functionality ("Order CSV export: preserve column order for partner feeds", MIG-216)
- Performance requirements for the export process ("Order CSV export: preserve column order for partner feeds", MIG-216)
- Programming language or framework for target service code ("Translate stored procedures to service code (batch pricing rules)", MIG-217)
- Database platform of source stored procedures (SQL Server, PostgreSQL, Oracle, etc.) ("Translate stored procedures to service code (batch pricing rules)", MIG-217)
- Definition or criteria for identifying 'undocumented business rules' ("Translate stored procedures to service code (batch pricing rules)", MIG-217)
- Location or repository of the 31 stored procedures ("Translate stored procedures to service code (batch pricing rules)", MIG-217)
- Expected performance requirements for translated service code ("Translate stored procedures to service code (batch pricing rules)", MIG-217)
- Whether existing tests cover the stored procedures ("Translate stored procedures to service code (batch pricing rules)", MIG-217)
- Timeline or priority for this work ("Translate stored procedures to service code (batch pricing rules)", MIG-217)
- Team or individual responsible for product review of flagged procedures ("Translate stored procedures to service code (batch pricing rules)", MIG-217)
- Which specific service or services need to be load tested ("Load test: service at 3x Black-Friday peak", MIG-218)
- What the actual Black-Friday peak traffic metrics are (requests/second, concurrent users, data volume, etc.) ("Load test: service at 3x Black-Friday peak", MIG-218)
- What load testing tools or frameworks should be used ("Load test: service at 3x Black-Friday peak", MIG-218)
- What infrastructure environment the test should run against (staging, production-like, dedicated test environment) ("Load test: service at 3x Black-Friday peak", MIG-218)
- What specific metrics should be measured and documented ("Load test: service at 3x Black-Friday peak", MIG-218)
- What success criteria or performance thresholds must be met ("Load test: service at 3x Black-Friday peak", MIG-218)
- Whether this is a new test or updating an existing test suite ("Load test: service at 3x Black-Friday peak", MIG-218)
- What the expected duration of the load test should be ("Load test: service at 3x Black-Friday peak", MIG-218)
- Whether there are cost constraints for running the test infrastructure ("Load test: service at 3x Black-Friday peak", MIG-218)
- Who needs to review and approve the results ("Load test: service at 3x Black-Friday peak", MIG-218)
- Which tracing system or platform to use (e.g., Jaeger, Zipkin, OpenTelemetry, vendor-specific) ("Observability parity: traces and RED dashboards for order-service", MIG-219)
- Which dashboard platform to use (e.g., Grafana, Datadog, New Relic) ("Observability parity: traces and RED dashboards for order-service", MIG-219)
- What 'parity' means - which other services already have this observability and should be matched ("Observability parity: traces and RED dashboards for order-service", MIG-219)
- Current state of order-service instrumentation ("Observability parity: traces and RED dashboards for order-service", MIG-219)
- Programming language and framework of order-service ("Observability parity: traces and RED dashboards for order-service", MIG-219)
- Specific trace spans or operations to instrument ("Observability parity: traces and RED dashboards for order-service", MIG-219)
- Alert thresholds or SLOs for RED metrics ("Observability parity: traces and RED dashboards for order-service", MIG-219)
- Whether existing observability infrastructure/libraries are available ("Observability parity: traces and RED dashboards for order-service", MIG-219)
- Performance overhead constraints for tracing ("Observability parity: traces and RED dashboards for order-service", MIG-219)
- Sampling strategy requirements ("Observability parity: traces and RED dashboards for order-service", MIG-219)
- Which message queue technology is being used (Kafka, RabbitMQ, AWS SQS, etc.) ("Dead-letter handling for outbox consumer", MIG-220)
- What constitutes a 'failed message' (retry exhaustion, poison messages, validation failures) ("Dead-letter handling for outbox consumer", MIG-220)
- Retry policy specifications (max retries, backoff strategy) ("Dead-letter handling for outbox consumer", MIG-220)
- Whether DLQ messages should be monitored, alerted on, or automatically reprocessed ("Dead-letter handling for outbox consumer", MIG-220)
- Data retention requirements for dead-letter messages ("Dead-letter handling for outbox consumer", MIG-220)
- Whether the outbox consumer already exists or is being created ("Dead-letter handling for outbox consumer", MIG-220)
- Performance or throughput requirements ("Dead-letter handling for outbox consumer", MIG-220)
- Logging and observability requirements for failed messages ("Dead-letter handling for outbox consumer", MIG-220)
- Business rules for when to move messages to DLQ vs. other error handling ("Dead-letter handling for outbox consumer", MIG-220)
- Confirm whether "Dead-letter handling for outbox consumer" (MIG-220) depends on "outbox consumer".
- Current volume of orders older than 7 years ("Archive strategy for closed orders older than 7 years", MIG-221)
- Database platform and technology stack ("Archive strategy for closed orders older than 7 years", MIG-221)
- Regulatory or compliance requirements driving the 7-year threshold ("Archive strategy for closed orders older than 7 years", MIG-221)
- Expected archive storage location (cold storage, separate database, external system) ("Archive strategy for closed orders older than 7 years", MIG-221)
- Data recovery/retrieval requirements for archived orders ("Archive strategy for closed orders older than 7 years", MIG-221)
- Performance constraints or current system issues motivating archival ("Archive strategy for closed orders older than 7 years", MIG-221)
- Related tables or data dependencies that must be archived with orders ("Archive strategy for closed orders older than 7 years", MIG-221)
- Retention period for archived data (archive indefinitely or eventual deletion) ("Archive strategy for closed orders older than 7 years", MIG-221)
- Backup and disaster recovery requirements for archived data ("Archive strategy for closed orders older than 7 years", MIG-221)
- Access control and audit requirements for archived data ("Archive strategy for closed orders older than 7 years", MIG-221)
- Definition of 'closed orders' (status criteria) ("Archive strategy for closed orders older than 7 years", MIG-221)
- Which specific inventory integration tests are flaky ("Fix flaky inventory integration tests", MIG-222)
- How flakiness manifests (intermittent failures, timeouts, race conditions) ("Fix flaky inventory integration tests", MIG-222)
- Current failure rate or frequency of flakiness ("Fix flaky inventory integration tests", MIG-222)
- Test framework being used ("Fix flaky inventory integration tests", MIG-222)
- Whether tests interact with external services or databases ("Fix flaky inventory integration tests", MIG-222)
- Known or suspected causes of flakiness ("Fix flaky inventory integration tests", MIG-222)
- Definition of 'reliably' (acceptable failure rate, number of consecutive successful runs) ("Fix flaky inventory integration tests", MIG-222)
- Size of the test suite affected ("Fix flaky inventory integration tests", MIG-222)
- Whether this is a new issue or long-standing problem ("Fix flaky inventory integration tests", MIG-222)
- What migration is being tracked (database, infrastructure, application, data)? ("Migration progress dashboard for stakeholders", MIG-223)
- What specific metrics or progress indicators should be displayed? ("Migration progress dashboard for stakeholders", MIG-223)
- Who are the stakeholders and what are their access requirements? ("Migration progress dashboard for stakeholders", MIG-223)
- What is the data source for migration progress information? ("Migration progress dashboard for stakeholders", MIG-223)
- Are there existing APIs or services that provide migration status? ("Migration progress dashboard for stakeholders", MIG-223)
- What level of detail is needed (high-level summary vs. detailed breakdowns)? ("Migration progress dashboard for stakeholders", MIG-223)
- Are there real-time updates required or is periodic refresh acceptable? ("Migration progress dashboard for stakeholders", MIG-223)
- What authentication/authorization mechanism should be used? ("Migration progress dashboard for stakeholders", MIG-223)
- Are there any specific visualization requirements or preferences? ("Migration progress dashboard for stakeholders", MIG-223)
- What technology stack or framework should be used? ("Migration progress dashboard for stakeholders", MIG-223)
- Does this integrate with existing dashboards or is it standalone? ("Migration progress dashboard for stakeholders", MIG-223)
- Current returns flow architecture and what system currently handles returns ("Returns flow: route through order-service", MIG-224)
- Specific routing requirements (synchronous/asynchronous, API contracts, message formats) ("Returns flow: route through order-service", MIG-224)
- Order-service API endpoints or interfaces available for returns ("Returns flow: route through order-service", MIG-224)
- Data transformation requirements between systems ("Returns flow: route through order-service", MIG-224)
- Error handling and retry logic specifications ("Returns flow: route through order-service", MIG-224)
- Performance requirements (latency, throughput) ("Returns flow: route through order-service", MIG-224)
- Whether this is a new feature or refactoring existing functionality ("Returns flow: route through order-service", MIG-224)
- Integration points and protocols (REST, gRPC, message queue) ("Returns flow: route through order-service", MIG-224)
- Authentication and authorization requirements ("Returns flow: route through order-service", MIG-224)
- Validation rules for returns data ("Returns flow: route through order-service", MIG-224)
- Rollback or migration strategy if changing existing flow ("Returns flow: route through order-service", MIG-224)
- Confirm whether "Returns flow: route through order-service" (MIG-224) depends on "order-service".
- Current gift card redemption implementation details or architecture ("Gift-card redemption edge cases in split orders", MIG-225)
- Definition of 'split order' in this system (split by warehouse, by availability, by shipping method, etc.) ("Gift-card redemption edge cases in split orders", MIG-225)
- When and how gift card funds are actually debited (at order placement, at shipment, at fulfillment) ("Gift-card redemption edge cases in split orders", MIG-225)
- Expected behavior: should funds be released back to the gift card or held for the remaining shipment ("Gift-card redemption edge cases in split orders", MIG-225)
- Whether this affects only partial cancellations or also full order cancellations ("Gift-card redemption edge cases in split orders", MIG-225)
- Current database schema for gift card transactions and order state ("Gift-card redemption edge cases in split orders", MIG-225)
- Existing test coverage for gift card redemption flows ("Gift-card redemption edge cases in split orders", MIG-225)
- Whether this is a regression or a newly discovered issue ("Gift-card redemption edge cases in split orders", MIG-225)
- Impact scope: how many customers or transactions are affected ("Gift-card redemption edge cases in split orders", MIG-225)
- Related systems that may need updates (accounting, reporting, customer balance displays) ("Gift-card redemption edge cases in split orders", MIG-225)
- Which specific screens or routes constitute the 'legacy order admin screens' ("Retire the legacy order admin screens", MIG-226)
- How many users currently use the legacy screens ("Retire the legacy order admin screens", MIG-226)
- What is the 'new admin interface' (identifier, location, or work item reference) ("Retire the legacy order admin screens", MIG-226)
- Has feature parity been verified between legacy and new interfaces ("Retire the legacy order admin screens", MIG-226)
- What is the migration strategy (forced cutover, gradual rollout, opt-in period) ("Retire the legacy order admin screens", MIG-226)
- Are there any dependencies on the legacy screens from other systems or integrations ("Retire the legacy order admin screens", MIG-226)
- What is the rollback plan if issues are discovered post-migration ("Retire the legacy order admin screens", MIG-226)
- Are there data migration requirements or only UI changes ("Retire the legacy order admin screens", MIG-226)
- What user communication and training is required ("Retire the legacy order admin screens", MIG-226)
- What monitoring or success metrics define successful migration ("Retire the legacy order admin screens", MIG-226)
- Confirm whether "Retire the legacy order admin screens" (MIG-226) depends on "new admin interface".

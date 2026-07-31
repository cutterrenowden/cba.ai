# Simulated reviews — ml-experimentation (holdout, jira packet)

Model: claude-sonnet-4-5 · tokens 16810 · simulated reviewers, not customers

## VP of Engineering — would_not_use
This planning tool recommends a $9,271 plan with zero engineering labor cost to deliver software work, which is arithmetically impossible and makes the entire analysis undefendable to executive leadership.

Reading experience: verbose=true noisy=true scannable=false decision-clear=false — The decision is stated early but buried in qualifiers. The cost breakdown table is scannable but the zero engineering labor should trigger immediate visual alarm (red flag, warning icon). Too much space given to provenance and assumptions before critical information. The sensitivity table is conceptually noisy—I need to understand what 'flip multiplier' means under time pressure. Would cut: entire provenance section, half the assumptions, the review history. Would lead with: recommended option, actual work breakdown (missing), headcount required (missing), and scope tradeoff explanation (missing).

- **blocker** Zero engineering labor cost is impossible — The recommended plan shows $0 engineering labor in all scenarios (optimistic, expected, pessimistic). Software cannot be written with zero engineering time—even AI-generated code requires engineering oversight, integration, testing, and deployment. This makes the cost estimate meaningless.
- **blocker** Reviewer time exceeds total cost by implausible ratio — Reviewer time is $5,763 (62% of total cost) while engineering labor is $0. This implies reviewers spend 5.89 weeks reviewing code that nobody wrote. The model appears to have confused 'AI-heavy' with 'no humans needed for execution.'
- **blocker** Missing actual work breakdown — The document never explains what work will be done, by whom, or how. It mentions '18 work items' in assumptions but provides no task list, no assignment plan, no dependencies. I cannot defend a staffing plan that doesn't specify what staff will do.
- **blocker** Uncalibrated estimates admitted upfront — The tool explicitly states its effort estimates are 'uncalibrated defaults' with 0 of 3 required logged outcomes. This means the entire cost and duration analysis is based on guesswork, not historical data. No executive should approve plans built on uncalibrated models.
- **major** Risk metric is undefined and uninterpretable — The document shows 'risk 0.39' for the recommended option but never defines what this number means. Is it probability of failure? Schedule slip? Cost overrun? Without definition, I cannot explain to the CFO why 0.39 is acceptable but 0.27 costs $16k more.
- **major** Scope reduction unexplained — The recommendation is for '70% scope' but the document never states what 30% is being cut, why, or what impact that has on the stated goal. The CEO will immediately ask 'what are we not doing?' and I have no answer.
- **major** Confidence scores lack context — Multiple confidence metrics appear (0.69 overall, 0.58 plan confidence) with no explanation of what makes confidence high vs low, or what threshold is acceptable. The document calls 0.69 'Low' in parentheses but recommends proceeding anyway.
- **major** Sensitivity analysis shows extreme fragility — Three variables flip the recommendation at 0.5x multiplier, and reviewer capacity changes cause 435% cost impact. This means the plan is extremely sensitive to assumptions, yet those assumptions are admittedly uncalibrated. The plan could easily be off by 4-5x.
- **major** Goal-to-plan connection unclear — The goal is 'Have v4 candidates in shadow with the platform pieces landed before the Q1 review' but the document never confirms this plan achieves that goal, especially at 70% scope. Does 70% scope include the platform pieces? The shadow deployment? Unclear.
- **major** Open questions undermine completeness — The tool lists 4 open clarification questions including missing work items and unestimated efforts. If the tool doesn't have effort estimates for key work items, how did it produce a cost estimate? This suggests the numbers are fabricated.

## Engineering Manager — would_not_use
This analysis recommends a plan with zero engineering labor, uncalibrated effort estimates, and undefined scope cuts, making it unusable for team commitment despite clear presentation of the flawed recommendation.

Reading experience: verbose=false noisy=true scannable=true decision-clear=true — The decision section is clear and front-loaded, which is good. The table format scans well. However, the document is conceptually noisy: it mixes staffing strategy (AI-heavy vs engineer-led), scope decisions (70% vs 100%), and execution details (token costs, coordination overhead) without clear separation. The 'why this plan' explanation is too abstract—'balanced pick across cost, schedule, and risk' doesn't tell me what I'm actually committing to. The assumptions section dumps configuration details that obscure the critical missing inputs. I'd cut the provenance section entirely and move open questions to the top. The sensitivity table is useful but the 'flip multiplier' concept requires too much interpretation between meetings.

- **blocker** Zero engineering labor in recommended plan — The cost breakdown shows $0 engineering labor but $5,763 reviewer time. My engineers cannot review AI output without also writing code themselves. This suggests the model assumes pure AI execution, which is not realistic for ML platform work.
- **blocker** Uncalibrated effort estimates used for decision — The analysis explicitly states estimates are defaults with zero historical validation, yet produces specific cost and duration numbers. I cannot commit to 5.89 weeks based on made-up numbers.
- **blocker** Missing work item definitions — The analysis lists missing effort estimates for specific tickets (MLX-801, MLX-803, MLX-810) but still produces a plan. I don't know what work is included in the 70% scope or what we're cutting.
- **blocker** Undefined scope reduction — The plan is '70% scope' but nowhere does it say which 30% of work is cut. I cannot tell stakeholders what we're not delivering.
- **blocker** Reviewer capacity assumption not validated — The sensitivity analysis shows the recommendation flips at 0.5× reviewer capacity, and the plan is 'reviewer-bound', but I see no data on actual available reviewer hours. My senior engineers have existing commitments.
- **major** Low plan confidence treated as acceptable — The recommended option has 0.58 plan confidence (marked 'Low' in overall confidence 0.69), yet it's presented as the decision. I would not commit my team to a plan the system itself rates as low confidence.
- **major** Missing dependency and sequencing information — ML platform work has critical path dependencies (data pipeline before model training, platform pieces before shadow deployment). The document provides no sequencing or dependency information.
- **major** Rework cost model unclear for AI execution — The plan shows $3,301 expected rework cost but states 'humans diagnose and fix agent output' at reviewer rates. This means my senior engineers spend time fixing AI mistakes, but that's not budgeted in engineering labor—it's hidden in rework.
- **minor** Risk metric not explained — The plan shows risk 0.39 vs 0.27 for balanced hybrid, but I don't know what this number means. Is it probability of failure? Schedule slip? Quality issues?
- **minor** Token usage assumptions not validated for ML work — The AI cost assumes 30k in/15k out tokens per effort hour with 1.19 retry factor. ML platform code (data pipelines, model serving, monitoring) may not fit these assumptions, but there's no validation.

## Synthesis — highest-confidence actions
- Fix the deterministic planning layer to ensure engineering labor cost is never zero when human execution or oversight is required for code delivery
- Add explicit validation that prevents plan generation when effort estimates are uncalibrated (0 logged outcomes) or when critical work items lack estimates
- Require scope reduction decisions (70% vs 100%) to explicitly document which work items are cut and validate goal achievement at reduced scope
- Add definitions for all metrics (risk, confidence) in the explanation layer with thresholds for acceptable values
- Implement visual flagging in the product presentation layer for anomalous values (zero costs, extreme sensitivity, low confidence) that require human attention

## Synthesis — reviewer disagreements
- Reviewer A finds the document 'too verbose' and 'not easy to scan' while Reviewer B finds it 'easy to scan' with 'decision immediately clear'
- Reviewer A trusts 'The sensitivity analysis methodology appears sound' while Reviewer B rates the sensitivity analysis risk metric issue as only 'minor' severity vs Reviewer A's 'major'
- Reviewer A rates 'Open questions undermine completeness' as major severity; Reviewer B rates the same issue ('Missing work item definitions') as blocker severity

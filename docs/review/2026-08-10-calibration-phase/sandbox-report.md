
> @cba/evals@0.1.0 calibration:sandbox C:\Users\fenlei\Downloads\cba\cba-ai-layer1\packages\evals
> tsx scripts/calibration-sandbox.ts

# Calibration sandbox report

## A-naive-hours-only: Naive time-anchor fix (negative control)

Layer: A (execution)

Divides agentHoursPerEffortHour by ~100 to match measured session time and touches nothing else. Included to DEMONSTRATE the compensating-error structure: tokens route through hours x burn, so fixing hours alone should collapse the token forecast ~100x below its already-overpredicting level, i.e. ~20x UNDER measurement.

### Benchmark tasks (vs confirmatory measured medians)

| Task | Effort | Tokens cur | Tokens cand | Measured | Cand/meas | Hours cur | Hours cand | Measured | Validation cur -> cand |
|---|---|---|---|---|---|---|---|---|---|
| cba-globtoregexp-test-expansion | 2h | 3,262,623 | 815,656 | 775,270 | 1.05x | 4 | 1 | 0.044335 | passed -> unresolved |
| cba-changesurface-match-feature | 2h | 3,262,623 | 815,656 | 629,184 | 1.30x | 4 | 1 | 0.018828 | passed -> unresolved |
| cba-ignorerules-match-feature | 4h | 6,525,245 | 1,631,311 | 734,624 | 2.22x | 8 | 2 | 0.043008 | passed -> unresolved |

### Large-plan fixtures (per comparable plan)

| Fixture | Plan | Metric | Current | Candidate | Ratio |
|---|---|---|---|---|---|
| small | engineer_only@1 | aiTokensExpected | 0 | 0 | 1.00 |
| small | engineer_only@1 | aiCostUsdExpected | 0 | 0 | 1.00 |
| small | engineer_only@1 | agentHours | 0 | 0 | 1.00 |
| small | engineer_only@1 | durationWeeksExpected | 5.8 | 5.8 | 1.00 |
| small | engineer_only@1 | humanCostUsdExpected | 34,888.2 | 34,888.2 | 1.00 |
| small | engineer_only@1 | reviewerCostUsdExpected | 3,047 | 3,047 | 1.00 |
| small | engineer_only@1 | criticalPathLength | 2 | 2 | 1.00 |
| small | engineer_only@1 | policyReroutedCount | 0 | 0 | 1.00 |
| small | engineer_only@1 | durationBandRatio | 1.96 | 1.96 | 1.00 |
| small | engineer_only@1 | routingIdentical | true | validation - -> - | |
| small | ai_heavy@1 | aiTokensExpected | 240,182,656 | 6,634,880 | 0.03 |
| small | ai_heavy@1 | aiCostUsdExpected | 469.1 | 13 | 0.03 |
| small | ai_heavy@1 | agentHours | 362 | 10 | 0.03 |
| small | ai_heavy@1 | durationWeeksExpected | 8.48 | 7.6 | 0.90 |
| small | ai_heavy@1 | humanCostUsdExpected | 18,528 | 18,528 | 1.00 |
| small | ai_heavy@1 | reviewerCostUsdExpected | 3,476 | 3,476 | 1.00 |
| small | ai_heavy@1 | criticalPathLength | 5 | 6 | 1.20 |
| small | ai_heavy@1 | policyReroutedCount | 2 | 2 | 1.00 |
| small | ai_heavy@1 | durationBandRatio | 2.35 | 2.4 | 1.02 |
| small | ai_heavy@1 | routingIdentical | true | validation passed -> unresolved | |
| small | balanced_hybrid@1 | aiTokensExpected | 206,477,466 | 9,288,832 | 0.04 |
| small | balanced_hybrid@1 | aiCostUsdExpected | 403.3 | 18.1 | 0.04 |
| small | balanced_hybrid@1 | agentHours | 311.2 | 14 | 0.04 |
| small | balanced_hybrid@1 | durationWeeksExpected | 5.41 | 4.32 | 0.80 |
| small | balanced_hybrid@1 | humanCostUsdExpected | 21,236.1 | 21,236.1 | 1.00 |
| small | balanced_hybrid@1 | reviewerCostUsdExpected | 3,828 | 3,828 | 1.00 |
| small | balanced_hybrid@1 | criticalPathLength | 2 | 5 | 2.50 |
| small | balanced_hybrid@1 | policyReroutedCount | 2 | 2 | 1.00 |
| small | balanced_hybrid@1 | durationBandRatio | 2.29 | 2.7 | 1.18 |
| small | balanced_hybrid@1 | routingIdentical | true | validation passed -> unresolved | |
| small | engineer_only@0.7 | aiTokensExpected | 0 | 0 | 1.00 |
| small | engineer_only@0.7 | aiCostUsdExpected | 0 | 0 | 1.00 |
| small | engineer_only@0.7 | agentHours | 0 | 0 | 1.00 |
| small | engineer_only@0.7 | durationWeeksExpected | 4.8 | 4.8 | 1.00 |
| small | engineer_only@0.7 | humanCostUsdExpected | 25,316 | 25,316 | 1.00 |
| small | engineer_only@0.7 | reviewerCostUsdExpected | 2,211 | 2,211 | 1.00 |
| small | engineer_only@0.7 | criticalPathLength | 4 | 4 | 1.00 |
| small | engineer_only@0.7 | policyReroutedCount | 0 | 0 | 1.00 |
| small | engineer_only@0.7 | durationBandRatio | 1.96 | 1.96 | 1.00 |
| small | engineer_only@0.7 | routingIdentical | true | validation - -> - | |
| small | ai_heavy@0.7 | aiTokensExpected | 172,506,880 | 3,980,928 | 0.02 |
| small | ai_heavy@0.7 | aiCostUsdExpected | 336.9 | 7.8 | 0.02 |
| small | ai_heavy@0.7 | agentHours | 260 | 6 | 0.02 |
| small | ai_heavy@0.7 | durationWeeksExpected | 7.04 | 5.84 | 0.83 |
| small | ai_heavy@0.7 | humanCostUsdExpected | 13,345.5 | 13,345.5 | 1.00 |
| small | ai_heavy@0.7 | reviewerCostUsdExpected | 2,299 | 2,299 | 1.00 |
| small | ai_heavy@0.7 | criticalPathLength | 5 | 5 | 1.00 |
| small | ai_heavy@0.7 | policyReroutedCount | 1 | 1 | 1.00 |
| small | ai_heavy@0.7 | durationBandRatio | 2.16 | 2.19 | 1.01 |
| small | ai_heavy@0.7 | routingIdentical | true | validation passed -> unresolved | |
| small | balanced_hybrid@0.7 | aiTokensExpected | 157,379,354 | 5,971,392 | 0.04 |
| small | balanced_hybrid@0.7 | aiCostUsdExpected | 307.4 | 11.7 | 0.04 |
| small | balanced_hybrid@0.7 | agentHours | 237.2 | 9 | 0.04 |
| small | balanced_hybrid@0.7 | durationWeeksExpected | 4.65 | 3.37 | 0.72 |
| small | balanced_hybrid@0.7 | humanCostUsdExpected | 14,633.9 | 14,633.9 | 1.00 |
| small | balanced_hybrid@0.7 | reviewerCostUsdExpected | 2,530 | 2,530 | 1.00 |
| small | balanced_hybrid@0.7 | criticalPathLength | 4 | 4 | 1.00 |
| small | balanced_hybrid@0.7 | policyReroutedCount | 1 | 1 | 1.00 |
| small | balanced_hybrid@0.7 | durationBandRatio | 2.12 | 2.44 | 1.15 |
| small | balanced_hybrid@0.7 | routingIdentical | true | validation passed -> unresolved | |
| medium | engineer_only@1 | aiTokensExpected | 0 | 0 | 1.00 |
| medium | engineer_only@1 | aiCostUsdExpected | 0 | 0 | 1.00 |
| medium | engineer_only@1 | agentHours | 0 | 0 | 1.00 |
| medium | engineer_only@1 | durationWeeksExpected | 11.74 | 11.74 | 1.00 |
| medium | engineer_only@1 | humanCostUsdExpected | 188,169.3 | 188,169.3 | 1.00 |
| medium | engineer_only@1 | reviewerCostUsdExpected | 16,434 | 16,434 | 1.00 |
| medium | engineer_only@1 | criticalPathLength | 2 | 2 | 1.00 |
| medium | engineer_only@1 | policyReroutedCount | 0 | 0 | 1.00 |
| medium | engineer_only@1 | durationBandRatio | 1.96 | 1.96 | 1.00 |
| medium | engineer_only@1 | routingIdentical | true | validation - -> - | |
| medium | ai_heavy@1 | aiTokensExpected | 1,190,297,472 | 49,098,112 | 0.04 |
| medium | ai_heavy@1 | aiCostUsdExpected | 2,324.9 | 95.9 | 0.04 |
| medium | ai_heavy@1 | agentHours | 1,794 | 74 | 0.04 |
| medium | ai_heavy@1 | durationWeeksExpected | 47.03 | 46.9 | 1.00 |
| medium | ai_heavy@1 | humanCostUsdExpected | 112,225.8 | 112,225.8 | 1.00 |
| medium | ai_heavy@1 | reviewerCostUsdExpected | 23,694 | 23,694 | 1.00 |
| medium | ai_heavy@1 | criticalPathLength | 18 | 18 | 1.00 |
| medium | ai_heavy@1 | policyReroutedCount | 8 | 8 | 1.00 |
| medium | ai_heavy@1 | durationBandRatio | 2.92 | 2.92 | 1.00 |
| medium | ai_heavy@1 | routingIdentical | true | validation passed -> unresolved | |
| medium | balanced_hybrid@1 | aiTokensExpected | 1,125,408,346 | 63,694,848 | 0.06 |
| medium | balanced_hybrid@1 | aiCostUsdExpected | 2,198.1 | 124.4 | 0.06 |
| medium | balanced_hybrid@1 | agentHours | 1,696.2 | 96 | 0.06 |
| medium | balanced_hybrid@1 | durationWeeksExpected | 22.68 | 9.49 | 0.42 |
| medium | balanced_hybrid@1 | humanCostUsdExpected | 117,806.7 | 117,806.7 | 1.00 |
| medium | balanced_hybrid@1 | reviewerCostUsdExpected | 24,739 | 24,739 | 1.00 |
| medium | balanced_hybrid@1 | criticalPathLength | 1 | 15 | 15.00 |
| medium | balanced_hybrid@1 | policyReroutedCount | 8 | 8 | 1.00 |
| medium | balanced_hybrid@1 | durationBandRatio | 1.96 | 3.16 | 1.61 |
| medium | balanced_hybrid@1 | routingIdentical | true | validation passed -> unresolved | |
| medium | engineer_only@0.7 | aiTokensExpected | 0 | 0 | 1.00 |
| medium | engineer_only@0.7 | aiCostUsdExpected | 0 | 0 | 1.00 |
| medium | engineer_only@0.7 | agentHours | 0 | 0 | 1.00 |
| medium | engineer_only@0.7 | durationWeeksExpected | 8.3 | 8.3 | 1.00 |
| medium | engineer_only@0.7 | humanCostUsdExpected | 132,247.5 | 132,247.5 | 1.00 |
| medium | engineer_only@0.7 | reviewerCostUsdExpected | 11,550 | 11,550 | 1.00 |
| medium | engineer_only@0.7 | criticalPathLength | 2 | 2 | 1.00 |
| medium | engineer_only@0.7 | policyReroutedCount | 0 | 0 | 1.00 |
| medium | engineer_only@0.7 | durationBandRatio | 1.96 | 1.96 | 1.00 |
| medium | engineer_only@0.7 | routingIdentical | true | validation - -> - | |
| medium | ai_heavy@0.7 | aiTokensExpected | 849,264,640 | 29,193,472 | 0.03 |
| medium | ai_heavy@0.7 | aiCostUsdExpected | 1,658.8 | 57 | 0.03 |
| medium | ai_heavy@0.7 | agentHours | 1,280 | 44 | 0.03 |
| medium | ai_heavy@0.7 | durationWeeksExpected | 30.54 | 30.54 | 1.00 |
| medium | ai_heavy@0.7 | humanCostUsdExpected | 76,303.7 | 76,303.7 | 1.00 |
| medium | ai_heavy@0.7 | reviewerCostUsdExpected | 14,971 | 14,971 | 1.00 |
| medium | ai_heavy@0.7 | criticalPathLength | 16 | 16 | 1.00 |
| medium | ai_heavy@0.7 | policyReroutedCount | 4 | 4 | 1.00 |
| medium | ai_heavy@0.7 | durationBandRatio | 2.7 | 2.69 | 1.00 |
| medium | ai_heavy@0.7 | routingIdentical | true | validation passed -> unresolved | |
| medium | balanced_hybrid@0.7 | aiTokensExpected | 813,436,288 | 39,145,792 | 0.05 |
| medium | balanced_hybrid@0.7 | aiCostUsdExpected | 1,588.8 | 76.5 | 0.05 |
| medium | balanced_hybrid@0.7 | agentHours | 1,226 | 59 | 0.05 |
| medium | balanced_hybrid@0.7 | durationWeeksExpected | 16.21 | 6.01 | 0.37 |
| medium | balanced_hybrid@0.7 | humanCostUsdExpected | 79,380.2 | 79,380.2 | 1.00 |
| medium | balanced_hybrid@0.7 | reviewerCostUsdExpected | 15,543 | 15,543 | 1.00 |
| medium | balanced_hybrid@0.7 | criticalPathLength | 1 | 13 | 13.00 |
| medium | balanced_hybrid@0.7 | policyReroutedCount | 4 | 4 | 1.00 |
| medium | balanced_hybrid@0.7 | durationBandRatio | 1.96 | 2.97 | 1.52 |
| medium | balanced_hybrid@0.7 | routingIdentical | true | validation passed -> unresolved | |
| quarter | engineer_only@1 | aiTokensExpected | 0 | 0 | 1.00 |
| quarter | engineer_only@1 | aiCostUsdExpected | 0 | 0 | 1.00 |
| quarter | engineer_only@1 | agentHours | 0 | 0 | 1.00 |
| quarter | engineer_only@1 | durationWeeksExpected | 29.19 | 29.19 | 1.00 |
| quarter | engineer_only@1 | humanCostUsdExpected | 561,233.2 | 561,233.2 | 1.00 |
| quarter | engineer_only@1 | reviewerCostUsdExpected | 49,016 | 49,016 | 1.00 |
| quarter | engineer_only@1 | criticalPathLength | 3 | 3 | 1.00 |
| quarter | engineer_only@1 | policyReroutedCount | 0 | 0 | 1.00 |
| quarter | engineer_only@1 | durationBandRatio | 1.96 | 1.96 | 1.00 |
| quarter | engineer_only@1 | routingIdentical | true | validation - -> - | |
| quarter | ai_heavy@1 | aiTokensExpected | 3,227,205,632 | 133,361,088 | 0.04 |
| quarter | ai_heavy@1 | aiCostUsdExpected | 6,303.3 | 260.5 | 0.04 |
| quarter | ai_heavy@1 | agentHours | 4,864 | 201 | 0.04 |
| quarter | ai_heavy@1 | durationWeeksExpected | 132.49 | 132.21 | 1.00 |
| quarter | ai_heavy@1 | humanCostUsdExpected | 354,787 | 354,787 | 1.00 |
| quarter | ai_heavy@1 | reviewerCostUsdExpected | 68,156 | 68,156 | 1.00 |
| quarter | ai_heavy@1 | criticalPathLength | 20 | 28 | 1.40 |
| quarter | ai_heavy@1 | policyReroutedCount | 22 | 22 | 1.00 |
| quarter | ai_heavy@1 | durationBandRatio | 2.9 | 2.91 | 1.00 |
| quarter | ai_heavy@1 | routingIdentical | true | validation passed -> unresolved | |
| quarter | balanced_hybrid@1 | aiTokensExpected | 3,159,795,251 | 197,719,424 | 0.06 |
| quarter | balanced_hybrid@1 | aiCostUsdExpected | 6,171.6 | 386.2 | 0.06 |
| quarter | balanced_hybrid@1 | agentHours | 4,762.4 | 298 | 0.06 |
| quarter | balanced_hybrid@1 | durationWeeksExpected | 63.09 | 24.05 | 0.38 |
| quarter | balanced_hybrid@1 | humanCostUsdExpected | 366,022 | 366,022 | 1.00 |
| quarter | balanced_hybrid@1 | reviewerCostUsdExpected | 74,679 | 74,679 | 1.00 |
| quarter | balanced_hybrid@1 | criticalPathLength | 3 | 17 | 5.67 |
| quarter | balanced_hybrid@1 | policyReroutedCount | 22 | 22 | 1.00 |
| quarter | balanced_hybrid@1 | durationBandRatio | 1.96 | 3.25 | 1.66 |
| quarter | balanced_hybrid@1 | routingIdentical | true | validation passed -> unresolved | |
| quarter | engineer_only@0.7 | aiTokensExpected | 0 | 0 | 1.00 |
| quarter | engineer_only@0.7 | aiCostUsdExpected | 0 | 0 | 1.00 |
| quarter | engineer_only@0.7 | agentHours | 0 | 0 | 1.00 |
| quarter | engineer_only@0.7 | durationWeeksExpected | 20.43 | 20.43 | 1.00 |
| quarter | engineer_only@0.7 | humanCostUsdExpected | 392,964 | 392,964 | 1.00 |
| quarter | engineer_only@0.7 | reviewerCostUsdExpected | 34,320 | 34,320 | 1.00 |
| quarter | engineer_only@0.7 | criticalPathLength | 2 | 2 | 1.00 |
| quarter | engineer_only@0.7 | policyReroutedCount | 0 | 0 | 1.00 |
| quarter | engineer_only@0.7 | durationBandRatio | 1.96 | 1.96 | 1.00 |
| quarter | engineer_only@0.7 | routingIdentical | true | validation - -> - | |
| quarter | ai_heavy@0.7 | aiTokensExpected | 2,027,619,328 | 71,656,704 | 0.04 |
| quarter | ai_heavy@0.7 | aiCostUsdExpected | 3,960.3 | 140 | 0.04 |
| quarter | ai_heavy@0.7 | agentHours | 3,056 | 108 | 0.04 |
| quarter | ai_heavy@0.7 | durationWeeksExpected | 87.71 | 87.51 | 1.00 |
| quarter | ai_heavy@0.7 | humanCostUsdExpected | 259,777.5 | 259,777.5 | 1.00 |
| quarter | ai_heavy@0.7 | reviewerCostUsdExpected | 42,867 | 42,867 | 1.00 |
| quarter | ai_heavy@0.7 | criticalPathLength | 21 | 24 | 1.14 |
| quarter | ai_heavy@0.7 | policyReroutedCount | 22 | 22 | 1.00 |
| quarter | ai_heavy@0.7 | durationBandRatio | 2.55 | 2.55 | 1.00 |
| quarter | ai_heavy@0.7 | routingIdentical | true | validation passed -> unresolved | |
| quarter | balanced_hybrid@0.7 | aiTokensExpected | 2,048,983,642 | 112,129,472 | 0.05 |
| quarter | balanced_hybrid@0.7 | aiCostUsdExpected | 4,002 | 219 | 0.05 |
| quarter | balanced_hybrid@0.7 | agentHours | 3,088.2 | 169 | 0.05 |
| quarter | balanced_hybrid@0.7 | durationWeeksExpected | 42.09 | 15.5 | 0.37 |
| quarter | balanced_hybrid@0.7 | humanCostUsdExpected | 261,628.1 | 261,628.1 | 1.00 |
| quarter | balanced_hybrid@0.7 | reviewerCostUsdExpected | 46,211 | 46,211 | 1.00 |
| quarter | balanced_hybrid@0.7 | criticalPathLength | 2 | 14 | 7.00 |
| quarter | balanced_hybrid@0.7 | policyReroutedCount | 22 | 22 | 1.00 |
| quarter | balanced_hybrid@0.7 | durationBandRatio | 1.96 | 2.8 | 1.43 |
| quarter | balanced_hybrid@0.7 | routingIdentical | true | validation passed -> unresolved | |

### Invariant battery under the candidate

- small: all checks passed
- medium: all checks passed
- quarter: all checks passed

## B-joint-time-reanchor: Joint time re-anchor (loops preserved)

Layer: A (execution)

Re-anchors the SHARED time constant once, in both places it appears: hours / 100 AND loops-per-hour x 100, so loop COUNT (and therefore tokens) is unchanged while agent-hours drop to the measured scale. The top-down burn anchor moves with them (x100) since burn is tokens over hours. Tests whether the time error can be fixed without touching the token chain that measured only ~5x over.

### Benchmark tasks (vs confirmatory measured medians)

| Task | Effort | Tokens cur | Tokens cand | Measured | Cand/meas | Hours cur | Hours cand | Measured | Validation cur -> cand |
|---|---|---|---|---|---|---|---|---|---|
| cba-globtoregexp-test-expansion | 2h | 3,262,623 | 90,000,000 | 775,270 | 116.09x | 4 | 1 | 0.044335 | passed -> unresolved |
| cba-changesurface-match-feature | 2h | 3,262,623 | 90,000,000 | 629,184 | 143.04x | 4 | 1 | 0.018828 | passed -> unresolved |
| cba-ignorerules-match-feature | 4h | 6,525,245 | 180,000,000 | 734,624 | 245.02x | 8 | 2 | 0.043008 | passed -> unresolved |

### Large-plan fixtures (per comparable plan)

| Fixture | Plan | Metric | Current | Candidate | Ratio |
|---|---|---|---|---|---|
| small | engineer_only@1 | aiTokensExpected | 0 | 0 | 1.00 |
| small | engineer_only@1 | aiCostUsdExpected | 0 | 0 | 1.00 |
| small | engineer_only@1 | agentHours | 0 | 0 | 1.00 |
| small | engineer_only@1 | durationWeeksExpected | 5.8 | 5.8 | 1.00 |
| small | engineer_only@1 | humanCostUsdExpected | 34,888.2 | 34,888.2 | 1.00 |
| small | engineer_only@1 | reviewerCostUsdExpected | 3,047 | 3,047 | 1.00 |
| small | engineer_only@1 | criticalPathLength | 2 | 2 | 1.00 |
| small | engineer_only@1 | policyReroutedCount | 0 | 0 | 1.00 |
| small | engineer_only@1 | durationBandRatio | 1.96 | 1.96 | 1.00 |
| small | engineer_only@1 | routingIdentical | true | validation - -> - | |
| small | ai_heavy@1 | aiTokensExpected | 240,182,656 | 900,000,000 | 3.75 |
| small | ai_heavy@1 | aiCostUsdExpected | 469.1 | 1,757.9 | 3.75 |
| small | ai_heavy@1 | agentHours | 362 | 10 | 0.03 |
| small | ai_heavy@1 | durationWeeksExpected | 8.48 | 7.6 | 0.90 |
| small | ai_heavy@1 | humanCostUsdExpected | 18,528 | 18,528 | 1.00 |
| small | ai_heavy@1 | reviewerCostUsdExpected | 3,476 | 3,476 | 1.00 |
| small | ai_heavy@1 | criticalPathLength | 5 | 6 | 1.20 |
| small | ai_heavy@1 | policyReroutedCount | 2 | 2 | 1.00 |
| small | ai_heavy@1 | durationBandRatio | 2.35 | 2.4 | 1.02 |
| small | ai_heavy@1 | routingIdentical | true | validation passed -> unresolved | |
| small | balanced_hybrid@1 | aiTokensExpected | 206,477,466 | 1,260,000,000 | 6.10 |
| small | balanced_hybrid@1 | aiCostUsdExpected | 403.3 | 2,461 | 6.10 |
| small | balanced_hybrid@1 | agentHours | 311.2 | 14 | 0.04 |
| small | balanced_hybrid@1 | durationWeeksExpected | 5.41 | 4.32 | 0.80 |
| small | balanced_hybrid@1 | humanCostUsdExpected | 21,236.1 | 21,236.1 | 1.00 |
| small | balanced_hybrid@1 | reviewerCostUsdExpected | 3,828 | 3,828 | 1.00 |
| small | balanced_hybrid@1 | criticalPathLength | 2 | 5 | 2.50 |
| small | balanced_hybrid@1 | policyReroutedCount | 2 | 2 | 1.00 |
| small | balanced_hybrid@1 | durationBandRatio | 2.29 | 2.7 | 1.18 |
| small | balanced_hybrid@1 | routingIdentical | true | validation passed -> unresolved | |
| small | engineer_only@0.7 | aiTokensExpected | 0 | 0 | 1.00 |
| small | engineer_only@0.7 | aiCostUsdExpected | 0 | 0 | 1.00 |
| small | engineer_only@0.7 | agentHours | 0 | 0 | 1.00 |
| small | engineer_only@0.7 | durationWeeksExpected | 4.8 | 4.8 | 1.00 |
| small | engineer_only@0.7 | humanCostUsdExpected | 25,316 | 25,316 | 1.00 |
| small | engineer_only@0.7 | reviewerCostUsdExpected | 2,211 | 2,211 | 1.00 |
| small | engineer_only@0.7 | criticalPathLength | 4 | 4 | 1.00 |
| small | engineer_only@0.7 | policyReroutedCount | 0 | 0 | 1.00 |
| small | engineer_only@0.7 | durationBandRatio | 1.96 | 1.96 | 1.00 |
| small | engineer_only@0.7 | routingIdentical | true | validation - -> - | |
| small | ai_heavy@0.7 | aiTokensExpected | 172,506,880 | 540,000,000 | 3.13 |
| small | ai_heavy@0.7 | aiCostUsdExpected | 336.9 | 1,054.7 | 3.13 |
| small | ai_heavy@0.7 | agentHours | 260 | 6 | 0.02 |
| small | ai_heavy@0.7 | durationWeeksExpected | 7.04 | 5.84 | 0.83 |
| small | ai_heavy@0.7 | humanCostUsdExpected | 13,345.5 | 13,345.5 | 1.00 |
| small | ai_heavy@0.7 | reviewerCostUsdExpected | 2,299 | 2,299 | 1.00 |
| small | ai_heavy@0.7 | criticalPathLength | 5 | 5 | 1.00 |
| small | ai_heavy@0.7 | policyReroutedCount | 1 | 1 | 1.00 |
| small | ai_heavy@0.7 | durationBandRatio | 2.16 | 2.19 | 1.01 |
| small | ai_heavy@0.7 | routingIdentical | true | validation passed -> unresolved | |
| small | balanced_hybrid@0.7 | aiTokensExpected | 157,379,354 | 810,000,000 | 5.15 |
| small | balanced_hybrid@0.7 | aiCostUsdExpected | 307.4 | 1,582.1 | 5.15 |
| small | balanced_hybrid@0.7 | agentHours | 237.2 | 9 | 0.04 |
| small | balanced_hybrid@0.7 | durationWeeksExpected | 4.65 | 3.37 | 0.72 |
| small | balanced_hybrid@0.7 | humanCostUsdExpected | 14,633.9 | 14,633.9 | 1.00 |
| small | balanced_hybrid@0.7 | reviewerCostUsdExpected | 2,530 | 2,530 | 1.00 |
| small | balanced_hybrid@0.7 | criticalPathLength | 4 | 4 | 1.00 |
| small | balanced_hybrid@0.7 | policyReroutedCount | 1 | 1 | 1.00 |
| small | balanced_hybrid@0.7 | durationBandRatio | 2.12 | 2.44 | 1.15 |
| small | balanced_hybrid@0.7 | routingIdentical | true | validation passed -> unresolved | |
| medium | engineer_only@1 | aiTokensExpected | 0 | 0 | 1.00 |
| medium | engineer_only@1 | aiCostUsdExpected | 0 | 0 | 1.00 |
| medium | engineer_only@1 | agentHours | 0 | 0 | 1.00 |
| medium | engineer_only@1 | durationWeeksExpected | 11.74 | 11.74 | 1.00 |
| medium | engineer_only@1 | humanCostUsdExpected | 188,169.3 | 188,169.3 | 1.00 |
| medium | engineer_only@1 | reviewerCostUsdExpected | 16,434 | 16,434 | 1.00 |
| medium | engineer_only@1 | criticalPathLength | 2 | 2 | 1.00 |
| medium | engineer_only@1 | policyReroutedCount | 0 | 0 | 1.00 |
| medium | engineer_only@1 | durationBandRatio | 1.96 | 1.96 | 1.00 |
| medium | engineer_only@1 | routingIdentical | true | validation - -> - | |
| medium | ai_heavy@1 | aiTokensExpected | 1,190,297,472 | 6,660,000,000 | 5.60 |
| medium | ai_heavy@1 | aiCostUsdExpected | 2,324.9 | 13,008.1 | 5.60 |
| medium | ai_heavy@1 | agentHours | 1,794 | 74 | 0.04 |
| medium | ai_heavy@1 | durationWeeksExpected | 47.03 | 46.9 | 1.00 |
| medium | ai_heavy@1 | humanCostUsdExpected | 112,225.8 | 112,225.8 | 1.00 |
| medium | ai_heavy@1 | reviewerCostUsdExpected | 23,694 | 23,694 | 1.00 |
| medium | ai_heavy@1 | criticalPathLength | 18 | 18 | 1.00 |
| medium | ai_heavy@1 | policyReroutedCount | 8 | 8 | 1.00 |
| medium | ai_heavy@1 | durationBandRatio | 2.92 | 2.92 | 1.00 |
| medium | ai_heavy@1 | routingIdentical | true | validation passed -> unresolved | |
| medium | balanced_hybrid@1 | aiTokensExpected | 1,125,408,346 | 8,640,000,000 | 7.68 |
| medium | balanced_hybrid@1 | aiCostUsdExpected | 2,198.1 | 16,875.4 | 7.68 |
| medium | balanced_hybrid@1 | agentHours | 1,696.2 | 96 | 0.06 |
| medium | balanced_hybrid@1 | durationWeeksExpected | 22.68 | 9.49 | 0.42 |
| medium | balanced_hybrid@1 | humanCostUsdExpected | 117,806.7 | 117,806.7 | 1.00 |
| medium | balanced_hybrid@1 | reviewerCostUsdExpected | 24,739 | 24,739 | 1.00 |
| medium | balanced_hybrid@1 | criticalPathLength | 1 | 15 | 15.00 |
| medium | balanced_hybrid@1 | policyReroutedCount | 8 | 8 | 1.00 |
| medium | balanced_hybrid@1 | durationBandRatio | 1.96 | 3.16 | 1.61 |
| medium | balanced_hybrid@1 | routingIdentical | true | validation passed -> unresolved | |
| medium | engineer_only@0.7 | aiTokensExpected | 0 | 0 | 1.00 |
| medium | engineer_only@0.7 | aiCostUsdExpected | 0 | 0 | 1.00 |
| medium | engineer_only@0.7 | agentHours | 0 | 0 | 1.00 |
| medium | engineer_only@0.7 | durationWeeksExpected | 8.3 | 8.3 | 1.00 |
| medium | engineer_only@0.7 | humanCostUsdExpected | 132,247.5 | 132,247.5 | 1.00 |
| medium | engineer_only@0.7 | reviewerCostUsdExpected | 11,550 | 11,550 | 1.00 |
| medium | engineer_only@0.7 | criticalPathLength | 2 | 2 | 1.00 |
| medium | engineer_only@0.7 | policyReroutedCount | 0 | 0 | 1.00 |
| medium | engineer_only@0.7 | durationBandRatio | 1.96 | 1.96 | 1.00 |
| medium | engineer_only@0.7 | routingIdentical | true | validation - -> - | |
| medium | ai_heavy@0.7 | aiTokensExpected | 849,264,640 | 3,960,000,000 | 4.66 |
| medium | ai_heavy@0.7 | aiCostUsdExpected | 1,658.8 | 7,734.6 | 4.66 |
| medium | ai_heavy@0.7 | agentHours | 1,280 | 44 | 0.03 |
| medium | ai_heavy@0.7 | durationWeeksExpected | 30.54 | 30.54 | 1.00 |
| medium | ai_heavy@0.7 | humanCostUsdExpected | 76,303.7 | 76,303.7 | 1.00 |
| medium | ai_heavy@0.7 | reviewerCostUsdExpected | 14,971 | 14,971 | 1.00 |
| medium | ai_heavy@0.7 | criticalPathLength | 16 | 16 | 1.00 |
| medium | ai_heavy@0.7 | policyReroutedCount | 4 | 4 | 1.00 |
| medium | ai_heavy@0.7 | durationBandRatio | 2.7 | 2.69 | 1.00 |
| medium | ai_heavy@0.7 | routingIdentical | true | validation passed -> unresolved | |
| medium | balanced_hybrid@0.7 | aiTokensExpected | 813,436,288 | 5,310,000,000 | 6.53 |
| medium | balanced_hybrid@0.7 | aiCostUsdExpected | 1,588.8 | 10,371.3 | 6.53 |
| medium | balanced_hybrid@0.7 | agentHours | 1,226 | 59 | 0.05 |
| medium | balanced_hybrid@0.7 | durationWeeksExpected | 16.21 | 6.01 | 0.37 |
| medium | balanced_hybrid@0.7 | humanCostUsdExpected | 79,380.2 | 79,380.2 | 1.00 |
| medium | balanced_hybrid@0.7 | reviewerCostUsdExpected | 15,543 | 15,543 | 1.00 |
| medium | balanced_hybrid@0.7 | criticalPathLength | 1 | 13 | 13.00 |
| medium | balanced_hybrid@0.7 | policyReroutedCount | 4 | 4 | 1.00 |
| medium | balanced_hybrid@0.7 | durationBandRatio | 1.96 | 2.97 | 1.52 |
| medium | balanced_hybrid@0.7 | routingIdentical | true | validation passed -> unresolved | |
| quarter | engineer_only@1 | aiTokensExpected | 0 | 0 | 1.00 |
| quarter | engineer_only@1 | aiCostUsdExpected | 0 | 0 | 1.00 |
| quarter | engineer_only@1 | agentHours | 0 | 0 | 1.00 |
| quarter | engineer_only@1 | durationWeeksExpected | 29.19 | 29.19 | 1.00 |
| quarter | engineer_only@1 | humanCostUsdExpected | 561,233.2 | 561,233.2 | 1.00 |
| quarter | engineer_only@1 | reviewerCostUsdExpected | 49,016 | 49,016 | 1.00 |
| quarter | engineer_only@1 | criticalPathLength | 3 | 3 | 1.00 |
| quarter | engineer_only@1 | policyReroutedCount | 0 | 0 | 1.00 |
| quarter | engineer_only@1 | durationBandRatio | 1.96 | 1.96 | 1.00 |
| quarter | engineer_only@1 | routingIdentical | true | validation - -> - | |
| quarter | ai_heavy@1 | aiTokensExpected | 3,227,205,632 | 18,090,000,000 | 5.61 |
| quarter | ai_heavy@1 | aiCostUsdExpected | 6,303.3 | 35,332.8 | 5.61 |
| quarter | ai_heavy@1 | agentHours | 4,864 | 201 | 0.04 |
| quarter | ai_heavy@1 | durationWeeksExpected | 132.49 | 132.21 | 1.00 |
| quarter | ai_heavy@1 | humanCostUsdExpected | 354,787 | 354,787 | 1.00 |
| quarter | ai_heavy@1 | reviewerCostUsdExpected | 68,156 | 68,156 | 1.00 |
| quarter | ai_heavy@1 | criticalPathLength | 20 | 28 | 1.40 |
| quarter | ai_heavy@1 | policyReroutedCount | 22 | 22 | 1.00 |
| quarter | ai_heavy@1 | durationBandRatio | 2.9 | 2.91 | 1.00 |
| quarter | ai_heavy@1 | routingIdentical | true | validation passed -> unresolved | |
| quarter | balanced_hybrid@1 | aiTokensExpected | 3,159,795,251 | 26,820,000,000 | 8.49 |
| quarter | balanced_hybrid@1 | aiCostUsdExpected | 6,171.6 | 52,384 | 8.49 |
| quarter | balanced_hybrid@1 | agentHours | 4,762.4 | 298 | 0.06 |
| quarter | balanced_hybrid@1 | durationWeeksExpected | 63.09 | 24.05 | 0.38 |
| quarter | balanced_hybrid@1 | humanCostUsdExpected | 366,022 | 366,022 | 1.00 |
| quarter | balanced_hybrid@1 | reviewerCostUsdExpected | 74,679 | 74,679 | 1.00 |
| quarter | balanced_hybrid@1 | criticalPathLength | 3 | 17 | 5.67 |
| quarter | balanced_hybrid@1 | policyReroutedCount | 22 | 22 | 1.00 |
| quarter | balanced_hybrid@1 | durationBandRatio | 1.96 | 3.25 | 1.66 |
| quarter | balanced_hybrid@1 | routingIdentical | true | validation passed -> unresolved | |
| quarter | engineer_only@0.7 | aiTokensExpected | 0 | 0 | 1.00 |
| quarter | engineer_only@0.7 | aiCostUsdExpected | 0 | 0 | 1.00 |
| quarter | engineer_only@0.7 | agentHours | 0 | 0 | 1.00 |
| quarter | engineer_only@0.7 | durationWeeksExpected | 20.43 | 20.43 | 1.00 |
| quarter | engineer_only@0.7 | humanCostUsdExpected | 392,964 | 392,964 | 1.00 |
| quarter | engineer_only@0.7 | reviewerCostUsdExpected | 34,320 | 34,320 | 1.00 |
| quarter | engineer_only@0.7 | criticalPathLength | 2 | 2 | 1.00 |
| quarter | engineer_only@0.7 | policyReroutedCount | 0 | 0 | 1.00 |
| quarter | engineer_only@0.7 | durationBandRatio | 1.96 | 1.96 | 1.00 |
| quarter | engineer_only@0.7 | routingIdentical | true | validation - -> - | |
| quarter | ai_heavy@0.7 | aiTokensExpected | 2,027,619,328 | 9,720,000,000 | 4.79 |
| quarter | ai_heavy@0.7 | aiCostUsdExpected | 3,960.3 | 18,984.8 | 4.79 |
| quarter | ai_heavy@0.7 | agentHours | 3,056 | 108 | 0.04 |
| quarter | ai_heavy@0.7 | durationWeeksExpected | 87.71 | 87.51 | 1.00 |
| quarter | ai_heavy@0.7 | humanCostUsdExpected | 259,777.5 | 259,777.5 | 1.00 |
| quarter | ai_heavy@0.7 | reviewerCostUsdExpected | 42,867 | 42,867 | 1.00 |
| quarter | ai_heavy@0.7 | criticalPathLength | 21 | 24 | 1.14 |
| quarter | ai_heavy@0.7 | policyReroutedCount | 22 | 22 | 1.00 |
| quarter | ai_heavy@0.7 | durationBandRatio | 2.55 | 2.55 | 1.00 |
| quarter | ai_heavy@0.7 | routingIdentical | true | validation passed -> unresolved | |
| quarter | balanced_hybrid@0.7 | aiTokensExpected | 2,048,983,642 | 15,210,000,000 | 7.42 |
| quarter | balanced_hybrid@0.7 | aiCostUsdExpected | 4,002 | 29,707.7 | 7.42 |
| quarter | balanced_hybrid@0.7 | agentHours | 3,088.2 | 169 | 0.05 |
| quarter | balanced_hybrid@0.7 | durationWeeksExpected | 42.09 | 15.5 | 0.37 |
| quarter | balanced_hybrid@0.7 | humanCostUsdExpected | 261,628.1 | 261,628.1 | 1.00 |
| quarter | balanced_hybrid@0.7 | reviewerCostUsdExpected | 46,211 | 46,211 | 1.00 |
| quarter | balanced_hybrid@0.7 | criticalPathLength | 2 | 14 | 7.00 |
| quarter | balanced_hybrid@0.7 | policyReroutedCount | 22 | 22 | 1.00 |
| quarter | balanced_hybrid@0.7 | durationBandRatio | 1.96 | 2.8 | 1.43 |
| quarter | balanced_hybrid@0.7 | routingIdentical | true | validation passed -> unresolved | |

### Invariant battery under the candidate

- small: all checks passed
- medium: all checks passed
- quarter: all checks passed

## C-measured-operating-point: Empirical operating-point re-anchor (over-fit probe)

Layer: A (execution)

Sets every execution constant to the confirmatory measured medians (2h feature task): hours anchor ~0.0094, ~550 requests/hour, cache-first composition, measured burn band. This is the 'fit the benchmark' candidate the mandate warns against - included to show WHERE it breaks: it should match the 2h tasks nearly exactly, overpredict the 4h task ~2x (measured tokens were flat in size), and collide with the un-overridable Layer-3 plausibility bounds.

### Benchmark tasks (vs confirmatory measured medians)

| Task | Effort | Tokens cur | Tokens cand | Measured | Cand/meas | Hours cur | Hours cand | Measured | Validation cur -> cand |
|---|---|---|---|---|---|---|---|---|---|
| cba-globtoregexp-test-expansion | 2h | 3,262,623 | 33,000,000 | 775,270 | 42.57x | 4 | 1 | 0.044335 | passed -> unresolved |
| cba-changesurface-match-feature | 2h | 3,262,623 | 33,000,000 | 629,184 | 52.45x | 4 | 1 | 0.018828 | passed -> unresolved |
| cba-ignorerules-match-feature | 4h | 6,525,245 | 66,000,000 | 734,624 | 89.84x | 8 | 2 | 0.043008 | passed -> unresolved |

### Large-plan fixtures (per comparable plan)

| Fixture | Plan | Metric | Current | Candidate | Ratio |
|---|---|---|---|---|---|
| small | engineer_only@1 | aiTokensExpected | 0 | 0 | 1.00 |
| small | engineer_only@1 | aiCostUsdExpected | 0 | 0 | 1.00 |
| small | engineer_only@1 | agentHours | 0 | 0 | 1.00 |
| small | engineer_only@1 | durationWeeksExpected | 5.8 | 5.8 | 1.00 |
| small | engineer_only@1 | humanCostUsdExpected | 34,888.2 | 34,888.2 | 1.00 |
| small | engineer_only@1 | reviewerCostUsdExpected | 3,047 | 3,047 | 1.00 |
| small | engineer_only@1 | criticalPathLength | 2 | 2 | 1.00 |
| small | engineer_only@1 | policyReroutedCount | 0 | 0 | 1.00 |
| small | engineer_only@1 | durationBandRatio | 1.96 | 1.96 | 1.00 |
| small | engineer_only@1 | routingIdentical | true | validation - -> - | |
| small | ai_heavy@1 | aiTokensExpected | 240,182,656 | 330,000,000 | 1.37 |
| small | ai_heavy@1 | aiCostUsdExpected | 469.1 | 332.3 | 0.71 |
| small | ai_heavy@1 | agentHours | 362 | 10 | 0.03 |
| small | ai_heavy@1 | durationWeeksExpected | 8.48 | 7.6 | 0.90 |
| small | ai_heavy@1 | humanCostUsdExpected | 18,528 | 18,528 | 1.00 |
| small | ai_heavy@1 | reviewerCostUsdExpected | 3,476 | 3,476 | 1.00 |
| small | ai_heavy@1 | criticalPathLength | 5 | 6 | 1.20 |
| small | ai_heavy@1 | policyReroutedCount | 2 | 2 | 1.00 |
| small | ai_heavy@1 | durationBandRatio | 2.35 | 2.4 | 1.02 |
| small | ai_heavy@1 | routingIdentical | true | validation passed -> unresolved | |
| small | balanced_hybrid@1 | aiTokensExpected | 206,477,466 | 462,000,000 | 2.24 |
| small | balanced_hybrid@1 | aiCostUsdExpected | 403.3 | 465.2 | 1.15 |
| small | balanced_hybrid@1 | agentHours | 311.2 | 14 | 0.04 |
| small | balanced_hybrid@1 | durationWeeksExpected | 5.41 | 4.32 | 0.80 |
| small | balanced_hybrid@1 | humanCostUsdExpected | 21,236.1 | 21,236.1 | 1.00 |
| small | balanced_hybrid@1 | reviewerCostUsdExpected | 3,828 | 3,828 | 1.00 |
| small | balanced_hybrid@1 | criticalPathLength | 2 | 5 | 2.50 |
| small | balanced_hybrid@1 | policyReroutedCount | 2 | 2 | 1.00 |
| small | balanced_hybrid@1 | durationBandRatio | 2.29 | 2.7 | 1.18 |
| small | balanced_hybrid@1 | routingIdentical | true | validation passed -> unresolved | |
| small | engineer_only@0.7 | aiTokensExpected | 0 | 0 | 1.00 |
| small | engineer_only@0.7 | aiCostUsdExpected | 0 | 0 | 1.00 |
| small | engineer_only@0.7 | agentHours | 0 | 0 | 1.00 |
| small | engineer_only@0.7 | durationWeeksExpected | 4.8 | 4.8 | 1.00 |
| small | engineer_only@0.7 | humanCostUsdExpected | 25,316 | 25,316 | 1.00 |
| small | engineer_only@0.7 | reviewerCostUsdExpected | 2,211 | 2,211 | 1.00 |
| small | engineer_only@0.7 | criticalPathLength | 4 | 4 | 1.00 |
| small | engineer_only@0.7 | policyReroutedCount | 0 | 0 | 1.00 |
| small | engineer_only@0.7 | durationBandRatio | 1.96 | 1.96 | 1.00 |
| small | engineer_only@0.7 | routingIdentical | true | validation - -> - | |
| small | ai_heavy@0.7 | aiTokensExpected | 172,506,880 | 198,000,000 | 1.15 |
| small | ai_heavy@0.7 | aiCostUsdExpected | 336.9 | 199.4 | 0.59 |
| small | ai_heavy@0.7 | agentHours | 260 | 6 | 0.02 |
| small | ai_heavy@0.7 | durationWeeksExpected | 7.04 | 5.84 | 0.83 |
| small | ai_heavy@0.7 | humanCostUsdExpected | 13,345.5 | 13,345.5 | 1.00 |
| small | ai_heavy@0.7 | reviewerCostUsdExpected | 2,299 | 2,299 | 1.00 |
| small | ai_heavy@0.7 | criticalPathLength | 5 | 5 | 1.00 |
| small | ai_heavy@0.7 | policyReroutedCount | 1 | 1 | 1.00 |
| small | ai_heavy@0.7 | durationBandRatio | 2.16 | 2.19 | 1.01 |
| small | ai_heavy@0.7 | routingIdentical | true | validation passed -> unresolved | |
| small | balanced_hybrid@0.7 | aiTokensExpected | 157,379,354 | 297,000,000 | 1.89 |
| small | balanced_hybrid@0.7 | aiCostUsdExpected | 307.4 | 299.1 | 0.97 |
| small | balanced_hybrid@0.7 | agentHours | 237.2 | 9 | 0.04 |
| small | balanced_hybrid@0.7 | durationWeeksExpected | 4.65 | 3.37 | 0.72 |
| small | balanced_hybrid@0.7 | humanCostUsdExpected | 14,633.9 | 14,633.9 | 1.00 |
| small | balanced_hybrid@0.7 | reviewerCostUsdExpected | 2,530 | 2,530 | 1.00 |
| small | balanced_hybrid@0.7 | criticalPathLength | 4 | 4 | 1.00 |
| small | balanced_hybrid@0.7 | policyReroutedCount | 1 | 1 | 1.00 |
| small | balanced_hybrid@0.7 | durationBandRatio | 2.12 | 2.44 | 1.15 |
| small | balanced_hybrid@0.7 | routingIdentical | true | validation passed -> unresolved | |
| medium | engineer_only@1 | aiTokensExpected | 0 | 0 | 1.00 |
| medium | engineer_only@1 | aiCostUsdExpected | 0 | 0 | 1.00 |
| medium | engineer_only@1 | agentHours | 0 | 0 | 1.00 |
| medium | engineer_only@1 | durationWeeksExpected | 11.74 | 11.74 | 1.00 |
| medium | engineer_only@1 | humanCostUsdExpected | 188,169.3 | 188,169.3 | 1.00 |
| medium | engineer_only@1 | reviewerCostUsdExpected | 16,434 | 16,434 | 1.00 |
| medium | engineer_only@1 | criticalPathLength | 2 | 2 | 1.00 |
| medium | engineer_only@1 | policyReroutedCount | 0 | 0 | 1.00 |
| medium | engineer_only@1 | durationBandRatio | 1.96 | 1.96 | 1.00 |
| medium | engineer_only@1 | routingIdentical | true | validation - -> - | |
| medium | ai_heavy@1 | aiTokensExpected | 1,190,297,472 | 2,442,000,000 | 2.05 |
| medium | ai_heavy@1 | aiCostUsdExpected | 2,324.9 | 2,458.8 | 1.06 |
| medium | ai_heavy@1 | agentHours | 1,794 | 74 | 0.04 |
| medium | ai_heavy@1 | durationWeeksExpected | 47.03 | 46.9 | 1.00 |
| medium | ai_heavy@1 | humanCostUsdExpected | 112,225.8 | 112,225.8 | 1.00 |
| medium | ai_heavy@1 | reviewerCostUsdExpected | 23,694 | 23,694 | 1.00 |
| medium | ai_heavy@1 | criticalPathLength | 18 | 18 | 1.00 |
| medium | ai_heavy@1 | policyReroutedCount | 8 | 8 | 1.00 |
| medium | ai_heavy@1 | durationBandRatio | 2.92 | 2.92 | 1.00 |
| medium | ai_heavy@1 | routingIdentical | true | validation passed -> unresolved | |
| medium | balanced_hybrid@1 | aiTokensExpected | 1,125,408,346 | 3,168,000,000 | 2.81 |
| medium | balanced_hybrid@1 | aiCostUsdExpected | 2,198.1 | 3,189.8 | 1.45 |
| medium | balanced_hybrid@1 | agentHours | 1,696.2 | 96 | 0.06 |
| medium | balanced_hybrid@1 | durationWeeksExpected | 22.68 | 9.49 | 0.42 |
| medium | balanced_hybrid@1 | humanCostUsdExpected | 117,806.7 | 117,806.7 | 1.00 |
| medium | balanced_hybrid@1 | reviewerCostUsdExpected | 24,739 | 24,739 | 1.00 |
| medium | balanced_hybrid@1 | criticalPathLength | 1 | 15 | 15.00 |
| medium | balanced_hybrid@1 | policyReroutedCount | 8 | 8 | 1.00 |
| medium | balanced_hybrid@1 | durationBandRatio | 1.96 | 3.16 | 1.61 |
| medium | balanced_hybrid@1 | routingIdentical | true | validation passed -> unresolved | |
| medium | engineer_only@0.7 | aiTokensExpected | 0 | 0 | 1.00 |
| medium | engineer_only@0.7 | aiCostUsdExpected | 0 | 0 | 1.00 |
| medium | engineer_only@0.7 | agentHours | 0 | 0 | 1.00 |
| medium | engineer_only@0.7 | durationWeeksExpected | 8.3 | 8.3 | 1.00 |
| medium | engineer_only@0.7 | humanCostUsdExpected | 132,247.5 | 132,247.5 | 1.00 |
| medium | engineer_only@0.7 | reviewerCostUsdExpected | 11,550 | 11,550 | 1.00 |
| medium | engineer_only@0.7 | criticalPathLength | 2 | 2 | 1.00 |
| medium | engineer_only@0.7 | policyReroutedCount | 0 | 0 | 1.00 |
| medium | engineer_only@0.7 | durationBandRatio | 1.96 | 1.96 | 1.00 |
| medium | engineer_only@0.7 | routingIdentical | true | validation - -> - | |
| medium | ai_heavy@0.7 | aiTokensExpected | 849,264,640 | 1,452,000,000 | 1.71 |
| medium | ai_heavy@0.7 | aiCostUsdExpected | 1,658.8 | 1,462 | 0.88 |
| medium | ai_heavy@0.7 | agentHours | 1,280 | 44 | 0.03 |
| medium | ai_heavy@0.7 | durationWeeksExpected | 30.54 | 30.54 | 1.00 |
| medium | ai_heavy@0.7 | humanCostUsdExpected | 76,303.7 | 76,303.7 | 1.00 |
| medium | ai_heavy@0.7 | reviewerCostUsdExpected | 14,971 | 14,971 | 1.00 |
| medium | ai_heavy@0.7 | criticalPathLength | 16 | 16 | 1.00 |
| medium | ai_heavy@0.7 | policyReroutedCount | 4 | 4 | 1.00 |
| medium | ai_heavy@0.7 | durationBandRatio | 2.7 | 2.69 | 1.00 |
| medium | ai_heavy@0.7 | routingIdentical | true | validation passed -> unresolved | |
| medium | balanced_hybrid@0.7 | aiTokensExpected | 813,436,288 | 1,947,000,000 | 2.39 |
| medium | balanced_hybrid@0.7 | aiCostUsdExpected | 1,588.8 | 1,960.4 | 1.23 |
| medium | balanced_hybrid@0.7 | agentHours | 1,226 | 59 | 0.05 |
| medium | balanced_hybrid@0.7 | durationWeeksExpected | 16.21 | 6.01 | 0.37 |
| medium | balanced_hybrid@0.7 | humanCostUsdExpected | 79,380.2 | 79,380.2 | 1.00 |
| medium | balanced_hybrid@0.7 | reviewerCostUsdExpected | 15,543 | 15,543 | 1.00 |
| medium | balanced_hybrid@0.7 | criticalPathLength | 1 | 13 | 13.00 |
| medium | balanced_hybrid@0.7 | policyReroutedCount | 4 | 4 | 1.00 |
| medium | balanced_hybrid@0.7 | durationBandRatio | 1.96 | 2.97 | 1.52 |
| medium | balanced_hybrid@0.7 | routingIdentical | true | validation passed -> unresolved | |
| quarter | engineer_only@1 | aiTokensExpected | 0 | 0 | 1.00 |
| quarter | engineer_only@1 | aiCostUsdExpected | 0 | 0 | 1.00 |
| quarter | engineer_only@1 | agentHours | 0 | 0 | 1.00 |
| quarter | engineer_only@1 | durationWeeksExpected | 29.19 | 29.19 | 1.00 |
| quarter | engineer_only@1 | humanCostUsdExpected | 561,233.2 | 561,233.2 | 1.00 |
| quarter | engineer_only@1 | reviewerCostUsdExpected | 49,016 | 49,016 | 1.00 |
| quarter | engineer_only@1 | criticalPathLength | 3 | 3 | 1.00 |
| quarter | engineer_only@1 | policyReroutedCount | 0 | 0 | 1.00 |
| quarter | engineer_only@1 | durationBandRatio | 1.96 | 1.96 | 1.00 |
| quarter | engineer_only@1 | routingIdentical | true | validation - -> - | |
| quarter | ai_heavy@1 | aiTokensExpected | 3,227,205,632 | 6,633,000,000 | 2.06 |
| quarter | ai_heavy@1 | aiCostUsdExpected | 6,303.3 | 6,678.7 | 1.06 |
| quarter | ai_heavy@1 | agentHours | 4,864 | 201 | 0.04 |
| quarter | ai_heavy@1 | durationWeeksExpected | 132.49 | 132.21 | 1.00 |
| quarter | ai_heavy@1 | humanCostUsdExpected | 354,787 | 354,787 | 1.00 |
| quarter | ai_heavy@1 | reviewerCostUsdExpected | 68,156 | 68,156 | 1.00 |
| quarter | ai_heavy@1 | criticalPathLength | 20 | 28 | 1.40 |
| quarter | ai_heavy@1 | policyReroutedCount | 22 | 22 | 1.00 |
| quarter | ai_heavy@1 | durationBandRatio | 2.9 | 2.91 | 1.00 |
| quarter | ai_heavy@1 | routingIdentical | true | validation passed -> unresolved | |
| quarter | balanced_hybrid@1 | aiTokensExpected | 3,159,795,251 | 9,834,000,000 | 3.11 |
| quarter | balanced_hybrid@1 | aiCostUsdExpected | 6,171.6 | 9,901.8 | 1.60 |
| quarter | balanced_hybrid@1 | agentHours | 4,762.4 | 298 | 0.06 |
| quarter | balanced_hybrid@1 | durationWeeksExpected | 63.09 | 24.05 | 0.38 |
| quarter | balanced_hybrid@1 | humanCostUsdExpected | 366,022 | 366,022 | 1.00 |
| quarter | balanced_hybrid@1 | reviewerCostUsdExpected | 74,679 | 74,679 | 1.00 |
| quarter | balanced_hybrid@1 | criticalPathLength | 3 | 17 | 5.67 |
| quarter | balanced_hybrid@1 | policyReroutedCount | 22 | 22 | 1.00 |
| quarter | balanced_hybrid@1 | durationBandRatio | 1.96 | 3.25 | 1.66 |
| quarter | balanced_hybrid@1 | routingIdentical | true | validation passed -> unresolved | |
| quarter | engineer_only@0.7 | aiTokensExpected | 0 | 0 | 1.00 |
| quarter | engineer_only@0.7 | aiCostUsdExpected | 0 | 0 | 1.00 |
| quarter | engineer_only@0.7 | agentHours | 0 | 0 | 1.00 |
| quarter | engineer_only@0.7 | durationWeeksExpected | 20.43 | 20.43 | 1.00 |
| quarter | engineer_only@0.7 | humanCostUsdExpected | 392,964 | 392,964 | 1.00 |
| quarter | engineer_only@0.7 | reviewerCostUsdExpected | 34,320 | 34,320 | 1.00 |
| quarter | engineer_only@0.7 | criticalPathLength | 2 | 2 | 1.00 |
| quarter | engineer_only@0.7 | policyReroutedCount | 0 | 0 | 1.00 |
| quarter | engineer_only@0.7 | durationBandRatio | 1.96 | 1.96 | 1.00 |
| quarter | engineer_only@0.7 | routingIdentical | true | validation - -> - | |
| quarter | ai_heavy@0.7 | aiTokensExpected | 2,027,619,328 | 3,564,000,000 | 1.76 |
| quarter | ai_heavy@0.7 | aiCostUsdExpected | 3,960.3 | 3,588.6 | 0.91 |
| quarter | ai_heavy@0.7 | agentHours | 3,056 | 108 | 0.04 |
| quarter | ai_heavy@0.7 | durationWeeksExpected | 87.71 | 87.51 | 1.00 |
| quarter | ai_heavy@0.7 | humanCostUsdExpected | 259,777.5 | 259,777.5 | 1.00 |
| quarter | ai_heavy@0.7 | reviewerCostUsdExpected | 42,867 | 42,867 | 1.00 |
| quarter | ai_heavy@0.7 | criticalPathLength | 21 | 24 | 1.14 |
| quarter | ai_heavy@0.7 | policyReroutedCount | 22 | 22 | 1.00 |
| quarter | ai_heavy@0.7 | durationBandRatio | 2.55 | 2.55 | 1.00 |
| quarter | ai_heavy@0.7 | routingIdentical | true | validation passed -> unresolved | |
| quarter | balanced_hybrid@0.7 | aiTokensExpected | 2,048,983,642 | 5,577,000,000 | 2.72 |
| quarter | balanced_hybrid@0.7 | aiCostUsdExpected | 4,002 | 5,615.5 | 1.40 |
| quarter | balanced_hybrid@0.7 | agentHours | 3,088.2 | 169 | 0.05 |
| quarter | balanced_hybrid@0.7 | durationWeeksExpected | 42.09 | 15.5 | 0.37 |
| quarter | balanced_hybrid@0.7 | humanCostUsdExpected | 261,628.1 | 261,628.1 | 1.00 |
| quarter | balanced_hybrid@0.7 | reviewerCostUsdExpected | 46,211 | 46,211 | 1.00 |
| quarter | balanced_hybrid@0.7 | criticalPathLength | 2 | 14 | 7.00 |
| quarter | balanced_hybrid@0.7 | policyReroutedCount | 22 | 22 | 1.00 |
| quarter | balanced_hybrid@0.7 | durationBandRatio | 1.96 | 2.8 | 1.43 |
| quarter | balanced_hybrid@0.7 | routingIdentical | true | validation passed -> unresolved | |

### Invariant battery under the candidate

- small: all checks passed
- medium: all checks passed
- quarter: all checks passed

# Planning analysis — SYNTHETIC — Quill Labs — contract-review copilot prototype

Goal: Ship the design-partner prototype loop (upload → summary → redline export) inside the runway allocation.
Constraints: budget $60,000, deadline none, risk tolerance high.

## Raw analysis (no exportable recommendation)

Status: failed

Warnings:
- Model pricing snapshot is stale (fetched 2026-07-10T04:05:00.557Z); review AI cost assumptions.
- Review capacity supports 0% of the proposed AI output: full agent execution of this backlog needs 2.43 review h/wk and the org sustains 0 (demand exceeds capacity by 2.43 h/wk). Agent-heavy plans remain schedulable — their timelines stretch to fit review capacity — and are only rejected when a deadline, budget, or policy makes that stretch infeasible.
- No policy-valid plan exists for this input; see rejected candidates for the binding constraints.

Scenario set (verbatim JSON):
```json
{
  "candidates": [],
  "rejected": [
    {
      "id": "engineer_only@1",
      "templateId": "engineer_only",
      "label": "Engineer-led delivery",
      "scopePct": 1,
      "resources": [
        {
          "ref": "founding-engineers",
          "label": "Founding engineers",
          "type": "engineer",
          "level": "senior",
          "quantity": 2
        }
      ],
      "packets": [
        {
          "id": "PROTO-601",
          "taskRefs": [
            "PROTO-601"
          ],
          "category": "synthetic-fixture",
          "effortHours": {
            "optimistic": 16,
            "expected": 32,
            "pessimistic": 64
          },
          "aiSuitability": 0.6,
          "requiredSkills": [
            "synthetic-fixture"
          ],
          "securitySensitivity": "none",
          "dependencies": []
        },
        {
          "id": "PROTO-602",
          "taskRefs": [
            "PROTO-602"
          ],
          "category": "synthetic-fixture",
          "effortHours": {
            "optimistic": 16,
            "expected": 32,
            "pessimistic": 64
          },
          "aiSuitability": 0.6,
          "requiredSkills": [
            "synthetic-fixture"
          ],
          "securitySensitivity": "none",
          "dependencies": []
        },
        {
          "id": "PROTO-603",
          "taskRefs": [
            "PROTO-603"
          ],
          "category": "synthetic-fixture",
          "effortHours": {
            "optimistic": 16,
            "expected": 32,
            "pessimistic": 64
          },
          "aiSuitability": 0.6,
          "requiredSkills": [
            "synthetic-fixture"
          ],
          "securitySensitivity": "none",
          "dependencies": []
        },
        {
          "id": "PROTO-604",
          "taskRefs": [
            "PROTO-604"
          ],
          "category": "synthetic-fixture",
          "effortHours": {
            "optimistic": 16,
            "expected": 32,
            "pessimistic": 64
          },
          "aiSuitability": 0.6,
          "requiredSkills": [
            "synthetic-fixture"
          ],
          "securitySensitivity": "none",
          "dependencies": []
        },
        {
          "id": "PROTO-605",
          "taskRefs": [
            "PROTO-605"
          ],
          "category": "synthetic-fixture",
          "effortHours": {
            "optimistic": 16,
            "expected": 32,
            "pessimistic": 64
          },
          "aiSuitability": 0.6,
          "requiredSkills": [
            "synthetic-fixture"
          ],
          "securitySensitivity": "none",
          "dependencies": []
        },
        {
          "id": "PROTO-606",
          "taskRefs": [
            "PROTO-606"
          ],
          "category": "synthetic-fixture",
          "effortHours": {
            "optimistic": 16,
            "expected": 32,
            "pessimistic": 64
          },
          "aiSuitability": 0.6,
          "requiredSkills": [
            "synthetic-fixture"
          ],
          "securitySensitivity": "none",
          "dependencies": []
        },
        {
          "id": "PROTO-607",
          "taskRefs": [
            "PROTO-607"
          ],
          "category": "synthetic-fixture",
          "effortHours": {
            "optimistic": 16,
            "expected": 32,
            "pessimistic": 64
          },
          "aiSuitability": 0.6,
          "requiredSkills": [
            "synthetic-fixture"
          ],
          "securitySensitivity": "none",
          "dependencies": []
        },
        {
          "id": "PROTO-608",
          "taskRefs": [
            "PROTO-608"
          ],
          "category": "synthetic-fixture",
          "effortHours": {
            "optimistic": 16,
            "expected": 32,
            "pessimistic": 64
          },
          "aiSuitability": 0.6,
          "requiredSkills": [
            "synthetic-fixture"
          ],
          "securitySensitivity": "none",
          "dependencies": []
        },
        {
          "id": "PROTO-609",
          "taskRefs": [
            "PROTO-609"
          ],
          "category": "synthetic-fixture",
          "effortHours": {
            "optimistic": 16,
            "expected": 32,
            "pessimistic": 64
          },
          "aiSuitability": 0.6,
          "requiredSkills": [
            "synthetic-fixture"
          ],
          "securitySensitivity": "none",
          "dependencies": []
        },
        {
          "id": "PROTO-610",
          "taskRefs": [
            "PROTO-610"
          ],
          "category": "security",
          "effortHours": {
            "optimistic": 16,
            "expected": 32,
            "pessimistic": 64
          },
          "aiSuitability": 0.1,
          "requiredSkills": [
            "security",
            "synthetic-fixture"
          ],
          "securitySensitivity": "high",
          "dependencies": []
        },
        {
          "id": "PROTO-611",
          "taskRefs": [
            "PROTO-611"
          ],
          "category": "synthetic-fixture",
          "effortHours": {
            "optimistic": 16,
            "expected": 32,
            "pessimistic": 64
          },
          "aiSuitability": 0.6,
          "requiredSkills": [
            "synthetic-fixture"
          ],
          "securitySensitivity": "none",
          "dependencies": []
        },
        {
          "id": "PROTO-612",
          "taskRefs": [
            "PROTO-612"
          ],
          "category": "synthetic-fixture",
          "effortHours": {
            "optimistic": 16,
            "expected": 32,
            "pessimistic": 64
          },
          "aiSuitability": 0.6,
          "requiredSkills": [
            "synthetic-fixture"
          ],
          "securitySensitivity": "none",
          "dependencies": []
        },
        {
          "id": "PROTO-613",
          "taskRefs": [
            "PROTO-613"
          ],
          "category": "synthetic-fixture",
          "effortHours": {
            "optimistic": 16,
            "expected": 32,
            "pessimistic": 64
          },
          "aiSuitability": 0.6,
          "requiredSkills": [
            "synthetic-fixture"
          ],
          "securitySensitivity": "none",
          "dependencies": []
        },
        {
          "id": "PROTO-614",
          "taskRefs": [
            "PROTO-614"
          ],
          "category": "compliance",
          "effortHours": {
            "optimistic": 16,
            "expected": 32,
            "pessimistic": 64
          },
          "aiSuitability": 0.6,
          "requiredSkills": [
            "compliance",
            "synthetic-fixture"
          ],
          "securitySensitivity": "none",
          "dependencies": []
        },
        {
          "id": "PROTO-615",
          "taskRefs": [
            "PROTO-615"
          ],
          "category": "synthetic-fixture",
          "effortHours": {
            "optimistic": 16,
            "expected": 32,
            "pessimistic": 64
          },
          "aiSuitability": 0.6,
          "requiredSkills": [
            "synthetic-fixture"
          ],
          "securitySensitivity": "none",
          "dependencies": []
        },
        {
          "id": "PROTO-616",
          "taskRefs": [
            "PROTO-616"
          ],
          "category": "synthetic-fixture",
          "effortHours": {
            "optimistic": 16,
            "expected": 32,
            "pessimistic": 64
          },
          "aiSuitability": 0.6,
          "requiredSkills": [
            "synthetic-fixture"
          ],
          "securitySensitivity": "none",
          "dependencies": []
        }
      ],
      "assignments": [
        {
          "packetId": "PROTO-601",
          "resourceRef": "founding-engineers",
          "share": 1,
          "executionMode": "human"
        },
        {
          "packetId": "PROTO-602",
          "resourceRef": "founding-engineers",
          "share": 1,
          "executionMode": "human"
        },
        {
          "packetId": "PROTO-603",
          "resourceRef": "founding-engineers",
          "share": 1,
          "executionMode": "human"
        },
        {
          "packetId": "PROTO-604",
          "resourceRef": "founding-engineers",
          "share": 1,
          "executionMode": "human"
        },
        {
          "packetId": "PROTO-605",
          "resourceRef": "founding-engineers",
          "share": 1,
          "executionMode": "human"
        },
        {
          "packetId": "PROTO-606",
          "resourceRef": "founding-engineers",
          "share": 1,
          "executionMode": "human"
        },
        {
          "packetId": "PROTO-607",
          "resourceRef": "founding-engineers",
          "share": 1,
          "executionMode": "human"
        },
        {
          "packetId": "PROTO-608",
          "resourceRef": "founding-engineers",
          "share": 1,
          "executionMode": "human"
        },
        {
          "packetId": "PROTO-609",
          "resourceRef": "founding-engineers",
          "share": 1,
          "executionMode": "human"
        },
        {
          "packetId": "PROTO-610",
          "resourceRef": "founding-engineers",
          "share": 1,
          "executionMode": "human"
        },
        {
          "packetId": "PROTO-611",
          "resourceRef": "founding-engineers",
          "share": 1,
          "executionMode": "human"
        },
        {
          "packetId": "PROTO-612",
          "resourceRef": "founding-engineers",
          "share": 1,
          "executionMode": "human"
        },
        {
          "packetId": "PROTO-613",
          "resourceRef": "founding-engineers",
          "share": 1,
          "executionMode": "human"
        },
        {
          "packetId": "PROTO-614",
          "resourceRef": "founding-engineers",
          "share": 1,
          "executionMode": "human"
        },
        {
          "packetId": "PROTO-615",
          "resourceRef": "founding-engineers",
          "share": 1,
          "executionMode": "human"
        },
        {
          "packetId": "PROTO-616",
          "resourceRef": "founding-engineers",
          "share": 1,
          "executionMode": "human"
        }
      ],
      "reviewChains": {
        "PROTO-601": [
          {
            "resourceRef": "founding-engineers",
            "hours": {
              "optimistic": 1.6,
              "expected": 3.2,
              "pessimistic": 6.4
            },
            "kind": "code_review"
          }
        ],
        "PROTO-602": [
          {
            "resourceRef": "founding-engineers",
            "hours": {
              "optimistic": 1.6,
              "expected": 3.2,
              "pessimistic": 6.4
            },
            "kind": "code_review"
          }
        ],
        "PROTO-603": [
          {
            "resourceRef": "founding-engineers",
            "hours": {
              "optimistic": 1.6,
              "expected": 3.2,
              "pessimistic": 6.4
            },
            "kind": "code_review"
          }
        ],
        "PROTO-604": [
          {
            "resourceRef": "founding-engineers",
            "hours": {
              "optimistic": 1.6,
              "expected": 3.2,
              "pessimistic": 6.4
            },
            "kind": "code_review"
          }
        ],
        "PROTO-605": [
          {
            "resourceRef": "founding-engineers",
            "hours": {
              "optimistic": 1.6,
              "expected": 3.2,
              "pessimistic": 6.4
            },
            "kind": "code_review"
          }
        ],
        "PROTO-606": [
          {
            "resourceRef": "founding-engineers",
            "hours": {
              "optimistic": 1.6,
              "expected": 3.2,
              "pessimistic": 6.4
            },
            "kind": "code_review"
          }
        ],
        "PROTO-607": [
          {
            "resourceRef": "founding-engineers",
            "hours": {
              "optimistic": 1.6,
              "expected": 3.2,
              "pessimistic": 6.4
            },
            "kind": "code_review"
          }
        ],
        "PROTO-608": [
          {
            "resourceRef": "founding-engineers",
            "hours": {
              "optimistic": 1.6,
              "expected": 3.2,
              "pessimistic": 6.4
            },
            "kind": "code_review"
          }
        ],
        "PROTO-609": [
          {
            "resourceRef": "founding-engineers",
            "hours": {
              "optimistic": 1.6,
              "expected": 3.2,
              "pessimistic": 6.4
            },
            "kind": "code_review"
          }
        ],
        "PROTO-610": [
          {
            "resourceRef": "founding-engineers",
            "hours": {
              "optimistic": 1.6,
              "expected": 3.2,
              "pessimistic": 6.4
            },
            "kind": "code_review"
          }
        ],
        "PROTO-611": [
          {
            "resourceRef": "founding-engineers",
            "hours": {
              "optimistic": 1.6,
              "expected": 3.2,
              "pessimistic": 6.4
            },
            "kind": "code_review"
          }
        ],
        "PROTO-612": [
          {
            "resourceRef": "founding-engineers",
            "hours": {
              "optimistic": 1.6,
              "expected": 3.2,
              "pessimistic": 6.4
            },
            "kind": "code_review"
          }
        ],
        "PROTO-613": [
          {
            "resourceRef": "founding-engineers",
            "hours": {
              "optimistic": 1.6,
              "expected": 3.2,
              "pessimistic": 6.4
            },
            "kind": "code_review"
          }
        ],
        "PROTO-614": [
          {
            "resourceRef": "founding-engineers",
            "hours": {
              "optimistic": 1.6,
              "expected": 3.2,
              "pessimistic": 6.4
            },
            "kind": "code_review"
          }
        ],
        "PROTO-615": [
          {
            "resourceRef": "founding-engineers",
            "hours": {
              "optimistic": 1.6,
              "expected": 3.2,
              "pessimistic": 6.4
            },
            "kind": "code_review"
          }
        ],
        "PROTO-616": [
          {
            "resourceRef": "founding-engineers",
            "hours": {
              "optimistic": 1.6,
              "expected": 3.2,
              "pessimistic": 6.4
            },
            "kind": "code_review"
          }
        ]
      },
      "mentorships": [],
      "cost": {
        "labor": {
          "optimistic": 20480,
          "expected": 48640,
          "pessimistic": 117760
        },
        "ai": {
          "optimistic": 0,
          "expected": 0,
          "pessimistic": 0
        },
        "mentor": {
          "optimistic": 0,
          "expected": 0,
          "pessimistic": 0
        },
        "reviewer": {
          "optimistic": 2048,
          "expected": 4864,
          "pessimistic": 11776
        },
        "qa": {
          "optimistic": 0,
          "expected": 0,
          "pessimistic": 0
        },
        "securityReview": {
          "optimistic": 0,
          "expected": 0,
          "pessimistic": 0
        },
        "coordination": {
          "optimistic": 18.57,
          "expected": 37.15,
          "pessimistic": 74.29
        },
        "rework": {
          "optimistic": 921.6,
          "expected": 2188.8,
          "pessimistic": 5299.2
        },
        "total": {
          "optimistic": 23468.17,
          "expected": 55729.95,
          "pessimistic": 134909.49
        },
        "assumptions": [
          "Coordination overhead: k=0.05 across 2 people at avg $95/h."
        ],
        "warnings": []
      },
      "durationWeeks": {
        "optimistic": 3.91,
        "expected": 7.82,
        "pessimistic": 15.64
      },
      "schedule": [
        {
          "packetId": "PROTO-601",
          "startWeek": 0,
          "finishWeek": 0.49,
          "slackWeeks": 7.33,
          "onCriticalPath": false,
          "waitedForResources": false
        },
        {
          "packetId": "PROTO-602",
          "startWeek": 0.49,
          "finishWeek": 0.98,
          "slackWeeks": 6.84,
          "onCriticalPath": false,
          "waitedForResources": true
        },
        {
          "packetId": "PROTO-603",
          "startWeek": 0.98,
          "finishWeek": 1.47,
          "slackWeeks": 6.36,
          "onCriticalPath": false,
          "waitedForResources": true
        },
        {
          "packetId": "PROTO-604",
          "startWeek": 1.47,
          "finishWeek": 1.96,
          "slackWeeks": 5.87,
          "onCriticalPath": false,
          "waitedForResources": true
        },
        {
          "packetId": "PROTO-605",
          "startWeek": 1.96,
          "finishWeek": 2.44,
          "slackWeeks": 5.38,
          "onCriticalPath": false,
          "waitedForResources": true
        },
        {
          "packetId": "PROTO-606",
          "startWeek": 2.44,
          "finishWeek": 2.93,
          "slackWeeks": 4.89,
          "onCriticalPath": false,
          "waitedForResources": true
        },
        {
          "packetId": "PROTO-607",
          "startWeek": 2.93,
          "finishWeek": 3.42,
          "slackWeeks": 4.4,
          "onCriticalPath": false,
          "waitedForResources": true
        },
        {
          "packetId": "PROTO-608",
          "startWeek": 3.42,
          "finishWeek": 3.91,
          "slackWeeks": 3.91,
          "onCriticalPath": false,
          "waitedForResources": true
        },
        {
          "packetId": "PROTO-609",
          "startWeek": 3.91,
          "finishWeek": 4.4,
          "slackWeeks": 3.42,
          "onCriticalPath": false,
          "waitedForResources": true
        },
        {
          "packetId": "PROTO-610",
          "startWeek": 4.4,
          "finishWeek": 4.89,
          "slackWeeks": 2.93,
          "onCriticalPath": false,
          "waitedForResources": true
        },
        {
          "packetId": "PROTO-611",
          "startWeek": 4.89,
          "finishWeek": 5.38,
          "slackWeeks": 2.44,
          "onCriticalPath": false,
          "waitedForResources": true
        },
        {
          "packetId": "PROTO-612",
          "startWeek": 5.38,
          "finishWeek": 5.87,
          "slackWeeks": 1.96,
          "onCriticalPath": false,
          "waitedForResources": true
        },
        {
          "packetId": "PROTO-613",
          "startWeek": 5.87,
          "finishWeek": 6.36,
          "slackWeeks": 1.47,
          "onCriticalPath": false,
          "waitedForResources": true
        },
        {
          "packetId": "PROTO-614",
          "startWeek": 6.36,
          "finishWeek": 6.84,
          "slackWeeks": 0.98,
          "onCriticalPath": false,
          "waitedForResources": true
        },
        {
          "packetId": "PROTO-615",
          "startWeek": 6.84,
          "finishWeek": 7.33,
          "slackWeeks": 0.49,
          "onCriticalPath": false,
          "waitedForResources": true
        },
        {
          "packetId": "PROTO-616",
          "startWeek": 7.33,
          "finishWeek": 7.82,
          "slackWeeks": 0,
          "onCriticalPath": true,
          "waitedForResources": true
        }
      ],
      "criticalPath": [
        "PROTO-616"
      ],
      "risk": 0.15,
      "confidence": 0.417,
      "paretoOptimal": false,
      "dominatedBy": [],
      "tags": [],
      "requiresHumanReview": true,
      "reviewReasons": [
        "Plan allocates people to work; final personnel decisions remain human-controlled."
      ],
      "rejectionReasons": [
        {
          "code": "REVIEWER_CAPACITY_EXCEEDED",
          "message": "Plan needs 6.55 review h/wk but the org sustains 0 (review capacity supports 0% of the plan's demand). This plan is infeasible at current review capacity: reduce the agent share or scope, or add review capacity. (Reviewer-bound plans that CAN stretch their timeline are not rejected - they carry a timeline warning instead.)",
          "bindingConstraint": "reviewer hours per week"
        }
      ],
      "warnings": [
        "Timeline includes resource waits: some packets are delayed by resource contention, not dependencies."
      ]
    },
    {
      "id": "engineer_only@0.7",
      "templateId": "engineer_only",
      "label": "Engineer-led delivery (scope 70%, lowest-priority work deferred)",
      "scopePct": 0.7,
      "resources": [
        {
          "ref": "founding-engineers",
          "label": "Founding engineers",
          "type": "engineer",
          "level": "senior",
          "quantity": 2
        }
      ],
      "packets": [
        {
          "id": "PROTO-601",
          "taskRefs": [
            "PROTO-601"
          ],
          "category": "synthetic-fixture",
          "effortHours": {
            "optimistic": 16,
            "expected": 32,
            "pessimistic": 64
          },
          "aiSuitability": 0.6,
          "requiredSkills": [
            "synthetic-fixture"
          ],
          "securitySensitivity": "none",
          "dependencies": []
        },
        {
          "id": "PROTO-602",
          "taskRefs": [
            "PROTO-602"
          ],
          "category": "synthetic-fixture",
          "effortHours": {
            "optimistic": 16,
            "expected": 32,
            "pessimistic": 64
          },
          "aiSuitability": 0.6,
          "requiredSkills": [
            "synthetic-fixture"
          ],
          "securitySensitivity": "none",
          "dependencies": []
        },
        {
          "id": "PROTO-603",
          "taskRefs": [
            "PROTO-603"
          ],
          "category": "synthetic-fixture",
          "effortHours": {
            "optimistic": 16,
            "expected": 32,
            "pessimistic": 64
          },
          "aiSuitability": 0.6,
          "requiredSkills": [
            "synthetic-fixture"
          ],
          "securitySensitivity": "none",
          "dependencies": []
        },
        {
          "id": "PROTO-604",
          "taskRefs": [
            "PROTO-604"
          ],
          "category": "synthetic-fixture",
          "effortHours": {
            "optimistic": 16,
            "expected": 32,
            "pessimistic": 64
          },
          "aiSuitability": 0.6,
          "requiredSkills": [
            "synthetic-fixture"
          ],
          "securitySensitivity": "none",
          "dependencies": []
        },
        {
          "id": "PROTO-605",
          "taskRefs": [
            "PROTO-605"
          ],
          "category": "synthetic-fixture",
          "effortHours": {
            "optimistic": 16,
            "expected": 32,
            "pessimistic": 64
          },
          "aiSuitability": 0.6,
          "requiredSkills": [
            "synthetic-fixture"
          ],
          "securitySensitivity": "none",
          "dependencies": []
        },
        {
          "id": "PROTO-606",
          "taskRefs": [
            "PROTO-606"
          ],
          "category": "synthetic-fixture",
          "effortHours": {
            "optimistic": 16,
            "expected": 32,
            "pessimistic": 64
          },
          "aiSuitability": 0.6,
          "requiredSkills": [
            "synthetic-fixture"
          ],
          "securitySensitivity": "none",
          "dependencies": []
        },
        {
          "id": "PROTO-607",
          "taskRefs": [
            "PROTO-607"
          ],
          "category": "synthetic-fixture",
          "effortHours": {
            "optimistic": 16,
            "expected": 32,
            "pessimistic": 64
          },
          "aiSuitability": 0.6,
          "requiredSkills": [
            "synthetic-fixture"
          ],
          "securitySensitivity": "none",
          "dependencies": []
        },
        {
          "id": "PROTO-608",
          "taskRefs": [
            "PROTO-608"
          ],
          "category": "synthetic-fixture",
          "effortHours": {
            "optimistic": 16,
            "expected": 32,
            "pessimistic": 64
          },
          "aiSuitability": 0.6,
          "requiredSkills": [
            "synthetic-fixture"
          ],
          "securitySensitivity": "none",
          "dependencies": []
        },
        {
          "id": "PROTO-609",
          "taskRefs": [
            "PROTO-609"
          ],
          "category": "synthetic-fixture",
          "effortHours": {
            "optimistic": 16,
            "expected": 32,
            "pessimistic": 64
          },
          "aiSuitability": 0.6,
          "requiredSkills": [
            "synthetic-fixture"
          ],
          "securitySensitivity": "none",
          "dependencies": []
        },
        {
          "id": "PROTO-610",
          "taskRefs": [
            "PROTO-610"
          ],
          "category": "security",
          "effortHours": {
            "optimistic": 16,
            "expected": 32,
            "pessimistic": 64
          },
          "aiSuitability": 0.1,
          "requiredSkills": [
            "security",
            "synthetic-fixture"
          ],
          "securitySensitivity": "high",
          "dependencies": []
        },
        {
          "id": "PROTO-611",
          "taskRefs": [
            "PROTO-611"
          ],
          "category": "synthetic-fixture",
          "effortHours": {
            "optimistic": 16,
            "expected": 32,
            "pessimistic": 64
          },
          "aiSuitability": 0.6,
          "requiredSkills": [
            "synthetic-fixture"
          ],
          "securitySensitivity": "none",
          "dependencies": []
        },
        {
          "id": "PROTO-612",
          "taskRefs": [
            "PROTO-612"
          ],
          "category": "synthetic-fixture",
          "effortHours": {
            "optimistic": 16,
            "expected": 32,
            "pessimistic": 64
          },
          "aiSuitability": 0.6,
          "requiredSkills": [
            "synthetic-fixture"
          ],
          "securitySensitivity": "none",
          "dependencies": []
        },
        {
          "id": "PROTO-613",
          "taskRefs": [
            "PROTO-613"
          ],
          "category": "synthetic-fixture",
          "effortHours": {
            "optimistic": 16,
            "expected": 32,
            "pessimistic": 64
          },
          "aiSuitability": 0.6,
          "requiredSkills": [
            "synthetic-fixture"
          ],
          "securitySensitivity": "none",
          "dependencies": []
        },
        {
          "id": "PROTO-614",
          "taskRefs": [
            "PROTO-614"
          ],
          "category": "compliance",
          "effortHours": {
            "optimistic": 16,
            "expected": 32,
            "pessimistic": 64
          },
          "aiSuitability": 0.6,
          "requiredSkills": [
            "compliance",
            "synthetic-fixture"
          ],
          "securitySensitivity": "none",
          "dependencies": []
        },
        {
          "id": "PROTO-615",
          "taskRefs": [
            "PROTO-615"
          ],
          "category": "synthetic-fixture",
          "effortHours": {
            "optimistic": 16,
            "expected": 32,
            "pessimistic": 64
          },
          "aiSuitability": 0.6,
          "requiredSkills": [
            "synthetic-fixture"
          ],
          "securitySensitivity": "none",
          "dependencies": []
        },
        {
          "id": "PROTO-616",
          "taskRefs": [
            "PROTO-616"
          ],
          "category": "synthetic-fixture",
          "effortHours": {
            "optimistic": 16,
            "expected": 32,
            "pessimistic": 64
          },
          "aiSuitability": 0.6,
          "requiredSkills": [
            "synthetic-fixture"
          ],
          "securitySensitivity": "none",
          "dependencies": []
        }
      ],
      "assignments": [
        {
          "packetId": "PROTO-601",
          "resourceRef": "founding-engineers",
          "share": 1,
          "executionMode": "human"
        },
        {
          "packetId": "PROTO-602",
          "resourceRef": "founding-engineers",
          "share": 1,
          "executionMode": "human"
        },
        {
          "packetId": "PROTO-603",
          "resourceRef": "founding-engineers",
          "share": 1,
          "executionMode": "human"
        },
        {
          "packetId": "PROTO-604",
          "resourceRef": "founding-engineers",
          "share": 1,
          "executionMode": "human"
        },
        {
          "packetId": "PROTO-605",
          "resourceRef": "founding-engineers",
          "share": 1,
          "executionMode": "human"
        },
        {
          "packetId": "PROTO-606",
          "resourceRef": "founding-engineers",
          "share": 1,
          "executionMode": "human"
        },
        {
          "packetId": "PROTO-607",
          "resourceRef": "founding-engineers",
          "share": 1,
          "executionMode": "human"
        },
        {
          "packetId": "PROTO-608",
          "resourceRef": "founding-engineers",
          "share": 1,
          "executionMode": "human"
        },
        {
          "packetId": "PROTO-609",
          "resourceRef": "founding-engineers",
          "share": 1,
          "executionMode": "human"
        },
        {
          "packetId": "PROTO-610",
          "resourceRef": "founding-engineers",
          "share": 1,
          "executionMode": "human"
        },
        {
          "packetId": "PROTO-611",
          "resourceRef": "founding-engineers",
          "share": 1,
          "executionMode": "human"
        },
        {
          "packetId": "PROTO-612",
          "resourceRef": "founding-engineers",
          "share": 1,
          "executionMode": "human"
        },
        {
          "packetId": "PROTO-613",
          "resourceRef": "founding-engineers",
          "share": 1,
          "executionMode": "human"
        },
        {
          "packetId": "PROTO-614",
          "resourceRef": "founding-engineers",
          "share": 1,
          "executionMode": "human"
        },
        {
          "packetId": "PROTO-615",
          "resourceRef": "founding-engineers",
          "share": 1,
          "executionMode": "human"
        },
        {
          "packetId": "PROTO-616",
          "resourceRef": "founding-engineers",
          "share": 1,
          "executionMode": "human"
        }
      ],
      "reviewChains": {
        "PROTO-601": [
          {
            "resourceRef": "founding-engineers",
            "hours": {
              "optimistic": 1.1199999999999999,
              "expected": 2.2399999999999998,
              "pessimistic": 4.4799999999999995
            },
            "kind": "code_review"
          }
        ],
        "PROTO-602": [
          {
            "resourceRef": "founding-engineers",
            "hours": {
              "optimistic": 1.1199999999999999,
              "expected": 2.2399999999999998,
              "pessimistic": 4.4799999999999995
            },
            "kind": "code_review"
          }
        ],
        "PROTO-603": [
          {
            "resourceRef": "founding-engineers",
            "hours": {
              "optimistic": 1.1199999999999999,
              "expected": 2.2399999999999998,
              "pessimistic": 4.4799999999999995
            },
            "kind": "code_review"
          }
        ],
        "PROTO-604": [
          {
            "resourceRef": "founding-engineers",
            "hours": {
              "optimistic": 1.1199999999999999,
              "expected": 2.2399999999999998,
              "pessimistic": 4.4799999999999995
            },
            "kind": "code_review"
          }
        ],
        "PROTO-605": [
          {
            "resourceRef": "founding-engineers",
            "hours": {
              "optimistic": 1.1199999999999999,
              "expected": 2.2399999999999998,
              "pessimistic": 4.4799999999999995
            },
            "kind": "code_review"
          }
        ],
        "PROTO-606": [
          {
            "resourceRef": "founding-engineers",
            "hours": {
              "optimistic": 1.1199999999999999,
              "expected": 2.2399999999999998,
              "pessimistic": 4.4799999999999995
            },
            "kind": "code_review"
          }
        ],
        "PROTO-607": [
          {
            "resourceRef": "founding-engineers",
            "hours": {
              "optimistic": 1.1199999999999999,
              "expected": 2.2399999999999998,
              "pessimistic": 4.4799999999999995
            },
            "kind": "code_review"
          }
        ],
        "PROTO-608": [
          {
            "resourceRef": "founding-engineers",
            "hours": {
              "optimistic": 1.1199999999999999,
              "expected": 2.2399999999999998,
              "pessimistic": 4.4799999999999995
            },
            "kind": "code_review"
          }
        ],
        "PROTO-609": [
          {
            "resourceRef": "founding-engineers",
            "hours": {
              "optimistic": 1.1199999999999999,
              "expected": 2.2399999999999998,
              "pessimistic": 4.4799999999999995
            },
            "kind": "code_review"
          }
        ],
        "PROTO-610": [
          {
            "resourceRef": "founding-engineers",
            "hours": {
              "optimistic": 1.1199999999999999,
              "expected": 2.2399999999999998,
              "pessimistic": 4.4799999999999995
            },
            "kind": "code_review"
          }
        ],
        "PROTO-611": [
          {
            "resourceRef": "founding-engineers",
            "hours": {
              "optimistic": 1.1199999999999999,
              "expected": 2.2399999999999998,
              "pessimistic": 4.4799999999999995
            },
            "kind": "code_review"
          }
        ],
        "PROTO-612": [
          {
            "resourceRef": "founding-engineers",
            "hours": {
              "optimistic": 1.1199999999999999,
              "expected": 2.2399999999999998,
              "pessimistic": 4.4799999999999995
            },
            "kind": "code_review"
          }
        ],
        "PROTO-613": [
          {
            "resourceRef": "founding-engineers",
            "hours": {
              "optimistic": 1.1199999999999999,
              "expected": 2.2399999999999998,
              "pessimistic": 4.4799999999999995
            },
            "kind": "code_review"
          }
        ],
        "PROTO-614": [
          {
            "resourceRef": "founding-engineers",
            "hours": {
              "optimistic": 1.1199999999999999,
              "expected": 2.2399999999999998,
              "pessimistic": 4.4799999999999995
            },
            "kind": "code_review"
          }
        ],
        "PROTO-615": [
          {
            "resourceRef": "founding-engineers",
            "hours": {
              "optimistic": 1.1199999999999999,
              "expected": 2.2399999999999998,
              "pessimistic": 4.4799999999999995
            },
            "kind": "code_review"
          }
        ],
        "PROTO-616": [
          {
            "resourceRef": "founding-engineers",
            "hours": {
              "optimistic": 1.1199999999999999,
              "expected": 2.2399999999999998,
              "pessimistic": 4.4799999999999995
            },
            "kind": "code_review"
          }
        ]
      },
      "mentorships": [],
      "cost": {
        "labor": {
          "optimistic": 14336,
          "expected": 34048,
          "pessimistic": 82432
        },
        "ai": {
          "optimistic": 0,
          "expected": 0,
          "pessimistic": 0
        },
        "mentor": {
          "optimistic": 0,
          "expected": 0,
          "pessimistic": 0
        },
        "reviewer": {
          "optimistic": 1433.6,
          "expected": 3404.8,
          "pessimistic": 8243.2
        },
        "qa": {
          "optimistic": 0,
          "expected": 0,
          "pessimistic": 0
        },
        "securityReview": {
          "optimistic": 0,
          "expected": 0,
          "pessimistic": 0
        },
        "coordination": {
          "optimistic": 13.02,
          "expected": 26.03,
          "pessimistic": 52.01
        },
        "rework": {
          "optimistic": 645.12,
          "expected": 1532.16,
          "pessimistic": 3709.44
        },
        "total": {
          "optimistic": 16427.74,
          "expected": 39010.99,
          "pessimistic": 94436.65
        },
        "assumptions": [
          "Coordination overhead: k=0.05 across 2 people at avg $95/h."
        ],
        "warnings": []
      },
      "durationWeeks": {
        "optimistic": 2.74,
        "expected": 5.48,
        "pessimistic": 10.95
      },
      "schedule": [
        {
          "packetId": "PROTO-601",
          "startWeek": 0,
          "finishWeek": 0.34,
          "slackWeeks": 5.13,
          "onCriticalPath": false,
          "waitedForResources": false
        },
        {
          "packetId": "PROTO-602",
          "startWeek": 0.34,
          "finishWeek": 0.68,
          "slackWeeks": 4.79,
          "onCriticalPath": false,
          "waitedForResources": true
        },
        {
          "packetId": "PROTO-603",
          "startWeek": 0.68,
          "finishWeek": 1.03,
          "slackWeeks": 4.45,
          "onCriticalPath": false,
          "waitedForResources": true
        },
        {
          "packetId": "PROTO-604",
          "startWeek": 1.03,
          "finishWeek": 1.37,
          "slackWeeks": 4.11,
          "onCriticalPath": false,
          "waitedForResources": true
        },
        {
          "packetId": "PROTO-605",
          "startWeek": 1.37,
          "finishWeek": 1.71,
          "slackWeeks": 3.76,
          "onCriticalPath": false,
          "waitedForResources": true
        },
        {
          "packetId": "PROTO-606",
          "startWeek": 1.71,
          "finishWeek": 2.05,
          "slackWeeks": 3.42,
          "onCriticalPath": false,
          "waitedForResources": true
        },
        {
          "packetId": "PROTO-607",
          "startWeek": 2.05,
          "finishWeek": 2.4,
          "slackWeeks": 3.08,
          "onCriticalPath": false,
          "waitedForResources": true
        },
        {
          "packetId": "PROTO-608",
          "startWeek": 2.4,
          "finishWeek": 2.74,
          "slackWeeks": 2.74,
          "onCriticalPath": false,
          "waitedForResources": true
        },
        {
          "packetId": "PROTO-609",
          "startWeek": 2.74,
          "finishWeek": 3.08,
          "slackWeeks": 2.4,
          "onCriticalPath": false,
          "waitedForResources": true
        },
        {
          "packetId": "PROTO-610",
          "startWeek": 3.08,
          "finishWeek": 3.42,
          "slackWeeks": 2.05,
          "onCriticalPath": false,
          "waitedForResources": true
        },
        {
          "packetId": "PROTO-611",
          "startWeek": 3.42,
          "finishWeek": 3.76,
          "slackWeeks": 1.71,
          "onCriticalPath": false,
          "waitedForResources": true
        },
        {
          "packetId": "PROTO-612",
          "startWeek": 3.76,
          "finishWeek": 4.11,
          "slackWeeks": 1.37,
          "onCriticalPath": false,
          "waitedForResources": true
        },
        {
          "packetId": "PROTO-613",
          "startWeek": 4.11,
          "finishWeek": 4.45,
          "slackWeeks": 1.03,
          "onCriticalPath": false,
          "waitedForResources": true
        },
        {
          "packetId": "PROTO-614",
          "startWeek": 4.45,
          "finishWeek": 4.79,
          "slackWeeks": 0.68,
          "onCriticalPath": false,
          "waitedForResources": true
        },
        {
          "packetId": "PROTO-615",
          "startWeek": 4.79,
          "finishWeek": 5.13,
          "slackWeeks": 0.34,
          "onCriticalPath": false,
          "waitedForResources": true
        },
        {
          "packetId": "PROTO-616",
          "startWeek": 5.13,
          "finishWeek": 5.48,
          "slackWeeks": 0,
          "onCriticalPath": true,
          "waitedForResources": true
        }
      ],
      "criticalPath": [
        "PROTO-616"
      ],
      "risk": 0.15,
      "confidence": 0.417,
      "paretoOptimal": false,
      "dominatedBy": [],
      "tags": [],
      "requiresHumanReview": true,
      "reviewReasons": [
        "Plan allocates people to work; final personnel decisions remain human-controlled."
      ],
      "rejectionReasons": [
        {
          "code": "REVIEWER_CAPACITY_EXCEEDED",
          "message": "Plan needs 6.54 review h/wk but the org sustains 0 (review capacity supports 0% of the plan's demand). This plan is infeasible at current review capacity: reduce the agent share or scope, or add review capacity. (Reviewer-bound plans that CAN stretch their timeline are not rejected - they carry a timeline warning instead.)",
          "bindingConstraint": "reviewer hours per week"
        }
      ],
      "warnings": [
        "Timeline includes resource waits: some packets are delayed by resource contention, not dependencies."
      ]
    }
  ],
  "recommendedPlanId": null,
  "named": {},
  "warnings": [
    "No policy-valid plan exists for this input; see rejected candidates for the binding constraints."
  ]
}
```

## Open clarification questions the product surfaced
- Provide org.deadlines in company context.
- Provide team.mentorCapacity in company context.
- Provide team.reviewCapacity in company context.
- Provide work.items in company context.
- Provide history.velocityPerWeek in company context.
- Provide history.cycleTimeHoursByCategory in company context.
- Estimate effort for "Landing page with waitlist" (PROTO-601).
- Estimate effort for "Upload contract, get clause summary" (PROTO-602).
- Estimate effort for "Auth (magic link is fine)" (PROTO-603).
- Estimate effort for "Clause-diff view against our standard template" (PROTO-604).
- Estimate effort for "Billing: Stripe checkout for the pilot tier" (PROTO-605).
- Estimate effort for "Try LlamaParse vs our own PDF extraction" (PROTO-606).
- Estimate effort for "Redline export to Word" (PROTO-607).
- Estimate effort for "Basic org/teams so partners can invite counsel" (PROTO-608).
- Estimate effort for "Prompt eval harness for clause extraction quality" (PROTO-609).
- Estimate effort for "Data room: encrypt uploads, delete on request" (PROTO-610).
- Estimate effort for "Demo dataset of public contracts" (PROTO-611).
- Estimate effort for "Feedback widget + session replay" (PROTO-612).
- Estimate effort for "Deploy pipeline (staging + prod)" (PROTO-613).
- Estimate effort for "SOC 2 lite: answer the security questionnaire" (PROTO-614).
- Estimate effort for "Figure out pricing page copy" (PROTO-615).
- Estimate effort for "Make the app not look like a prototype" (PROTO-616).

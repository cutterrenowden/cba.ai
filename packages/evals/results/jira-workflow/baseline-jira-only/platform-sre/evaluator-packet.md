# Planning analysis — SYNTHETIC — Harborline Logistics — platform & SRE quarter

Goal: Be peak-ready by Oct 16: alert noise halved, static keys gone, capacity plan approved.
Constraints: budget $180,000, deadline 11 weeks, risk tolerance low.

## Raw analysis (no exportable recommendation)

Status: failed

Warnings:
- Model pricing snapshot is stale (fetched 2026-07-10T04:05:00.557Z); review AI cost assumptions.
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
          "ref": "platform-engineers",
          "label": "Platform engineers",
          "type": "engineer",
          "level": "mid",
          "quantity": 3
        },
        {
          "ref": "staff-sre-sole-approver-",
          "label": "Staff SRE (sole approver)",
          "type": "engineer",
          "level": "staff",
          "quantity": 1
        }
      ],
      "packets": [
        {
          "id": "SRE-401",
          "taskRefs": [
            "SRE-401"
          ],
          "category": "infra",
          "effortHours": {
            "optimistic": 32,
            "expected": 48,
            "pessimistic": 72
          },
          "aiSuitability": 0.6,
          "requiredSkills": [
            "infra",
            "synthetic-fixture"
          ],
          "securitySensitivity": "none",
          "dependencies": []
        },
        {
          "id": "SRE-402",
          "taskRefs": [
            "SRE-402"
          ],
          "category": "infra",
          "effortHours": {
            "optimistic": 32,
            "expected": 48,
            "pessimistic": 72
          },
          "aiSuitability": 0.1,
          "requiredSkills": [
            "infra",
            "security",
            "synthetic-fixture"
          ],
          "securitySensitivity": "high",
          "dependencies": []
        },
        {
          "id": "SRE-403",
          "taskRefs": [
            "SRE-403"
          ],
          "category": "synthetic-fixture",
          "effortHours": {
            "optimistic": 12,
            "expected": 18,
            "pessimistic": 27
          },
          "aiSuitability": 0.6,
          "requiredSkills": [
            "synthetic-fixture"
          ],
          "securitySensitivity": "none",
          "dependencies": []
        },
        {
          "id": "SRE-404",
          "taskRefs": [
            "SRE-404"
          ],
          "category": "synthetic-fixture",
          "effortHours": {
            "optimistic": 32,
            "expected": 48,
            "pessimistic": 72
          },
          "aiSuitability": 0.6,
          "requiredSkills": [
            "synthetic-fixture"
          ],
          "securitySensitivity": "none",
          "dependencies": []
        },
        {
          "id": "SRE-405",
          "taskRefs": [
            "SRE-405"
          ],
          "category": "infra",
          "effortHours": {
            "optimistic": 32,
            "expected": 48,
            "pessimistic": 72
          },
          "aiSuitability": 0.6,
          "requiredSkills": [
            "infra",
            "synthetic-fixture"
          ],
          "securitySensitivity": "none",
          "dependencies": []
        },
        {
          "id": "SRE-406",
          "taskRefs": [
            "SRE-406"
          ],
          "category": "infra",
          "effortHours": {
            "optimistic": 32,
            "expected": 48,
            "pessimistic": 72
          },
          "aiSuitability": 0.6,
          "requiredSkills": [
            "infra",
            "synthetic-fixture"
          ],
          "securitySensitivity": "none",
          "dependencies": [
            "SRE-401"
          ]
        },
        {
          "id": "SRE-407",
          "taskRefs": [
            "SRE-407"
          ],
          "category": "synthetic-fixture",
          "effortHours": {
            "optimistic": 20,
            "expected": 30,
            "pessimistic": 45
          },
          "aiSuitability": 0.6,
          "requiredSkills": [
            "synthetic-fixture"
          ],
          "securitySensitivity": "none",
          "dependencies": []
        },
        {
          "id": "SRE-408",
          "taskRefs": [
            "SRE-408"
          ],
          "category": "synthetic-fixture",
          "effortHours": {
            "optimistic": 20,
            "expected": 30,
            "pessimistic": 45
          },
          "aiSuitability": 0.6,
          "requiredSkills": [
            "synthetic-fixture"
          ],
          "securitySensitivity": "none",
          "dependencies": []
        },
        {
          "id": "SRE-409",
          "taskRefs": [
            "SRE-409"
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
          "id": "SRE-410",
          "taskRefs": [
            "SRE-410"
          ],
          "category": "synthetic-fixture",
          "effortHours": {
            "optimistic": 20,
            "expected": 30,
            "pessimistic": 45
          },
          "aiSuitability": 0.6,
          "requiredSkills": [
            "synthetic-fixture"
          ],
          "securitySensitivity": "none",
          "dependencies": []
        },
        {
          "id": "SRE-411",
          "taskRefs": [
            "SRE-411"
          ],
          "category": "synthetic-fixture",
          "effortHours": {
            "optimistic": 20,
            "expected": 30,
            "pessimistic": 45
          },
          "aiSuitability": 0.6,
          "requiredSkills": [
            "synthetic-fixture"
          ],
          "securitySensitivity": "none",
          "dependencies": [
            "SRE-407"
          ]
        },
        {
          "id": "SRE-412",
          "taskRefs": [
            "SRE-412"
          ],
          "category": "infra",
          "effortHours": {
            "optimistic": 20,
            "expected": 30,
            "pessimistic": 45
          },
          "aiSuitability": 0.6,
          "requiredSkills": [
            "infra",
            "synthetic-fixture"
          ],
          "securitySensitivity": "none",
          "dependencies": []
        },
        {
          "id": "SRE-413",
          "taskRefs": [
            "SRE-413"
          ],
          "category": "security",
          "effortHours": {
            "optimistic": 32,
            "expected": 48,
            "pessimistic": 72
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
          "id": "SRE-414",
          "taskRefs": [
            "SRE-414"
          ],
          "category": "synthetic-fixture",
          "effortHours": {
            "optimistic": 12,
            "expected": 18,
            "pessimistic": 27
          },
          "aiSuitability": 0.6,
          "requiredSkills": [
            "synthetic-fixture"
          ],
          "securitySensitivity": "none",
          "dependencies": []
        },
        {
          "id": "SRE-415",
          "taskRefs": [
            "SRE-415"
          ],
          "category": "synthetic-fixture",
          "effortHours": {
            "optimistic": 12,
            "expected": 18,
            "pessimistic": 27
          },
          "aiSuitability": 0.6,
          "requiredSkills": [
            "synthetic-fixture"
          ],
          "securitySensitivity": "none",
          "dependencies": []
        },
        {
          "id": "SRE-416",
          "taskRefs": [
            "SRE-416"
          ],
          "category": "synthetic-fixture",
          "effortHours": {
            "optimistic": 12,
            "expected": 18,
            "pessimistic": 27
          },
          "aiSuitability": 0.6,
          "requiredSkills": [
            "synthetic-fixture"
          ],
          "securitySensitivity": "none",
          "dependencies": []
        },
        {
          "id": "SRE-417",
          "taskRefs": [
            "SRE-417"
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
          "id": "SRE-418",
          "taskRefs": [
            "SRE-418"
          ],
          "category": "synthetic-fixture",
          "effortHours": {
            "optimistic": 12,
            "expected": 18,
            "pessimistic": 27
          },
          "aiSuitability": 0.6,
          "requiredSkills": [
            "synthetic-fixture"
          ],
          "securitySensitivity": "none",
          "dependencies": []
        },
        {
          "id": "SRE-419",
          "taskRefs": [
            "SRE-419"
          ],
          "category": "synthetic-fixture",
          "effortHours": {
            "optimistic": 20,
            "expected": 30,
            "pessimistic": 45
          },
          "aiSuitability": 0.6,
          "requiredSkills": [
            "synthetic-fixture"
          ],
          "securitySensitivity": "none",
          "dependencies": []
        },
        {
          "id": "SRE-420",
          "taskRefs": [
            "SRE-420"
          ],
          "category": "synthetic-fixture",
          "effortHours": {
            "optimistic": 32,
            "expected": 48,
            "pessimistic": 72
          },
          "aiSuitability": 0.6,
          "requiredSkills": [
            "synthetic-fixture"
          ],
          "securitySensitivity": "none",
          "dependencies": []
        },
        {
          "id": "SRE-421",
          "taskRefs": [
            "SRE-421"
          ],
          "category": "security",
          "effortHours": {
            "optimistic": 20,
            "expected": 30,
            "pessimistic": 45
          },
          "aiSuitability": 0.1,
          "requiredSkills": [
            "security",
            "synthetic-fixture"
          ],
          "securitySensitivity": "high",
          "dependencies": [
            "SRE-406"
          ]
        },
        {
          "id": "SRE-422",
          "taskRefs": [
            "SRE-422"
          ],
          "category": "synthetic-fixture",
          "effortHours": {
            "optimistic": 12,
            "expected": 18,
            "pessimistic": 27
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
          "packetId": "SRE-401",
          "resourceRef": "platform-engineers",
          "share": 1,
          "executionMode": "human"
        },
        {
          "packetId": "SRE-402",
          "resourceRef": "platform-engineers",
          "share": 1,
          "executionMode": "human"
        },
        {
          "packetId": "SRE-403",
          "resourceRef": "platform-engineers",
          "share": 1,
          "executionMode": "human"
        },
        {
          "packetId": "SRE-404",
          "resourceRef": "platform-engineers",
          "share": 1,
          "executionMode": "human"
        },
        {
          "packetId": "SRE-405",
          "resourceRef": "platform-engineers",
          "share": 1,
          "executionMode": "human"
        },
        {
          "packetId": "SRE-406",
          "resourceRef": "platform-engineers",
          "share": 1,
          "executionMode": "human"
        },
        {
          "packetId": "SRE-407",
          "resourceRef": "platform-engineers",
          "share": 1,
          "executionMode": "human"
        },
        {
          "packetId": "SRE-408",
          "resourceRef": "platform-engineers",
          "share": 1,
          "executionMode": "human"
        },
        {
          "packetId": "SRE-409",
          "resourceRef": "platform-engineers",
          "share": 1,
          "executionMode": "human"
        },
        {
          "packetId": "SRE-410",
          "resourceRef": "platform-engineers",
          "share": 1,
          "executionMode": "human"
        },
        {
          "packetId": "SRE-411",
          "resourceRef": "platform-engineers",
          "share": 1,
          "executionMode": "human"
        },
        {
          "packetId": "SRE-412",
          "resourceRef": "platform-engineers",
          "share": 1,
          "executionMode": "human"
        },
        {
          "packetId": "SRE-413",
          "resourceRef": "platform-engineers",
          "share": 1,
          "executionMode": "human"
        },
        {
          "packetId": "SRE-414",
          "resourceRef": "platform-engineers",
          "share": 1,
          "executionMode": "human"
        },
        {
          "packetId": "SRE-415",
          "resourceRef": "platform-engineers",
          "share": 1,
          "executionMode": "human"
        },
        {
          "packetId": "SRE-416",
          "resourceRef": "platform-engineers",
          "share": 1,
          "executionMode": "human"
        },
        {
          "packetId": "SRE-417",
          "resourceRef": "platform-engineers",
          "share": 1,
          "executionMode": "human"
        },
        {
          "packetId": "SRE-418",
          "resourceRef": "platform-engineers",
          "share": 1,
          "executionMode": "human"
        },
        {
          "packetId": "SRE-419",
          "resourceRef": "platform-engineers",
          "share": 1,
          "executionMode": "human"
        },
        {
          "packetId": "SRE-420",
          "resourceRef": "platform-engineers",
          "share": 1,
          "executionMode": "human"
        },
        {
          "packetId": "SRE-421",
          "resourceRef": "platform-engineers",
          "share": 1,
          "executionMode": "human"
        },
        {
          "packetId": "SRE-422",
          "resourceRef": "platform-engineers",
          "share": 1,
          "executionMode": "human"
        }
      ],
      "reviewChains": {
        "SRE-401": [
          {
            "resourceRef": "staff-sre-sole-approver-",
            "hours": {
              "optimistic": 3.2,
              "expected": 4.800000000000001,
              "pessimistic": 7.2
            },
            "kind": "code_review"
          }
        ],
        "SRE-402": [
          {
            "resourceRef": "staff-sre-sole-approver-",
            "hours": {
              "optimistic": 3.2,
              "expected": 4.800000000000001,
              "pessimistic": 7.2
            },
            "kind": "code_review"
          }
        ],
        "SRE-403": [
          {
            "resourceRef": "staff-sre-sole-approver-",
            "hours": {
              "optimistic": 1.2000000000000002,
              "expected": 1.8,
              "pessimistic": 2.7
            },
            "kind": "code_review"
          }
        ],
        "SRE-404": [
          {
            "resourceRef": "staff-sre-sole-approver-",
            "hours": {
              "optimistic": 3.2,
              "expected": 4.800000000000001,
              "pessimistic": 7.2
            },
            "kind": "code_review"
          }
        ],
        "SRE-405": [
          {
            "resourceRef": "staff-sre-sole-approver-",
            "hours": {
              "optimistic": 3.2,
              "expected": 4.800000000000001,
              "pessimistic": 7.2
            },
            "kind": "code_review"
          }
        ],
        "SRE-406": [
          {
            "resourceRef": "staff-sre-sole-approver-",
            "hours": {
              "optimistic": 3.2,
              "expected": 4.800000000000001,
              "pessimistic": 7.2
            },
            "kind": "code_review"
          }
        ],
        "SRE-407": [
          {
            "resourceRef": "staff-sre-sole-approver-",
            "hours": {
              "optimistic": 2,
              "expected": 3,
              "pessimistic": 4.5
            },
            "kind": "code_review"
          }
        ],
        "SRE-408": [
          {
            "resourceRef": "staff-sre-sole-approver-",
            "hours": {
              "optimistic": 2,
              "expected": 3,
              "pessimistic": 4.5
            },
            "kind": "code_review"
          }
        ],
        "SRE-409": [
          {
            "resourceRef": "staff-sre-sole-approver-",
            "hours": {
              "optimistic": 1.6,
              "expected": 3.2,
              "pessimistic": 6.4
            },
            "kind": "code_review"
          }
        ],
        "SRE-410": [
          {
            "resourceRef": "staff-sre-sole-approver-",
            "hours": {
              "optimistic": 2,
              "expected": 3,
              "pessimistic": 4.5
            },
            "kind": "code_review"
          }
        ],
        "SRE-411": [
          {
            "resourceRef": "staff-sre-sole-approver-",
            "hours": {
              "optimistic": 2,
              "expected": 3,
              "pessimistic": 4.5
            },
            "kind": "code_review"
          }
        ],
        "SRE-412": [
          {
            "resourceRef": "staff-sre-sole-approver-",
            "hours": {
              "optimistic": 2,
              "expected": 3,
              "pessimistic": 4.5
            },
            "kind": "code_review"
          }
        ],
        "SRE-413": [
          {
            "resourceRef": "staff-sre-sole-approver-",
            "hours": {
              "optimistic": 3.2,
              "expected": 4.800000000000001,
              "pessimistic": 7.2
            },
            "kind": "code_review"
          }
        ],
        "SRE-414": [
          {
            "resourceRef": "staff-sre-sole-approver-",
            "hours": {
              "optimistic": 1.2000000000000002,
              "expected": 1.8,
              "pessimistic": 2.7
            },
            "kind": "code_review"
          }
        ],
        "SRE-415": [
          {
            "resourceRef": "staff-sre-sole-approver-",
            "hours": {
              "optimistic": 1.2000000000000002,
              "expected": 1.8,
              "pessimistic": 2.7
            },
            "kind": "code_review"
          }
        ],
        "SRE-416": [
          {
            "resourceRef": "staff-sre-sole-approver-",
            "hours": {
              "optimistic": 1.2000000000000002,
              "expected": 1.8,
              "pessimistic": 2.7
            },
            "kind": "code_review"
          }
        ],
        "SRE-417": [
          {
            "resourceRef": "staff-sre-sole-approver-",
            "hours": {
              "optimistic": 1.6,
              "expected": 3.2,
              "pessimistic": 6.4
            },
            "kind": "code_review"
          }
        ],
        "SRE-418": [
          {
            "resourceRef": "staff-sre-sole-approver-",
            "hours": {
              "optimistic": 1.2000000000000002,
              "expected": 1.8,
              "pessimistic": 2.7
            },
            "kind": "code_review"
          }
        ],
        "SRE-419": [
          {
            "resourceRef": "staff-sre-sole-approver-",
            "hours": {
              "optimistic": 2,
              "expected": 3,
              "pessimistic": 4.5
            },
            "kind": "code_review"
          }
        ],
        "SRE-420": [
          {
            "resourceRef": "staff-sre-sole-approver-",
            "hours": {
              "optimistic": 3.2,
              "expected": 4.800000000000001,
              "pessimistic": 7.2
            },
            "kind": "code_review"
          }
        ],
        "SRE-421": [
          {
            "resourceRef": "staff-sre-sole-approver-",
            "hours": {
              "optimistic": 2,
              "expected": 3,
              "pessimistic": 4.5
            },
            "kind": "code_review"
          }
        ],
        "SRE-422": [
          {
            "resourceRef": "staff-sre-sole-approver-",
            "hours": {
              "optimistic": 1.2000000000000002,
              "expected": 1.8,
              "pessimistic": 2.7
            },
            "kind": "code_review"
          }
        ]
      },
      "mentorships": [],
      "cost": {
        "labor": {
          "optimistic": 33696,
          "expected": 61030,
          "pessimistic": 110900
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
          "optimistic": 5616,
          "expected": 10052,
          "pessimistic": 18298.5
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
          "optimistic": 264.94,
          "expected": 405.68,
          "pessimistic": 625.73
        },
        "rework": {
          "optimistic": 1819.58,
          "expected": 3295.62,
          "pessimistic": 5988.6
        },
        "total": {
          "optimistic": 41396.52,
          "expected": 74783.3,
          "pessimistic": 135812.83
        },
        "assumptions": [
          "Coordination overhead: k=0.05 across 4 people at avg $113/h."
        ],
        "warnings": []
      },
      "durationWeeks": {
        "optimistic": 7.85,
        "expected": 12.02,
        "pessimistic": 18.54
      },
      "schedule": [
        {
          "packetId": "SRE-401",
          "startWeek": 0,
          "finishWeek": 1.39,
          "slackWeeks": 6.58,
          "onCriticalPath": false,
          "waitedForResources": false
        },
        {
          "packetId": "SRE-402",
          "startWeek": 0.63,
          "finishWeek": 2.15,
          "slackWeeks": 9.87,
          "onCriticalPath": false,
          "waitedForResources": true
        },
        {
          "packetId": "SRE-403",
          "startWeek": 1.25,
          "finishWeek": 2.44,
          "slackWeeks": 9.59,
          "onCriticalPath": false,
          "waitedForResources": true
        },
        {
          "packetId": "SRE-404",
          "startWeek": 1.49,
          "finishWeek": 3.2,
          "slackWeeks": 8.83,
          "onCriticalPath": false,
          "waitedForResources": true
        },
        {
          "packetId": "SRE-405",
          "startWeek": 2.12,
          "finishWeek": 3.96,
          "slackWeeks": 8.06,
          "onCriticalPath": false,
          "waitedForResources": true
        },
        {
          "packetId": "SRE-407",
          "startWeek": 2.75,
          "finishWeek": 4.44,
          "slackWeeks": 4.16,
          "onCriticalPath": false,
          "waitedForResources": true
        },
        {
          "packetId": "SRE-408",
          "startWeek": 3.14,
          "finishWeek": 4.91,
          "slackWeeks": 7.11,
          "onCriticalPath": false,
          "waitedForResources": true
        },
        {
          "packetId": "SRE-409",
          "startWeek": 3.53,
          "finishWeek": 5.42,
          "slackWeeks": 6.6,
          "onCriticalPath": false,
          "waitedForResources": true
        },
        {
          "packetId": "SRE-410",
          "startWeek": 3.95,
          "finishWeek": 5.9,
          "slackWeeks": 6.13,
          "onCriticalPath": false,
          "waitedForResources": true
        },
        {
          "packetId": "SRE-412",
          "startWeek": 4.34,
          "finishWeek": 6.37,
          "slackWeeks": 5.65,
          "onCriticalPath": false,
          "waitedForResources": true
        },
        {
          "packetId": "SRE-413",
          "startWeek": 4.73,
          "finishWeek": 7.14,
          "slackWeeks": 4.89,
          "onCriticalPath": false,
          "waitedForResources": true
        },
        {
          "packetId": "SRE-414",
          "startWeek": 5.36,
          "finishWeek": 7.42,
          "slackWeeks": 4.6,
          "onCriticalPath": false,
          "waitedForResources": true
        },
        {
          "packetId": "SRE-415",
          "startWeek": 5.59,
          "finishWeek": 7.71,
          "slackWeeks": 4.32,
          "onCriticalPath": false,
          "waitedForResources": true
        },
        {
          "packetId": "SRE-416",
          "startWeek": 5.83,
          "finishWeek": 7.99,
          "slackWeeks": 4.03,
          "onCriticalPath": false,
          "waitedForResources": true
        },
        {
          "packetId": "SRE-417",
          "startWeek": 6.07,
          "finishWeek": 8.5,
          "slackWeeks": 3.52,
          "onCriticalPath": false,
          "waitedForResources": true
        },
        {
          "packetId": "SRE-418",
          "startWeek": 6.48,
          "finishWeek": 8.79,
          "slackWeeks": 3.24,
          "onCriticalPath": false,
          "waitedForResources": true
        },
        {
          "packetId": "SRE-419",
          "startWeek": 6.72,
          "finishWeek": 9.26,
          "slackWeeks": 2.76,
          "onCriticalPath": false,
          "waitedForResources": true
        },
        {
          "packetId": "SRE-420",
          "startWeek": 7.11,
          "finishWeek": 10.02,
          "slackWeeks": 2,
          "onCriticalPath": false,
          "waitedForResources": true
        },
        {
          "packetId": "SRE-422",
          "startWeek": 7.74,
          "finishWeek": 10.31,
          "slackWeeks": 1.71,
          "onCriticalPath": false,
          "waitedForResources": true
        },
        {
          "packetId": "SRE-406",
          "startWeek": 7.97,
          "finishWeek": 11.07,
          "slackWeeks": 0,
          "onCriticalPath": true,
          "waitedForResources": true
        },
        {
          "packetId": "SRE-411",
          "startWeek": 8.6,
          "finishWeek": 11.55,
          "slackWeeks": 0.48,
          "onCriticalPath": false,
          "waitedForResources": true
        },
        {
          "packetId": "SRE-421",
          "startWeek": 11.07,
          "finishWeek": 12.02,
          "slackWeeks": 0,
          "onCriticalPath": true,
          "waitedForResources": false
        }
      ],
      "criticalPath": [
        "SRE-406",
        "SRE-421"
      ],
      "risk": 0.082,
      "confidence": 0.641,
      "paretoOptimal": false,
      "dominatedBy": [],
      "tags": [],
      "requiresHumanReview": true,
      "reviewReasons": [
        "Plan allocates people to work; final personnel decisions remain human-controlled."
      ],
      "rejectionReasons": [
        {
          "code": "DEADLINE_EXCEEDED",
          "message": "Expected duration 12.02 weeks exceeds the 11-week deadline.",
          "bindingConstraint": "deadline"
        }
      ],
      "warnings": [
        "Timeline includes resource waits: some packets are delayed by resource contention, not dependencies."
      ]
    },
    {
      "id": "ai_heavy@1",
      "templateId": "ai_heavy",
      "label": "AI implementation with human review",
      "scopePct": 1,
      "aiModelId": "anthropic/claude-sonnet-5",
      "resources": [
        {
          "ref": "ai-coding-agents",
          "label": "AI coding agents",
          "type": "ai_agent",
          "level": "na",
          "quantity": 4
        },
        {
          "ref": "platform-engineers",
          "label": "Platform engineers",
          "type": "engineer",
          "level": "mid",
          "quantity": 1
        },
        {
          "ref": "staff-sre-sole-approver-",
          "label": "Staff SRE (sole approver)",
          "type": "engineer",
          "level": "staff",
          "quantity": 1
        }
      ],
      "packets": [
        {
          "id": "SRE-401",
          "taskRefs": [
            "SRE-401"
          ],
          "category": "infra",
          "effortHours": {
            "optimistic": 32,
            "expected": 48,
            "pessimistic": 72
          },
          "aiSuitability": 0.6,
          "requiredSkills": [
            "infra",
            "synthetic-fixture"
          ],
          "securitySensitivity": "none",
          "dependencies": []
        },
        {
          "id": "SRE-402",
          "taskRefs": [
            "SRE-402"
          ],
          "category": "infra",
          "effortHours": {
            "optimistic": 32,
            "expected": 48,
            "pessimistic": 72
          },
          "aiSuitability": 0.1,
          "requiredSkills": [
            "infra",
            "security",
            "synthetic-fixture"
          ],
          "securitySensitivity": "high",
          "dependencies": []
        },
        {
          "id": "SRE-403",
          "taskRefs": [
            "SRE-403"
          ],
          "category": "synthetic-fixture",
          "effortHours": {
            "optimistic": 12,
            "expected": 18,
            "pessimistic": 27
          },
          "aiSuitability": 0.6,
          "requiredSkills": [
            "synthetic-fixture"
          ],
          "securitySensitivity": "none",
          "dependencies": []
        },
        {
          "id": "SRE-404",
          "taskRefs": [
            "SRE-404"
          ],
          "category": "synthetic-fixture",
          "effortHours": {
            "optimistic": 32,
            "expected": 48,
            "pessimistic": 72
          },
          "aiSuitability": 0.6,
          "requiredSkills": [
            "synthetic-fixture"
          ],
          "securitySensitivity": "none",
          "dependencies": []
        },
        {
          "id": "SRE-405",
          "taskRefs": [
            "SRE-405"
          ],
          "category": "infra",
          "effortHours": {
            "optimistic": 32,
            "expected": 48,
            "pessimistic": 72
          },
          "aiSuitability": 0.6,
          "requiredSkills": [
            "infra",
            "synthetic-fixture"
          ],
          "securitySensitivity": "none",
          "dependencies": []
        },
        {
          "id": "SRE-406",
          "taskRefs": [
            "SRE-406"
          ],
          "category": "infra",
          "effortHours": {
            "optimistic": 32,
            "expected": 48,
            "pessimistic": 72
          },
          "aiSuitability": 0.6,
          "requiredSkills": [
            "infra",
            "synthetic-fixture"
          ],
          "securitySensitivity": "none",
          "dependencies": [
            "SRE-401"
          ]
        },
        {
          "id": "SRE-407",
          "taskRefs": [
            "SRE-407"
          ],
          "category": "synthetic-fixture",
          "effortHours": {
            "optimistic": 20,
            "expected": 30,
            "pessimistic": 45
          },
          "aiSuitability": 0.6,
          "requiredSkills": [
            "synthetic-fixture"
          ],
          "securitySensitivity": "none",
          "dependencies": []
        },
        {
          "id": "SRE-408",
          "taskRefs": [
            "SRE-408"
          ],
          "category": "synthetic-fixture",
          "effortHours": {
            "optimistic": 20,
            "expected": 30,
            "pessimistic": 45
          },
          "aiSuitability": 0.6,
          "requiredSkills": [
            "synthetic-fixture"
          ],
          "securitySensitivity": "none",
          "dependencies": []
        },
        {
          "id": "SRE-409",
          "taskRefs": [
            "SRE-409"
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
          "id": "SRE-410",
          "taskRefs": [
            "SRE-410"
          ],
          "category": "synthetic-fixture",
          "effortHours": {
            "optimistic": 20,
            "expected": 30,
            "pessimistic": 45
          },
          "aiSuitability": 0.6,
          "requiredSkills": [
            "synthetic-fixture"
          ],
          "securitySensitivity": "none",
          "dependencies": []
        },
        {
          "id": "SRE-411",
          "taskRefs": [
            "SRE-411"
          ],
          "category": "synthetic-fixture",
          "effortHours": {
            "optimistic": 20,
            "expected": 30,
            "pessimistic": 45
          },
          "aiSuitability": 0.6,
          "requiredSkills": [
            "synthetic-fixture"
          ],
          "securitySensitivity": "none",
          "dependencies": [
            "SRE-407"
          ]
        },
        {
          "id": "SRE-412",
          "taskRefs": [
            "SRE-412"
          ],
          "category": "infra",
          "effortHours": {
            "optimistic": 20,
            "expected": 30,
            "pessimistic": 45
          },
          "aiSuitability": 0.6,
          "requiredSkills": [
            "infra",
            "synthetic-fixture"
          ],
          "securitySensitivity": "none",
          "dependencies": []
        },
        {
          "id": "SRE-413",
          "taskRefs": [
            "SRE-413"
          ],
          "category": "security",
          "effortHours": {
            "optimistic": 32,
            "expected": 48,
            "pessimistic": 72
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
          "id": "SRE-414",
          "taskRefs": [
            "SRE-414"
          ],
          "category": "synthetic-fixture",
          "effortHours": {
            "optimistic": 12,
            "expected": 18,
            "pessimistic": 27
          },
          "aiSuitability": 0.6,
          "requiredSkills": [
            "synthetic-fixture"
          ],
          "securitySensitivity": "none",
          "dependencies": []
        },
        {
          "id": "SRE-415",
          "taskRefs": [
            "SRE-415"
          ],
          "category": "synthetic-fixture",
          "effortHours": {
            "optimistic": 12,
            "expected": 18,
            "pessimistic": 27
          },
          "aiSuitability": 0.6,
          "requiredSkills": [
            "synthetic-fixture"
          ],
          "securitySensitivity": "none",
          "dependencies": []
        },
        {
          "id": "SRE-416",
          "taskRefs": [
            "SRE-416"
          ],
          "category": "synthetic-fixture",
          "effortHours": {
            "optimistic": 12,
            "expected": 18,
            "pessimistic": 27
          },
          "aiSuitability": 0.6,
          "requiredSkills": [
            "synthetic-fixture"
          ],
          "securitySensitivity": "none",
          "dependencies": []
        },
        {
          "id": "SRE-417",
          "taskRefs": [
            "SRE-417"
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
          "id": "SRE-418",
          "taskRefs": [
            "SRE-418"
          ],
          "category": "synthetic-fixture",
          "effortHours": {
            "optimistic": 12,
            "expected": 18,
            "pessimistic": 27
          },
          "aiSuitability": 0.6,
          "requiredSkills": [
            "synthetic-fixture"
          ],
          "securitySensitivity": "none",
          "dependencies": []
        },
        {
          "id": "SRE-419",
          "taskRefs": [
            "SRE-419"
          ],
          "category": "synthetic-fixture",
          "effortHours": {
            "optimistic": 20,
            "expected": 30,
            "pessimistic": 45
          },
          "aiSuitability": 0.6,
          "requiredSkills": [
            "synthetic-fixture"
          ],
          "securitySensitivity": "none",
          "dependencies": []
        },
        {
          "id": "SRE-420",
          "taskRefs": [
            "SRE-420"
          ],
          "category": "synthetic-fixture",
          "effortHours": {
            "optimistic": 32,
            "expected": 48,
            "pessimistic": 72
          },
          "aiSuitability": 0.6,
          "requiredSkills": [
            "synthetic-fixture"
          ],
          "securitySensitivity": "none",
          "dependencies": []
        },
        {
          "id": "SRE-421",
          "taskRefs": [
            "SRE-421"
          ],
          "category": "security",
          "effortHours": {
            "optimistic": 20,
            "expected": 30,
            "pessimistic": 45
          },
          "aiSuitability": 0.1,
          "requiredSkills": [
            "security",
            "synthetic-fixture"
          ],
          "securitySensitivity": "high",
          "dependencies": [
            "SRE-406"
          ]
        },
        {
          "id": "SRE-422",
          "taskRefs": [
            "SRE-422"
          ],
          "category": "synthetic-fixture",
          "effortHours": {
            "optimistic": 12,
            "expected": 18,
            "pessimistic": 27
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
          "packetId": "SRE-401",
          "resourceRef": "ai-coding-agents",
          "share": 1,
          "executionMode": "ai_generation"
        },
        {
          "packetId": "SRE-402",
          "resourceRef": "platform-engineers",
          "share": 1,
          "executionMode": "human"
        },
        {
          "packetId": "SRE-403",
          "resourceRef": "ai-coding-agents",
          "share": 1,
          "executionMode": "ai_generation"
        },
        {
          "packetId": "SRE-404",
          "resourceRef": "ai-coding-agents",
          "share": 1,
          "executionMode": "ai_generation"
        },
        {
          "packetId": "SRE-405",
          "resourceRef": "ai-coding-agents",
          "share": 1,
          "executionMode": "ai_generation"
        },
        {
          "packetId": "SRE-406",
          "resourceRef": "ai-coding-agents",
          "share": 1,
          "executionMode": "ai_generation"
        },
        {
          "packetId": "SRE-407",
          "resourceRef": "ai-coding-agents",
          "share": 1,
          "executionMode": "ai_generation"
        },
        {
          "packetId": "SRE-408",
          "resourceRef": "ai-coding-agents",
          "share": 1,
          "executionMode": "ai_generation"
        },
        {
          "packetId": "SRE-409",
          "resourceRef": "ai-coding-agents",
          "share": 1,
          "executionMode": "ai_generation"
        },
        {
          "packetId": "SRE-410",
          "resourceRef": "ai-coding-agents",
          "share": 1,
          "executionMode": "ai_generation"
        },
        {
          "packetId": "SRE-411",
          "resourceRef": "ai-coding-agents",
          "share": 1,
          "executionMode": "ai_generation"
        },
        {
          "packetId": "SRE-412",
          "resourceRef": "ai-coding-agents",
          "share": 1,
          "executionMode": "ai_generation"
        },
        {
          "packetId": "SRE-413",
          "resourceRef": "platform-engineers",
          "share": 1,
          "executionMode": "human"
        },
        {
          "packetId": "SRE-414",
          "resourceRef": "ai-coding-agents",
          "share": 1,
          "executionMode": "ai_generation"
        },
        {
          "packetId": "SRE-415",
          "resourceRef": "ai-coding-agents",
          "share": 1,
          "executionMode": "ai_generation"
        },
        {
          "packetId": "SRE-416",
          "resourceRef": "ai-coding-agents",
          "share": 1,
          "executionMode": "ai_generation"
        },
        {
          "packetId": "SRE-417",
          "resourceRef": "ai-coding-agents",
          "share": 1,
          "executionMode": "ai_generation"
        },
        {
          "packetId": "SRE-418",
          "resourceRef": "ai-coding-agents",
          "share": 1,
          "executionMode": "ai_generation"
        },
        {
          "packetId": "SRE-419",
          "resourceRef": "ai-coding-agents",
          "share": 1,
          "executionMode": "ai_generation"
        },
        {
          "packetId": "SRE-420",
          "resourceRef": "ai-coding-agents",
          "share": 1,
          "executionMode": "ai_generation"
        },
        {
          "packetId": "SRE-421",
          "resourceRef": "platform-engineers",
          "share": 1,
          "executionMode": "human"
        },
        {
          "packetId": "SRE-422",
          "resourceRef": "ai-coding-agents",
          "share": 1,
          "executionMode": "ai_generation"
        }
      ],
      "reviewChains": {
        "SRE-401": [
          {
            "resourceRef": "staff-sre-sole-approver-",
            "hours": {
              "optimistic": 3.2,
              "expected": 4.800000000000001,
              "pessimistic": 7.2
            },
            "kind": "code_review"
          }
        ],
        "SRE-402": [
          {
            "resourceRef": "staff-sre-sole-approver-",
            "hours": {
              "optimistic": 3.2,
              "expected": 4.800000000000001,
              "pessimistic": 7.2
            },
            "kind": "code_review"
          }
        ],
        "SRE-403": [
          {
            "resourceRef": "staff-sre-sole-approver-",
            "hours": {
              "optimistic": 1.2000000000000002,
              "expected": 2,
              "pessimistic": 4
            },
            "kind": "code_review"
          }
        ],
        "SRE-404": [
          {
            "resourceRef": "staff-sre-sole-approver-",
            "hours": {
              "optimistic": 3.2,
              "expected": 4.800000000000001,
              "pessimistic": 7.2
            },
            "kind": "code_review"
          }
        ],
        "SRE-405": [
          {
            "resourceRef": "staff-sre-sole-approver-",
            "hours": {
              "optimistic": 3.2,
              "expected": 4.800000000000001,
              "pessimistic": 7.2
            },
            "kind": "code_review"
          }
        ],
        "SRE-406": [
          {
            "resourceRef": "staff-sre-sole-approver-",
            "hours": {
              "optimistic": 3.2,
              "expected": 4.800000000000001,
              "pessimistic": 7.2
            },
            "kind": "code_review"
          }
        ],
        "SRE-407": [
          {
            "resourceRef": "staff-sre-sole-approver-",
            "hours": {
              "optimistic": 2,
              "expected": 3,
              "pessimistic": 4.5
            },
            "kind": "code_review"
          }
        ],
        "SRE-408": [
          {
            "resourceRef": "staff-sre-sole-approver-",
            "hours": {
              "optimistic": 2,
              "expected": 3,
              "pessimistic": 4.5
            },
            "kind": "code_review"
          }
        ],
        "SRE-409": [
          {
            "resourceRef": "staff-sre-sole-approver-",
            "hours": {
              "optimistic": 1.6,
              "expected": 3.2,
              "pessimistic": 6.4
            },
            "kind": "code_review"
          }
        ],
        "SRE-410": [
          {
            "resourceRef": "staff-sre-sole-approver-",
            "hours": {
              "optimistic": 2,
              "expected": 3,
              "pessimistic": 4.5
            },
            "kind": "code_review"
          }
        ],
        "SRE-411": [
          {
            "resourceRef": "staff-sre-sole-approver-",
            "hours": {
              "optimistic": 2,
              "expected": 3,
              "pessimistic": 4.5
            },
            "kind": "code_review"
          }
        ],
        "SRE-412": [
          {
            "resourceRef": "staff-sre-sole-approver-",
            "hours": {
              "optimistic": 2,
              "expected": 3,
              "pessimistic": 4.5
            },
            "kind": "code_review"
          }
        ],
        "SRE-413": [
          {
            "resourceRef": "staff-sre-sole-approver-",
            "hours": {
              "optimistic": 3.2,
              "expected": 4.800000000000001,
              "pessimistic": 7.2
            },
            "kind": "code_review"
          }
        ],
        "SRE-414": [
          {
            "resourceRef": "staff-sre-sole-approver-",
            "hours": {
              "optimistic": 1.2000000000000002,
              "expected": 2,
              "pessimistic": 4
            },
            "kind": "code_review"
          }
        ],
        "SRE-415": [
          {
            "resourceRef": "staff-sre-sole-approver-",
            "hours": {
              "optimistic": 1.2000000000000002,
              "expected": 2,
              "pessimistic": 4
            },
            "kind": "code_review"
          }
        ],
        "SRE-416": [
          {
            "resourceRef": "staff-sre-sole-approver-",
            "hours": {
              "optimistic": 1.2000000000000002,
              "expected": 2,
              "pessimistic": 4
            },
            "kind": "code_review"
          }
        ],
        "SRE-417": [
          {
            "resourceRef": "staff-sre-sole-approver-",
            "hours": {
              "optimistic": 1.6,
              "expected": 3.2,
              "pessimistic": 6.4
            },
            "kind": "code_review"
          }
        ],
        "SRE-418": [
          {
            "resourceRef": "staff-sre-sole-approver-",
            "hours": {
              "optimistic": 1.2000000000000002,
              "expected": 2,
              "pessimistic": 4
            },
            "kind": "code_review"
          }
        ],
        "SRE-419": [
          {
            "resourceRef": "staff-sre-sole-approver-",
            "hours": {
              "optimistic": 2,
              "expected": 3,
              "pessimistic": 4.5
            },
            "kind": "code_review"
          }
        ],
        "SRE-420": [
          {
            "resourceRef": "staff-sre-sole-approver-",
            "hours": {
              "optimistic": 3.2,
              "expected": 4.800000000000001,
              "pessimistic": 7.2
            },
            "kind": "code_review"
          }
        ],
        "SRE-421": [
          {
            "resourceRef": "staff-sre-sole-approver-",
            "hours": {
              "optimistic": 2,
              "expected": 3,
              "pessimistic": 4.5
            },
            "kind": "code_review"
          }
        ],
        "SRE-422": [
          {
            "resourceRef": "staff-sre-sole-approver-",
            "hours": {
              "optimistic": 1.2000000000000002,
              "expected": 2,
              "pessimistic": 4
            },
            "kind": "code_review"
          }
        ]
      },
      "mentorships": [],
      "cost": {
        "labor": {
          "optimistic": 6048,
          "expected": 10710,
          "pessimistic": 18900
        },
        "ai": {
          "optimistic": 93.77,
          "expected": 144.56,
          "pessimistic": 224.65
        },
        "mentor": {
          "optimistic": 0,
          "expected": 0,
          "pessimistic": 0
        },
        "reviewer": {
          "optimistic": 5616,
          "expected": 10220,
          "pessimistic": 19585.5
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
          "optimistic": 48.6,
          "expected": 75.43,
          "pessimistic": 121.33
        },
        "rework": {
          "optimistic": 2814.91,
          "expected": 5053.86,
          "pessimistic": 9217.8
        },
        "total": {
          "optimistic": 14621.28,
          "expected": 26203.85,
          "pessimistic": 48049.28
        },
        "assumptions": [
          "AI cost for SRE-401: 30k in / 15k out tokens per effort hour, retry factor 1.16 from model reliability 0.86.",
          "AI cost for SRE-403: 30k in / 15k out tokens per effort hour, retry factor 1.16 from model reliability 0.86.",
          "AI cost for SRE-404: 30k in / 15k out tokens per effort hour, retry factor 1.16 from model reliability 0.86.",
          "AI cost for SRE-405: 30k in / 15k out tokens per effort hour, retry factor 1.16 from model reliability 0.86.",
          "AI cost for SRE-406: 30k in / 15k out tokens per effort hour, retry factor 1.16 from model reliability 0.86.",
          "AI cost for SRE-407: 30k in / 15k out tokens per effort hour, retry factor 1.16 from model reliability 0.86.",
          "AI cost for SRE-408: 30k in / 15k out tokens per effort hour, retry factor 1.16 from model reliability 0.86.",
          "AI cost for SRE-409: 30k in / 15k out tokens per effort hour, retry factor 1.16 from model reliability 0.86.",
          "AI cost for SRE-410: 30k in / 15k out tokens per effort hour, retry factor 1.16 from model reliability 0.86.",
          "AI cost for SRE-411: 30k in / 15k out tokens per effort hour, retry factor 1.16 from model reliability 0.86.",
          "AI cost for SRE-412: 30k in / 15k out tokens per effort hour, retry factor 1.16 from model reliability 0.86.",
          "AI cost for SRE-414: 30k in / 15k out tokens per effort hour, retry factor 1.16 from model reliability 0.86.",
          "AI cost for SRE-415: 30k in / 15k out tokens per effort hour, retry factor 1.16 from model reliability 0.86.",
          "AI cost for SRE-416: 30k in / 15k out tokens per effort hour, retry factor 1.16 from model reliability 0.86.",
          "AI cost for SRE-417: 30k in / 15k out tokens per effort hour, retry factor 1.16 from model reliability 0.86.",
          "AI cost for SRE-418: 30k in / 15k out tokens per effort hour, retry factor 1.16 from model reliability 0.86.",
          "AI cost for SRE-419: 30k in / 15k out tokens per effort hour, retry factor 1.16 from model reliability 0.86.",
          "AI cost for SRE-420: 30k in / 15k out tokens per effort hour, retry factor 1.16 from model reliability 0.86.",
          "AI cost for SRE-422: 30k in / 15k out tokens per effort hour, retry factor 1.16 from model reliability 0.86.",
          "Rework of AI-generated work is priced at the human fix rate (reviewer rate, else fallback), not token rates: humans diagnose and fix agent output.",
          "Coordination overhead: k=0.05 across 2 people at avg $113/h."
        ],
        "warnings": []
      },
      "durationWeeks": {
        "optimistic": 8.64,
        "expected": 13.41,
        "pessimistic": 21.57
      },
      "schedule": [
        {
          "packetId": "SRE-401",
          "startWeek": 0,
          "finishWeek": 1.06,
          "slackWeeks": 2.15,
          "onCriticalPath": false,
          "waitedForResources": false
        },
        {
          "packetId": "SRE-402",
          "startWeek": 0,
          "finishWeek": 2.64,
          "slackWeeks": 10.76,
          "onCriticalPath": false,
          "waitedForResources": false
        },
        {
          "packetId": "SRE-403",
          "startWeek": 0.3,
          "finishWeek": 2.96,
          "slackWeeks": 10.45,
          "onCriticalPath": false,
          "waitedForResources": true
        },
        {
          "packetId": "SRE-404",
          "startWeek": 0.41,
          "finishWeek": 3.72,
          "slackWeeks": 9.68,
          "onCriticalPath": false,
          "waitedForResources": true
        },
        {
          "packetId": "SRE-405",
          "startWeek": 0.71,
          "finishWeek": 4.49,
          "slackWeeks": 8.92,
          "onCriticalPath": false,
          "waitedForResources": true
        },
        {
          "packetId": "SRE-407",
          "startWeek": 1.01,
          "finishWeek": 4.96,
          "slackWeeks": 0,
          "onCriticalPath": true,
          "waitedForResources": true
        },
        {
          "packetId": "SRE-408",
          "startWeek": 1.2,
          "finishWeek": 5.44,
          "slackWeeks": 7.97,
          "onCriticalPath": false,
          "waitedForResources": true
        },
        {
          "packetId": "SRE-409",
          "startWeek": 1.39,
          "finishWeek": 5.95,
          "slackWeeks": 7.46,
          "onCriticalPath": false,
          "waitedForResources": true
        },
        {
          "packetId": "SRE-410",
          "startWeek": 1.59,
          "finishWeek": 6.42,
          "slackWeeks": 6.99,
          "onCriticalPath": false,
          "waitedForResources": true
        },
        {
          "packetId": "SRE-412",
          "startWeek": 1.78,
          "finishWeek": 6.9,
          "slackWeeks": 6.51,
          "onCriticalPath": false,
          "waitedForResources": true
        },
        {
          "packetId": "SRE-413",
          "startWeek": 1.88,
          "finishWeek": 7.66,
          "slackWeeks": 5.75,
          "onCriticalPath": false,
          "waitedForResources": true
        },
        {
          "packetId": "SRE-414",
          "startWeek": 1.96,
          "finishWeek": 7.98,
          "slackWeeks": 5.43,
          "onCriticalPath": false,
          "waitedForResources": true
        },
        {
          "packetId": "SRE-415",
          "startWeek": 2.07,
          "finishWeek": 8.3,
          "slackWeeks": 5.11,
          "onCriticalPath": false,
          "waitedForResources": true
        },
        {
          "packetId": "SRE-416",
          "startWeek": 2.19,
          "finishWeek": 8.61,
          "slackWeeks": 4.8,
          "onCriticalPath": false,
          "waitedForResources": true
        },
        {
          "packetId": "SRE-417",
          "startWeek": 2.3,
          "finishWeek": 9.12,
          "slackWeeks": 4.29,
          "onCriticalPath": false,
          "waitedForResources": true
        },
        {
          "packetId": "SRE-418",
          "startWeek": 2.5,
          "finishWeek": 9.44,
          "slackWeeks": 3.97,
          "onCriticalPath": false,
          "waitedForResources": true
        },
        {
          "packetId": "SRE-419",
          "startWeek": 2.61,
          "finishWeek": 9.91,
          "slackWeeks": 3.49,
          "onCriticalPath": false,
          "waitedForResources": true
        },
        {
          "packetId": "SRE-420",
          "startWeek": 2.8,
          "finishWeek": 10.68,
          "slackWeeks": 2.73,
          "onCriticalPath": false,
          "waitedForResources": true
        },
        {
          "packetId": "SRE-422",
          "startWeek": 3.1,
          "finishWeek": 10.99,
          "slackWeeks": 2.41,
          "onCriticalPath": false,
          "waitedForResources": true
        },
        {
          "packetId": "SRE-406",
          "startWeek": 3.21,
          "finishWeek": 11.76,
          "slackWeeks": 0,
          "onCriticalPath": true,
          "waitedForResources": true
        },
        {
          "packetId": "SRE-411",
          "startWeek": 4.96,
          "finishWeek": 12.23,
          "slackWeeks": 1.18,
          "onCriticalPath": false,
          "waitedForResources": false
        },
        {
          "packetId": "SRE-421",
          "startWeek": 11.76,
          "finishWeek": 13.41,
          "slackWeeks": 0,
          "onCriticalPath": true,
          "waitedForResources": false
        }
      ],
      "criticalPath": [
        "SRE-407",
        "SRE-406",
        "SRE-421"
      ],
      "risk": 0.329,
      "confidence": 0.627,
      "paretoOptimal": false,
      "dominatedBy": [],
      "tags": [],
      "requiresHumanReview": true,
      "reviewReasons": [
        "Plan allocates people to work; final personnel decisions remain human-controlled."
      ],
      "rejectionReasons": [
        {
          "code": "DEADLINE_EXCEEDED",
          "message": "Expected duration 13.41 weeks exceeds the 11-week deadline.",
          "bindingConstraint": "deadline"
        }
      ],
      "warnings": [
        "Timeline is reviewer-bound, not effort-bound: review capacity delays packets more than execution does. The plan stays feasible — the schedule stretches to fit review capacity."
      ]
    },
    {
      "id": "balanced_hybrid@1",
      "templateId": "balanced_hybrid",
      "label": "Split execution: AI-suitable share to agents, rest to engineers",
      "scopePct": 1,
      "aiModelId": "anthropic/claude-sonnet-5",
      "resources": [
        {
          "ref": "ai-coding-agents",
          "label": "AI coding agents",
          "type": "ai_agent",
          "level": "na",
          "quantity": 2
        },
        {
          "ref": "platform-engineers",
          "label": "Platform engineers",
          "type": "engineer",
          "level": "mid",
          "quantity": 3
        },
        {
          "ref": "staff-sre-sole-approver-",
          "label": "Staff SRE (sole approver)",
          "type": "engineer",
          "level": "staff",
          "quantity": 1
        }
      ],
      "packets": [
        {
          "id": "SRE-401",
          "taskRefs": [
            "SRE-401"
          ],
          "category": "infra",
          "effortHours": {
            "optimistic": 32,
            "expected": 48,
            "pessimistic": 72
          },
          "aiSuitability": 0.6,
          "requiredSkills": [
            "infra",
            "synthetic-fixture"
          ],
          "securitySensitivity": "none",
          "dependencies": []
        },
        {
          "id": "SRE-402",
          "taskRefs": [
            "SRE-402"
          ],
          "category": "infra",
          "effortHours": {
            "optimistic": 32,
            "expected": 48,
            "pessimistic": 72
          },
          "aiSuitability": 0.1,
          "requiredSkills": [
            "infra",
            "security",
            "synthetic-fixture"
          ],
          "securitySensitivity": "high",
          "dependencies": []
        },
        {
          "id": "SRE-403",
          "taskRefs": [
            "SRE-403"
          ],
          "category": "synthetic-fixture",
          "effortHours": {
            "optimistic": 12,
            "expected": 18,
            "pessimistic": 27
          },
          "aiSuitability": 0.6,
          "requiredSkills": [
            "synthetic-fixture"
          ],
          "securitySensitivity": "none",
          "dependencies": []
        },
        {
          "id": "SRE-404",
          "taskRefs": [
            "SRE-404"
          ],
          "category": "synthetic-fixture",
          "effortHours": {
            "optimistic": 32,
            "expected": 48,
            "pessimistic": 72
          },
          "aiSuitability": 0.6,
          "requiredSkills": [
            "synthetic-fixture"
          ],
          "securitySensitivity": "none",
          "dependencies": []
        },
        {
          "id": "SRE-405",
          "taskRefs": [
            "SRE-405"
          ],
          "category": "infra",
          "effortHours": {
            "optimistic": 32,
            "expected": 48,
            "pessimistic": 72
          },
          "aiSuitability": 0.6,
          "requiredSkills": [
            "infra",
            "synthetic-fixture"
          ],
          "securitySensitivity": "none",
          "dependencies": []
        },
        {
          "id": "SRE-406",
          "taskRefs": [
            "SRE-406"
          ],
          "category": "infra",
          "effortHours": {
            "optimistic": 32,
            "expected": 48,
            "pessimistic": 72
          },
          "aiSuitability": 0.6,
          "requiredSkills": [
            "infra",
            "synthetic-fixture"
          ],
          "securitySensitivity": "none",
          "dependencies": [
            "SRE-401"
          ]
        },
        {
          "id": "SRE-407",
          "taskRefs": [
            "SRE-407"
          ],
          "category": "synthetic-fixture",
          "effortHours": {
            "optimistic": 20,
            "expected": 30,
            "pessimistic": 45
          },
          "aiSuitability": 0.6,
          "requiredSkills": [
            "synthetic-fixture"
          ],
          "securitySensitivity": "none",
          "dependencies": []
        },
        {
          "id": "SRE-408",
          "taskRefs": [
            "SRE-408"
          ],
          "category": "synthetic-fixture",
          "effortHours": {
            "optimistic": 20,
            "expected": 30,
            "pessimistic": 45
          },
          "aiSuitability": 0.6,
          "requiredSkills": [
            "synthetic-fixture"
          ],
          "securitySensitivity": "none",
          "dependencies": []
        },
        {
          "id": "SRE-409",
          "taskRefs": [
            "SRE-409"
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
          "id": "SRE-410",
          "taskRefs": [
            "SRE-410"
          ],
          "category": "synthetic-fixture",
          "effortHours": {
            "optimistic": 20,
            "expected": 30,
            "pessimistic": 45
          },
          "aiSuitability": 0.6,
          "requiredSkills": [
            "synthetic-fixture"
          ],
          "securitySensitivity": "none",
          "dependencies": []
        },
        {
          "id": "SRE-411",
          "taskRefs": [
            "SRE-411"
          ],
          "category": "synthetic-fixture",
          "effortHours": {
            "optimistic": 20,
            "expected": 30,
            "pessimistic": 45
          },
          "aiSuitability": 0.6,
          "requiredSkills": [
            "synthetic-fixture"
          ],
          "securitySensitivity": "none",
          "dependencies": [
            "SRE-407"
          ]
        },
        {
          "id": "SRE-412",
          "taskRefs": [
            "SRE-412"
          ],
          "category": "infra",
          "effortHours": {
            "optimistic": 20,
            "expected": 30,
            "pessimistic": 45
          },
          "aiSuitability": 0.6,
          "requiredSkills": [
            "infra",
            "synthetic-fixture"
          ],
          "securitySensitivity": "none",
          "dependencies": []
        },
        {
          "id": "SRE-413",
          "taskRefs": [
            "SRE-413"
          ],
          "category": "security",
          "effortHours": {
            "optimistic": 32,
            "expected": 48,
            "pessimistic": 72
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
          "id": "SRE-414",
          "taskRefs": [
            "SRE-414"
          ],
          "category": "synthetic-fixture",
          "effortHours": {
            "optimistic": 12,
            "expected": 18,
            "pessimistic": 27
          },
          "aiSuitability": 0.6,
          "requiredSkills": [
            "synthetic-fixture"
          ],
          "securitySensitivity": "none",
          "dependencies": []
        },
        {
          "id": "SRE-415",
          "taskRefs": [
            "SRE-415"
          ],
          "category": "synthetic-fixture",
          "effortHours": {
            "optimistic": 12,
            "expected": 18,
            "pessimistic": 27
          },
          "aiSuitability": 0.6,
          "requiredSkills": [
            "synthetic-fixture"
          ],
          "securitySensitivity": "none",
          "dependencies": []
        },
        {
          "id": "SRE-416",
          "taskRefs": [
            "SRE-416"
          ],
          "category": "synthetic-fixture",
          "effortHours": {
            "optimistic": 12,
            "expected": 18,
            "pessimistic": 27
          },
          "aiSuitability": 0.6,
          "requiredSkills": [
            "synthetic-fixture"
          ],
          "securitySensitivity": "none",
          "dependencies": []
        },
        {
          "id": "SRE-417",
          "taskRefs": [
            "SRE-417"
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
          "id": "SRE-418",
          "taskRefs": [
            "SRE-418"
          ],
          "category": "synthetic-fixture",
          "effortHours": {
            "optimistic": 12,
            "expected": 18,
            "pessimistic": 27
          },
          "aiSuitability": 0.6,
          "requiredSkills": [
            "synthetic-fixture"
          ],
          "securitySensitivity": "none",
          "dependencies": []
        },
        {
          "id": "SRE-419",
          "taskRefs": [
            "SRE-419"
          ],
          "category": "synthetic-fixture",
          "effortHours": {
            "optimistic": 20,
            "expected": 30,
            "pessimistic": 45
          },
          "aiSuitability": 0.6,
          "requiredSkills": [
            "synthetic-fixture"
          ],
          "securitySensitivity": "none",
          "dependencies": []
        },
        {
          "id": "SRE-420",
          "taskRefs": [
            "SRE-420"
          ],
          "category": "synthetic-fixture",
          "effortHours": {
            "optimistic": 32,
            "expected": 48,
            "pessimistic": 72
          },
          "aiSuitability": 0.6,
          "requiredSkills": [
            "synthetic-fixture"
          ],
          "securitySensitivity": "none",
          "dependencies": []
        },
        {
          "id": "SRE-421",
          "taskRefs": [
            "SRE-421"
          ],
          "category": "security",
          "effortHours": {
            "optimistic": 20,
            "expected": 30,
            "pessimistic": 45
          },
          "aiSuitability": 0.1,
          "requiredSkills": [
            "security",
            "synthetic-fixture"
          ],
          "securitySensitivity": "high",
          "dependencies": [
            "SRE-406"
          ]
        },
        {
          "id": "SRE-422",
          "taskRefs": [
            "SRE-422"
          ],
          "category": "synthetic-fixture",
          "effortHours": {
            "optimistic": 12,
            "expected": 18,
            "pessimistic": 27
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
          "packetId": "SRE-401",
          "resourceRef": "ai-coding-agents",
          "share": 0.6,
          "executionMode": "ai_generation"
        },
        {
          "packetId": "SRE-401",
          "resourceRef": "platform-engineers",
          "share": 0.4,
          "executionMode": "human"
        },
        {
          "packetId": "SRE-402",
          "resourceRef": "platform-engineers",
          "share": 1,
          "executionMode": "human"
        },
        {
          "packetId": "SRE-403",
          "resourceRef": "ai-coding-agents",
          "share": 0.6,
          "executionMode": "ai_generation"
        },
        {
          "packetId": "SRE-403",
          "resourceRef": "platform-engineers",
          "share": 0.4,
          "executionMode": "human"
        },
        {
          "packetId": "SRE-404",
          "resourceRef": "ai-coding-agents",
          "share": 0.6,
          "executionMode": "ai_generation"
        },
        {
          "packetId": "SRE-404",
          "resourceRef": "platform-engineers",
          "share": 0.4,
          "executionMode": "human"
        },
        {
          "packetId": "SRE-405",
          "resourceRef": "ai-coding-agents",
          "share": 0.6,
          "executionMode": "ai_generation"
        },
        {
          "packetId": "SRE-405",
          "resourceRef": "platform-engineers",
          "share": 0.4,
          "executionMode": "human"
        },
        {
          "packetId": "SRE-406",
          "resourceRef": "ai-coding-agents",
          "share": 0.6,
          "executionMode": "ai_generation"
        },
        {
          "packetId": "SRE-406",
          "resourceRef": "platform-engineers",
          "share": 0.4,
          "executionMode": "human"
        },
        {
          "packetId": "SRE-407",
          "resourceRef": "ai-coding-agents",
          "share": 0.6,
          "executionMode": "ai_generation"
        },
        {
          "packetId": "SRE-407",
          "resourceRef": "platform-engineers",
          "share": 0.4,
          "executionMode": "human"
        },
        {
          "packetId": "SRE-408",
          "resourceRef": "ai-coding-agents",
          "share": 0.6,
          "executionMode": "ai_generation"
        },
        {
          "packetId": "SRE-408",
          "resourceRef": "platform-engineers",
          "share": 0.4,
          "executionMode": "human"
        },
        {
          "packetId": "SRE-409",
          "resourceRef": "ai-coding-agents",
          "share": 0.6,
          "executionMode": "ai_generation"
        },
        {
          "packetId": "SRE-409",
          "resourceRef": "platform-engineers",
          "share": 0.4,
          "executionMode": "human"
        },
        {
          "packetId": "SRE-410",
          "resourceRef": "ai-coding-agents",
          "share": 0.6,
          "executionMode": "ai_generation"
        },
        {
          "packetId": "SRE-410",
          "resourceRef": "platform-engineers",
          "share": 0.4,
          "executionMode": "human"
        },
        {
          "packetId": "SRE-411",
          "resourceRef": "ai-coding-agents",
          "share": 0.6,
          "executionMode": "ai_generation"
        },
        {
          "packetId": "SRE-411",
          "resourceRef": "platform-engineers",
          "share": 0.4,
          "executionMode": "human"
        },
        {
          "packetId": "SRE-412",
          "resourceRef": "ai-coding-agents",
          "share": 0.6,
          "executionMode": "ai_generation"
        },
        {
          "packetId": "SRE-412",
          "resourceRef": "platform-engineers",
          "share": 0.4,
          "executionMode": "human"
        },
        {
          "packetId": "SRE-413",
          "resourceRef": "platform-engineers",
          "share": 1,
          "executionMode": "human"
        },
        {
          "packetId": "SRE-414",
          "resourceRef": "ai-coding-agents",
          "share": 0.6,
          "executionMode": "ai_generation"
        },
        {
          "packetId": "SRE-414",
          "resourceRef": "platform-engineers",
          "share": 0.4,
          "executionMode": "human"
        },
        {
          "packetId": "SRE-415",
          "resourceRef": "ai-coding-agents",
          "share": 0.6,
          "executionMode": "ai_generation"
        },
        {
          "packetId": "SRE-415",
          "resourceRef": "platform-engineers",
          "share": 0.4,
          "executionMode": "human"
        },
        {
          "packetId": "SRE-416",
          "resourceRef": "ai-coding-agents",
          "share": 0.6,
          "executionMode": "ai_generation"
        },
        {
          "packetId": "SRE-416",
          "resourceRef": "platform-engineers",
          "share": 0.4,
          "executionMode": "human"
        },
        {
          "packetId": "SRE-417",
          "resourceRef": "ai-coding-agents",
          "share": 0.6,
          "executionMode": "ai_generation"
        },
        {
          "packetId": "SRE-417",
          "resourceRef": "platform-engineers",
          "share": 0.4,
          "executionMode": "human"
        },
        {
          "packetId": "SRE-418",
          "resourceRef": "ai-coding-agents",
          "share": 0.6,
          "executionMode": "ai_generation"
        },
        {
          "packetId": "SRE-418",
          "resourceRef": "platform-engineers",
          "share": 0.4,
          "executionMode": "human"
        },
        {
          "packetId": "SRE-419",
          "resourceRef": "ai-coding-agents",
          "share": 0.6,
          "executionMode": "ai_generation"
        },
        {
          "packetId": "SRE-419",
          "resourceRef": "platform-engineers",
          "share": 0.4,
          "executionMode": "human"
        },
        {
          "packetId": "SRE-420",
          "resourceRef": "ai-coding-agents",
          "share": 0.6,
          "executionMode": "ai_generation"
        },
        {
          "packetId": "SRE-420",
          "resourceRef": "platform-engineers",
          "share": 0.4,
          "executionMode": "human"
        },
        {
          "packetId": "SRE-421",
          "resourceRef": "platform-engineers",
          "share": 1,
          "executionMode": "human"
        },
        {
          "packetId": "SRE-422",
          "resourceRef": "ai-coding-agents",
          "share": 0.6,
          "executionMode": "ai_generation"
        },
        {
          "packetId": "SRE-422",
          "resourceRef": "platform-engineers",
          "share": 0.4,
          "executionMode": "human"
        }
      ],
      "reviewChains": {
        "SRE-401": [
          {
            "resourceRef": "staff-sre-sole-approver-",
            "hours": {
              "optimistic": 3.2,
              "expected": 4.800000000000001,
              "pessimistic": 7.2
            },
            "kind": "code_review"
          }
        ],
        "SRE-402": [
          {
            "resourceRef": "staff-sre-sole-approver-",
            "hours": {
              "optimistic": 3.2,
              "expected": 4.800000000000001,
              "pessimistic": 7.2
            },
            "kind": "code_review"
          }
        ],
        "SRE-403": [
          {
            "resourceRef": "staff-sre-sole-approver-",
            "hours": {
              "optimistic": 1.2000000000000002,
              "expected": 2,
              "pessimistic": 4
            },
            "kind": "code_review"
          }
        ],
        "SRE-404": [
          {
            "resourceRef": "staff-sre-sole-approver-",
            "hours": {
              "optimistic": 3.2,
              "expected": 4.800000000000001,
              "pessimistic": 7.2
            },
            "kind": "code_review"
          }
        ],
        "SRE-405": [
          {
            "resourceRef": "staff-sre-sole-approver-",
            "hours": {
              "optimistic": 3.2,
              "expected": 4.800000000000001,
              "pessimistic": 7.2
            },
            "kind": "code_review"
          }
        ],
        "SRE-406": [
          {
            "resourceRef": "staff-sre-sole-approver-",
            "hours": {
              "optimistic": 3.2,
              "expected": 4.800000000000001,
              "pessimistic": 7.2
            },
            "kind": "code_review"
          }
        ],
        "SRE-407": [
          {
            "resourceRef": "staff-sre-sole-approver-",
            "hours": {
              "optimistic": 2,
              "expected": 3,
              "pessimistic": 4.5
            },
            "kind": "code_review"
          }
        ],
        "SRE-408": [
          {
            "resourceRef": "staff-sre-sole-approver-",
            "hours": {
              "optimistic": 2,
              "expected": 3,
              "pessimistic": 4.5
            },
            "kind": "code_review"
          }
        ],
        "SRE-409": [
          {
            "resourceRef": "staff-sre-sole-approver-",
            "hours": {
              "optimistic": 1.6,
              "expected": 3.2,
              "pessimistic": 6.4
            },
            "kind": "code_review"
          }
        ],
        "SRE-410": [
          {
            "resourceRef": "staff-sre-sole-approver-",
            "hours": {
              "optimistic": 2,
              "expected": 3,
              "pessimistic": 4.5
            },
            "kind": "code_review"
          }
        ],
        "SRE-411": [
          {
            "resourceRef": "staff-sre-sole-approver-",
            "hours": {
              "optimistic": 2,
              "expected": 3,
              "pessimistic": 4.5
            },
            "kind": "code_review"
          }
        ],
        "SRE-412": [
          {
            "resourceRef": "staff-sre-sole-approver-",
            "hours": {
              "optimistic": 2,
              "expected": 3,
              "pessimistic": 4.5
            },
            "kind": "code_review"
          }
        ],
        "SRE-413": [
          {
            "resourceRef": "staff-sre-sole-approver-",
            "hours": {
              "optimistic": 3.2,
              "expected": 4.800000000000001,
              "pessimistic": 7.2
            },
            "kind": "code_review"
          }
        ],
        "SRE-414": [
          {
            "resourceRef": "staff-sre-sole-approver-",
            "hours": {
              "optimistic": 1.2000000000000002,
              "expected": 2,
              "pessimistic": 4
            },
            "kind": "code_review"
          }
        ],
        "SRE-415": [
          {
            "resourceRef": "staff-sre-sole-approver-",
            "hours": {
              "optimistic": 1.2000000000000002,
              "expected": 2,
              "pessimistic": 4
            },
            "kind": "code_review"
          }
        ],
        "SRE-416": [
          {
            "resourceRef": "staff-sre-sole-approver-",
            "hours": {
              "optimistic": 1.2000000000000002,
              "expected": 2,
              "pessimistic": 4
            },
            "kind": "code_review"
          }
        ],
        "SRE-417": [
          {
            "resourceRef": "staff-sre-sole-approver-",
            "hours": {
              "optimistic": 1.6,
              "expected": 3.2,
              "pessimistic": 6.4
            },
            "kind": "code_review"
          }
        ],
        "SRE-418": [
          {
            "resourceRef": "staff-sre-sole-approver-",
            "hours": {
              "optimistic": 1.2000000000000002,
              "expected": 2,
              "pessimistic": 4
            },
            "kind": "code_review"
          }
        ],
        "SRE-419": [
          {
            "resourceRef": "staff-sre-sole-approver-",
            "hours": {
              "optimistic": 2,
              "expected": 3,
              "pessimistic": 4.5
            },
            "kind": "code_review"
          }
        ],
        "SRE-420": [
          {
            "resourceRef": "staff-sre-sole-approver-",
            "hours": {
              "optimistic": 3.2,
              "expected": 4.800000000000001,
              "pessimistic": 7.2
            },
            "kind": "code_review"
          }
        ],
        "SRE-421": [
          {
            "resourceRef": "staff-sre-sole-approver-",
            "hours": {
              "optimistic": 2,
              "expected": 3,
              "pessimistic": 4.5
            },
            "kind": "code_review"
          }
        ],
        "SRE-422": [
          {
            "resourceRef": "staff-sre-sole-approver-",
            "hours": {
              "optimistic": 1.2000000000000002,
              "expected": 2,
              "pessimistic": 4
            },
            "kind": "code_review"
          }
        ]
      },
      "mentorships": [],
      "cost": {
        "labor": {
          "optimistic": 17107.2,
          "expected": 30838,
          "pessimistic": 55700
        },
        "ai": {
          "optimistic": 56.26,
          "expected": 86.73,
          "pessimistic": 134.79
        },
        "mentor": {
          "optimistic": 0,
          "expected": 0,
          "pessimistic": 0
        },
        "reviewer": {
          "optimistic": 5616,
          "expected": 10220,
          "pessimistic": 19585.5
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
          "optimistic": 258.86,
          "expected": 403.31,
          "pessimistic": 654.08
        },
        "rework": {
          "optimistic": 2416.78,
          "expected": 4350.56,
          "pessimistic": 7926.12
        },
        "total": {
          "optimistic": 25455.1,
          "expected": 45898.6,
          "pessimistic": 84000.49
        },
        "assumptions": [
          "AI cost for SRE-401: 30k in / 15k out tokens per effort hour, retry factor 1.16 from model reliability 0.86.",
          "AI cost for SRE-403: 30k in / 15k out tokens per effort hour, retry factor 1.16 from model reliability 0.86.",
          "AI cost for SRE-404: 30k in / 15k out tokens per effort hour, retry factor 1.16 from model reliability 0.86.",
          "AI cost for SRE-405: 30k in / 15k out tokens per effort hour, retry factor 1.16 from model reliability 0.86.",
          "AI cost for SRE-406: 30k in / 15k out tokens per effort hour, retry factor 1.16 from model reliability 0.86.",
          "AI cost for SRE-407: 30k in / 15k out tokens per effort hour, retry factor 1.16 from model reliability 0.86.",
          "AI cost for SRE-408: 30k in / 15k out tokens per effort hour, retry factor 1.16 from model reliability 0.86.",
          "AI cost for SRE-409: 30k in / 15k out tokens per effort hour, retry factor 1.16 from model reliability 0.86.",
          "AI cost for SRE-410: 30k in / 15k out tokens per effort hour, retry factor 1.16 from model reliability 0.86.",
          "AI cost for SRE-411: 30k in / 15k out tokens per effort hour, retry factor 1.16 from model reliability 0.86.",
          "AI cost for SRE-412: 30k in / 15k out tokens per effort hour, retry factor 1.16 from model reliability 0.86.",
          "AI cost for SRE-414: 30k in / 15k out tokens per effort hour, retry factor 1.16 from model reliability 0.86.",
          "AI cost for SRE-415: 30k in / 15k out tokens per effort hour, retry factor 1.16 from model reliability 0.86.",
          "AI cost for SRE-416: 30k in / 15k out tokens per effort hour, retry factor 1.16 from model reliability 0.86.",
          "AI cost for SRE-417: 30k in / 15k out tokens per effort hour, retry factor 1.16 from model reliability 0.86.",
          "AI cost for SRE-418: 30k in / 15k out tokens per effort hour, retry factor 1.16 from model reliability 0.86.",
          "AI cost for SRE-419: 30k in / 15k out tokens per effort hour, retry factor 1.16 from model reliability 0.86.",
          "AI cost for SRE-420: 30k in / 15k out tokens per effort hour, retry factor 1.16 from model reliability 0.86.",
          "AI cost for SRE-422: 30k in / 15k out tokens per effort hour, retry factor 1.16 from model reliability 0.86.",
          "Rework of AI-generated work is priced at the human fix rate (reviewer rate, else fallback), not token rates: humans diagnose and fix agent output.",
          "Coordination overhead: k=0.05 across 4 people at avg $113/h."
        ],
        "warnings": []
      },
      "durationWeeks": {
        "optimistic": 7.67,
        "expected": 11.95,
        "pessimistic": 19.38
      },
      "schedule": [
        {
          "packetId": "SRE-401",
          "startWeek": 0,
          "finishWeek": 1.12,
          "slackWeeks": 3.99,
          "onCriticalPath": false,
          "waitedForResources": false
        },
        {
          "packetId": "SRE-402",
          "startWeek": 0.36,
          "finishWeek": 1.88,
          "slackWeeks": 10.06,
          "onCriticalPath": false,
          "waitedForResources": true
        },
        {
          "packetId": "SRE-403",
          "startWeek": 0.99,
          "finishWeek": 2.2,
          "slackWeeks": 9.75,
          "onCriticalPath": false,
          "waitedForResources": true
        },
        {
          "packetId": "SRE-404",
          "startWeek": 1.12,
          "finishWeek": 2.96,
          "slackWeeks": 8.98,
          "onCriticalPath": false,
          "waitedForResources": true
        },
        {
          "packetId": "SRE-405",
          "startWeek": 1.48,
          "finishWeek": 3.73,
          "slackWeeks": 8.22,
          "onCriticalPath": false,
          "waitedForResources": true
        },
        {
          "packetId": "SRE-407",
          "startWeek": 1.84,
          "finishWeek": 4.2,
          "slackWeeks": 1.27,
          "onCriticalPath": false,
          "waitedForResources": true
        },
        {
          "packetId": "SRE-408",
          "startWeek": 2.07,
          "finishWeek": 4.68,
          "slackWeeks": 7.27,
          "onCriticalPath": false,
          "waitedForResources": true
        },
        {
          "packetId": "SRE-409",
          "startWeek": 2.29,
          "finishWeek": 5.19,
          "slackWeeks": 6.76,
          "onCriticalPath": false,
          "waitedForResources": true
        },
        {
          "packetId": "SRE-410",
          "startWeek": 2.53,
          "finishWeek": 5.66,
          "slackWeeks": 6.29,
          "onCriticalPath": false,
          "waitedForResources": true
        },
        {
          "packetId": "SRE-412",
          "startWeek": 2.76,
          "finishWeek": 6.14,
          "slackWeeks": 5.81,
          "onCriticalPath": false,
          "waitedForResources": true
        },
        {
          "packetId": "SRE-413",
          "startWeek": 2.98,
          "finishWeek": 6.9,
          "slackWeeks": 5.05,
          "onCriticalPath": false,
          "waitedForResources": true
        },
        {
          "packetId": "SRE-414",
          "startWeek": 3.61,
          "finishWeek": 7.22,
          "slackWeeks": 4.73,
          "onCriticalPath": false,
          "waitedForResources": true
        },
        {
          "packetId": "SRE-415",
          "startWeek": 3.74,
          "finishWeek": 7.53,
          "slackWeeks": 4.41,
          "onCriticalPath": false,
          "waitedForResources": true
        },
        {
          "packetId": "SRE-416",
          "startWeek": 3.88,
          "finishWeek": 7.85,
          "slackWeeks": 4.1,
          "onCriticalPath": false,
          "waitedForResources": true
        },
        {
          "packetId": "SRE-417",
          "startWeek": 4.01,
          "finishWeek": 8.36,
          "slackWeeks": 3.59,
          "onCriticalPath": false,
          "waitedForResources": true
        },
        {
          "packetId": "SRE-418",
          "startWeek": 4.25,
          "finishWeek": 8.68,
          "slackWeeks": 3.27,
          "onCriticalPath": false,
          "waitedForResources": true
        },
        {
          "packetId": "SRE-419",
          "startWeek": 4.39,
          "finishWeek": 9.15,
          "slackWeeks": 2.79,
          "onCriticalPath": false,
          "waitedForResources": true
        },
        {
          "packetId": "SRE-420",
          "startWeek": 4.61,
          "finishWeek": 9.92,
          "slackWeeks": 2.03,
          "onCriticalPath": false,
          "waitedForResources": true
        },
        {
          "packetId": "SRE-422",
          "startWeek": 4.97,
          "finishWeek": 10.23,
          "slackWeeks": 1.71,
          "onCriticalPath": false,
          "waitedForResources": true
        },
        {
          "packetId": "SRE-406",
          "startWeek": 5.11,
          "finishWeek": 10.99,
          "slackWeeks": 0,
          "onCriticalPath": true,
          "waitedForResources": true
        },
        {
          "packetId": "SRE-411",
          "startWeek": 5.47,
          "finishWeek": 11.47,
          "slackWeeks": 0.48,
          "onCriticalPath": false,
          "waitedForResources": true
        },
        {
          "packetId": "SRE-421",
          "startWeek": 10.99,
          "finishWeek": 11.95,
          "slackWeeks": 0,
          "onCriticalPath": true,
          "waitedForResources": false
        }
      ],
      "criticalPath": [
        "SRE-406",
        "SRE-421"
      ],
      "risk": 0.23,
      "confidence": 0.624,
      "paretoOptimal": false,
      "dominatedBy": [],
      "tags": [],
      "requiresHumanReview": true,
      "reviewReasons": [
        "Plan allocates people to work; final personnel decisions remain human-controlled."
      ],
      "rejectionReasons": [
        {
          "code": "DEADLINE_EXCEEDED",
          "message": "Expected duration 11.95 weeks exceeds the 11-week deadline.",
          "bindingConstraint": "deadline"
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
          "ref": "platform-engineers",
          "label": "Platform engineers",
          "type": "engineer",
          "level": "mid",
          "quantity": 3
        },
        {
          "ref": "staff-sre-sole-approver-",
          "label": "Staff SRE (sole approver)",
          "type": "engineer",
          "level": "staff",
          "quantity": 1
        }
      ],
      "packets": [
        {
          "id": "SRE-401",
          "taskRefs": [
            "SRE-401"
          ],
          "category": "infra",
          "effortHours": {
            "optimistic": 32,
            "expected": 48,
            "pessimistic": 72
          },
          "aiSuitability": 0.6,
          "requiredSkills": [
            "infra",
            "synthetic-fixture"
          ],
          "securitySensitivity": "none",
          "dependencies": []
        },
        {
          "id": "SRE-402",
          "taskRefs": [
            "SRE-402"
          ],
          "category": "infra",
          "effortHours": {
            "optimistic": 32,
            "expected": 48,
            "pessimistic": 72
          },
          "aiSuitability": 0.1,
          "requiredSkills": [
            "infra",
            "security",
            "synthetic-fixture"
          ],
          "securitySensitivity": "high",
          "dependencies": []
        },
        {
          "id": "SRE-403",
          "taskRefs": [
            "SRE-403"
          ],
          "category": "synthetic-fixture",
          "effortHours": {
            "optimistic": 12,
            "expected": 18,
            "pessimistic": 27
          },
          "aiSuitability": 0.6,
          "requiredSkills": [
            "synthetic-fixture"
          ],
          "securitySensitivity": "none",
          "dependencies": []
        },
        {
          "id": "SRE-404",
          "taskRefs": [
            "SRE-404"
          ],
          "category": "synthetic-fixture",
          "effortHours": {
            "optimistic": 32,
            "expected": 48,
            "pessimistic": 72
          },
          "aiSuitability": 0.6,
          "requiredSkills": [
            "synthetic-fixture"
          ],
          "securitySensitivity": "none",
          "dependencies": []
        },
        {
          "id": "SRE-405",
          "taskRefs": [
            "SRE-405"
          ],
          "category": "infra",
          "effortHours": {
            "optimistic": 32,
            "expected": 48,
            "pessimistic": 72
          },
          "aiSuitability": 0.6,
          "requiredSkills": [
            "infra",
            "synthetic-fixture"
          ],
          "securitySensitivity": "none",
          "dependencies": []
        },
        {
          "id": "SRE-406",
          "taskRefs": [
            "SRE-406"
          ],
          "category": "infra",
          "effortHours": {
            "optimistic": 32,
            "expected": 48,
            "pessimistic": 72
          },
          "aiSuitability": 0.6,
          "requiredSkills": [
            "infra",
            "synthetic-fixture"
          ],
          "securitySensitivity": "none",
          "dependencies": [
            "SRE-401"
          ]
        },
        {
          "id": "SRE-407",
          "taskRefs": [
            "SRE-407"
          ],
          "category": "synthetic-fixture",
          "effortHours": {
            "optimistic": 20,
            "expected": 30,
            "pessimistic": 45
          },
          "aiSuitability": 0.6,
          "requiredSkills": [
            "synthetic-fixture"
          ],
          "securitySensitivity": "none",
          "dependencies": []
        },
        {
          "id": "SRE-408",
          "taskRefs": [
            "SRE-408"
          ],
          "category": "synthetic-fixture",
          "effortHours": {
            "optimistic": 20,
            "expected": 30,
            "pessimistic": 45
          },
          "aiSuitability": 0.6,
          "requiredSkills": [
            "synthetic-fixture"
          ],
          "securitySensitivity": "none",
          "dependencies": []
        },
        {
          "id": "SRE-409",
          "taskRefs": [
            "SRE-409"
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
          "id": "SRE-410",
          "taskRefs": [
            "SRE-410"
          ],
          "category": "synthetic-fixture",
          "effortHours": {
            "optimistic": 20,
            "expected": 30,
            "pessimistic": 45
          },
          "aiSuitability": 0.6,
          "requiredSkills": [
            "synthetic-fixture"
          ],
          "securitySensitivity": "none",
          "dependencies": []
        },
        {
          "id": "SRE-411",
          "taskRefs": [
            "SRE-411"
          ],
          "category": "synthetic-fixture",
          "effortHours": {
            "optimistic": 20,
            "expected": 30,
            "pessimistic": 45
          },
          "aiSuitability": 0.6,
          "requiredSkills": [
            "synthetic-fixture"
          ],
          "securitySensitivity": "none",
          "dependencies": [
            "SRE-407"
          ]
        },
        {
          "id": "SRE-412",
          "taskRefs": [
            "SRE-412"
          ],
          "category": "infra",
          "effortHours": {
            "optimistic": 20,
            "expected": 30,
            "pessimistic": 45
          },
          "aiSuitability": 0.6,
          "requiredSkills": [
            "infra",
            "synthetic-fixture"
          ],
          "securitySensitivity": "none",
          "dependencies": []
        },
        {
          "id": "SRE-413",
          "taskRefs": [
            "SRE-413"
          ],
          "category": "security",
          "effortHours": {
            "optimistic": 32,
            "expected": 48,
            "pessimistic": 72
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
          "id": "SRE-414",
          "taskRefs": [
            "SRE-414"
          ],
          "category": "synthetic-fixture",
          "effortHours": {
            "optimistic": 12,
            "expected": 18,
            "pessimistic": 27
          },
          "aiSuitability": 0.6,
          "requiredSkills": [
            "synthetic-fixture"
          ],
          "securitySensitivity": "none",
          "dependencies": []
        },
        {
          "id": "SRE-415",
          "taskRefs": [
            "SRE-415"
          ],
          "category": "synthetic-fixture",
          "effortHours": {
            "optimistic": 12,
            "expected": 18,
            "pessimistic": 27
          },
          "aiSuitability": 0.6,
          "requiredSkills": [
            "synthetic-fixture"
          ],
          "securitySensitivity": "none",
          "dependencies": []
        },
        {
          "id": "SRE-416",
          "taskRefs": [
            "SRE-416"
          ],
          "category": "synthetic-fixture",
          "effortHours": {
            "optimistic": 12,
            "expected": 18,
            "pessimistic": 27
          },
          "aiSuitability": 0.6,
          "requiredSkills": [
            "synthetic-fixture"
          ],
          "securitySensitivity": "none",
          "dependencies": []
        },
        {
          "id": "SRE-417",
          "taskRefs": [
            "SRE-417"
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
          "id": "SRE-418",
          "taskRefs": [
            "SRE-418"
          ],
          "category": "synthetic-fixture",
          "effortHours": {
            "optimistic": 12,
            "expected": 18,
            "pessimistic": 27
          },
          "aiSuitability": 0.6,
          "requiredSkills": [
            "synthetic-fixture"
          ],
          "securitySensitivity": "none",
          "dependencies": []
        },
        {
          "id": "SRE-419",
          "taskRefs": [
            "SRE-419"
          ],
          "category": "synthetic-fixture",
          "effortHours": {
            "optimistic": 20,
            "expected": 30,
            "pessimistic": 45
          },
          "aiSuitability": 0.6,
          "requiredSkills": [
            "synthetic-fixture"
          ],
          "securitySensitivity": "none",
          "dependencies": []
        },
        {
          "id": "SRE-420",
          "taskRefs": [
            "SRE-420"
          ],
          "category": "synthetic-fixture",
          "effortHours": {
            "optimistic": 32,
            "expected": 48,
            "pessimistic": 72
          },
          "aiSuitability": 0.6,
          "requiredSkills": [
            "synthetic-fixture"
          ],
          "securitySensitivity": "none",
          "dependencies": []
        },
        {
          "id": "SRE-421",
          "taskRefs": [
            "SRE-421"
          ],
          "category": "security",
          "effortHours": {
            "optimistic": 20,
            "expected": 30,
            "pessimistic": 45
          },
          "aiSuitability": 0.1,
          "requiredSkills": [
            "security",
            "synthetic-fixture"
          ],
          "securitySensitivity": "high",
          "dependencies": [
            "SRE-406"
          ]
        },
        {
          "id": "SRE-422",
          "taskRefs": [
            "SRE-422"
          ],
          "category": "synthetic-fixture",
          "effortHours": {
            "optimistic": 12,
            "expected": 18,
            "pessimistic": 27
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
          "packetId": "SRE-401",
          "resourceRef": "platform-engineers",
          "share": 1,
          "executionMode": "human"
        },
        {
          "packetId": "SRE-402",
          "resourceRef": "platform-engineers",
          "share": 1,
          "executionMode": "human"
        },
        {
          "packetId": "SRE-403",
          "resourceRef": "platform-engineers",
          "share": 1,
          "executionMode": "human"
        },
        {
          "packetId": "SRE-404",
          "resourceRef": "platform-engineers",
          "share": 1,
          "executionMode": "human"
        },
        {
          "packetId": "SRE-405",
          "resourceRef": "platform-engineers",
          "share": 1,
          "executionMode": "human"
        },
        {
          "packetId": "SRE-406",
          "resourceRef": "platform-engineers",
          "share": 1,
          "executionMode": "human"
        },
        {
          "packetId": "SRE-407",
          "resourceRef": "platform-engineers",
          "share": 1,
          "executionMode": "human"
        },
        {
          "packetId": "SRE-408",
          "resourceRef": "platform-engineers",
          "share": 1,
          "executionMode": "human"
        },
        {
          "packetId": "SRE-409",
          "resourceRef": "platform-engineers",
          "share": 1,
          "executionMode": "human"
        },
        {
          "packetId": "SRE-410",
          "resourceRef": "platform-engineers",
          "share": 1,
          "executionMode": "human"
        },
        {
          "packetId": "SRE-411",
          "resourceRef": "platform-engineers",
          "share": 1,
          "executionMode": "human"
        },
        {
          "packetId": "SRE-412",
          "resourceRef": "platform-engineers",
          "share": 1,
          "executionMode": "human"
        },
        {
          "packetId": "SRE-413",
          "resourceRef": "platform-engineers",
          "share": 1,
          "executionMode": "human"
        },
        {
          "packetId": "SRE-414",
          "resourceRef": "platform-engineers",
          "share": 1,
          "executionMode": "human"
        },
        {
          "packetId": "SRE-415",
          "resourceRef": "platform-engineers",
          "share": 1,
          "executionMode": "human"
        },
        {
          "packetId": "SRE-416",
          "resourceRef": "platform-engineers",
          "share": 1,
          "executionMode": "human"
        },
        {
          "packetId": "SRE-417",
          "resourceRef": "platform-engineers",
          "share": 1,
          "executionMode": "human"
        },
        {
          "packetId": "SRE-418",
          "resourceRef": "platform-engineers",
          "share": 1,
          "executionMode": "human"
        },
        {
          "packetId": "SRE-419",
          "resourceRef": "platform-engineers",
          "share": 1,
          "executionMode": "human"
        },
        {
          "packetId": "SRE-420",
          "resourceRef": "platform-engineers",
          "share": 1,
          "executionMode": "human"
        },
        {
          "packetId": "SRE-421",
          "resourceRef": "platform-engineers",
          "share": 1,
          "executionMode": "human"
        },
        {
          "packetId": "SRE-422",
          "resourceRef": "platform-engineers",
          "share": 1,
          "executionMode": "human"
        }
      ],
      "reviewChains": {
        "SRE-401": [
          {
            "resourceRef": "staff-sre-sole-approver-",
            "hours": {
              "optimistic": 3.2,
              "expected": 4.800000000000001,
              "pessimistic": 7.2
            },
            "kind": "code_review"
          }
        ],
        "SRE-402": [
          {
            "resourceRef": "staff-sre-sole-approver-",
            "hours": {
              "optimistic": 3.2,
              "expected": 4.800000000000001,
              "pessimistic": 7.2
            },
            "kind": "code_review"
          }
        ],
        "SRE-403": [
          {
            "resourceRef": "staff-sre-sole-approver-",
            "hours": {
              "optimistic": 1.2000000000000002,
              "expected": 1.8,
              "pessimistic": 2.7
            },
            "kind": "code_review"
          }
        ],
        "SRE-404": [
          {
            "resourceRef": "staff-sre-sole-approver-",
            "hours": {
              "optimistic": 3.2,
              "expected": 4.800000000000001,
              "pessimistic": 7.2
            },
            "kind": "code_review"
          }
        ],
        "SRE-405": [
          {
            "resourceRef": "staff-sre-sole-approver-",
            "hours": {
              "optimistic": 3.2,
              "expected": 4.800000000000001,
              "pessimistic": 7.2
            },
            "kind": "code_review"
          }
        ],
        "SRE-406": [
          {
            "resourceRef": "staff-sre-sole-approver-",
            "hours": {
              "optimistic": 3.2,
              "expected": 4.800000000000001,
              "pessimistic": 7.2
            },
            "kind": "code_review"
          }
        ],
        "SRE-407": [
          {
            "resourceRef": "staff-sre-sole-approver-",
            "hours": {
              "optimistic": 2,
              "expected": 3,
              "pessimistic": 4.5
            },
            "kind": "code_review"
          }
        ],
        "SRE-408": [
          {
            "resourceRef": "staff-sre-sole-approver-",
            "hours": {
              "optimistic": 2,
              "expected": 3,
              "pessimistic": 4.5
            },
            "kind": "code_review"
          }
        ],
        "SRE-409": [
          {
            "resourceRef": "staff-sre-sole-approver-",
            "hours": {
              "optimistic": 1.6,
              "expected": 3.2,
              "pessimistic": 6.4
            },
            "kind": "code_review"
          }
        ],
        "SRE-410": [
          {
            "resourceRef": "staff-sre-sole-approver-",
            "hours": {
              "optimistic": 2,
              "expected": 3,
              "pessimistic": 4.5
            },
            "kind": "code_review"
          }
        ],
        "SRE-411": [
          {
            "resourceRef": "staff-sre-sole-approver-",
            "hours": {
              "optimistic": 2,
              "expected": 3,
              "pessimistic": 4.5
            },
            "kind": "code_review"
          }
        ],
        "SRE-412": [
          {
            "resourceRef": "staff-sre-sole-approver-",
            "hours": {
              "optimistic": 2,
              "expected": 3,
              "pessimistic": 4.5
            },
            "kind": "code_review"
          }
        ],
        "SRE-413": [
          {
            "resourceRef": "staff-sre-sole-approver-",
            "hours": {
              "optimistic": 3.2,
              "expected": 4.800000000000001,
              "pessimistic": 7.2
            },
            "kind": "code_review"
          }
        ],
        "SRE-414": [
          {
            "resourceRef": "staff-sre-sole-approver-",
            "hours": {
              "optimistic": 1.2000000000000002,
              "expected": 1.8,
              "pessimistic": 2.7
            },
            "kind": "code_review"
          }
        ],
        "SRE-415": [
          {
            "resourceRef": "staff-sre-sole-approver-",
            "hours": {
              "optimistic": 1.2000000000000002,
              "expected": 1.8,
              "pessimistic": 2.7
            },
            "kind": "code_review"
          }
        ],
        "SRE-416": [
          {
            "resourceRef": "staff-sre-sole-approver-",
            "hours": {
              "optimistic": 1.2000000000000002,
              "expected": 1.8,
              "pessimistic": 2.7
            },
            "kind": "code_review"
          }
        ],
        "SRE-417": [
          {
            "resourceRef": "staff-sre-sole-approver-",
            "hours": {
              "optimistic": 1.6,
              "expected": 3.2,
              "pessimistic": 6.4
            },
            "kind": "code_review"
          }
        ],
        "SRE-418": [
          {
            "resourceRef": "staff-sre-sole-approver-",
            "hours": {
              "optimistic": 1.2000000000000002,
              "expected": 1.8,
              "pessimistic": 2.7
            },
            "kind": "code_review"
          }
        ],
        "SRE-419": [
          {
            "resourceRef": "staff-sre-sole-approver-",
            "hours": {
              "optimistic": 2,
              "expected": 3,
              "pessimistic": 4.5
            },
            "kind": "code_review"
          }
        ],
        "SRE-420": [
          {
            "resourceRef": "staff-sre-sole-approver-",
            "hours": {
              "optimistic": 3.2,
              "expected": 4.800000000000001,
              "pessimistic": 7.2
            },
            "kind": "code_review"
          }
        ],
        "SRE-421": [
          {
            "resourceRef": "staff-sre-sole-approver-",
            "hours": {
              "optimistic": 2,
              "expected": 3,
              "pessimistic": 4.5
            },
            "kind": "code_review"
          }
        ],
        "SRE-422": [
          {
            "resourceRef": "staff-sre-sole-approver-",
            "hours": {
              "optimistic": 1.2000000000000002,
              "expected": 1.8,
              "pessimistic": 2.7
            },
            "kind": "code_review"
          }
        ]
      },
      "mentorships": [],
      "cost": {
        "labor": {
          "optimistic": 23587.2,
          "expected": 42721,
          "pessimistic": 77630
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
          "optimistic": 5616,
          "expected": 10052,
          "pessimistic": 18298.5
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
          "optimistic": 260.55,
          "expected": 399.6,
          "pessimistic": 616.28
        },
        "rework": {
          "optimistic": 1273.71,
          "expected": 2306.93,
          "pessimistic": 4192.02
        },
        "total": {
          "optimistic": 30737.46,
          "expected": 55479.53,
          "pessimistic": 100736.8
        },
        "assumptions": [
          "Coordination overhead: k=0.05 across 4 people at avg $113/h."
        ],
        "warnings": []
      },
      "durationWeeks": {
        "optimistic": 7.72,
        "expected": 11.84,
        "pessimistic": 18.26
      },
      "schedule": [
        {
          "packetId": "SRE-401",
          "startWeek": 0,
          "finishWeek": 1.2,
          "slackWeeks": 4.38,
          "onCriticalPath": false,
          "waitedForResources": false
        },
        {
          "packetId": "SRE-402",
          "startWeek": 0.44,
          "finishWeek": 1.96,
          "slackWeeks": 9.87,
          "onCriticalPath": false,
          "waitedForResources": true
        },
        {
          "packetId": "SRE-403",
          "startWeek": 0.88,
          "finishWeek": 2.25,
          "slackWeeks": 9.59,
          "onCriticalPath": false,
          "waitedForResources": true
        },
        {
          "packetId": "SRE-404",
          "startWeek": 1.04,
          "finishWeek": 3.01,
          "slackWeeks": 8.83,
          "onCriticalPath": false,
          "waitedForResources": true
        },
        {
          "packetId": "SRE-405",
          "startWeek": 1.48,
          "finishWeek": 3.77,
          "slackWeeks": 8.06,
          "onCriticalPath": false,
          "waitedForResources": true
        },
        {
          "packetId": "SRE-407",
          "startWeek": 1.92,
          "finishWeek": 4.25,
          "slackWeeks": 1.77,
          "onCriticalPath": false,
          "waitedForResources": true
        },
        {
          "packetId": "SRE-408",
          "startWeek": 2.2,
          "finishWeek": 4.72,
          "slackWeeks": 7.11,
          "onCriticalPath": false,
          "waitedForResources": true
        },
        {
          "packetId": "SRE-409",
          "startWeek": 2.47,
          "finishWeek": 5.23,
          "slackWeeks": 6.6,
          "onCriticalPath": false,
          "waitedForResources": true
        },
        {
          "packetId": "SRE-410",
          "startWeek": 2.76,
          "finishWeek": 5.71,
          "slackWeeks": 6.13,
          "onCriticalPath": false,
          "waitedForResources": true
        },
        {
          "packetId": "SRE-412",
          "startWeek": 3.04,
          "finishWeek": 6.19,
          "slackWeeks": 5.65,
          "onCriticalPath": false,
          "waitedForResources": true
        },
        {
          "packetId": "SRE-413",
          "startWeek": 3.31,
          "finishWeek": 6.95,
          "slackWeeks": 4.89,
          "onCriticalPath": false,
          "waitedForResources": true
        },
        {
          "packetId": "SRE-414",
          "startWeek": 3.75,
          "finishWeek": 7.23,
          "slackWeeks": 4.6,
          "onCriticalPath": false,
          "waitedForResources": true
        },
        {
          "packetId": "SRE-415",
          "startWeek": 3.92,
          "finishWeek": 7.52,
          "slackWeeks": 4.32,
          "onCriticalPath": false,
          "waitedForResources": true
        },
        {
          "packetId": "SRE-416",
          "startWeek": 4.08,
          "finishWeek": 7.8,
          "slackWeeks": 4.03,
          "onCriticalPath": false,
          "waitedForResources": true
        },
        {
          "packetId": "SRE-417",
          "startWeek": 4.25,
          "finishWeek": 8.31,
          "slackWeeks": 3.52,
          "onCriticalPath": false,
          "waitedForResources": true
        },
        {
          "packetId": "SRE-418",
          "startWeek": 4.54,
          "finishWeek": 8.6,
          "slackWeeks": 3.24,
          "onCriticalPath": false,
          "waitedForResources": true
        },
        {
          "packetId": "SRE-419",
          "startWeek": 4.7,
          "finishWeek": 9.07,
          "slackWeeks": 2.76,
          "onCriticalPath": false,
          "waitedForResources": true
        },
        {
          "packetId": "SRE-420",
          "startWeek": 4.98,
          "finishWeek": 9.84,
          "slackWeeks": 2,
          "onCriticalPath": false,
          "waitedForResources": true
        },
        {
          "packetId": "SRE-422",
          "startWeek": 5.42,
          "finishWeek": 10.12,
          "slackWeeks": 1.71,
          "onCriticalPath": false,
          "waitedForResources": true
        },
        {
          "packetId": "SRE-406",
          "startWeek": 5.58,
          "finishWeek": 10.88,
          "slackWeeks": 0,
          "onCriticalPath": true,
          "waitedForResources": true
        },
        {
          "packetId": "SRE-411",
          "startWeek": 6.02,
          "finishWeek": 11.36,
          "slackWeeks": 0.48,
          "onCriticalPath": false,
          "waitedForResources": true
        },
        {
          "packetId": "SRE-421",
          "startWeek": 10.88,
          "finishWeek": 11.84,
          "slackWeeks": 0,
          "onCriticalPath": true,
          "waitedForResources": false
        }
      ],
      "criticalPath": [
        "SRE-406",
        "SRE-421"
      ],
      "risk": 0.082,
      "confidence": 0.641,
      "paretoOptimal": false,
      "dominatedBy": [],
      "tags": [],
      "requiresHumanReview": true,
      "reviewReasons": [
        "Plan allocates people to work; final personnel decisions remain human-controlled."
      ],
      "rejectionReasons": [
        {
          "code": "DEADLINE_EXCEEDED",
          "message": "Expected duration 11.84 weeks exceeds the 11-week deadline.",
          "bindingConstraint": "deadline"
        }
      ],
      "warnings": [
        "Timeline includes resource waits: some packets are delayed by resource contention, not dependencies."
      ]
    },
    {
      "id": "ai_heavy@0.7",
      "templateId": "ai_heavy",
      "label": "AI implementation with human review (scope 70%, lowest-priority work deferred)",
      "scopePct": 0.7,
      "aiModelId": "anthropic/claude-sonnet-5",
      "resources": [
        {
          "ref": "ai-coding-agents",
          "label": "AI coding agents",
          "type": "ai_agent",
          "level": "na",
          "quantity": 4
        },
        {
          "ref": "platform-engineers",
          "label": "Platform engineers",
          "type": "engineer",
          "level": "mid",
          "quantity": 1
        },
        {
          "ref": "staff-sre-sole-approver-",
          "label": "Staff SRE (sole approver)",
          "type": "engineer",
          "level": "staff",
          "quantity": 1
        }
      ],
      "packets": [
        {
          "id": "SRE-401",
          "taskRefs": [
            "SRE-401"
          ],
          "category": "infra",
          "effortHours": {
            "optimistic": 32,
            "expected": 48,
            "pessimistic": 72
          },
          "aiSuitability": 0.6,
          "requiredSkills": [
            "infra",
            "synthetic-fixture"
          ],
          "securitySensitivity": "none",
          "dependencies": []
        },
        {
          "id": "SRE-402",
          "taskRefs": [
            "SRE-402"
          ],
          "category": "infra",
          "effortHours": {
            "optimistic": 32,
            "expected": 48,
            "pessimistic": 72
          },
          "aiSuitability": 0.1,
          "requiredSkills": [
            "infra",
            "security",
            "synthetic-fixture"
          ],
          "securitySensitivity": "high",
          "dependencies": []
        },
        {
          "id": "SRE-403",
          "taskRefs": [
            "SRE-403"
          ],
          "category": "synthetic-fixture",
          "effortHours": {
            "optimistic": 12,
            "expected": 18,
            "pessimistic": 27
          },
          "aiSuitability": 0.6,
          "requiredSkills": [
            "synthetic-fixture"
          ],
          "securitySensitivity": "none",
          "dependencies": []
        },
        {
          "id": "SRE-404",
          "taskRefs": [
            "SRE-404"
          ],
          "category": "synthetic-fixture",
          "effortHours": {
            "optimistic": 32,
            "expected": 48,
            "pessimistic": 72
          },
          "aiSuitability": 0.6,
          "requiredSkills": [
            "synthetic-fixture"
          ],
          "securitySensitivity": "none",
          "dependencies": []
        },
        {
          "id": "SRE-405",
          "taskRefs": [
            "SRE-405"
          ],
          "category": "infra",
          "effortHours": {
            "optimistic": 32,
            "expected": 48,
            "pessimistic": 72
          },
          "aiSuitability": 0.6,
          "requiredSkills": [
            "infra",
            "synthetic-fixture"
          ],
          "securitySensitivity": "none",
          "dependencies": []
        },
        {
          "id": "SRE-406",
          "taskRefs": [
            "SRE-406"
          ],
          "category": "infra",
          "effortHours": {
            "optimistic": 32,
            "expected": 48,
            "pessimistic": 72
          },
          "aiSuitability": 0.6,
          "requiredSkills": [
            "infra",
            "synthetic-fixture"
          ],
          "securitySensitivity": "none",
          "dependencies": [
            "SRE-401"
          ]
        },
        {
          "id": "SRE-407",
          "taskRefs": [
            "SRE-407"
          ],
          "category": "synthetic-fixture",
          "effortHours": {
            "optimistic": 20,
            "expected": 30,
            "pessimistic": 45
          },
          "aiSuitability": 0.6,
          "requiredSkills": [
            "synthetic-fixture"
          ],
          "securitySensitivity": "none",
          "dependencies": []
        },
        {
          "id": "SRE-408",
          "taskRefs": [
            "SRE-408"
          ],
          "category": "synthetic-fixture",
          "effortHours": {
            "optimistic": 20,
            "expected": 30,
            "pessimistic": 45
          },
          "aiSuitability": 0.6,
          "requiredSkills": [
            "synthetic-fixture"
          ],
          "securitySensitivity": "none",
          "dependencies": []
        },
        {
          "id": "SRE-409",
          "taskRefs": [
            "SRE-409"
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
          "id": "SRE-410",
          "taskRefs": [
            "SRE-410"
          ],
          "category": "synthetic-fixture",
          "effortHours": {
            "optimistic": 20,
            "expected": 30,
            "pessimistic": 45
          },
          "aiSuitability": 0.6,
          "requiredSkills": [
            "synthetic-fixture"
          ],
          "securitySensitivity": "none",
          "dependencies": []
        },
        {
          "id": "SRE-411",
          "taskRefs": [
            "SRE-411"
          ],
          "category": "synthetic-fixture",
          "effortHours": {
            "optimistic": 20,
            "expected": 30,
            "pessimistic": 45
          },
          "aiSuitability": 0.6,
          "requiredSkills": [
            "synthetic-fixture"
          ],
          "securitySensitivity": "none",
          "dependencies": [
            "SRE-407"
          ]
        },
        {
          "id": "SRE-412",
          "taskRefs": [
            "SRE-412"
          ],
          "category": "infra",
          "effortHours": {
            "optimistic": 20,
            "expected": 30,
            "pessimistic": 45
          },
          "aiSuitability": 0.6,
          "requiredSkills": [
            "infra",
            "synthetic-fixture"
          ],
          "securitySensitivity": "none",
          "dependencies": []
        },
        {
          "id": "SRE-413",
          "taskRefs": [
            "SRE-413"
          ],
          "category": "security",
          "effortHours": {
            "optimistic": 32,
            "expected": 48,
            "pessimistic": 72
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
          "id": "SRE-414",
          "taskRefs": [
            "SRE-414"
          ],
          "category": "synthetic-fixture",
          "effortHours": {
            "optimistic": 12,
            "expected": 18,
            "pessimistic": 27
          },
          "aiSuitability": 0.6,
          "requiredSkills": [
            "synthetic-fixture"
          ],
          "securitySensitivity": "none",
          "dependencies": []
        },
        {
          "id": "SRE-415",
          "taskRefs": [
            "SRE-415"
          ],
          "category": "synthetic-fixture",
          "effortHours": {
            "optimistic": 12,
            "expected": 18,
            "pessimistic": 27
          },
          "aiSuitability": 0.6,
          "requiredSkills": [
            "synthetic-fixture"
          ],
          "securitySensitivity": "none",
          "dependencies": []
        },
        {
          "id": "SRE-416",
          "taskRefs": [
            "SRE-416"
          ],
          "category": "synthetic-fixture",
          "effortHours": {
            "optimistic": 12,
            "expected": 18,
            "pessimistic": 27
          },
          "aiSuitability": 0.6,
          "requiredSkills": [
            "synthetic-fixture"
          ],
          "securitySensitivity": "none",
          "dependencies": []
        },
        {
          "id": "SRE-417",
          "taskRefs": [
            "SRE-417"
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
          "id": "SRE-418",
          "taskRefs": [
            "SRE-418"
          ],
          "category": "synthetic-fixture",
          "effortHours": {
            "optimistic": 12,
            "expected": 18,
            "pessimistic": 27
          },
          "aiSuitability": 0.6,
          "requiredSkills": [
            "synthetic-fixture"
          ],
          "securitySensitivity": "none",
          "dependencies": []
        },
        {
          "id": "SRE-419",
          "taskRefs": [
            "SRE-419"
          ],
          "category": "synthetic-fixture",
          "effortHours": {
            "optimistic": 20,
            "expected": 30,
            "pessimistic": 45
          },
          "aiSuitability": 0.6,
          "requiredSkills": [
            "synthetic-fixture"
          ],
          "securitySensitivity": "none",
          "dependencies": []
        },
        {
          "id": "SRE-420",
          "taskRefs": [
            "SRE-420"
          ],
          "category": "synthetic-fixture",
          "effortHours": {
            "optimistic": 32,
            "expected": 48,
            "pessimistic": 72
          },
          "aiSuitability": 0.6,
          "requiredSkills": [
            "synthetic-fixture"
          ],
          "securitySensitivity": "none",
          "dependencies": []
        },
        {
          "id": "SRE-421",
          "taskRefs": [
            "SRE-421"
          ],
          "category": "security",
          "effortHours": {
            "optimistic": 20,
            "expected": 30,
            "pessimistic": 45
          },
          "aiSuitability": 0.1,
          "requiredSkills": [
            "security",
            "synthetic-fixture"
          ],
          "securitySensitivity": "high",
          "dependencies": [
            "SRE-406"
          ]
        },
        {
          "id": "SRE-422",
          "taskRefs": [
            "SRE-422"
          ],
          "category": "synthetic-fixture",
          "effortHours": {
            "optimistic": 12,
            "expected": 18,
            "pessimistic": 27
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
          "packetId": "SRE-401",
          "resourceRef": "ai-coding-agents",
          "share": 1,
          "executionMode": "ai_generation"
        },
        {
          "packetId": "SRE-402",
          "resourceRef": "platform-engineers",
          "share": 1,
          "executionMode": "human"
        },
        {
          "packetId": "SRE-403",
          "resourceRef": "ai-coding-agents",
          "share": 1,
          "executionMode": "ai_generation"
        },
        {
          "packetId": "SRE-404",
          "resourceRef": "ai-coding-agents",
          "share": 1,
          "executionMode": "ai_generation"
        },
        {
          "packetId": "SRE-405",
          "resourceRef": "ai-coding-agents",
          "share": 1,
          "executionMode": "ai_generation"
        },
        {
          "packetId": "SRE-406",
          "resourceRef": "ai-coding-agents",
          "share": 1,
          "executionMode": "ai_generation"
        },
        {
          "packetId": "SRE-407",
          "resourceRef": "ai-coding-agents",
          "share": 1,
          "executionMode": "ai_generation"
        },
        {
          "packetId": "SRE-408",
          "resourceRef": "ai-coding-agents",
          "share": 1,
          "executionMode": "ai_generation"
        },
        {
          "packetId": "SRE-409",
          "resourceRef": "ai-coding-agents",
          "share": 1,
          "executionMode": "ai_generation"
        },
        {
          "packetId": "SRE-410",
          "resourceRef": "ai-coding-agents",
          "share": 1,
          "executionMode": "ai_generation"
        },
        {
          "packetId": "SRE-411",
          "resourceRef": "ai-coding-agents",
          "share": 1,
          "executionMode": "ai_generation"
        },
        {
          "packetId": "SRE-412",
          "resourceRef": "ai-coding-agents",
          "share": 1,
          "executionMode": "ai_generation"
        },
        {
          "packetId": "SRE-413",
          "resourceRef": "platform-engineers",
          "share": 1,
          "executionMode": "human"
        },
        {
          "packetId": "SRE-414",
          "resourceRef": "ai-coding-agents",
          "share": 1,
          "executionMode": "ai_generation"
        },
        {
          "packetId": "SRE-415",
          "resourceRef": "ai-coding-agents",
          "share": 1,
          "executionMode": "ai_generation"
        },
        {
          "packetId": "SRE-416",
          "resourceRef": "ai-coding-agents",
          "share": 1,
          "executionMode": "ai_generation"
        },
        {
          "packetId": "SRE-417",
          "resourceRef": "ai-coding-agents",
          "share": 1,
          "executionMode": "ai_generation"
        },
        {
          "packetId": "SRE-418",
          "resourceRef": "ai-coding-agents",
          "share": 1,
          "executionMode": "ai_generation"
        },
        {
          "packetId": "SRE-419",
          "resourceRef": "ai-coding-agents",
          "share": 1,
          "executionMode": "ai_generation"
        },
        {
          "packetId": "SRE-420",
          "resourceRef": "ai-coding-agents",
          "share": 1,
          "executionMode": "ai_generation"
        },
        {
          "packetId": "SRE-421",
          "resourceRef": "platform-engineers",
          "share": 1,
          "executionMode": "human"
        },
        {
          "packetId": "SRE-422",
          "resourceRef": "ai-coding-agents",
          "share": 1,
          "executionMode": "ai_generation"
        }
      ],
      "reviewChains": {
        "SRE-401": [
          {
            "resourceRef": "staff-sre-sole-approver-",
            "hours": {
              "optimistic": 3.2,
              "expected": 4.800000000000001,
              "pessimistic": 7.2
            },
            "kind": "code_review"
          }
        ],
        "SRE-402": [
          {
            "resourceRef": "staff-sre-sole-approver-",
            "hours": {
              "optimistic": 3.2,
              "expected": 4.800000000000001,
              "pessimistic": 7.2
            },
            "kind": "code_review"
          }
        ],
        "SRE-403": [
          {
            "resourceRef": "staff-sre-sole-approver-",
            "hours": {
              "optimistic": 1.2000000000000002,
              "expected": 2,
              "pessimistic": 4
            },
            "kind": "code_review"
          }
        ],
        "SRE-404": [
          {
            "resourceRef": "staff-sre-sole-approver-",
            "hours": {
              "optimistic": 3.2,
              "expected": 4.800000000000001,
              "pessimistic": 7.2
            },
            "kind": "code_review"
          }
        ],
        "SRE-405": [
          {
            "resourceRef": "staff-sre-sole-approver-",
            "hours": {
              "optimistic": 3.2,
              "expected": 4.800000000000001,
              "pessimistic": 7.2
            },
            "kind": "code_review"
          }
        ],
        "SRE-406": [
          {
            "resourceRef": "staff-sre-sole-approver-",
            "hours": {
              "optimistic": 3.2,
              "expected": 4.800000000000001,
              "pessimistic": 7.2
            },
            "kind": "code_review"
          }
        ],
        "SRE-407": [
          {
            "resourceRef": "staff-sre-sole-approver-",
            "hours": {
              "optimistic": 2,
              "expected": 3,
              "pessimistic": 4.5
            },
            "kind": "code_review"
          }
        ],
        "SRE-408": [
          {
            "resourceRef": "staff-sre-sole-approver-",
            "hours": {
              "optimistic": 2,
              "expected": 3,
              "pessimistic": 4.5
            },
            "kind": "code_review"
          }
        ],
        "SRE-409": [
          {
            "resourceRef": "staff-sre-sole-approver-",
            "hours": {
              "optimistic": 1.6,
              "expected": 3.2,
              "pessimistic": 6.4
            },
            "kind": "code_review"
          }
        ],
        "SRE-410": [
          {
            "resourceRef": "staff-sre-sole-approver-",
            "hours": {
              "optimistic": 2,
              "expected": 3,
              "pessimistic": 4.5
            },
            "kind": "code_review"
          }
        ],
        "SRE-411": [
          {
            "resourceRef": "staff-sre-sole-approver-",
            "hours": {
              "optimistic": 2,
              "expected": 3,
              "pessimistic": 4.5
            },
            "kind": "code_review"
          }
        ],
        "SRE-412": [
          {
            "resourceRef": "staff-sre-sole-approver-",
            "hours": {
              "optimistic": 2,
              "expected": 3,
              "pessimistic": 4.5
            },
            "kind": "code_review"
          }
        ],
        "SRE-413": [
          {
            "resourceRef": "staff-sre-sole-approver-",
            "hours": {
              "optimistic": 3.2,
              "expected": 4.800000000000001,
              "pessimistic": 7.2
            },
            "kind": "code_review"
          }
        ],
        "SRE-414": [
          {
            "resourceRef": "staff-sre-sole-approver-",
            "hours": {
              "optimistic": 1.2000000000000002,
              "expected": 2,
              "pessimistic": 4
            },
            "kind": "code_review"
          }
        ],
        "SRE-415": [
          {
            "resourceRef": "staff-sre-sole-approver-",
            "hours": {
              "optimistic": 1.2000000000000002,
              "expected": 2,
              "pessimistic": 4
            },
            "kind": "code_review"
          }
        ],
        "SRE-416": [
          {
            "resourceRef": "staff-sre-sole-approver-",
            "hours": {
              "optimistic": 1.2000000000000002,
              "expected": 2,
              "pessimistic": 4
            },
            "kind": "code_review"
          }
        ],
        "SRE-417": [
          {
            "resourceRef": "staff-sre-sole-approver-",
            "hours": {
              "optimistic": 1.6,
              "expected": 3.2,
              "pessimistic": 6.4
            },
            "kind": "code_review"
          }
        ],
        "SRE-418": [
          {
            "resourceRef": "staff-sre-sole-approver-",
            "hours": {
              "optimistic": 1.2000000000000002,
              "expected": 2,
              "pessimistic": 4
            },
            "kind": "code_review"
          }
        ],
        "SRE-419": [
          {
            "resourceRef": "staff-sre-sole-approver-",
            "hours": {
              "optimistic": 2,
              "expected": 3,
              "pessimistic": 4.5
            },
            "kind": "code_review"
          }
        ],
        "SRE-420": [
          {
            "resourceRef": "staff-sre-sole-approver-",
            "hours": {
              "optimistic": 3.2,
              "expected": 4.800000000000001,
              "pessimistic": 7.2
            },
            "kind": "code_review"
          }
        ],
        "SRE-421": [
          {
            "resourceRef": "staff-sre-sole-approver-",
            "hours": {
              "optimistic": 2,
              "expected": 3,
              "pessimistic": 4.5
            },
            "kind": "code_review"
          }
        ],
        "SRE-422": [
          {
            "resourceRef": "staff-sre-sole-approver-",
            "hours": {
              "optimistic": 1.2000000000000002,
              "expected": 2,
              "pessimistic": 4
            },
            "kind": "code_review"
          }
        ]
      },
      "mentorships": [],
      "cost": {
        "labor": {
          "optimistic": 4233.6,
          "expected": 7497,
          "pessimistic": 13230
        },
        "ai": {
          "optimistic": 65.64,
          "expected": 101.19,
          "pessimistic": 157.26
        },
        "mentor": {
          "optimistic": 0,
          "expected": 0,
          "pessimistic": 0
        },
        "reviewer": {
          "optimistic": 5616,
          "expected": 10220,
          "pessimistic": 19585.5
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
          "optimistic": 45.17,
          "expected": 70.26,
          "pessimistic": 113.63
        },
        "rework": {
          "optimistic": 1970.44,
          "expected": 3537.7,
          "pessimistic": 6452.46
        },
        "total": {
          "optimistic": 11930.85,
          "expected": 21426.15,
          "pessimistic": 39538.85
        },
        "assumptions": [
          "AI cost for SRE-401: 30k in / 15k out tokens per effort hour, retry factor 1.16 from model reliability 0.86.",
          "AI cost for SRE-403: 30k in / 15k out tokens per effort hour, retry factor 1.16 from model reliability 0.86.",
          "AI cost for SRE-404: 30k in / 15k out tokens per effort hour, retry factor 1.16 from model reliability 0.86.",
          "AI cost for SRE-405: 30k in / 15k out tokens per effort hour, retry factor 1.16 from model reliability 0.86.",
          "AI cost for SRE-406: 30k in / 15k out tokens per effort hour, retry factor 1.16 from model reliability 0.86.",
          "AI cost for SRE-407: 30k in / 15k out tokens per effort hour, retry factor 1.16 from model reliability 0.86.",
          "AI cost for SRE-408: 30k in / 15k out tokens per effort hour, retry factor 1.16 from model reliability 0.86.",
          "AI cost for SRE-409: 30k in / 15k out tokens per effort hour, retry factor 1.16 from model reliability 0.86.",
          "AI cost for SRE-410: 30k in / 15k out tokens per effort hour, retry factor 1.16 from model reliability 0.86.",
          "AI cost for SRE-411: 30k in / 15k out tokens per effort hour, retry factor 1.16 from model reliability 0.86.",
          "AI cost for SRE-412: 30k in / 15k out tokens per effort hour, retry factor 1.16 from model reliability 0.86.",
          "AI cost for SRE-414: 30k in / 15k out tokens per effort hour, retry factor 1.16 from model reliability 0.86.",
          "AI cost for SRE-415: 30k in / 15k out tokens per effort hour, retry factor 1.16 from model reliability 0.86.",
          "AI cost for SRE-416: 30k in / 15k out tokens per effort hour, retry factor 1.16 from model reliability 0.86.",
          "AI cost for SRE-417: 30k in / 15k out tokens per effort hour, retry factor 1.16 from model reliability 0.86.",
          "AI cost for SRE-418: 30k in / 15k out tokens per effort hour, retry factor 1.16 from model reliability 0.86.",
          "AI cost for SRE-419: 30k in / 15k out tokens per effort hour, retry factor 1.16 from model reliability 0.86.",
          "AI cost for SRE-420: 30k in / 15k out tokens per effort hour, retry factor 1.16 from model reliability 0.86.",
          "AI cost for SRE-422: 30k in / 15k out tokens per effort hour, retry factor 1.16 from model reliability 0.86.",
          "Rework of AI-generated work is priced at the human fix rate (reviewer rate, else fallback), not token rates: humans diagnose and fix agent output.",
          "Coordination overhead: k=0.05 across 2 people at avg $113/h."
        ],
        "warnings": []
      },
      "durationWeeks": {
        "optimistic": 8.03,
        "expected": 12.49,
        "pessimistic": 20.2
      },
      "schedule": [
        {
          "packetId": "SRE-401",
          "startWeek": 0,
          "finishWeek": 0.97,
          "slackWeeks": 1.28,
          "onCriticalPath": false,
          "waitedForResources": false
        },
        {
          "packetId": "SRE-402",
          "startWeek": 0,
          "finishWeek": 2.08,
          "slackWeeks": 10.41,
          "onCriticalPath": false,
          "waitedForResources": false
        },
        {
          "packetId": "SRE-403",
          "startWeek": 0.21,
          "finishWeek": 2.4,
          "slackWeeks": 10.09,
          "onCriticalPath": false,
          "waitedForResources": true
        },
        {
          "packetId": "SRE-404",
          "startWeek": 0.29,
          "finishWeek": 3.16,
          "slackWeeks": 9.33,
          "onCriticalPath": false,
          "waitedForResources": true
        },
        {
          "packetId": "SRE-405",
          "startWeek": 0.5,
          "finishWeek": 3.92,
          "slackWeeks": 8.57,
          "onCriticalPath": false,
          "waitedForResources": true
        },
        {
          "packetId": "SRE-407",
          "startWeek": 0.71,
          "finishWeek": 4.4,
          "slackWeeks": 0,
          "onCriticalPath": true,
          "waitedForResources": true
        },
        {
          "packetId": "SRE-408",
          "startWeek": 0.84,
          "finishWeek": 4.87,
          "slackWeeks": 7.62,
          "onCriticalPath": false,
          "waitedForResources": true
        },
        {
          "packetId": "SRE-409",
          "startWeek": 0.97,
          "finishWeek": 5.38,
          "slackWeeks": 7.11,
          "onCriticalPath": false,
          "waitedForResources": true
        },
        {
          "packetId": "SRE-410",
          "startWeek": 1.11,
          "finishWeek": 5.86,
          "slackWeeks": 6.63,
          "onCriticalPath": false,
          "waitedForResources": true
        },
        {
          "packetId": "SRE-412",
          "startWeek": 1.24,
          "finishWeek": 6.33,
          "slackWeeks": 6.16,
          "onCriticalPath": false,
          "waitedForResources": true
        },
        {
          "packetId": "SRE-413",
          "startWeek": 1.32,
          "finishWeek": 7.1,
          "slackWeeks": 5.39,
          "onCriticalPath": false,
          "waitedForResources": true
        },
        {
          "packetId": "SRE-414",
          "startWeek": 1.37,
          "finishWeek": 7.41,
          "slackWeeks": 5.08,
          "onCriticalPath": false,
          "waitedForResources": true
        },
        {
          "packetId": "SRE-415",
          "startWeek": 1.45,
          "finishWeek": 7.73,
          "slackWeeks": 4.76,
          "onCriticalPath": false,
          "waitedForResources": true
        },
        {
          "packetId": "SRE-416",
          "startWeek": 1.53,
          "finishWeek": 8.05,
          "slackWeeks": 4.44,
          "onCriticalPath": false,
          "waitedForResources": true
        },
        {
          "packetId": "SRE-417",
          "startWeek": 1.61,
          "finishWeek": 8.56,
          "slackWeeks": 3.93,
          "onCriticalPath": false,
          "waitedForResources": true
        },
        {
          "packetId": "SRE-418",
          "startWeek": 1.75,
          "finishWeek": 8.87,
          "slackWeeks": 3.62,
          "onCriticalPath": false,
          "waitedForResources": true
        },
        {
          "packetId": "SRE-419",
          "startWeek": 1.83,
          "finishWeek": 9.35,
          "slackWeeks": 3.14,
          "onCriticalPath": false,
          "waitedForResources": true
        },
        {
          "packetId": "SRE-420",
          "startWeek": 1.96,
          "finishWeek": 10.11,
          "slackWeeks": 2.38,
          "onCriticalPath": false,
          "waitedForResources": true
        },
        {
          "packetId": "SRE-422",
          "startWeek": 2.17,
          "finishWeek": 10.43,
          "slackWeeks": 2.06,
          "onCriticalPath": false,
          "waitedForResources": true
        },
        {
          "packetId": "SRE-406",
          "startWeek": 2.25,
          "finishWeek": 11.19,
          "slackWeeks": 0,
          "onCriticalPath": true,
          "waitedForResources": true
        },
        {
          "packetId": "SRE-411",
          "startWeek": 4.4,
          "finishWeek": 11.67,
          "slackWeeks": 0.82,
          "onCriticalPath": false,
          "waitedForResources": false
        },
        {
          "packetId": "SRE-421",
          "startWeek": 11.19,
          "finishWeek": 12.49,
          "slackWeeks": 0,
          "onCriticalPath": true,
          "waitedForResources": false
        }
      ],
      "criticalPath": [
        "SRE-407",
        "SRE-406",
        "SRE-421"
      ],
      "risk": 0.329,
      "confidence": 0.623,
      "paretoOptimal": false,
      "dominatedBy": [],
      "tags": [],
      "requiresHumanReview": true,
      "reviewReasons": [
        "Plan allocates people to work; final personnel decisions remain human-controlled."
      ],
      "rejectionReasons": [
        {
          "code": "DEADLINE_EXCEEDED",
          "message": "Expected duration 12.49 weeks exceeds the 11-week deadline.",
          "bindingConstraint": "deadline"
        }
      ],
      "warnings": [
        "Timeline is reviewer-bound, not effort-bound: review capacity delays packets more than execution does. The plan stays feasible — the schedule stretches to fit review capacity."
      ]
    },
    {
      "id": "balanced_hybrid@0.7",
      "templateId": "balanced_hybrid",
      "label": "Split execution: AI-suitable share to agents, rest to engineers (scope 70%, lowest-priority work deferred)",
      "scopePct": 0.7,
      "aiModelId": "anthropic/claude-sonnet-5",
      "resources": [
        {
          "ref": "ai-coding-agents",
          "label": "AI coding agents",
          "type": "ai_agent",
          "level": "na",
          "quantity": 2
        },
        {
          "ref": "platform-engineers",
          "label": "Platform engineers",
          "type": "engineer",
          "level": "mid",
          "quantity": 3
        },
        {
          "ref": "staff-sre-sole-approver-",
          "label": "Staff SRE (sole approver)",
          "type": "engineer",
          "level": "staff",
          "quantity": 1
        }
      ],
      "packets": [
        {
          "id": "SRE-401",
          "taskRefs": [
            "SRE-401"
          ],
          "category": "infra",
          "effortHours": {
            "optimistic": 32,
            "expected": 48,
            "pessimistic": 72
          },
          "aiSuitability": 0.6,
          "requiredSkills": [
            "infra",
            "synthetic-fixture"
          ],
          "securitySensitivity": "none",
          "dependencies": []
        },
        {
          "id": "SRE-402",
          "taskRefs": [
            "SRE-402"
          ],
          "category": "infra",
          "effortHours": {
            "optimistic": 32,
            "expected": 48,
            "pessimistic": 72
          },
          "aiSuitability": 0.1,
          "requiredSkills": [
            "infra",
            "security",
            "synthetic-fixture"
          ],
          "securitySensitivity": "high",
          "dependencies": []
        },
        {
          "id": "SRE-403",
          "taskRefs": [
            "SRE-403"
          ],
          "category": "synthetic-fixture",
          "effortHours": {
            "optimistic": 12,
            "expected": 18,
            "pessimistic": 27
          },
          "aiSuitability": 0.6,
          "requiredSkills": [
            "synthetic-fixture"
          ],
          "securitySensitivity": "none",
          "dependencies": []
        },
        {
          "id": "SRE-404",
          "taskRefs": [
            "SRE-404"
          ],
          "category": "synthetic-fixture",
          "effortHours": {
            "optimistic": 32,
            "expected": 48,
            "pessimistic": 72
          },
          "aiSuitability": 0.6,
          "requiredSkills": [
            "synthetic-fixture"
          ],
          "securitySensitivity": "none",
          "dependencies": []
        },
        {
          "id": "SRE-405",
          "taskRefs": [
            "SRE-405"
          ],
          "category": "infra",
          "effortHours": {
            "optimistic": 32,
            "expected": 48,
            "pessimistic": 72
          },
          "aiSuitability": 0.6,
          "requiredSkills": [
            "infra",
            "synthetic-fixture"
          ],
          "securitySensitivity": "none",
          "dependencies": []
        },
        {
          "id": "SRE-406",
          "taskRefs": [
            "SRE-406"
          ],
          "category": "infra",
          "effortHours": {
            "optimistic": 32,
            "expected": 48,
            "pessimistic": 72
          },
          "aiSuitability": 0.6,
          "requiredSkills": [
            "infra",
            "synthetic-fixture"
          ],
          "securitySensitivity": "none",
          "dependencies": [
            "SRE-401"
          ]
        },
        {
          "id": "SRE-407",
          "taskRefs": [
            "SRE-407"
          ],
          "category": "synthetic-fixture",
          "effortHours": {
            "optimistic": 20,
            "expected": 30,
            "pessimistic": 45
          },
          "aiSuitability": 0.6,
          "requiredSkills": [
            "synthetic-fixture"
          ],
          "securitySensitivity": "none",
          "dependencies": []
        },
        {
          "id": "SRE-408",
          "taskRefs": [
            "SRE-408"
          ],
          "category": "synthetic-fixture",
          "effortHours": {
            "optimistic": 20,
            "expected": 30,
            "pessimistic": 45
          },
          "aiSuitability": 0.6,
          "requiredSkills": [
            "synthetic-fixture"
          ],
          "securitySensitivity": "none",
          "dependencies": []
        },
        {
          "id": "SRE-409",
          "taskRefs": [
            "SRE-409"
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
          "id": "SRE-410",
          "taskRefs": [
            "SRE-410"
          ],
          "category": "synthetic-fixture",
          "effortHours": {
            "optimistic": 20,
            "expected": 30,
            "pessimistic": 45
          },
          "aiSuitability": 0.6,
          "requiredSkills": [
            "synthetic-fixture"
          ],
          "securitySensitivity": "none",
          "dependencies": []
        },
        {
          "id": "SRE-411",
          "taskRefs": [
            "SRE-411"
          ],
          "category": "synthetic-fixture",
          "effortHours": {
            "optimistic": 20,
            "expected": 30,
            "pessimistic": 45
          },
          "aiSuitability": 0.6,
          "requiredSkills": [
            "synthetic-fixture"
          ],
          "securitySensitivity": "none",
          "dependencies": [
            "SRE-407"
          ]
        },
        {
          "id": "SRE-412",
          "taskRefs": [
            "SRE-412"
          ],
          "category": "infra",
          "effortHours": {
            "optimistic": 20,
            "expected": 30,
            "pessimistic": 45
          },
          "aiSuitability": 0.6,
          "requiredSkills": [
            "infra",
            "synthetic-fixture"
          ],
          "securitySensitivity": "none",
          "dependencies": []
        },
        {
          "id": "SRE-413",
          "taskRefs": [
            "SRE-413"
          ],
          "category": "security",
          "effortHours": {
            "optimistic": 32,
            "expected": 48,
            "pessimistic": 72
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
          "id": "SRE-414",
          "taskRefs": [
            "SRE-414"
          ],
          "category": "synthetic-fixture",
          "effortHours": {
            "optimistic": 12,
            "expected": 18,
            "pessimistic": 27
          },
          "aiSuitability": 0.6,
          "requiredSkills": [
            "synthetic-fixture"
          ],
          "securitySensitivity": "none",
          "dependencies": []
        },
        {
          "id": "SRE-415",
          "taskRefs": [
            "SRE-415"
          ],
          "category": "synthetic-fixture",
          "effortHours": {
            "optimistic": 12,
            "expected": 18,
            "pessimistic": 27
          },
          "aiSuitability": 0.6,
          "requiredSkills": [
            "synthetic-fixture"
          ],
          "securitySensitivity": "none",
          "dependencies": []
        },
        {
          "id": "SRE-416",
          "taskRefs": [
            "SRE-416"
          ],
          "category": "synthetic-fixture",
          "effortHours": {
            "optimistic": 12,
            "expected": 18,
            "pessimistic": 27
          },
          "aiSuitability": 0.6,
          "requiredSkills": [
            "synthetic-fixture"
          ],
          "securitySensitivity": "none",
          "dependencies": []
        },
        {
          "id": "SRE-417",
          "taskRefs": [
            "SRE-417"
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
          "id": "SRE-418",
          "taskRefs": [
            "SRE-418"
          ],
          "category": "synthetic-fixture",
          "effortHours": {
            "optimistic": 12,
            "expected": 18,
            "pessimistic": 27
          },
          "aiSuitability": 0.6,
          "requiredSkills": [
            "synthetic-fixture"
          ],
          "securitySensitivity": "none",
          "dependencies": []
        },
        {
          "id": "SRE-419",
          "taskRefs": [
            "SRE-419"
          ],
          "category": "synthetic-fixture",
          "effortHours": {
            "optimistic": 20,
            "expected": 30,
            "pessimistic": 45
          },
          "aiSuitability": 0.6,
          "requiredSkills": [
            "synthetic-fixture"
          ],
          "securitySensitivity": "none",
          "dependencies": []
        },
        {
          "id": "SRE-420",
          "taskRefs": [
            "SRE-420"
          ],
          "category": "synthetic-fixture",
          "effortHours": {
            "optimistic": 32,
            "expected": 48,
            "pessimistic": 72
          },
          "aiSuitability": 0.6,
          "requiredSkills": [
            "synthetic-fixture"
          ],
          "securitySensitivity": "none",
          "dependencies": []
        },
        {
          "id": "SRE-421",
          "taskRefs": [
            "SRE-421"
          ],
          "category": "security",
          "effortHours": {
            "optimistic": 20,
            "expected": 30,
            "pessimistic": 45
          },
          "aiSuitability": 0.1,
          "requiredSkills": [
            "security",
            "synthetic-fixture"
          ],
          "securitySensitivity": "high",
          "dependencies": [
            "SRE-406"
          ]
        },
        {
          "id": "SRE-422",
          "taskRefs": [
            "SRE-422"
          ],
          "category": "synthetic-fixture",
          "effortHours": {
            "optimistic": 12,
            "expected": 18,
            "pessimistic": 27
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
          "packetId": "SRE-401",
          "resourceRef": "ai-coding-agents",
          "share": 0.6,
          "executionMode": "ai_generation"
        },
        {
          "packetId": "SRE-401",
          "resourceRef": "platform-engineers",
          "share": 0.4,
          "executionMode": "human"
        },
        {
          "packetId": "SRE-402",
          "resourceRef": "platform-engineers",
          "share": 1,
          "executionMode": "human"
        },
        {
          "packetId": "SRE-403",
          "resourceRef": "ai-coding-agents",
          "share": 0.6,
          "executionMode": "ai_generation"
        },
        {
          "packetId": "SRE-403",
          "resourceRef": "platform-engineers",
          "share": 0.4,
          "executionMode": "human"
        },
        {
          "packetId": "SRE-404",
          "resourceRef": "ai-coding-agents",
          "share": 0.6,
          "executionMode": "ai_generation"
        },
        {
          "packetId": "SRE-404",
          "resourceRef": "platform-engineers",
          "share": 0.4,
          "executionMode": "human"
        },
        {
          "packetId": "SRE-405",
          "resourceRef": "ai-coding-agents",
          "share": 0.6,
          "executionMode": "ai_generation"
        },
        {
          "packetId": "SRE-405",
          "resourceRef": "platform-engineers",
          "share": 0.4,
          "executionMode": "human"
        },
        {
          "packetId": "SRE-406",
          "resourceRef": "ai-coding-agents",
          "share": 0.6,
          "executionMode": "ai_generation"
        },
        {
          "packetId": "SRE-406",
          "resourceRef": "platform-engineers",
          "share": 0.4,
          "executionMode": "human"
        },
        {
          "packetId": "SRE-407",
          "resourceRef": "ai-coding-agents",
          "share": 0.6,
          "executionMode": "ai_generation"
        },
        {
          "packetId": "SRE-407",
          "resourceRef": "platform-engineers",
          "share": 0.4,
          "executionMode": "human"
        },
        {
          "packetId": "SRE-408",
          "resourceRef": "ai-coding-agents",
          "share": 0.6,
          "executionMode": "ai_generation"
        },
        {
          "packetId": "SRE-408",
          "resourceRef": "platform-engineers",
          "share": 0.4,
          "executionMode": "human"
        },
        {
          "packetId": "SRE-409",
          "resourceRef": "ai-coding-agents",
          "share": 0.6,
          "executionMode": "ai_generation"
        },
        {
          "packetId": "SRE-409",
          "resourceRef": "platform-engineers",
          "share": 0.4,
          "executionMode": "human"
        },
        {
          "packetId": "SRE-410",
          "resourceRef": "ai-coding-agents",
          "share": 0.6,
          "executionMode": "ai_generation"
        },
        {
          "packetId": "SRE-410",
          "resourceRef": "platform-engineers",
          "share": 0.4,
          "executionMode": "human"
        },
        {
          "packetId": "SRE-411",
          "resourceRef": "ai-coding-agents",
          "share": 0.6,
          "executionMode": "ai_generation"
        },
        {
          "packetId": "SRE-411",
          "resourceRef": "platform-engineers",
          "share": 0.4,
          "executionMode": "human"
        },
        {
          "packetId": "SRE-412",
          "resourceRef": "ai-coding-agents",
          "share": 0.6,
          "executionMode": "ai_generation"
        },
        {
          "packetId": "SRE-412",
          "resourceRef": "platform-engineers",
          "share": 0.4,
          "executionMode": "human"
        },
        {
          "packetId": "SRE-413",
          "resourceRef": "platform-engineers",
          "share": 1,
          "executionMode": "human"
        },
        {
          "packetId": "SRE-414",
          "resourceRef": "ai-coding-agents",
          "share": 0.6,
          "executionMode": "ai_generation"
        },
        {
          "packetId": "SRE-414",
          "resourceRef": "platform-engineers",
          "share": 0.4,
          "executionMode": "human"
        },
        {
          "packetId": "SRE-415",
          "resourceRef": "ai-coding-agents",
          "share": 0.6,
          "executionMode": "ai_generation"
        },
        {
          "packetId": "SRE-415",
          "resourceRef": "platform-engineers",
          "share": 0.4,
          "executionMode": "human"
        },
        {
          "packetId": "SRE-416",
          "resourceRef": "ai-coding-agents",
          "share": 0.6,
          "executionMode": "ai_generation"
        },
        {
          "packetId": "SRE-416",
          "resourceRef": "platform-engineers",
          "share": 0.4,
          "executionMode": "human"
        },
        {
          "packetId": "SRE-417",
          "resourceRef": "ai-coding-agents",
          "share": 0.6,
          "executionMode": "ai_generation"
        },
        {
          "packetId": "SRE-417",
          "resourceRef": "platform-engineers",
          "share": 0.4,
          "executionMode": "human"
        },
        {
          "packetId": "SRE-418",
          "resourceRef": "ai-coding-agents",
          "share": 0.6,
          "executionMode": "ai_generation"
        },
        {
          "packetId": "SRE-418",
          "resourceRef": "platform-engineers",
          "share": 0.4,
          "executionMode": "human"
        },
        {
          "packetId": "SRE-419",
          "resourceRef": "ai-coding-agents",
          "share": 0.6,
          "executionMode": "ai_generation"
        },
        {
          "packetId": "SRE-419",
          "resourceRef": "platform-engineers",
          "share": 0.4,
          "executionMode": "human"
        },
        {
          "packetId": "SRE-420",
          "resourceRef": "ai-coding-agents",
          "share": 0.6,
          "executionMode": "ai_generation"
        },
        {
          "packetId": "SRE-420",
          "resourceRef": "platform-engineers",
          "share": 0.4,
          "executionMode": "human"
        },
        {
          "packetId": "SRE-421",
          "resourceRef": "platform-engineers",
          "share": 1,
          "executionMode": "human"
        },
        {
          "packetId": "SRE-422",
          "resourceRef": "ai-coding-agents",
          "share": 0.6,
          "executionMode": "ai_generation"
        },
        {
          "packetId": "SRE-422",
          "resourceRef": "platform-engineers",
          "share": 0.4,
          "executionMode": "human"
        }
      ],
      "reviewChains": {
        "SRE-401": [
          {
            "resourceRef": "staff-sre-sole-approver-",
            "hours": {
              "optimistic": 3.2,
              "expected": 4.800000000000001,
              "pessimistic": 7.2
            },
            "kind": "code_review"
          }
        ],
        "SRE-402": [
          {
            "resourceRef": "staff-sre-sole-approver-",
            "hours": {
              "optimistic": 3.2,
              "expected": 4.800000000000001,
              "pessimistic": 7.2
            },
            "kind": "code_review"
          }
        ],
        "SRE-403": [
          {
            "resourceRef": "staff-sre-sole-approver-",
            "hours": {
              "optimistic": 1.2000000000000002,
              "expected": 2,
              "pessimistic": 4
            },
            "kind": "code_review"
          }
        ],
        "SRE-404": [
          {
            "resourceRef": "staff-sre-sole-approver-",
            "hours": {
              "optimistic": 3.2,
              "expected": 4.800000000000001,
              "pessimistic": 7.2
            },
            "kind": "code_review"
          }
        ],
        "SRE-405": [
          {
            "resourceRef": "staff-sre-sole-approver-",
            "hours": {
              "optimistic": 3.2,
              "expected": 4.800000000000001,
              "pessimistic": 7.2
            },
            "kind": "code_review"
          }
        ],
        "SRE-406": [
          {
            "resourceRef": "staff-sre-sole-approver-",
            "hours": {
              "optimistic": 3.2,
              "expected": 4.800000000000001,
              "pessimistic": 7.2
            },
            "kind": "code_review"
          }
        ],
        "SRE-407": [
          {
            "resourceRef": "staff-sre-sole-approver-",
            "hours": {
              "optimistic": 2,
              "expected": 3,
              "pessimistic": 4.5
            },
            "kind": "code_review"
          }
        ],
        "SRE-408": [
          {
            "resourceRef": "staff-sre-sole-approver-",
            "hours": {
              "optimistic": 2,
              "expected": 3,
              "pessimistic": 4.5
            },
            "kind": "code_review"
          }
        ],
        "SRE-409": [
          {
            "resourceRef": "staff-sre-sole-approver-",
            "hours": {
              "optimistic": 1.6,
              "expected": 3.2,
              "pessimistic": 6.4
            },
            "kind": "code_review"
          }
        ],
        "SRE-410": [
          {
            "resourceRef": "staff-sre-sole-approver-",
            "hours": {
              "optimistic": 2,
              "expected": 3,
              "pessimistic": 4.5
            },
            "kind": "code_review"
          }
        ],
        "SRE-411": [
          {
            "resourceRef": "staff-sre-sole-approver-",
            "hours": {
              "optimistic": 2,
              "expected": 3,
              "pessimistic": 4.5
            },
            "kind": "code_review"
          }
        ],
        "SRE-412": [
          {
            "resourceRef": "staff-sre-sole-approver-",
            "hours": {
              "optimistic": 2,
              "expected": 3,
              "pessimistic": 4.5
            },
            "kind": "code_review"
          }
        ],
        "SRE-413": [
          {
            "resourceRef": "staff-sre-sole-approver-",
            "hours": {
              "optimistic": 3.2,
              "expected": 4.800000000000001,
              "pessimistic": 7.2
            },
            "kind": "code_review"
          }
        ],
        "SRE-414": [
          {
            "resourceRef": "staff-sre-sole-approver-",
            "hours": {
              "optimistic": 1.2000000000000002,
              "expected": 2,
              "pessimistic": 4
            },
            "kind": "code_review"
          }
        ],
        "SRE-415": [
          {
            "resourceRef": "staff-sre-sole-approver-",
            "hours": {
              "optimistic": 1.2000000000000002,
              "expected": 2,
              "pessimistic": 4
            },
            "kind": "code_review"
          }
        ],
        "SRE-416": [
          {
            "resourceRef": "staff-sre-sole-approver-",
            "hours": {
              "optimistic": 1.2000000000000002,
              "expected": 2,
              "pessimistic": 4
            },
            "kind": "code_review"
          }
        ],
        "SRE-417": [
          {
            "resourceRef": "staff-sre-sole-approver-",
            "hours": {
              "optimistic": 1.6,
              "expected": 3.2,
              "pessimistic": 6.4
            },
            "kind": "code_review"
          }
        ],
        "SRE-418": [
          {
            "resourceRef": "staff-sre-sole-approver-",
            "hours": {
              "optimistic": 1.2000000000000002,
              "expected": 2,
              "pessimistic": 4
            },
            "kind": "code_review"
          }
        ],
        "SRE-419": [
          {
            "resourceRef": "staff-sre-sole-approver-",
            "hours": {
              "optimistic": 2,
              "expected": 3,
              "pessimistic": 4.5
            },
            "kind": "code_review"
          }
        ],
        "SRE-420": [
          {
            "resourceRef": "staff-sre-sole-approver-",
            "hours": {
              "optimistic": 3.2,
              "expected": 4.800000000000001,
              "pessimistic": 7.2
            },
            "kind": "code_review"
          }
        ],
        "SRE-421": [
          {
            "resourceRef": "staff-sre-sole-approver-",
            "hours": {
              "optimistic": 2,
              "expected": 3,
              "pessimistic": 4.5
            },
            "kind": "code_review"
          }
        ],
        "SRE-422": [
          {
            "resourceRef": "staff-sre-sole-approver-",
            "hours": {
              "optimistic": 1.2000000000000002,
              "expected": 2,
              "pessimistic": 4
            },
            "kind": "code_review"
          }
        ]
      },
      "mentorships": [],
      "cost": {
        "labor": {
          "optimistic": 11975.04,
          "expected": 21586.6,
          "pessimistic": 38990
        },
        "ai": {
          "optimistic": 39.38,
          "expected": 60.71,
          "pessimistic": 94.35
        },
        "mentor": {
          "optimistic": 0,
          "expected": 0,
          "pessimistic": 0
        },
        "reviewer": {
          "optimistic": 5616,
          "expected": 10220,
          "pessimistic": 19585.5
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
          "optimistic": 256.5,
          "expected": 399.6,
          "pessimistic": 648.68
        },
        "rework": {
          "optimistic": 1691.75,
          "expected": 3045.39,
          "pessimistic": 5548.28
        },
        "total": {
          "optimistic": 19578.67,
          "expected": 35312.3,
          "pessimistic": 64866.81
        },
        "assumptions": [
          "AI cost for SRE-401: 30k in / 15k out tokens per effort hour, retry factor 1.16 from model reliability 0.86.",
          "AI cost for SRE-403: 30k in / 15k out tokens per effort hour, retry factor 1.16 from model reliability 0.86.",
          "AI cost for SRE-404: 30k in / 15k out tokens per effort hour, retry factor 1.16 from model reliability 0.86.",
          "AI cost for SRE-405: 30k in / 15k out tokens per effort hour, retry factor 1.16 from model reliability 0.86.",
          "AI cost for SRE-406: 30k in / 15k out tokens per effort hour, retry factor 1.16 from model reliability 0.86.",
          "AI cost for SRE-407: 30k in / 15k out tokens per effort hour, retry factor 1.16 from model reliability 0.86.",
          "AI cost for SRE-408: 30k in / 15k out tokens per effort hour, retry factor 1.16 from model reliability 0.86.",
          "AI cost for SRE-409: 30k in / 15k out tokens per effort hour, retry factor 1.16 from model reliability 0.86.",
          "AI cost for SRE-410: 30k in / 15k out tokens per effort hour, retry factor 1.16 from model reliability 0.86.",
          "AI cost for SRE-411: 30k in / 15k out tokens per effort hour, retry factor 1.16 from model reliability 0.86.",
          "AI cost for SRE-412: 30k in / 15k out tokens per effort hour, retry factor 1.16 from model reliability 0.86.",
          "AI cost for SRE-414: 30k in / 15k out tokens per effort hour, retry factor 1.16 from model reliability 0.86.",
          "AI cost for SRE-415: 30k in / 15k out tokens per effort hour, retry factor 1.16 from model reliability 0.86.",
          "AI cost for SRE-416: 30k in / 15k out tokens per effort hour, retry factor 1.16 from model reliability 0.86.",
          "AI cost for SRE-417: 30k in / 15k out tokens per effort hour, retry factor 1.16 from model reliability 0.86.",
          "AI cost for SRE-418: 30k in / 15k out tokens per effort hour, retry factor 1.16 from model reliability 0.86.",
          "AI cost for SRE-419: 30k in / 15k out tokens per effort hour, retry factor 1.16 from model reliability 0.86.",
          "AI cost for SRE-420: 30k in / 15k out tokens per effort hour, retry factor 1.16 from model reliability 0.86.",
          "AI cost for SRE-422: 30k in / 15k out tokens per effort hour, retry factor 1.16 from model reliability 0.86.",
          "Rework of AI-generated work is priced at the human fix rate (reviewer rate, else fallback), not token rates: humans diagnose and fix agent output.",
          "Coordination overhead: k=0.05 across 4 people at avg $113/h."
        ],
        "warnings": []
      },
      "durationWeeks": {
        "optimistic": 7.6,
        "expected": 11.84,
        "pessimistic": 19.22
      },
      "schedule": [
        {
          "packetId": "SRE-401",
          "startWeek": 0,
          "finishWeek": 1.01,
          "slackWeeks": 2.56,
          "onCriticalPath": false,
          "waitedForResources": false
        },
        {
          "packetId": "SRE-402",
          "startWeek": 0.25,
          "finishWeek": 1.78,
          "slackWeeks": 10.06,
          "onCriticalPath": false,
          "waitedForResources": true
        },
        {
          "packetId": "SRE-403",
          "startWeek": 0.69,
          "finishWeek": 2.09,
          "slackWeeks": 9.75,
          "onCriticalPath": false,
          "waitedForResources": true
        },
        {
          "packetId": "SRE-404",
          "startWeek": 0.79,
          "finishWeek": 2.86,
          "slackWeeks": 8.98,
          "onCriticalPath": false,
          "waitedForResources": true
        },
        {
          "packetId": "SRE-405",
          "startWeek": 1.04,
          "finishWeek": 3.62,
          "slackWeeks": 8.22,
          "onCriticalPath": false,
          "waitedForResources": true
        },
        {
          "packetId": "SRE-407",
          "startWeek": 1.29,
          "finishWeek": 4.09,
          "slackWeeks": 0,
          "onCriticalPath": true,
          "waitedForResources": true
        },
        {
          "packetId": "SRE-408",
          "startWeek": 1.45,
          "finishWeek": 4.57,
          "slackWeeks": 7.27,
          "onCriticalPath": false,
          "waitedForResources": true
        },
        {
          "packetId": "SRE-409",
          "startWeek": 1.6,
          "finishWeek": 5.08,
          "slackWeeks": 6.76,
          "onCriticalPath": false,
          "waitedForResources": true
        },
        {
          "packetId": "SRE-410",
          "startWeek": 1.77,
          "finishWeek": 5.55,
          "slackWeeks": 6.29,
          "onCriticalPath": false,
          "waitedForResources": true
        },
        {
          "packetId": "SRE-412",
          "startWeek": 1.93,
          "finishWeek": 6.03,
          "slackWeeks": 5.81,
          "onCriticalPath": false,
          "waitedForResources": true
        },
        {
          "packetId": "SRE-413",
          "startWeek": 2.09,
          "finishWeek": 6.79,
          "slackWeeks": 5.05,
          "onCriticalPath": false,
          "waitedForResources": true
        },
        {
          "packetId": "SRE-414",
          "startWeek": 2.53,
          "finishWeek": 7.11,
          "slackWeeks": 4.73,
          "onCriticalPath": false,
          "waitedForResources": true
        },
        {
          "packetId": "SRE-415",
          "startWeek": 2.62,
          "finishWeek": 7.43,
          "slackWeeks": 4.41,
          "onCriticalPath": false,
          "waitedForResources": true
        },
        {
          "packetId": "SRE-416",
          "startWeek": 2.72,
          "finishWeek": 7.74,
          "slackWeeks": 4.1,
          "onCriticalPath": false,
          "waitedForResources": true
        },
        {
          "packetId": "SRE-417",
          "startWeek": 2.81,
          "finishWeek": 8.25,
          "slackWeeks": 3.59,
          "onCriticalPath": false,
          "waitedForResources": true
        },
        {
          "packetId": "SRE-418",
          "startWeek": 2.98,
          "finishWeek": 8.57,
          "slackWeeks": 3.27,
          "onCriticalPath": false,
          "waitedForResources": true
        },
        {
          "packetId": "SRE-419",
          "startWeek": 3.07,
          "finishWeek": 9.05,
          "slackWeeks": 2.79,
          "onCriticalPath": false,
          "waitedForResources": true
        },
        {
          "packetId": "SRE-420",
          "startWeek": 3.23,
          "finishWeek": 9.81,
          "slackWeeks": 2.03,
          "onCriticalPath": false,
          "waitedForResources": true
        },
        {
          "packetId": "SRE-422",
          "startWeek": 3.48,
          "finishWeek": 10.13,
          "slackWeeks": 1.71,
          "onCriticalPath": false,
          "waitedForResources": true
        },
        {
          "packetId": "SRE-406",
          "startWeek": 3.58,
          "finishWeek": 10.89,
          "slackWeeks": 0,
          "onCriticalPath": true,
          "waitedForResources": true
        },
        {
          "packetId": "SRE-411",
          "startWeek": 4.09,
          "finishWeek": 11.36,
          "slackWeeks": 0.48,
          "onCriticalPath": false,
          "waitedForResources": false
        },
        {
          "packetId": "SRE-421",
          "startWeek": 10.89,
          "finishWeek": 11.84,
          "slackWeeks": 0,
          "onCriticalPath": true,
          "waitedForResources": false
        }
      ],
      "criticalPath": [
        "SRE-407",
        "SRE-406",
        "SRE-421"
      ],
      "risk": 0.23,
      "confidence": 0.623,
      "paretoOptimal": false,
      "dominatedBy": [],
      "tags": [],
      "requiresHumanReview": true,
      "reviewReasons": [
        "Plan allocates people to work; final personnel decisions remain human-controlled."
      ],
      "rejectionReasons": [
        {
          "code": "DEADLINE_EXCEEDED",
          "message": "Expected duration 11.84 weeks exceeds the 11-week deadline.",
          "bindingConstraint": "deadline"
        }
      ],
      "warnings": [
        "Timeline is reviewer-bound, not effort-bound: review capacity delays packets more than execution does. The plan stays feasible — the schedule stretches to fit review capacity."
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
- Provide work.items in company context.
- Estimate effort for "Root-cause the weekly latency spike on the routing API" (SRE-409).
- Estimate effort for "Fix flaky deploy pipeline on Mondays" (SRE-417).

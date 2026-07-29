# Planning analysis — SYNTHETIC — Helios Health — HIPAA remediation quarter

Goal: Close every mock-audit finding before Oct 12 fieldwork without breaching policy.
Constraints: budget $260,000, deadline 10 weeks, risk tolerance low.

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
          "ref": "engineers",
          "label": "Engineers",
          "type": "engineer",
          "level": "mid",
          "quantity": 4
        },
        {
          "ref": "senior-engineers-clinical-platform-",
          "label": "Senior engineers (clinical platform)",
          "type": "engineer",
          "level": "senior",
          "quantity": 1
        }
      ],
      "packets": [
        {
          "id": "HEL-501",
          "taskRefs": [
            "HEL-501"
          ],
          "category": "security",
          "effortHours": {
            "optimistic": 52,
            "expected": 78,
            "pessimistic": 117
          },
          "aiSuitability": 0.1,
          "requiredSkills": [
            "security",
            "phi",
            "synthetic-fixture"
          ],
          "securitySensitivity": "high",
          "dependencies": []
        },
        {
          "id": "HEL-502",
          "taskRefs": [
            "HEL-502"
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
            "phi",
            "synthetic-fixture"
          ],
          "securitySensitivity": "high",
          "dependencies": [
            "HEL-501"
          ]
        },
        {
          "id": "HEL-503",
          "taskRefs": [
            "HEL-503"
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
            "compliance",
            "synthetic-fixture"
          ],
          "securitySensitivity": "high",
          "dependencies": []
        },
        {
          "id": "HEL-504",
          "taskRefs": [
            "HEL-504"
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
          "dependencies": [
            "HEL-503"
          ]
        },
        {
          "id": "HEL-505",
          "taskRefs": [
            "HEL-505"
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
            "phi",
            "synthetic-fixture"
          ],
          "securitySensitivity": "high",
          "dependencies": []
        },
        {
          "id": "HEL-506",
          "taskRefs": [
            "HEL-506"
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
            "phi",
            "synthetic-fixture"
          ],
          "securitySensitivity": "high",
          "dependencies": [
            "HEL-505"
          ]
        },
        {
          "id": "HEL-507",
          "taskRefs": [
            "HEL-507"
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
            "phi",
            "synthetic-fixture"
          ],
          "securitySensitivity": "high",
          "dependencies": []
        },
        {
          "id": "HEL-508",
          "taskRefs": [
            "HEL-508"
          ],
          "category": "security",
          "effortHours": {
            "optimistic": 12,
            "expected": 18,
            "pessimistic": 27
          },
          "aiSuitability": 0.1,
          "requiredSkills": [
            "security",
            "synthetic-fixture"
          ],
          "securitySensitivity": "high",
          "dependencies": [
            "HEL-507"
          ]
        },
        {
          "id": "HEL-509",
          "taskRefs": [
            "HEL-509"
          ],
          "category": "compliance",
          "effortHours": {
            "optimistic": 32,
            "expected": 48,
            "pessimistic": 72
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
          "id": "HEL-510",
          "taskRefs": [
            "HEL-510"
          ],
          "category": "compliance",
          "effortHours": {
            "optimistic": 20,
            "expected": 30,
            "pessimistic": 45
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
          "id": "HEL-511",
          "taskRefs": [
            "HEL-511"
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
            "phi",
            "synthetic-fixture"
          ],
          "securitySensitivity": "high",
          "dependencies": []
        },
        {
          "id": "HEL-512",
          "taskRefs": [
            "HEL-512"
          ],
          "category": "compliance",
          "effortHours": {
            "optimistic": 12,
            "expected": 18,
            "pessimistic": 27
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
          "id": "HEL-513",
          "taskRefs": [
            "HEL-513"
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
          "dependencies": []
        },
        {
          "id": "HEL-514",
          "taskRefs": [
            "HEL-514"
          ],
          "category": "security",
          "effortHours": {
            "optimistic": 12,
            "expected": 18,
            "pessimistic": 27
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
          "id": "HEL-515",
          "taskRefs": [
            "HEL-515"
          ],
          "category": "security",
          "effortHours": {
            "optimistic": 12,
            "expected": 18,
            "pessimistic": 27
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
          "id": "HEL-516",
          "taskRefs": [
            "HEL-516"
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
          "id": "HEL-517",
          "taskRefs": [
            "HEL-517"
          ],
          "category": "synthetic-fixture",
          "effortHours": {
            "optimistic": 8,
            "expected": 12,
            "pessimistic": 18
          },
          "aiSuitability": 0.6,
          "requiredSkills": [
            "synthetic-fixture"
          ],
          "securitySensitivity": "none",
          "dependencies": []
        },
        {
          "id": "HEL-518",
          "taskRefs": [
            "HEL-518"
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
          "id": "HEL-519",
          "taskRefs": [
            "HEL-519"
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
          "dependencies": []
        },
        {
          "id": "HEL-520",
          "taskRefs": [
            "HEL-520"
          ],
          "category": "compliance",
          "effortHours": {
            "optimistic": 20,
            "expected": 30,
            "pessimistic": 45
          },
          "aiSuitability": 0.6,
          "requiredSkills": [
            "compliance",
            "synthetic-fixture"
          ],
          "securitySensitivity": "none",
          "dependencies": []
        }
      ],
      "assignments": [
        {
          "packetId": "HEL-501",
          "resourceRef": "engineers",
          "share": 1,
          "executionMode": "human"
        },
        {
          "packetId": "HEL-502",
          "resourceRef": "engineers",
          "share": 1,
          "executionMode": "human"
        },
        {
          "packetId": "HEL-503",
          "resourceRef": "engineers",
          "share": 1,
          "executionMode": "human"
        },
        {
          "packetId": "HEL-504",
          "resourceRef": "engineers",
          "share": 1,
          "executionMode": "human"
        },
        {
          "packetId": "HEL-505",
          "resourceRef": "engineers",
          "share": 1,
          "executionMode": "human"
        },
        {
          "packetId": "HEL-506",
          "resourceRef": "engineers",
          "share": 1,
          "executionMode": "human"
        },
        {
          "packetId": "HEL-507",
          "resourceRef": "engineers",
          "share": 1,
          "executionMode": "human"
        },
        {
          "packetId": "HEL-508",
          "resourceRef": "engineers",
          "share": 1,
          "executionMode": "human"
        },
        {
          "packetId": "HEL-509",
          "resourceRef": "engineers",
          "share": 1,
          "executionMode": "human"
        },
        {
          "packetId": "HEL-510",
          "resourceRef": "engineers",
          "share": 1,
          "executionMode": "human"
        },
        {
          "packetId": "HEL-511",
          "resourceRef": "engineers",
          "share": 1,
          "executionMode": "human"
        },
        {
          "packetId": "HEL-512",
          "resourceRef": "engineers",
          "share": 1,
          "executionMode": "human"
        },
        {
          "packetId": "HEL-513",
          "resourceRef": "engineers",
          "share": 1,
          "executionMode": "human"
        },
        {
          "packetId": "HEL-514",
          "resourceRef": "engineers",
          "share": 1,
          "executionMode": "human"
        },
        {
          "packetId": "HEL-515",
          "resourceRef": "engineers",
          "share": 1,
          "executionMode": "human"
        },
        {
          "packetId": "HEL-516",
          "resourceRef": "engineers",
          "share": 1,
          "executionMode": "human"
        },
        {
          "packetId": "HEL-517",
          "resourceRef": "engineers",
          "share": 1,
          "executionMode": "human"
        },
        {
          "packetId": "HEL-518",
          "resourceRef": "engineers",
          "share": 1,
          "executionMode": "human"
        },
        {
          "packetId": "HEL-519",
          "resourceRef": "engineers",
          "share": 1,
          "executionMode": "human"
        },
        {
          "packetId": "HEL-520",
          "resourceRef": "engineers",
          "share": 1,
          "executionMode": "human"
        }
      ],
      "reviewChains": {
        "HEL-501": [
          {
            "resourceRef": "senior-engineers-clinical-platform-",
            "hours": {
              "optimistic": 5.2,
              "expected": 7.800000000000001,
              "pessimistic": 11.700000000000001
            },
            "kind": "code_review"
          }
        ],
        "HEL-502": [
          {
            "resourceRef": "senior-engineers-clinical-platform-",
            "hours": {
              "optimistic": 3.2,
              "expected": 4.800000000000001,
              "pessimistic": 7.2
            },
            "kind": "code_review"
          }
        ],
        "HEL-503": [
          {
            "resourceRef": "senior-engineers-clinical-platform-",
            "hours": {
              "optimistic": 3.2,
              "expected": 4.800000000000001,
              "pessimistic": 7.2
            },
            "kind": "code_review"
          }
        ],
        "HEL-504": [
          {
            "resourceRef": "senior-engineers-clinical-platform-",
            "hours": {
              "optimistic": 3.2,
              "expected": 4.800000000000001,
              "pessimistic": 7.2
            },
            "kind": "code_review"
          }
        ],
        "HEL-505": [
          {
            "resourceRef": "senior-engineers-clinical-platform-",
            "hours": {
              "optimistic": 3.2,
              "expected": 4.800000000000001,
              "pessimistic": 7.2
            },
            "kind": "code_review"
          }
        ],
        "HEL-506": [
          {
            "resourceRef": "senior-engineers-clinical-platform-",
            "hours": {
              "optimistic": 2,
              "expected": 3,
              "pessimistic": 4.5
            },
            "kind": "code_review"
          }
        ],
        "HEL-507": [
          {
            "resourceRef": "senior-engineers-clinical-platform-",
            "hours": {
              "optimistic": 3.2,
              "expected": 4.800000000000001,
              "pessimistic": 7.2
            },
            "kind": "code_review"
          }
        ],
        "HEL-508": [
          {
            "resourceRef": "senior-engineers-clinical-platform-",
            "hours": {
              "optimistic": 1.2000000000000002,
              "expected": 1.8,
              "pessimistic": 2.7
            },
            "kind": "code_review"
          }
        ],
        "HEL-509": [
          {
            "resourceRef": "senior-engineers-clinical-platform-",
            "hours": {
              "optimistic": 3.2,
              "expected": 4.800000000000001,
              "pessimistic": 7.2
            },
            "kind": "code_review"
          }
        ],
        "HEL-510": [
          {
            "resourceRef": "senior-engineers-clinical-platform-",
            "hours": {
              "optimistic": 2,
              "expected": 3,
              "pessimistic": 4.5
            },
            "kind": "code_review"
          }
        ],
        "HEL-511": [
          {
            "resourceRef": "senior-engineers-clinical-platform-",
            "hours": {
              "optimistic": 3.2,
              "expected": 4.800000000000001,
              "pessimistic": 7.2
            },
            "kind": "code_review"
          }
        ],
        "HEL-512": [
          {
            "resourceRef": "senior-engineers-clinical-platform-",
            "hours": {
              "optimistic": 1.2000000000000002,
              "expected": 1.8,
              "pessimistic": 2.7
            },
            "kind": "code_review"
          }
        ],
        "HEL-513": [
          {
            "resourceRef": "senior-engineers-clinical-platform-",
            "hours": {
              "optimistic": 2,
              "expected": 3,
              "pessimistic": 4.5
            },
            "kind": "code_review"
          }
        ],
        "HEL-514": [
          {
            "resourceRef": "senior-engineers-clinical-platform-",
            "hours": {
              "optimistic": 1.2000000000000002,
              "expected": 1.8,
              "pessimistic": 2.7
            },
            "kind": "code_review"
          }
        ],
        "HEL-515": [
          {
            "resourceRef": "senior-engineers-clinical-platform-",
            "hours": {
              "optimistic": 1.2000000000000002,
              "expected": 1.8,
              "pessimistic": 2.7
            },
            "kind": "code_review"
          }
        ],
        "HEL-516": [
          {
            "resourceRef": "senior-engineers-clinical-platform-",
            "hours": {
              "optimistic": 2,
              "expected": 3,
              "pessimistic": 4.5
            },
            "kind": "code_review"
          }
        ],
        "HEL-517": [
          {
            "resourceRef": "senior-engineers-clinical-platform-",
            "hours": {
              "optimistic": 0.8,
              "expected": 1.2000000000000002,
              "pessimistic": 1.8
            },
            "kind": "code_review"
          }
        ],
        "HEL-518": [
          {
            "resourceRef": "senior-engineers-clinical-platform-",
            "hours": {
              "optimistic": 3.2,
              "expected": 4.800000000000001,
              "pessimistic": 7.2
            },
            "kind": "code_review"
          }
        ],
        "HEL-519": [
          {
            "resourceRef": "senior-engineers-clinical-platform-",
            "hours": {
              "optimistic": 2,
              "expected": 3,
              "pessimistic": 4.5
            },
            "kind": "code_review"
          }
        ],
        "HEL-520": [
          {
            "resourceRef": "senior-engineers-clinical-platform-",
            "hours": {
              "optimistic": 2,
              "expected": 3,
              "pessimistic": 4.5
            },
            "kind": "code_review"
          }
        ]
      },
      "mentorships": [],
      "cost": {
        "labor": {
          "optimistic": 33880,
          "expected": 59532,
          "pessimistic": 103455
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
          "optimistic": 4743.2,
          "expected": 8131.2,
          "pessimistic": 14157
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
          "optimistic": 481.12,
          "expected": 721.2,
          "pessimistic": 1082.03
        },
        "rework": {
          "optimistic": 914.76,
          "expected": 1607.36,
          "pessimistic": 2793.29
        },
        "total": {
          "optimistic": 40019.08,
          "expected": 69991.76,
          "pessimistic": 121487.32
        },
        "assumptions": [
          "Coordination overhead: k=0.05 across 5 people at avg $97/h."
        ],
        "warnings": []
      },
      "durationWeeks": {
        "optimistic": 9.92,
        "expected": 14.87,
        "pessimistic": 22.31
      },
      "schedule": [
        {
          "packetId": "HEL-501",
          "startWeek": 0,
          "finishWeek": 2.17,
          "slackWeeks": 2.59,
          "onCriticalPath": false,
          "waitedForResources": false
        },
        {
          "packetId": "HEL-503",
          "startWeek": 0.64,
          "finishWeek": 3.11,
          "slackWeeks": 2.04,
          "onCriticalPath": false,
          "waitedForResources": true
        },
        {
          "packetId": "HEL-505",
          "startWeek": 1.03,
          "finishWeek": 4.05,
          "slackWeeks": 1.49,
          "onCriticalPath": false,
          "waitedForResources": true
        },
        {
          "packetId": "HEL-507",
          "startWeek": 1.42,
          "finishWeek": 4.99,
          "slackWeeks": 0.79,
          "onCriticalPath": false,
          "waitedForResources": true
        },
        {
          "packetId": "HEL-509",
          "startWeek": 1.81,
          "finishWeek": 5.93,
          "slackWeeks": 8.94,
          "onCriticalPath": false,
          "waitedForResources": true
        },
        {
          "packetId": "HEL-510",
          "startWeek": 2.21,
          "finishWeek": 6.52,
          "slackWeeks": 8.35,
          "onCriticalPath": false,
          "waitedForResources": true
        },
        {
          "packetId": "HEL-511",
          "startWeek": 2.45,
          "finishWeek": 7.46,
          "slackWeeks": 7.41,
          "onCriticalPath": false,
          "waitedForResources": true
        },
        {
          "packetId": "HEL-512",
          "startWeek": 2.84,
          "finishWeek": 7.81,
          "slackWeeks": 7.06,
          "onCriticalPath": false,
          "waitedForResources": true
        },
        {
          "packetId": "HEL-513",
          "startWeek": 2.99,
          "finishWeek": 8.4,
          "slackWeeks": 6.47,
          "onCriticalPath": false,
          "waitedForResources": true
        },
        {
          "packetId": "HEL-514",
          "startWeek": 3.24,
          "finishWeek": 8.75,
          "slackWeeks": 6.12,
          "onCriticalPath": false,
          "waitedForResources": true
        },
        {
          "packetId": "HEL-515",
          "startWeek": 3.38,
          "finishWeek": 9.11,
          "slackWeeks": 5.76,
          "onCriticalPath": false,
          "waitedForResources": true
        },
        {
          "packetId": "HEL-516",
          "startWeek": 3.53,
          "finishWeek": 9.7,
          "slackWeeks": 5.18,
          "onCriticalPath": false,
          "waitedForResources": true
        },
        {
          "packetId": "HEL-517",
          "startWeek": 3.77,
          "finishWeek": 9.93,
          "slackWeeks": 4.94,
          "onCriticalPath": false,
          "waitedForResources": true
        },
        {
          "packetId": "HEL-518",
          "startWeek": 3.87,
          "finishWeek": 10.87,
          "slackWeeks": 4,
          "onCriticalPath": false,
          "waitedForResources": true
        },
        {
          "packetId": "HEL-519",
          "startWeek": 4.26,
          "finishWeek": 11.46,
          "slackWeeks": 3.41,
          "onCriticalPath": false,
          "waitedForResources": true
        },
        {
          "packetId": "HEL-520",
          "startWeek": 4.51,
          "finishWeek": 12.05,
          "slackWeeks": 2.82,
          "onCriticalPath": false,
          "waitedForResources": true
        },
        {
          "packetId": "HEL-502",
          "startWeek": 4.75,
          "finishWeek": 12.99,
          "slackWeeks": 1.88,
          "onCriticalPath": false,
          "waitedForResources": true
        },
        {
          "packetId": "HEL-504",
          "startWeek": 5.15,
          "finishWeek": 13.93,
          "slackWeeks": 0.94,
          "onCriticalPath": false,
          "waitedForResources": true
        },
        {
          "packetId": "HEL-506",
          "startWeek": 5.54,
          "finishWeek": 14.52,
          "slackWeeks": 0.35,
          "onCriticalPath": false,
          "waitedForResources": true
        },
        {
          "packetId": "HEL-508",
          "startWeek": 5.78,
          "finishWeek": 14.87,
          "slackWeeks": 0,
          "onCriticalPath": true,
          "waitedForResources": true
        }
      ],
      "criticalPath": [
        "HEL-508"
      ],
      "risk": 0.075,
      "confidence": 0.667,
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
          "message": "Expected duration 14.87 weeks exceeds the 10-week deadline.",
          "bindingConstraint": "deadline"
        }
      ],
      "warnings": [
        "Timeline is reviewer-bound, not effort-bound: review capacity delays packets more than execution does. The plan stays feasible — the schedule stretches to fit review capacity."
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
          "ref": "engineers",
          "label": "Engineers",
          "type": "engineer",
          "level": "mid",
          "quantity": 1
        },
        {
          "ref": "senior-engineers-clinical-platform-",
          "label": "Senior engineers (clinical platform)",
          "type": "engineer",
          "level": "senior",
          "quantity": 1
        }
      ],
      "packets": [
        {
          "id": "HEL-501",
          "taskRefs": [
            "HEL-501"
          ],
          "category": "security",
          "effortHours": {
            "optimistic": 52,
            "expected": 78,
            "pessimistic": 117
          },
          "aiSuitability": 0.1,
          "requiredSkills": [
            "security",
            "phi",
            "synthetic-fixture"
          ],
          "securitySensitivity": "high",
          "dependencies": []
        },
        {
          "id": "HEL-502",
          "taskRefs": [
            "HEL-502"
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
            "phi",
            "synthetic-fixture"
          ],
          "securitySensitivity": "high",
          "dependencies": [
            "HEL-501"
          ]
        },
        {
          "id": "HEL-503",
          "taskRefs": [
            "HEL-503"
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
            "compliance",
            "synthetic-fixture"
          ],
          "securitySensitivity": "high",
          "dependencies": []
        },
        {
          "id": "HEL-504",
          "taskRefs": [
            "HEL-504"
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
          "dependencies": [
            "HEL-503"
          ]
        },
        {
          "id": "HEL-505",
          "taskRefs": [
            "HEL-505"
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
            "phi",
            "synthetic-fixture"
          ],
          "securitySensitivity": "high",
          "dependencies": []
        },
        {
          "id": "HEL-506",
          "taskRefs": [
            "HEL-506"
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
            "phi",
            "synthetic-fixture"
          ],
          "securitySensitivity": "high",
          "dependencies": [
            "HEL-505"
          ]
        },
        {
          "id": "HEL-507",
          "taskRefs": [
            "HEL-507"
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
            "phi",
            "synthetic-fixture"
          ],
          "securitySensitivity": "high",
          "dependencies": []
        },
        {
          "id": "HEL-508",
          "taskRefs": [
            "HEL-508"
          ],
          "category": "security",
          "effortHours": {
            "optimistic": 12,
            "expected": 18,
            "pessimistic": 27
          },
          "aiSuitability": 0.1,
          "requiredSkills": [
            "security",
            "synthetic-fixture"
          ],
          "securitySensitivity": "high",
          "dependencies": [
            "HEL-507"
          ]
        },
        {
          "id": "HEL-509",
          "taskRefs": [
            "HEL-509"
          ],
          "category": "compliance",
          "effortHours": {
            "optimistic": 32,
            "expected": 48,
            "pessimistic": 72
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
          "id": "HEL-510",
          "taskRefs": [
            "HEL-510"
          ],
          "category": "compliance",
          "effortHours": {
            "optimistic": 20,
            "expected": 30,
            "pessimistic": 45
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
          "id": "HEL-511",
          "taskRefs": [
            "HEL-511"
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
            "phi",
            "synthetic-fixture"
          ],
          "securitySensitivity": "high",
          "dependencies": []
        },
        {
          "id": "HEL-512",
          "taskRefs": [
            "HEL-512"
          ],
          "category": "compliance",
          "effortHours": {
            "optimistic": 12,
            "expected": 18,
            "pessimistic": 27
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
          "id": "HEL-513",
          "taskRefs": [
            "HEL-513"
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
          "dependencies": []
        },
        {
          "id": "HEL-514",
          "taskRefs": [
            "HEL-514"
          ],
          "category": "security",
          "effortHours": {
            "optimistic": 12,
            "expected": 18,
            "pessimistic": 27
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
          "id": "HEL-515",
          "taskRefs": [
            "HEL-515"
          ],
          "category": "security",
          "effortHours": {
            "optimistic": 12,
            "expected": 18,
            "pessimistic": 27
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
          "id": "HEL-516",
          "taskRefs": [
            "HEL-516"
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
          "id": "HEL-517",
          "taskRefs": [
            "HEL-517"
          ],
          "category": "synthetic-fixture",
          "effortHours": {
            "optimistic": 8,
            "expected": 12,
            "pessimistic": 18
          },
          "aiSuitability": 0.6,
          "requiredSkills": [
            "synthetic-fixture"
          ],
          "securitySensitivity": "none",
          "dependencies": []
        },
        {
          "id": "HEL-518",
          "taskRefs": [
            "HEL-518"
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
          "id": "HEL-519",
          "taskRefs": [
            "HEL-519"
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
          "dependencies": []
        },
        {
          "id": "HEL-520",
          "taskRefs": [
            "HEL-520"
          ],
          "category": "compliance",
          "effortHours": {
            "optimistic": 20,
            "expected": 30,
            "pessimistic": 45
          },
          "aiSuitability": 0.6,
          "requiredSkills": [
            "compliance",
            "synthetic-fixture"
          ],
          "securitySensitivity": "none",
          "dependencies": []
        }
      ],
      "assignments": [
        {
          "packetId": "HEL-501",
          "resourceRef": "engineers",
          "share": 1,
          "executionMode": "human"
        },
        {
          "packetId": "HEL-502",
          "resourceRef": "engineers",
          "share": 1,
          "executionMode": "human"
        },
        {
          "packetId": "HEL-503",
          "resourceRef": "engineers",
          "share": 1,
          "executionMode": "human"
        },
        {
          "packetId": "HEL-504",
          "resourceRef": "engineers",
          "share": 1,
          "executionMode": "human"
        },
        {
          "packetId": "HEL-505",
          "resourceRef": "engineers",
          "share": 1,
          "executionMode": "human"
        },
        {
          "packetId": "HEL-506",
          "resourceRef": "engineers",
          "share": 1,
          "executionMode": "human"
        },
        {
          "packetId": "HEL-507",
          "resourceRef": "engineers",
          "share": 1,
          "executionMode": "human"
        },
        {
          "packetId": "HEL-508",
          "resourceRef": "engineers",
          "share": 1,
          "executionMode": "human"
        },
        {
          "packetId": "HEL-509",
          "resourceRef": "ai-coding-agents",
          "share": 1,
          "executionMode": "ai_generation"
        },
        {
          "packetId": "HEL-510",
          "resourceRef": "ai-coding-agents",
          "share": 1,
          "executionMode": "ai_generation"
        },
        {
          "packetId": "HEL-511",
          "resourceRef": "engineers",
          "share": 1,
          "executionMode": "human"
        },
        {
          "packetId": "HEL-512",
          "resourceRef": "ai-coding-agents",
          "share": 1,
          "executionMode": "ai_generation"
        },
        {
          "packetId": "HEL-513",
          "resourceRef": "engineers",
          "share": 1,
          "executionMode": "human"
        },
        {
          "packetId": "HEL-514",
          "resourceRef": "engineers",
          "share": 1,
          "executionMode": "human"
        },
        {
          "packetId": "HEL-515",
          "resourceRef": "engineers",
          "share": 1,
          "executionMode": "human"
        },
        {
          "packetId": "HEL-516",
          "resourceRef": "ai-coding-agents",
          "share": 1,
          "executionMode": "ai_generation"
        },
        {
          "packetId": "HEL-517",
          "resourceRef": "ai-coding-agents",
          "share": 1,
          "executionMode": "ai_generation"
        },
        {
          "packetId": "HEL-518",
          "resourceRef": "engineers",
          "share": 1,
          "executionMode": "human"
        },
        {
          "packetId": "HEL-519",
          "resourceRef": "engineers",
          "share": 1,
          "executionMode": "human"
        },
        {
          "packetId": "HEL-520",
          "resourceRef": "ai-coding-agents",
          "share": 1,
          "executionMode": "ai_generation"
        }
      ],
      "reviewChains": {
        "HEL-501": [
          {
            "resourceRef": "senior-engineers-clinical-platform-",
            "hours": {
              "optimistic": 5.2,
              "expected": 7.800000000000001,
              "pessimistic": 11.700000000000001
            },
            "kind": "code_review"
          }
        ],
        "HEL-502": [
          {
            "resourceRef": "senior-engineers-clinical-platform-",
            "hours": {
              "optimistic": 3.2,
              "expected": 4.800000000000001,
              "pessimistic": 7.2
            },
            "kind": "code_review"
          }
        ],
        "HEL-503": [
          {
            "resourceRef": "senior-engineers-clinical-platform-",
            "hours": {
              "optimistic": 3.2,
              "expected": 4.800000000000001,
              "pessimistic": 7.2
            },
            "kind": "code_review"
          }
        ],
        "HEL-504": [
          {
            "resourceRef": "senior-engineers-clinical-platform-",
            "hours": {
              "optimistic": 3.2,
              "expected": 4.800000000000001,
              "pessimistic": 7.2
            },
            "kind": "code_review"
          }
        ],
        "HEL-505": [
          {
            "resourceRef": "senior-engineers-clinical-platform-",
            "hours": {
              "optimistic": 3.2,
              "expected": 4.800000000000001,
              "pessimistic": 7.2
            },
            "kind": "code_review"
          }
        ],
        "HEL-506": [
          {
            "resourceRef": "senior-engineers-clinical-platform-",
            "hours": {
              "optimistic": 2,
              "expected": 3,
              "pessimistic": 4.5
            },
            "kind": "code_review"
          }
        ],
        "HEL-507": [
          {
            "resourceRef": "senior-engineers-clinical-platform-",
            "hours": {
              "optimistic": 3.2,
              "expected": 4.800000000000001,
              "pessimistic": 7.2
            },
            "kind": "code_review"
          }
        ],
        "HEL-508": [
          {
            "resourceRef": "senior-engineers-clinical-platform-",
            "hours": {
              "optimistic": 1.2000000000000002,
              "expected": 1.8,
              "pessimistic": 2.7
            },
            "kind": "code_review"
          }
        ],
        "HEL-509": [
          {
            "resourceRef": "senior-engineers-clinical-platform-",
            "hours": {
              "optimistic": 3.2,
              "expected": 4.800000000000001,
              "pessimistic": 7.2
            },
            "kind": "code_review"
          }
        ],
        "HEL-510": [
          {
            "resourceRef": "senior-engineers-clinical-platform-",
            "hours": {
              "optimistic": 2,
              "expected": 3,
              "pessimistic": 4.5
            },
            "kind": "code_review"
          }
        ],
        "HEL-511": [
          {
            "resourceRef": "senior-engineers-clinical-platform-",
            "hours": {
              "optimistic": 3.2,
              "expected": 4.800000000000001,
              "pessimistic": 7.2
            },
            "kind": "code_review"
          }
        ],
        "HEL-512": [
          {
            "resourceRef": "senior-engineers-clinical-platform-",
            "hours": {
              "optimistic": 1.2000000000000002,
              "expected": 2,
              "pessimistic": 4
            },
            "kind": "code_review"
          }
        ],
        "HEL-513": [
          {
            "resourceRef": "senior-engineers-clinical-platform-",
            "hours": {
              "optimistic": 2,
              "expected": 3,
              "pessimistic": 4.5
            },
            "kind": "code_review"
          }
        ],
        "HEL-514": [
          {
            "resourceRef": "senior-engineers-clinical-platform-",
            "hours": {
              "optimistic": 1.2000000000000002,
              "expected": 1.8,
              "pessimistic": 2.7
            },
            "kind": "code_review"
          }
        ],
        "HEL-515": [
          {
            "resourceRef": "senior-engineers-clinical-platform-",
            "hours": {
              "optimistic": 1.2000000000000002,
              "expected": 1.8,
              "pessimistic": 2.7
            },
            "kind": "code_review"
          }
        ],
        "HEL-516": [
          {
            "resourceRef": "senior-engineers-clinical-platform-",
            "hours": {
              "optimistic": 2,
              "expected": 3,
              "pessimistic": 4.5
            },
            "kind": "code_review"
          }
        ],
        "HEL-517": [
          {
            "resourceRef": "senior-engineers-clinical-platform-",
            "hours": {
              "optimistic": 1,
              "expected": 2,
              "pessimistic": 4
            },
            "kind": "code_review"
          }
        ],
        "HEL-518": [
          {
            "resourceRef": "senior-engineers-clinical-platform-",
            "hours": {
              "optimistic": 3.2,
              "expected": 4.800000000000001,
              "pessimistic": 7.2
            },
            "kind": "code_review"
          }
        ],
        "HEL-519": [
          {
            "resourceRef": "senior-engineers-clinical-platform-",
            "hours": {
              "optimistic": 2,
              "expected": 3,
              "pessimistic": 4.5
            },
            "kind": "code_review"
          }
        ],
        "HEL-520": [
          {
            "resourceRef": "senior-engineers-clinical-platform-",
            "hours": {
              "optimistic": 2,
              "expected": 3,
              "pessimistic": 4.5
            },
            "kind": "code_review"
          }
        ]
      },
      "mentorships": [],
      "cost": {
        "labor": {
          "optimistic": 26040,
          "expected": 45756,
          "pessimistic": 79515
        },
        "ai": {
          "optimistic": 27.67,
          "expected": 41.51,
          "pessimistic": 62.26
        },
        "mentor": {
          "optimistic": 0,
          "expected": 0,
          "pessimistic": 0
        },
        "reviewer": {
          "optimistic": 4762.8,
          "expected": 8243.2,
          "pessimistic": 14612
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
          "optimistic": 60.09,
          "expected": 90.16,
          "pessimistic": 135.22
        },
        "rework": {
          "optimistic": 999.43,
          "expected": 1743.44,
          "pessimistic": 3031.43
        },
        "total": {
          "optimistic": 31889.99,
          "expected": 55874.31,
          "pessimistic": 97355.91
        },
        "assumptions": [
          "AI cost for HEL-509: 30k in / 15k out tokens per effort hour, retry factor 1.18 from model reliability 0.85.",
          "AI cost for HEL-510: 30k in / 15k out tokens per effort hour, retry factor 1.18 from model reliability 0.85.",
          "AI cost for HEL-512: 30k in / 15k out tokens per effort hour, retry factor 1.18 from model reliability 0.85.",
          "AI cost for HEL-516: 30k in / 15k out tokens per effort hour, retry factor 1.18 from model reliability 0.85.",
          "AI cost for HEL-517: 30k in / 15k out tokens per effort hour, retry factor 1.18 from model reliability 0.85.",
          "AI cost for HEL-520: 30k in / 15k out tokens per effort hour, retry factor 1.18 from model reliability 0.85.",
          "Rework of AI-generated work is priced at the human fix rate (reviewer rate, else fallback), not token rates: humans diagnose and fix agent output.",
          "Coordination overhead: k=0.05 across 2 people at avg $97/h."
        ],
        "warnings": []
      },
      "durationWeeks": {
        "optimistic": 12.39,
        "expected": 18.59,
        "pessimistic": 27.88
      },
      "schedule": [
        {
          "packetId": "HEL-501",
          "startWeek": 0,
          "finishWeek": 4.08,
          "slackWeeks": 9.45,
          "onCriticalPath": false,
          "waitedForResources": false
        },
        {
          "packetId": "HEL-509",
          "startWeek": 0,
          "finishWeek": 9.14,
          "slackWeeks": 9.45,
          "onCriticalPath": false,
          "waitedForResources": false
        },
        {
          "packetId": "HEL-510",
          "startWeek": 0.3,
          "finishWeek": 9.73,
          "slackWeeks": 8.86,
          "onCriticalPath": false,
          "waitedForResources": true
        },
        {
          "packetId": "HEL-512",
          "startWeek": 0.49,
          "finishWeek": 11.06,
          "slackWeeks": 7.53,
          "onCriticalPath": false,
          "waitedForResources": true
        },
        {
          "packetId": "HEL-516",
          "startWeek": 0.6,
          "finishWeek": 12.94,
          "slackWeeks": 5.65,
          "onCriticalPath": false,
          "waitedForResources": true
        },
        {
          "packetId": "HEL-517",
          "startWeek": 0.79,
          "finishWeek": 13.33,
          "slackWeeks": 5.25,
          "onCriticalPath": false,
          "waitedForResources": true
        },
        {
          "packetId": "HEL-520",
          "startWeek": 0.86,
          "finishWeek": 15.45,
          "slackWeeks": 3.14,
          "onCriticalPath": false,
          "waitedForResources": true
        },
        {
          "packetId": "HEL-503",
          "startWeek": 2.55,
          "finishWeek": 5.06,
          "slackWeeks": 10.04,
          "onCriticalPath": false,
          "waitedForResources": true
        },
        {
          "packetId": "HEL-505",
          "startWeek": 4.12,
          "finishWeek": 6.63,
          "slackWeeks": 10.04,
          "onCriticalPath": false,
          "waitedForResources": true
        },
        {
          "packetId": "HEL-507",
          "startWeek": 5.69,
          "finishWeek": 8.2,
          "slackWeeks": 9.45,
          "onCriticalPath": false,
          "waitedForResources": true
        },
        {
          "packetId": "HEL-511",
          "startWeek": 7.25,
          "finishWeek": 10.67,
          "slackWeeks": 7.92,
          "onCriticalPath": false,
          "waitedForResources": true
        },
        {
          "packetId": "HEL-513",
          "startWeek": 8.82,
          "finishWeek": 11.65,
          "slackWeeks": 6.94,
          "onCriticalPath": false,
          "waitedForResources": true
        },
        {
          "packetId": "HEL-514",
          "startWeek": 9.8,
          "finishWeek": 12,
          "slackWeeks": 6.59,
          "onCriticalPath": false,
          "waitedForResources": true
        },
        {
          "packetId": "HEL-515",
          "startWeek": 10.39,
          "finishWeek": 12.35,
          "slackWeeks": 6.24,
          "onCriticalPath": false,
          "waitedForResources": true
        },
        {
          "packetId": "HEL-518",
          "startWeek": 10.98,
          "finishWeek": 14.27,
          "slackWeeks": 4.31,
          "onCriticalPath": false,
          "waitedForResources": true
        },
        {
          "packetId": "HEL-519",
          "startWeek": 12.55,
          "finishWeek": 14.86,
          "slackWeeks": 3.73,
          "onCriticalPath": false,
          "waitedForResources": true
        },
        {
          "packetId": "HEL-502",
          "startWeek": 13.53,
          "finishWeek": 16.39,
          "slackWeeks": 2.2,
          "onCriticalPath": false,
          "waitedForResources": true
        },
        {
          "packetId": "HEL-504",
          "startWeek": 15.1,
          "finishWeek": 17.61,
          "slackWeeks": 0.98,
          "onCriticalPath": false,
          "waitedForResources": true
        },
        {
          "packetId": "HEL-506",
          "startWeek": 16.67,
          "finishWeek": 18.24,
          "slackWeeks": 0.35,
          "onCriticalPath": false,
          "waitedForResources": true
        },
        {
          "packetId": "HEL-508",
          "startWeek": 17.65,
          "finishWeek": 18.59,
          "slackWeeks": 0,
          "onCriticalPath": true,
          "waitedForResources": true
        }
      ],
      "criticalPath": [
        "HEL-508"
      ],
      "risk": 0.144,
      "confidence": 0.666,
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
          "message": "Expected duration 18.59 weeks exceeds the 10-week deadline.",
          "bindingConstraint": "deadline"
        }
      ],
      "warnings": [
        "Timeline includes resource waits: some packets are delayed by resource contention, not dependencies."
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
          "ref": "engineers",
          "label": "Engineers",
          "type": "engineer",
          "level": "mid",
          "quantity": 4
        },
        {
          "ref": "senior-engineers-clinical-platform-",
          "label": "Senior engineers (clinical platform)",
          "type": "engineer",
          "level": "senior",
          "quantity": 1
        }
      ],
      "packets": [
        {
          "id": "HEL-501",
          "taskRefs": [
            "HEL-501"
          ],
          "category": "security",
          "effortHours": {
            "optimistic": 52,
            "expected": 78,
            "pessimistic": 117
          },
          "aiSuitability": 0.1,
          "requiredSkills": [
            "security",
            "phi",
            "synthetic-fixture"
          ],
          "securitySensitivity": "high",
          "dependencies": []
        },
        {
          "id": "HEL-502",
          "taskRefs": [
            "HEL-502"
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
            "phi",
            "synthetic-fixture"
          ],
          "securitySensitivity": "high",
          "dependencies": [
            "HEL-501"
          ]
        },
        {
          "id": "HEL-503",
          "taskRefs": [
            "HEL-503"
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
            "compliance",
            "synthetic-fixture"
          ],
          "securitySensitivity": "high",
          "dependencies": []
        },
        {
          "id": "HEL-504",
          "taskRefs": [
            "HEL-504"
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
          "dependencies": [
            "HEL-503"
          ]
        },
        {
          "id": "HEL-505",
          "taskRefs": [
            "HEL-505"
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
            "phi",
            "synthetic-fixture"
          ],
          "securitySensitivity": "high",
          "dependencies": []
        },
        {
          "id": "HEL-506",
          "taskRefs": [
            "HEL-506"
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
            "phi",
            "synthetic-fixture"
          ],
          "securitySensitivity": "high",
          "dependencies": [
            "HEL-505"
          ]
        },
        {
          "id": "HEL-507",
          "taskRefs": [
            "HEL-507"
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
            "phi",
            "synthetic-fixture"
          ],
          "securitySensitivity": "high",
          "dependencies": []
        },
        {
          "id": "HEL-508",
          "taskRefs": [
            "HEL-508"
          ],
          "category": "security",
          "effortHours": {
            "optimistic": 12,
            "expected": 18,
            "pessimistic": 27
          },
          "aiSuitability": 0.1,
          "requiredSkills": [
            "security",
            "synthetic-fixture"
          ],
          "securitySensitivity": "high",
          "dependencies": [
            "HEL-507"
          ]
        },
        {
          "id": "HEL-509",
          "taskRefs": [
            "HEL-509"
          ],
          "category": "compliance",
          "effortHours": {
            "optimistic": 32,
            "expected": 48,
            "pessimistic": 72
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
          "id": "HEL-510",
          "taskRefs": [
            "HEL-510"
          ],
          "category": "compliance",
          "effortHours": {
            "optimistic": 20,
            "expected": 30,
            "pessimistic": 45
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
          "id": "HEL-511",
          "taskRefs": [
            "HEL-511"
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
            "phi",
            "synthetic-fixture"
          ],
          "securitySensitivity": "high",
          "dependencies": []
        },
        {
          "id": "HEL-512",
          "taskRefs": [
            "HEL-512"
          ],
          "category": "compliance",
          "effortHours": {
            "optimistic": 12,
            "expected": 18,
            "pessimistic": 27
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
          "id": "HEL-513",
          "taskRefs": [
            "HEL-513"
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
          "dependencies": []
        },
        {
          "id": "HEL-514",
          "taskRefs": [
            "HEL-514"
          ],
          "category": "security",
          "effortHours": {
            "optimistic": 12,
            "expected": 18,
            "pessimistic": 27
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
          "id": "HEL-515",
          "taskRefs": [
            "HEL-515"
          ],
          "category": "security",
          "effortHours": {
            "optimistic": 12,
            "expected": 18,
            "pessimistic": 27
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
          "id": "HEL-516",
          "taskRefs": [
            "HEL-516"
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
          "id": "HEL-517",
          "taskRefs": [
            "HEL-517"
          ],
          "category": "synthetic-fixture",
          "effortHours": {
            "optimistic": 8,
            "expected": 12,
            "pessimistic": 18
          },
          "aiSuitability": 0.6,
          "requiredSkills": [
            "synthetic-fixture"
          ],
          "securitySensitivity": "none",
          "dependencies": []
        },
        {
          "id": "HEL-518",
          "taskRefs": [
            "HEL-518"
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
          "id": "HEL-519",
          "taskRefs": [
            "HEL-519"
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
          "dependencies": []
        },
        {
          "id": "HEL-520",
          "taskRefs": [
            "HEL-520"
          ],
          "category": "compliance",
          "effortHours": {
            "optimistic": 20,
            "expected": 30,
            "pessimistic": 45
          },
          "aiSuitability": 0.6,
          "requiredSkills": [
            "compliance",
            "synthetic-fixture"
          ],
          "securitySensitivity": "none",
          "dependencies": []
        }
      ],
      "assignments": [
        {
          "packetId": "HEL-501",
          "resourceRef": "engineers",
          "share": 1,
          "executionMode": "human"
        },
        {
          "packetId": "HEL-502",
          "resourceRef": "engineers",
          "share": 1,
          "executionMode": "human"
        },
        {
          "packetId": "HEL-503",
          "resourceRef": "engineers",
          "share": 1,
          "executionMode": "human"
        },
        {
          "packetId": "HEL-504",
          "resourceRef": "engineers",
          "share": 1,
          "executionMode": "human"
        },
        {
          "packetId": "HEL-505",
          "resourceRef": "engineers",
          "share": 1,
          "executionMode": "human"
        },
        {
          "packetId": "HEL-506",
          "resourceRef": "engineers",
          "share": 1,
          "executionMode": "human"
        },
        {
          "packetId": "HEL-507",
          "resourceRef": "engineers",
          "share": 1,
          "executionMode": "human"
        },
        {
          "packetId": "HEL-508",
          "resourceRef": "engineers",
          "share": 1,
          "executionMode": "human"
        },
        {
          "packetId": "HEL-509",
          "resourceRef": "ai-coding-agents",
          "share": 0.6,
          "executionMode": "ai_generation"
        },
        {
          "packetId": "HEL-509",
          "resourceRef": "engineers",
          "share": 0.4,
          "executionMode": "human"
        },
        {
          "packetId": "HEL-510",
          "resourceRef": "ai-coding-agents",
          "share": 0.6,
          "executionMode": "ai_generation"
        },
        {
          "packetId": "HEL-510",
          "resourceRef": "engineers",
          "share": 0.4,
          "executionMode": "human"
        },
        {
          "packetId": "HEL-511",
          "resourceRef": "engineers",
          "share": 1,
          "executionMode": "human"
        },
        {
          "packetId": "HEL-512",
          "resourceRef": "ai-coding-agents",
          "share": 0.6,
          "executionMode": "ai_generation"
        },
        {
          "packetId": "HEL-512",
          "resourceRef": "engineers",
          "share": 0.4,
          "executionMode": "human"
        },
        {
          "packetId": "HEL-513",
          "resourceRef": "engineers",
          "share": 1,
          "executionMode": "human"
        },
        {
          "packetId": "HEL-514",
          "resourceRef": "engineers",
          "share": 1,
          "executionMode": "human"
        },
        {
          "packetId": "HEL-515",
          "resourceRef": "engineers",
          "share": 1,
          "executionMode": "human"
        },
        {
          "packetId": "HEL-516",
          "resourceRef": "ai-coding-agents",
          "share": 0.6,
          "executionMode": "ai_generation"
        },
        {
          "packetId": "HEL-516",
          "resourceRef": "engineers",
          "share": 0.4,
          "executionMode": "human"
        },
        {
          "packetId": "HEL-517",
          "resourceRef": "ai-coding-agents",
          "share": 0.6,
          "executionMode": "ai_generation"
        },
        {
          "packetId": "HEL-517",
          "resourceRef": "engineers",
          "share": 0.4,
          "executionMode": "human"
        },
        {
          "packetId": "HEL-518",
          "resourceRef": "engineers",
          "share": 1,
          "executionMode": "human"
        },
        {
          "packetId": "HEL-519",
          "resourceRef": "engineers",
          "share": 1,
          "executionMode": "human"
        },
        {
          "packetId": "HEL-520",
          "resourceRef": "ai-coding-agents",
          "share": 0.6,
          "executionMode": "ai_generation"
        },
        {
          "packetId": "HEL-520",
          "resourceRef": "engineers",
          "share": 0.4,
          "executionMode": "human"
        }
      ],
      "reviewChains": {
        "HEL-501": [
          {
            "resourceRef": "senior-engineers-clinical-platform-",
            "hours": {
              "optimistic": 5.2,
              "expected": 7.800000000000001,
              "pessimistic": 11.700000000000001
            },
            "kind": "code_review"
          }
        ],
        "HEL-502": [
          {
            "resourceRef": "senior-engineers-clinical-platform-",
            "hours": {
              "optimistic": 3.2,
              "expected": 4.800000000000001,
              "pessimistic": 7.2
            },
            "kind": "code_review"
          }
        ],
        "HEL-503": [
          {
            "resourceRef": "senior-engineers-clinical-platform-",
            "hours": {
              "optimistic": 3.2,
              "expected": 4.800000000000001,
              "pessimistic": 7.2
            },
            "kind": "code_review"
          }
        ],
        "HEL-504": [
          {
            "resourceRef": "senior-engineers-clinical-platform-",
            "hours": {
              "optimistic": 3.2,
              "expected": 4.800000000000001,
              "pessimistic": 7.2
            },
            "kind": "code_review"
          }
        ],
        "HEL-505": [
          {
            "resourceRef": "senior-engineers-clinical-platform-",
            "hours": {
              "optimistic": 3.2,
              "expected": 4.800000000000001,
              "pessimistic": 7.2
            },
            "kind": "code_review"
          }
        ],
        "HEL-506": [
          {
            "resourceRef": "senior-engineers-clinical-platform-",
            "hours": {
              "optimistic": 2,
              "expected": 3,
              "pessimistic": 4.5
            },
            "kind": "code_review"
          }
        ],
        "HEL-507": [
          {
            "resourceRef": "senior-engineers-clinical-platform-",
            "hours": {
              "optimistic": 3.2,
              "expected": 4.800000000000001,
              "pessimistic": 7.2
            },
            "kind": "code_review"
          }
        ],
        "HEL-508": [
          {
            "resourceRef": "senior-engineers-clinical-platform-",
            "hours": {
              "optimistic": 1.2000000000000002,
              "expected": 1.8,
              "pessimistic": 2.7
            },
            "kind": "code_review"
          }
        ],
        "HEL-509": [
          {
            "resourceRef": "senior-engineers-clinical-platform-",
            "hours": {
              "optimistic": 3.2,
              "expected": 4.800000000000001,
              "pessimistic": 7.2
            },
            "kind": "code_review"
          }
        ],
        "HEL-510": [
          {
            "resourceRef": "senior-engineers-clinical-platform-",
            "hours": {
              "optimistic": 2,
              "expected": 3,
              "pessimistic": 4.5
            },
            "kind": "code_review"
          }
        ],
        "HEL-511": [
          {
            "resourceRef": "senior-engineers-clinical-platform-",
            "hours": {
              "optimistic": 3.2,
              "expected": 4.800000000000001,
              "pessimistic": 7.2
            },
            "kind": "code_review"
          }
        ],
        "HEL-512": [
          {
            "resourceRef": "senior-engineers-clinical-platform-",
            "hours": {
              "optimistic": 1.2000000000000002,
              "expected": 2,
              "pessimistic": 4
            },
            "kind": "code_review"
          }
        ],
        "HEL-513": [
          {
            "resourceRef": "senior-engineers-clinical-platform-",
            "hours": {
              "optimistic": 2,
              "expected": 3,
              "pessimistic": 4.5
            },
            "kind": "code_review"
          }
        ],
        "HEL-514": [
          {
            "resourceRef": "senior-engineers-clinical-platform-",
            "hours": {
              "optimistic": 1.2000000000000002,
              "expected": 1.8,
              "pessimistic": 2.7
            },
            "kind": "code_review"
          }
        ],
        "HEL-515": [
          {
            "resourceRef": "senior-engineers-clinical-platform-",
            "hours": {
              "optimistic": 1.2000000000000002,
              "expected": 1.8,
              "pessimistic": 2.7
            },
            "kind": "code_review"
          }
        ],
        "HEL-516": [
          {
            "resourceRef": "senior-engineers-clinical-platform-",
            "hours": {
              "optimistic": 2,
              "expected": 3,
              "pessimistic": 4.5
            },
            "kind": "code_review"
          }
        ],
        "HEL-517": [
          {
            "resourceRef": "senior-engineers-clinical-platform-",
            "hours": {
              "optimistic": 1,
              "expected": 2,
              "pessimistic": 4
            },
            "kind": "code_review"
          }
        ],
        "HEL-518": [
          {
            "resourceRef": "senior-engineers-clinical-platform-",
            "hours": {
              "optimistic": 3.2,
              "expected": 4.800000000000001,
              "pessimistic": 7.2
            },
            "kind": "code_review"
          }
        ],
        "HEL-519": [
          {
            "resourceRef": "senior-engineers-clinical-platform-",
            "hours": {
              "optimistic": 2,
              "expected": 3,
              "pessimistic": 4.5
            },
            "kind": "code_review"
          }
        ],
        "HEL-520": [
          {
            "resourceRef": "senior-engineers-clinical-platform-",
            "hours": {
              "optimistic": 2,
              "expected": 3,
              "pessimistic": 4.5
            },
            "kind": "code_review"
          }
        ]
      },
      "mentorships": [],
      "cost": {
        "labor": {
          "optimistic": 29176,
          "expected": 51266.4,
          "pessimistic": 89091
        },
        "ai": {
          "optimistic": 16.6,
          "expected": 24.9,
          "pessimistic": 37.36
        },
        "mentor": {
          "optimistic": 0,
          "expected": 0,
          "pessimistic": 0
        },
        "reviewer": {
          "optimistic": 4762.8,
          "expected": 8243.2,
          "pessimistic": 14612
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
          "optimistic": 482.58,
          "expected": 730.9,
          "pessimistic": 1115.5
        },
        "rework": {
          "optimistic": 965.56,
          "expected": 1689.01,
          "pessimistic": 2936.17
        },
        "total": {
          "optimistic": 35403.54,
          "expected": 61954.41,
          "pessimistic": 107792.03
        },
        "assumptions": [
          "AI cost for HEL-509: 30k in / 15k out tokens per effort hour, retry factor 1.18 from model reliability 0.85.",
          "AI cost for HEL-510: 30k in / 15k out tokens per effort hour, retry factor 1.18 from model reliability 0.85.",
          "AI cost for HEL-512: 30k in / 15k out tokens per effort hour, retry factor 1.18 from model reliability 0.85.",
          "AI cost for HEL-516: 30k in / 15k out tokens per effort hour, retry factor 1.18 from model reliability 0.85.",
          "AI cost for HEL-517: 30k in / 15k out tokens per effort hour, retry factor 1.18 from model reliability 0.85.",
          "AI cost for HEL-520: 30k in / 15k out tokens per effort hour, retry factor 1.18 from model reliability 0.85.",
          "Rework of AI-generated work is priced at the human fix rate (reviewer rate, else fallback), not token rates: humans diagnose and fix agent output.",
          "Coordination overhead: k=0.05 across 5 people at avg $97/h."
        ],
        "warnings": []
      },
      "durationWeeks": {
        "optimistic": 9.95,
        "expected": 15.07,
        "pessimistic": 23
      },
      "schedule": [
        {
          "packetId": "HEL-501",
          "startWeek": 0,
          "finishWeek": 2.17,
          "slackWeeks": 2.48,
          "onCriticalPath": false,
          "waitedForResources": false
        },
        {
          "packetId": "HEL-503",
          "startWeek": 0.64,
          "finishWeek": 3.11,
          "slackWeeks": 1.93,
          "onCriticalPath": false,
          "waitedForResources": true
        },
        {
          "packetId": "HEL-505",
          "startWeek": 1.03,
          "finishWeek": 4.05,
          "slackWeeks": 1.38,
          "onCriticalPath": false,
          "waitedForResources": true
        },
        {
          "packetId": "HEL-507",
          "startWeek": 1.42,
          "finishWeek": 4.99,
          "slackWeeks": 0.68,
          "onCriticalPath": false,
          "waitedForResources": true
        },
        {
          "packetId": "HEL-509",
          "startWeek": 1.81,
          "finishWeek": 5.93,
          "slackWeeks": 9.14,
          "onCriticalPath": false,
          "waitedForResources": true
        },
        {
          "packetId": "HEL-510",
          "startWeek": 2.17,
          "finishWeek": 6.52,
          "slackWeeks": 8.55,
          "onCriticalPath": false,
          "waitedForResources": true
        },
        {
          "packetId": "HEL-511",
          "startWeek": 2.4,
          "finishWeek": 7.46,
          "slackWeeks": 7.61,
          "onCriticalPath": false,
          "waitedForResources": true
        },
        {
          "packetId": "HEL-512",
          "startWeek": 2.79,
          "finishWeek": 7.85,
          "slackWeeks": 7.22,
          "onCriticalPath": false,
          "waitedForResources": true
        },
        {
          "packetId": "HEL-513",
          "startWeek": 2.93,
          "finishWeek": 8.44,
          "slackWeeks": 6.63,
          "onCriticalPath": false,
          "waitedForResources": true
        },
        {
          "packetId": "HEL-514",
          "startWeek": 3.17,
          "finishWeek": 8.79,
          "slackWeeks": 6.27,
          "onCriticalPath": false,
          "waitedForResources": true
        },
        {
          "packetId": "HEL-515",
          "startWeek": 3.32,
          "finishWeek": 9.15,
          "slackWeeks": 5.92,
          "onCriticalPath": false,
          "waitedForResources": true
        },
        {
          "packetId": "HEL-516",
          "startWeek": 3.47,
          "finishWeek": 9.74,
          "slackWeeks": 5.33,
          "onCriticalPath": false,
          "waitedForResources": true
        },
        {
          "packetId": "HEL-517",
          "startWeek": 3.69,
          "finishWeek": 10.13,
          "slackWeeks": 4.94,
          "onCriticalPath": false,
          "waitedForResources": true
        },
        {
          "packetId": "HEL-518",
          "startWeek": 3.78,
          "finishWeek": 11.07,
          "slackWeeks": 4,
          "onCriticalPath": false,
          "waitedForResources": true
        },
        {
          "packetId": "HEL-519",
          "startWeek": 4.17,
          "finishWeek": 11.66,
          "slackWeeks": 3.41,
          "onCriticalPath": false,
          "waitedForResources": true
        },
        {
          "packetId": "HEL-520",
          "startWeek": 4.42,
          "finishWeek": 12.25,
          "slackWeeks": 2.82,
          "onCriticalPath": false,
          "waitedForResources": true
        },
        {
          "packetId": "HEL-502",
          "startWeek": 4.64,
          "finishWeek": 13.19,
          "slackWeeks": 1.88,
          "onCriticalPath": false,
          "waitedForResources": true
        },
        {
          "packetId": "HEL-504",
          "startWeek": 5.03,
          "finishWeek": 14.13,
          "slackWeeks": 0.94,
          "onCriticalPath": false,
          "waitedForResources": true
        },
        {
          "packetId": "HEL-506",
          "startWeek": 5.43,
          "finishWeek": 14.72,
          "slackWeeks": 0.35,
          "onCriticalPath": false,
          "waitedForResources": true
        },
        {
          "packetId": "HEL-508",
          "startWeek": 5.67,
          "finishWeek": 15.07,
          "slackWeeks": 0,
          "onCriticalPath": true,
          "waitedForResources": true
        }
      ],
      "criticalPath": [
        "HEL-508"
      ],
      "risk": 0.117,
      "confidence": 0.661,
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
          "message": "Expected duration 15.07 weeks exceeds the 10-week deadline.",
          "bindingConstraint": "deadline"
        }
      ],
      "warnings": [
        "Timeline is reviewer-bound, not effort-bound: review capacity delays packets more than execution does. The plan stays feasible — the schedule stretches to fit review capacity."
      ]
    },
    {
      "id": "engineer_only@0.7",
      "templateId": "engineer_only",
      "label": "Engineer-led delivery (scope 70%, lowest-priority work deferred)",
      "scopePct": 0.7,
      "resources": [
        {
          "ref": "engineers",
          "label": "Engineers",
          "type": "engineer",
          "level": "mid",
          "quantity": 4
        },
        {
          "ref": "senior-engineers-clinical-platform-",
          "label": "Senior engineers (clinical platform)",
          "type": "engineer",
          "level": "senior",
          "quantity": 1
        }
      ],
      "packets": [
        {
          "id": "HEL-501",
          "taskRefs": [
            "HEL-501"
          ],
          "category": "security",
          "effortHours": {
            "optimistic": 52,
            "expected": 78,
            "pessimistic": 117
          },
          "aiSuitability": 0.1,
          "requiredSkills": [
            "security",
            "phi",
            "synthetic-fixture"
          ],
          "securitySensitivity": "high",
          "dependencies": []
        },
        {
          "id": "HEL-502",
          "taskRefs": [
            "HEL-502"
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
            "phi",
            "synthetic-fixture"
          ],
          "securitySensitivity": "high",
          "dependencies": [
            "HEL-501"
          ]
        },
        {
          "id": "HEL-503",
          "taskRefs": [
            "HEL-503"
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
            "compliance",
            "synthetic-fixture"
          ],
          "securitySensitivity": "high",
          "dependencies": []
        },
        {
          "id": "HEL-504",
          "taskRefs": [
            "HEL-504"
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
          "dependencies": [
            "HEL-503"
          ]
        },
        {
          "id": "HEL-505",
          "taskRefs": [
            "HEL-505"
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
            "phi",
            "synthetic-fixture"
          ],
          "securitySensitivity": "high",
          "dependencies": []
        },
        {
          "id": "HEL-506",
          "taskRefs": [
            "HEL-506"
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
            "phi",
            "synthetic-fixture"
          ],
          "securitySensitivity": "high",
          "dependencies": [
            "HEL-505"
          ]
        },
        {
          "id": "HEL-507",
          "taskRefs": [
            "HEL-507"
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
            "phi",
            "synthetic-fixture"
          ],
          "securitySensitivity": "high",
          "dependencies": []
        },
        {
          "id": "HEL-508",
          "taskRefs": [
            "HEL-508"
          ],
          "category": "security",
          "effortHours": {
            "optimistic": 12,
            "expected": 18,
            "pessimistic": 27
          },
          "aiSuitability": 0.1,
          "requiredSkills": [
            "security",
            "synthetic-fixture"
          ],
          "securitySensitivity": "high",
          "dependencies": [
            "HEL-507"
          ]
        },
        {
          "id": "HEL-509",
          "taskRefs": [
            "HEL-509"
          ],
          "category": "compliance",
          "effortHours": {
            "optimistic": 32,
            "expected": 48,
            "pessimistic": 72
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
          "id": "HEL-510",
          "taskRefs": [
            "HEL-510"
          ],
          "category": "compliance",
          "effortHours": {
            "optimistic": 20,
            "expected": 30,
            "pessimistic": 45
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
          "id": "HEL-511",
          "taskRefs": [
            "HEL-511"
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
            "phi",
            "synthetic-fixture"
          ],
          "securitySensitivity": "high",
          "dependencies": []
        },
        {
          "id": "HEL-512",
          "taskRefs": [
            "HEL-512"
          ],
          "category": "compliance",
          "effortHours": {
            "optimistic": 12,
            "expected": 18,
            "pessimistic": 27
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
          "id": "HEL-513",
          "taskRefs": [
            "HEL-513"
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
          "dependencies": []
        },
        {
          "id": "HEL-514",
          "taskRefs": [
            "HEL-514"
          ],
          "category": "security",
          "effortHours": {
            "optimistic": 12,
            "expected": 18,
            "pessimistic": 27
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
          "id": "HEL-515",
          "taskRefs": [
            "HEL-515"
          ],
          "category": "security",
          "effortHours": {
            "optimistic": 12,
            "expected": 18,
            "pessimistic": 27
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
          "id": "HEL-516",
          "taskRefs": [
            "HEL-516"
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
          "id": "HEL-517",
          "taskRefs": [
            "HEL-517"
          ],
          "category": "synthetic-fixture",
          "effortHours": {
            "optimistic": 8,
            "expected": 12,
            "pessimistic": 18
          },
          "aiSuitability": 0.6,
          "requiredSkills": [
            "synthetic-fixture"
          ],
          "securitySensitivity": "none",
          "dependencies": []
        },
        {
          "id": "HEL-518",
          "taskRefs": [
            "HEL-518"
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
          "id": "HEL-519",
          "taskRefs": [
            "HEL-519"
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
          "dependencies": []
        },
        {
          "id": "HEL-520",
          "taskRefs": [
            "HEL-520"
          ],
          "category": "compliance",
          "effortHours": {
            "optimistic": 20,
            "expected": 30,
            "pessimistic": 45
          },
          "aiSuitability": 0.6,
          "requiredSkills": [
            "compliance",
            "synthetic-fixture"
          ],
          "securitySensitivity": "none",
          "dependencies": []
        }
      ],
      "assignments": [
        {
          "packetId": "HEL-501",
          "resourceRef": "engineers",
          "share": 1,
          "executionMode": "human"
        },
        {
          "packetId": "HEL-502",
          "resourceRef": "engineers",
          "share": 1,
          "executionMode": "human"
        },
        {
          "packetId": "HEL-503",
          "resourceRef": "engineers",
          "share": 1,
          "executionMode": "human"
        },
        {
          "packetId": "HEL-504",
          "resourceRef": "engineers",
          "share": 1,
          "executionMode": "human"
        },
        {
          "packetId": "HEL-505",
          "resourceRef": "engineers",
          "share": 1,
          "executionMode": "human"
        },
        {
          "packetId": "HEL-506",
          "resourceRef": "engineers",
          "share": 1,
          "executionMode": "human"
        },
        {
          "packetId": "HEL-507",
          "resourceRef": "engineers",
          "share": 1,
          "executionMode": "human"
        },
        {
          "packetId": "HEL-508",
          "resourceRef": "engineers",
          "share": 1,
          "executionMode": "human"
        },
        {
          "packetId": "HEL-509",
          "resourceRef": "engineers",
          "share": 1,
          "executionMode": "human"
        },
        {
          "packetId": "HEL-510",
          "resourceRef": "engineers",
          "share": 1,
          "executionMode": "human"
        },
        {
          "packetId": "HEL-511",
          "resourceRef": "engineers",
          "share": 1,
          "executionMode": "human"
        },
        {
          "packetId": "HEL-512",
          "resourceRef": "engineers",
          "share": 1,
          "executionMode": "human"
        },
        {
          "packetId": "HEL-513",
          "resourceRef": "engineers",
          "share": 1,
          "executionMode": "human"
        },
        {
          "packetId": "HEL-514",
          "resourceRef": "engineers",
          "share": 1,
          "executionMode": "human"
        },
        {
          "packetId": "HEL-515",
          "resourceRef": "engineers",
          "share": 1,
          "executionMode": "human"
        },
        {
          "packetId": "HEL-516",
          "resourceRef": "engineers",
          "share": 1,
          "executionMode": "human"
        },
        {
          "packetId": "HEL-517",
          "resourceRef": "engineers",
          "share": 1,
          "executionMode": "human"
        },
        {
          "packetId": "HEL-518",
          "resourceRef": "engineers",
          "share": 1,
          "executionMode": "human"
        },
        {
          "packetId": "HEL-519",
          "resourceRef": "engineers",
          "share": 1,
          "executionMode": "human"
        },
        {
          "packetId": "HEL-520",
          "resourceRef": "engineers",
          "share": 1,
          "executionMode": "human"
        }
      ],
      "reviewChains": {
        "HEL-501": [
          {
            "resourceRef": "senior-engineers-clinical-platform-",
            "hours": {
              "optimistic": 5.2,
              "expected": 7.800000000000001,
              "pessimistic": 11.700000000000001
            },
            "kind": "code_review"
          }
        ],
        "HEL-502": [
          {
            "resourceRef": "senior-engineers-clinical-platform-",
            "hours": {
              "optimistic": 3.2,
              "expected": 4.800000000000001,
              "pessimistic": 7.2
            },
            "kind": "code_review"
          }
        ],
        "HEL-503": [
          {
            "resourceRef": "senior-engineers-clinical-platform-",
            "hours": {
              "optimistic": 3.2,
              "expected": 4.800000000000001,
              "pessimistic": 7.2
            },
            "kind": "code_review"
          }
        ],
        "HEL-504": [
          {
            "resourceRef": "senior-engineers-clinical-platform-",
            "hours": {
              "optimistic": 3.2,
              "expected": 4.800000000000001,
              "pessimistic": 7.2
            },
            "kind": "code_review"
          }
        ],
        "HEL-505": [
          {
            "resourceRef": "senior-engineers-clinical-platform-",
            "hours": {
              "optimistic": 3.2,
              "expected": 4.800000000000001,
              "pessimistic": 7.2
            },
            "kind": "code_review"
          }
        ],
        "HEL-506": [
          {
            "resourceRef": "senior-engineers-clinical-platform-",
            "hours": {
              "optimistic": 2,
              "expected": 3,
              "pessimistic": 4.5
            },
            "kind": "code_review"
          }
        ],
        "HEL-507": [
          {
            "resourceRef": "senior-engineers-clinical-platform-",
            "hours": {
              "optimistic": 3.2,
              "expected": 4.800000000000001,
              "pessimistic": 7.2
            },
            "kind": "code_review"
          }
        ],
        "HEL-508": [
          {
            "resourceRef": "senior-engineers-clinical-platform-",
            "hours": {
              "optimistic": 1.2000000000000002,
              "expected": 1.8,
              "pessimistic": 2.7
            },
            "kind": "code_review"
          }
        ],
        "HEL-509": [
          {
            "resourceRef": "senior-engineers-clinical-platform-",
            "hours": {
              "optimistic": 3.2,
              "expected": 4.800000000000001,
              "pessimistic": 7.2
            },
            "kind": "code_review"
          }
        ],
        "HEL-510": [
          {
            "resourceRef": "senior-engineers-clinical-platform-",
            "hours": {
              "optimistic": 2,
              "expected": 3,
              "pessimistic": 4.5
            },
            "kind": "code_review"
          }
        ],
        "HEL-511": [
          {
            "resourceRef": "senior-engineers-clinical-platform-",
            "hours": {
              "optimistic": 3.2,
              "expected": 4.800000000000001,
              "pessimistic": 7.2
            },
            "kind": "code_review"
          }
        ],
        "HEL-512": [
          {
            "resourceRef": "senior-engineers-clinical-platform-",
            "hours": {
              "optimistic": 1.2000000000000002,
              "expected": 1.8,
              "pessimistic": 2.7
            },
            "kind": "code_review"
          }
        ],
        "HEL-513": [
          {
            "resourceRef": "senior-engineers-clinical-platform-",
            "hours": {
              "optimistic": 2,
              "expected": 3,
              "pessimistic": 4.5
            },
            "kind": "code_review"
          }
        ],
        "HEL-514": [
          {
            "resourceRef": "senior-engineers-clinical-platform-",
            "hours": {
              "optimistic": 1.2000000000000002,
              "expected": 1.8,
              "pessimistic": 2.7
            },
            "kind": "code_review"
          }
        ],
        "HEL-515": [
          {
            "resourceRef": "senior-engineers-clinical-platform-",
            "hours": {
              "optimistic": 1.2000000000000002,
              "expected": 1.8,
              "pessimistic": 2.7
            },
            "kind": "code_review"
          }
        ],
        "HEL-516": [
          {
            "resourceRef": "senior-engineers-clinical-platform-",
            "hours": {
              "optimistic": 2,
              "expected": 3,
              "pessimistic": 4.5
            },
            "kind": "code_review"
          }
        ],
        "HEL-517": [
          {
            "resourceRef": "senior-engineers-clinical-platform-",
            "hours": {
              "optimistic": 0.8,
              "expected": 1.2000000000000002,
              "pessimistic": 1.8
            },
            "kind": "code_review"
          }
        ],
        "HEL-518": [
          {
            "resourceRef": "senior-engineers-clinical-platform-",
            "hours": {
              "optimistic": 3.2,
              "expected": 4.800000000000001,
              "pessimistic": 7.2
            },
            "kind": "code_review"
          }
        ],
        "HEL-519": [
          {
            "resourceRef": "senior-engineers-clinical-platform-",
            "hours": {
              "optimistic": 2,
              "expected": 3,
              "pessimistic": 4.5
            },
            "kind": "code_review"
          }
        ],
        "HEL-520": [
          {
            "resourceRef": "senior-engineers-clinical-platform-",
            "hours": {
              "optimistic": 2,
              "expected": 3,
              "pessimistic": 4.5
            },
            "kind": "code_review"
          }
        ]
      },
      "mentorships": [],
      "cost": {
        "labor": {
          "optimistic": 23716,
          "expected": 41672.4,
          "pessimistic": 72418.5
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
          "optimistic": 4743.2,
          "expected": 8131.2,
          "pessimistic": 14157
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
          "optimistic": 474.81,
          "expected": 711.98,
          "pessimistic": 1067.97
        },
        "rework": {
          "optimistic": 640.33,
          "expected": 1125.15,
          "pessimistic": 1955.3
        },
        "total": {
          "optimistic": 29574.34,
          "expected": 51640.73,
          "pessimistic": 89598.77
        },
        "assumptions": [
          "Coordination overhead: k=0.05 across 5 people at avg $97/h."
        ],
        "warnings": []
      },
      "durationWeeks": {
        "optimistic": 9.79,
        "expected": 14.68,
        "pessimistic": 22.02
      },
      "schedule": [
        {
          "packetId": "HEL-501",
          "startWeek": 0,
          "finishWeek": 1.98,
          "slackWeeks": 1.35,
          "onCriticalPath": false,
          "waitedForResources": false
        },
        {
          "packetId": "HEL-503",
          "startWeek": 0.45,
          "finishWeek": 2.92,
          "slackWeeks": 0.69,
          "onCriticalPath": false,
          "waitedForResources": true
        },
        {
          "packetId": "HEL-505",
          "startWeek": 0.72,
          "finishWeek": 3.86,
          "slackWeeks": 0.02,
          "onCriticalPath": false,
          "waitedForResources": true
        },
        {
          "packetId": "HEL-507",
          "startWeek": 1,
          "finishWeek": 4.8,
          "slackWeeks": 0,
          "onCriticalPath": true,
          "waitedForResources": true
        },
        {
          "packetId": "HEL-509",
          "startWeek": 1.27,
          "finishWeek": 5.74,
          "slackWeeks": 8.94,
          "onCriticalPath": false,
          "waitedForResources": true
        },
        {
          "packetId": "HEL-510",
          "startWeek": 1.54,
          "finishWeek": 6.33,
          "slackWeeks": 8.35,
          "onCriticalPath": false,
          "waitedForResources": true
        },
        {
          "packetId": "HEL-511",
          "startWeek": 1.72,
          "finishWeek": 7.27,
          "slackWeeks": 7.41,
          "onCriticalPath": false,
          "waitedForResources": true
        },
        {
          "packetId": "HEL-512",
          "startWeek": 1.99,
          "finishWeek": 7.62,
          "slackWeeks": 7.06,
          "onCriticalPath": false,
          "waitedForResources": true
        },
        {
          "packetId": "HEL-513",
          "startWeek": 2.09,
          "finishWeek": 8.21,
          "slackWeeks": 6.47,
          "onCriticalPath": false,
          "waitedForResources": true
        },
        {
          "packetId": "HEL-514",
          "startWeek": 2.26,
          "finishWeek": 8.56,
          "slackWeeks": 6.12,
          "onCriticalPath": false,
          "waitedForResources": true
        },
        {
          "packetId": "HEL-515",
          "startWeek": 2.37,
          "finishWeek": 8.92,
          "slackWeeks": 5.76,
          "onCriticalPath": false,
          "waitedForResources": true
        },
        {
          "packetId": "HEL-516",
          "startWeek": 2.47,
          "finishWeek": 9.5,
          "slackWeeks": 5.18,
          "onCriticalPath": false,
          "waitedForResources": true
        },
        {
          "packetId": "HEL-517",
          "startWeek": 2.64,
          "finishWeek": 9.74,
          "slackWeeks": 4.94,
          "onCriticalPath": false,
          "waitedForResources": true
        },
        {
          "packetId": "HEL-518",
          "startWeek": 2.71,
          "finishWeek": 10.68,
          "slackWeeks": 4,
          "onCriticalPath": false,
          "waitedForResources": true
        },
        {
          "packetId": "HEL-519",
          "startWeek": 2.99,
          "finishWeek": 11.27,
          "slackWeeks": 3.41,
          "onCriticalPath": false,
          "waitedForResources": true
        },
        {
          "packetId": "HEL-520",
          "startWeek": 3.16,
          "finishWeek": 11.86,
          "slackWeeks": 2.82,
          "onCriticalPath": false,
          "waitedForResources": true
        },
        {
          "packetId": "HEL-502",
          "startWeek": 3.33,
          "finishWeek": 12.8,
          "slackWeeks": 1.88,
          "onCriticalPath": false,
          "waitedForResources": true
        },
        {
          "packetId": "HEL-504",
          "startWeek": 3.6,
          "finishWeek": 13.74,
          "slackWeeks": 0.94,
          "onCriticalPath": false,
          "waitedForResources": true
        },
        {
          "packetId": "HEL-506",
          "startWeek": 3.88,
          "finishWeek": 14.33,
          "slackWeeks": 0.35,
          "onCriticalPath": false,
          "waitedForResources": true
        },
        {
          "packetId": "HEL-508",
          "startWeek": 4.8,
          "finishWeek": 14.68,
          "slackWeeks": 0,
          "onCriticalPath": true,
          "waitedForResources": false
        }
      ],
      "criticalPath": [
        "HEL-507",
        "HEL-508"
      ],
      "risk": 0.075,
      "confidence": 0.667,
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
          "message": "Expected duration 14.68 weeks exceeds the 10-week deadline.",
          "bindingConstraint": "deadline"
        }
      ],
      "warnings": [
        "Timeline is reviewer-bound, not effort-bound: review capacity delays packets more than execution does. The plan stays feasible — the schedule stretches to fit review capacity."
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
          "ref": "engineers",
          "label": "Engineers",
          "type": "engineer",
          "level": "mid",
          "quantity": 1
        },
        {
          "ref": "senior-engineers-clinical-platform-",
          "label": "Senior engineers (clinical platform)",
          "type": "engineer",
          "level": "senior",
          "quantity": 1
        }
      ],
      "packets": [
        {
          "id": "HEL-501",
          "taskRefs": [
            "HEL-501"
          ],
          "category": "security",
          "effortHours": {
            "optimistic": 52,
            "expected": 78,
            "pessimistic": 117
          },
          "aiSuitability": 0.1,
          "requiredSkills": [
            "security",
            "phi",
            "synthetic-fixture"
          ],
          "securitySensitivity": "high",
          "dependencies": []
        },
        {
          "id": "HEL-502",
          "taskRefs": [
            "HEL-502"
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
            "phi",
            "synthetic-fixture"
          ],
          "securitySensitivity": "high",
          "dependencies": [
            "HEL-501"
          ]
        },
        {
          "id": "HEL-503",
          "taskRefs": [
            "HEL-503"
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
            "compliance",
            "synthetic-fixture"
          ],
          "securitySensitivity": "high",
          "dependencies": []
        },
        {
          "id": "HEL-504",
          "taskRefs": [
            "HEL-504"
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
          "dependencies": [
            "HEL-503"
          ]
        },
        {
          "id": "HEL-505",
          "taskRefs": [
            "HEL-505"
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
            "phi",
            "synthetic-fixture"
          ],
          "securitySensitivity": "high",
          "dependencies": []
        },
        {
          "id": "HEL-506",
          "taskRefs": [
            "HEL-506"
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
            "phi",
            "synthetic-fixture"
          ],
          "securitySensitivity": "high",
          "dependencies": [
            "HEL-505"
          ]
        },
        {
          "id": "HEL-507",
          "taskRefs": [
            "HEL-507"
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
            "phi",
            "synthetic-fixture"
          ],
          "securitySensitivity": "high",
          "dependencies": []
        },
        {
          "id": "HEL-508",
          "taskRefs": [
            "HEL-508"
          ],
          "category": "security",
          "effortHours": {
            "optimistic": 12,
            "expected": 18,
            "pessimistic": 27
          },
          "aiSuitability": 0.1,
          "requiredSkills": [
            "security",
            "synthetic-fixture"
          ],
          "securitySensitivity": "high",
          "dependencies": [
            "HEL-507"
          ]
        },
        {
          "id": "HEL-509",
          "taskRefs": [
            "HEL-509"
          ],
          "category": "compliance",
          "effortHours": {
            "optimistic": 32,
            "expected": 48,
            "pessimistic": 72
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
          "id": "HEL-510",
          "taskRefs": [
            "HEL-510"
          ],
          "category": "compliance",
          "effortHours": {
            "optimistic": 20,
            "expected": 30,
            "pessimistic": 45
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
          "id": "HEL-511",
          "taskRefs": [
            "HEL-511"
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
            "phi",
            "synthetic-fixture"
          ],
          "securitySensitivity": "high",
          "dependencies": []
        },
        {
          "id": "HEL-512",
          "taskRefs": [
            "HEL-512"
          ],
          "category": "compliance",
          "effortHours": {
            "optimistic": 12,
            "expected": 18,
            "pessimistic": 27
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
          "id": "HEL-513",
          "taskRefs": [
            "HEL-513"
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
          "dependencies": []
        },
        {
          "id": "HEL-514",
          "taskRefs": [
            "HEL-514"
          ],
          "category": "security",
          "effortHours": {
            "optimistic": 12,
            "expected": 18,
            "pessimistic": 27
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
          "id": "HEL-515",
          "taskRefs": [
            "HEL-515"
          ],
          "category": "security",
          "effortHours": {
            "optimistic": 12,
            "expected": 18,
            "pessimistic": 27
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
          "id": "HEL-516",
          "taskRefs": [
            "HEL-516"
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
          "id": "HEL-517",
          "taskRefs": [
            "HEL-517"
          ],
          "category": "synthetic-fixture",
          "effortHours": {
            "optimistic": 8,
            "expected": 12,
            "pessimistic": 18
          },
          "aiSuitability": 0.6,
          "requiredSkills": [
            "synthetic-fixture"
          ],
          "securitySensitivity": "none",
          "dependencies": []
        },
        {
          "id": "HEL-518",
          "taskRefs": [
            "HEL-518"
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
          "id": "HEL-519",
          "taskRefs": [
            "HEL-519"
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
          "dependencies": []
        },
        {
          "id": "HEL-520",
          "taskRefs": [
            "HEL-520"
          ],
          "category": "compliance",
          "effortHours": {
            "optimistic": 20,
            "expected": 30,
            "pessimistic": 45
          },
          "aiSuitability": 0.6,
          "requiredSkills": [
            "compliance",
            "synthetic-fixture"
          ],
          "securitySensitivity": "none",
          "dependencies": []
        }
      ],
      "assignments": [
        {
          "packetId": "HEL-501",
          "resourceRef": "engineers",
          "share": 1,
          "executionMode": "human"
        },
        {
          "packetId": "HEL-502",
          "resourceRef": "engineers",
          "share": 1,
          "executionMode": "human"
        },
        {
          "packetId": "HEL-503",
          "resourceRef": "engineers",
          "share": 1,
          "executionMode": "human"
        },
        {
          "packetId": "HEL-504",
          "resourceRef": "engineers",
          "share": 1,
          "executionMode": "human"
        },
        {
          "packetId": "HEL-505",
          "resourceRef": "engineers",
          "share": 1,
          "executionMode": "human"
        },
        {
          "packetId": "HEL-506",
          "resourceRef": "engineers",
          "share": 1,
          "executionMode": "human"
        },
        {
          "packetId": "HEL-507",
          "resourceRef": "engineers",
          "share": 1,
          "executionMode": "human"
        },
        {
          "packetId": "HEL-508",
          "resourceRef": "engineers",
          "share": 1,
          "executionMode": "human"
        },
        {
          "packetId": "HEL-509",
          "resourceRef": "ai-coding-agents",
          "share": 1,
          "executionMode": "ai_generation"
        },
        {
          "packetId": "HEL-510",
          "resourceRef": "ai-coding-agents",
          "share": 1,
          "executionMode": "ai_generation"
        },
        {
          "packetId": "HEL-511",
          "resourceRef": "engineers",
          "share": 1,
          "executionMode": "human"
        },
        {
          "packetId": "HEL-512",
          "resourceRef": "ai-coding-agents",
          "share": 1,
          "executionMode": "ai_generation"
        },
        {
          "packetId": "HEL-513",
          "resourceRef": "engineers",
          "share": 1,
          "executionMode": "human"
        },
        {
          "packetId": "HEL-514",
          "resourceRef": "engineers",
          "share": 1,
          "executionMode": "human"
        },
        {
          "packetId": "HEL-515",
          "resourceRef": "engineers",
          "share": 1,
          "executionMode": "human"
        },
        {
          "packetId": "HEL-516",
          "resourceRef": "ai-coding-agents",
          "share": 1,
          "executionMode": "ai_generation"
        },
        {
          "packetId": "HEL-517",
          "resourceRef": "ai-coding-agents",
          "share": 1,
          "executionMode": "ai_generation"
        },
        {
          "packetId": "HEL-518",
          "resourceRef": "engineers",
          "share": 1,
          "executionMode": "human"
        },
        {
          "packetId": "HEL-519",
          "resourceRef": "engineers",
          "share": 1,
          "executionMode": "human"
        },
        {
          "packetId": "HEL-520",
          "resourceRef": "ai-coding-agents",
          "share": 1,
          "executionMode": "ai_generation"
        }
      ],
      "reviewChains": {
        "HEL-501": [
          {
            "resourceRef": "senior-engineers-clinical-platform-",
            "hours": {
              "optimistic": 5.2,
              "expected": 7.800000000000001,
              "pessimistic": 11.700000000000001
            },
            "kind": "code_review"
          }
        ],
        "HEL-502": [
          {
            "resourceRef": "senior-engineers-clinical-platform-",
            "hours": {
              "optimistic": 3.2,
              "expected": 4.800000000000001,
              "pessimistic": 7.2
            },
            "kind": "code_review"
          }
        ],
        "HEL-503": [
          {
            "resourceRef": "senior-engineers-clinical-platform-",
            "hours": {
              "optimistic": 3.2,
              "expected": 4.800000000000001,
              "pessimistic": 7.2
            },
            "kind": "code_review"
          }
        ],
        "HEL-504": [
          {
            "resourceRef": "senior-engineers-clinical-platform-",
            "hours": {
              "optimistic": 3.2,
              "expected": 4.800000000000001,
              "pessimistic": 7.2
            },
            "kind": "code_review"
          }
        ],
        "HEL-505": [
          {
            "resourceRef": "senior-engineers-clinical-platform-",
            "hours": {
              "optimistic": 3.2,
              "expected": 4.800000000000001,
              "pessimistic": 7.2
            },
            "kind": "code_review"
          }
        ],
        "HEL-506": [
          {
            "resourceRef": "senior-engineers-clinical-platform-",
            "hours": {
              "optimistic": 2,
              "expected": 3,
              "pessimistic": 4.5
            },
            "kind": "code_review"
          }
        ],
        "HEL-507": [
          {
            "resourceRef": "senior-engineers-clinical-platform-",
            "hours": {
              "optimistic": 3.2,
              "expected": 4.800000000000001,
              "pessimistic": 7.2
            },
            "kind": "code_review"
          }
        ],
        "HEL-508": [
          {
            "resourceRef": "senior-engineers-clinical-platform-",
            "hours": {
              "optimistic": 1.2000000000000002,
              "expected": 1.8,
              "pessimistic": 2.7
            },
            "kind": "code_review"
          }
        ],
        "HEL-509": [
          {
            "resourceRef": "senior-engineers-clinical-platform-",
            "hours": {
              "optimistic": 3.2,
              "expected": 4.800000000000001,
              "pessimistic": 7.2
            },
            "kind": "code_review"
          }
        ],
        "HEL-510": [
          {
            "resourceRef": "senior-engineers-clinical-platform-",
            "hours": {
              "optimistic": 2,
              "expected": 3,
              "pessimistic": 4.5
            },
            "kind": "code_review"
          }
        ],
        "HEL-511": [
          {
            "resourceRef": "senior-engineers-clinical-platform-",
            "hours": {
              "optimistic": 3.2,
              "expected": 4.800000000000001,
              "pessimistic": 7.2
            },
            "kind": "code_review"
          }
        ],
        "HEL-512": [
          {
            "resourceRef": "senior-engineers-clinical-platform-",
            "hours": {
              "optimistic": 1.2000000000000002,
              "expected": 2,
              "pessimistic": 4
            },
            "kind": "code_review"
          }
        ],
        "HEL-513": [
          {
            "resourceRef": "senior-engineers-clinical-platform-",
            "hours": {
              "optimistic": 2,
              "expected": 3,
              "pessimistic": 4.5
            },
            "kind": "code_review"
          }
        ],
        "HEL-514": [
          {
            "resourceRef": "senior-engineers-clinical-platform-",
            "hours": {
              "optimistic": 1.2000000000000002,
              "expected": 1.8,
              "pessimistic": 2.7
            },
            "kind": "code_review"
          }
        ],
        "HEL-515": [
          {
            "resourceRef": "senior-engineers-clinical-platform-",
            "hours": {
              "optimistic": 1.2000000000000002,
              "expected": 1.8,
              "pessimistic": 2.7
            },
            "kind": "code_review"
          }
        ],
        "HEL-516": [
          {
            "resourceRef": "senior-engineers-clinical-platform-",
            "hours": {
              "optimistic": 2,
              "expected": 3,
              "pessimistic": 4.5
            },
            "kind": "code_review"
          }
        ],
        "HEL-517": [
          {
            "resourceRef": "senior-engineers-clinical-platform-",
            "hours": {
              "optimistic": 1,
              "expected": 2,
              "pessimistic": 4
            },
            "kind": "code_review"
          }
        ],
        "HEL-518": [
          {
            "resourceRef": "senior-engineers-clinical-platform-",
            "hours": {
              "optimistic": 3.2,
              "expected": 4.800000000000001,
              "pessimistic": 7.2
            },
            "kind": "code_review"
          }
        ],
        "HEL-519": [
          {
            "resourceRef": "senior-engineers-clinical-platform-",
            "hours": {
              "optimistic": 2,
              "expected": 3,
              "pessimistic": 4.5
            },
            "kind": "code_review"
          }
        ],
        "HEL-520": [
          {
            "resourceRef": "senior-engineers-clinical-platform-",
            "hours": {
              "optimistic": 2,
              "expected": 3,
              "pessimistic": 4.5
            },
            "kind": "code_review"
          }
        ]
      },
      "mentorships": [],
      "cost": {
        "labor": {
          "optimistic": 18228,
          "expected": 32029.2,
          "pessimistic": 55660.5
        },
        "ai": {
          "optimistic": 19.37,
          "expected": 29.05,
          "pessimistic": 43.58
        },
        "mentor": {
          "optimistic": 0,
          "expected": 0,
          "pessimistic": 0
        },
        "reviewer": {
          "optimistic": 4762.8,
          "expected": 8243.2,
          "pessimistic": 14612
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
          "optimistic": 51.99,
          "expected": 78.67,
          "pessimistic": 119.89
        },
        "rework": {
          "optimistic": 699.6,
          "expected": 1220.41,
          "pessimistic": 2122
        },
        "total": {
          "optimistic": 23761.76,
          "expected": 41600.53,
          "pessimistic": 72557.97
        },
        "assumptions": [
          "AI cost for HEL-509: 30k in / 15k out tokens per effort hour, retry factor 1.18 from model reliability 0.85.",
          "AI cost for HEL-510: 30k in / 15k out tokens per effort hour, retry factor 1.18 from model reliability 0.85.",
          "AI cost for HEL-512: 30k in / 15k out tokens per effort hour, retry factor 1.18 from model reliability 0.85.",
          "AI cost for HEL-516: 30k in / 15k out tokens per effort hour, retry factor 1.18 from model reliability 0.85.",
          "AI cost for HEL-517: 30k in / 15k out tokens per effort hour, retry factor 1.18 from model reliability 0.85.",
          "AI cost for HEL-520: 30k in / 15k out tokens per effort hour, retry factor 1.18 from model reliability 0.85.",
          "Rework of AI-generated work is priced at the human fix rate (reviewer rate, else fallback), not token rates: humans diagnose and fix agent output.",
          "Coordination overhead: k=0.05 across 2 people at avg $97/h."
        ],
        "warnings": []
      },
      "durationWeeks": {
        "optimistic": 10.72,
        "expected": 16.22,
        "pessimistic": 24.72
      },
      "schedule": [
        {
          "packetId": "HEL-501",
          "startWeek": 0,
          "finishWeek": 3.31,
          "slackWeeks": 6.16,
          "onCriticalPath": false,
          "waitedForResources": false
        },
        {
          "packetId": "HEL-509",
          "startWeek": 0,
          "finishWeek": 7.08,
          "slackWeeks": 9.14,
          "onCriticalPath": false,
          "waitedForResources": false
        },
        {
          "packetId": "HEL-510",
          "startWeek": 0.21,
          "finishWeek": 7.67,
          "slackWeeks": 8.55,
          "onCriticalPath": false,
          "waitedForResources": true
        },
        {
          "packetId": "HEL-512",
          "startWeek": 0.34,
          "finishWeek": 9,
          "slackWeeks": 7.22,
          "onCriticalPath": false,
          "waitedForResources": true
        },
        {
          "packetId": "HEL-516",
          "startWeek": 0.42,
          "finishWeek": 10.88,
          "slackWeeks": 5.33,
          "onCriticalPath": false,
          "waitedForResources": true
        },
        {
          "packetId": "HEL-517",
          "startWeek": 0.55,
          "finishWeek": 11.27,
          "slackWeeks": 4.94,
          "onCriticalPath": false,
          "waitedForResources": true
        },
        {
          "packetId": "HEL-520",
          "startWeek": 0.6,
          "finishWeek": 13.39,
          "slackWeeks": 2.82,
          "onCriticalPath": false,
          "waitedForResources": true
        },
        {
          "packetId": "HEL-503",
          "startWeek": 1.78,
          "finishWeek": 4.25,
          "slackWeeks": 6.31,
          "onCriticalPath": false,
          "waitedForResources": true
        },
        {
          "packetId": "HEL-505",
          "startWeek": 2.88,
          "finishWeek": 5.2,
          "slackWeeks": 6.47,
          "onCriticalPath": false,
          "waitedForResources": true
        },
        {
          "packetId": "HEL-507",
          "startWeek": 3.98,
          "finishWeek": 6.14,
          "slackWeeks": 6.22,
          "onCriticalPath": false,
          "waitedForResources": true
        },
        {
          "packetId": "HEL-511",
          "startWeek": 5.08,
          "finishWeek": 8.61,
          "slackWeeks": 7.61,
          "onCriticalPath": false,
          "waitedForResources": true
        },
        {
          "packetId": "HEL-513",
          "startWeek": 6.18,
          "finishWeek": 9.59,
          "slackWeeks": 6.63,
          "onCriticalPath": false,
          "waitedForResources": true
        },
        {
          "packetId": "HEL-514",
          "startWeek": 6.86,
          "finishWeek": 9.94,
          "slackWeeks": 6.27,
          "onCriticalPath": false,
          "waitedForResources": true
        },
        {
          "packetId": "HEL-515",
          "startWeek": 7.27,
          "finishWeek": 10.29,
          "slackWeeks": 5.92,
          "onCriticalPath": false,
          "waitedForResources": true
        },
        {
          "packetId": "HEL-518",
          "startWeek": 7.69,
          "finishWeek": 12.22,
          "slackWeeks": 4,
          "onCriticalPath": false,
          "waitedForResources": true
        },
        {
          "packetId": "HEL-519",
          "startWeek": 8.78,
          "finishWeek": 12.8,
          "slackWeeks": 3.41,
          "onCriticalPath": false,
          "waitedForResources": true
        },
        {
          "packetId": "HEL-502",
          "startWeek": 9.47,
          "finishWeek": 14.33,
          "slackWeeks": 1.88,
          "onCriticalPath": false,
          "waitedForResources": true
        },
        {
          "packetId": "HEL-504",
          "startWeek": 10.57,
          "finishWeek": 15.27,
          "slackWeeks": 0.94,
          "onCriticalPath": false,
          "waitedForResources": true
        },
        {
          "packetId": "HEL-506",
          "startWeek": 11.67,
          "finishWeek": 15.86,
          "slackWeeks": 0.35,
          "onCriticalPath": false,
          "waitedForResources": true
        },
        {
          "packetId": "HEL-508",
          "startWeek": 12.35,
          "finishWeek": 16.22,
          "slackWeeks": 0,
          "onCriticalPath": true,
          "waitedForResources": true
        }
      ],
      "criticalPath": [
        "HEL-508"
      ],
      "risk": 0.144,
      "confidence": 0.661,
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
          "message": "Expected duration 16.22 weeks exceeds the 10-week deadline.",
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
          "ref": "engineers",
          "label": "Engineers",
          "type": "engineer",
          "level": "mid",
          "quantity": 4
        },
        {
          "ref": "senior-engineers-clinical-platform-",
          "label": "Senior engineers (clinical platform)",
          "type": "engineer",
          "level": "senior",
          "quantity": 1
        }
      ],
      "packets": [
        {
          "id": "HEL-501",
          "taskRefs": [
            "HEL-501"
          ],
          "category": "security",
          "effortHours": {
            "optimistic": 52,
            "expected": 78,
            "pessimistic": 117
          },
          "aiSuitability": 0.1,
          "requiredSkills": [
            "security",
            "phi",
            "synthetic-fixture"
          ],
          "securitySensitivity": "high",
          "dependencies": []
        },
        {
          "id": "HEL-502",
          "taskRefs": [
            "HEL-502"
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
            "phi",
            "synthetic-fixture"
          ],
          "securitySensitivity": "high",
          "dependencies": [
            "HEL-501"
          ]
        },
        {
          "id": "HEL-503",
          "taskRefs": [
            "HEL-503"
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
            "compliance",
            "synthetic-fixture"
          ],
          "securitySensitivity": "high",
          "dependencies": []
        },
        {
          "id": "HEL-504",
          "taskRefs": [
            "HEL-504"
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
          "dependencies": [
            "HEL-503"
          ]
        },
        {
          "id": "HEL-505",
          "taskRefs": [
            "HEL-505"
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
            "phi",
            "synthetic-fixture"
          ],
          "securitySensitivity": "high",
          "dependencies": []
        },
        {
          "id": "HEL-506",
          "taskRefs": [
            "HEL-506"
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
            "phi",
            "synthetic-fixture"
          ],
          "securitySensitivity": "high",
          "dependencies": [
            "HEL-505"
          ]
        },
        {
          "id": "HEL-507",
          "taskRefs": [
            "HEL-507"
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
            "phi",
            "synthetic-fixture"
          ],
          "securitySensitivity": "high",
          "dependencies": []
        },
        {
          "id": "HEL-508",
          "taskRefs": [
            "HEL-508"
          ],
          "category": "security",
          "effortHours": {
            "optimistic": 12,
            "expected": 18,
            "pessimistic": 27
          },
          "aiSuitability": 0.1,
          "requiredSkills": [
            "security",
            "synthetic-fixture"
          ],
          "securitySensitivity": "high",
          "dependencies": [
            "HEL-507"
          ]
        },
        {
          "id": "HEL-509",
          "taskRefs": [
            "HEL-509"
          ],
          "category": "compliance",
          "effortHours": {
            "optimistic": 32,
            "expected": 48,
            "pessimistic": 72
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
          "id": "HEL-510",
          "taskRefs": [
            "HEL-510"
          ],
          "category": "compliance",
          "effortHours": {
            "optimistic": 20,
            "expected": 30,
            "pessimistic": 45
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
          "id": "HEL-511",
          "taskRefs": [
            "HEL-511"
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
            "phi",
            "synthetic-fixture"
          ],
          "securitySensitivity": "high",
          "dependencies": []
        },
        {
          "id": "HEL-512",
          "taskRefs": [
            "HEL-512"
          ],
          "category": "compliance",
          "effortHours": {
            "optimistic": 12,
            "expected": 18,
            "pessimistic": 27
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
          "id": "HEL-513",
          "taskRefs": [
            "HEL-513"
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
          "dependencies": []
        },
        {
          "id": "HEL-514",
          "taskRefs": [
            "HEL-514"
          ],
          "category": "security",
          "effortHours": {
            "optimistic": 12,
            "expected": 18,
            "pessimistic": 27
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
          "id": "HEL-515",
          "taskRefs": [
            "HEL-515"
          ],
          "category": "security",
          "effortHours": {
            "optimistic": 12,
            "expected": 18,
            "pessimistic": 27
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
          "id": "HEL-516",
          "taskRefs": [
            "HEL-516"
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
          "id": "HEL-517",
          "taskRefs": [
            "HEL-517"
          ],
          "category": "synthetic-fixture",
          "effortHours": {
            "optimistic": 8,
            "expected": 12,
            "pessimistic": 18
          },
          "aiSuitability": 0.6,
          "requiredSkills": [
            "synthetic-fixture"
          ],
          "securitySensitivity": "none",
          "dependencies": []
        },
        {
          "id": "HEL-518",
          "taskRefs": [
            "HEL-518"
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
          "id": "HEL-519",
          "taskRefs": [
            "HEL-519"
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
          "dependencies": []
        },
        {
          "id": "HEL-520",
          "taskRefs": [
            "HEL-520"
          ],
          "category": "compliance",
          "effortHours": {
            "optimistic": 20,
            "expected": 30,
            "pessimistic": 45
          },
          "aiSuitability": 0.6,
          "requiredSkills": [
            "compliance",
            "synthetic-fixture"
          ],
          "securitySensitivity": "none",
          "dependencies": []
        }
      ],
      "assignments": [
        {
          "packetId": "HEL-501",
          "resourceRef": "engineers",
          "share": 1,
          "executionMode": "human"
        },
        {
          "packetId": "HEL-502",
          "resourceRef": "engineers",
          "share": 1,
          "executionMode": "human"
        },
        {
          "packetId": "HEL-503",
          "resourceRef": "engineers",
          "share": 1,
          "executionMode": "human"
        },
        {
          "packetId": "HEL-504",
          "resourceRef": "engineers",
          "share": 1,
          "executionMode": "human"
        },
        {
          "packetId": "HEL-505",
          "resourceRef": "engineers",
          "share": 1,
          "executionMode": "human"
        },
        {
          "packetId": "HEL-506",
          "resourceRef": "engineers",
          "share": 1,
          "executionMode": "human"
        },
        {
          "packetId": "HEL-507",
          "resourceRef": "engineers",
          "share": 1,
          "executionMode": "human"
        },
        {
          "packetId": "HEL-508",
          "resourceRef": "engineers",
          "share": 1,
          "executionMode": "human"
        },
        {
          "packetId": "HEL-509",
          "resourceRef": "ai-coding-agents",
          "share": 0.6,
          "executionMode": "ai_generation"
        },
        {
          "packetId": "HEL-509",
          "resourceRef": "engineers",
          "share": 0.4,
          "executionMode": "human"
        },
        {
          "packetId": "HEL-510",
          "resourceRef": "ai-coding-agents",
          "share": 0.6,
          "executionMode": "ai_generation"
        },
        {
          "packetId": "HEL-510",
          "resourceRef": "engineers",
          "share": 0.4,
          "executionMode": "human"
        },
        {
          "packetId": "HEL-511",
          "resourceRef": "engineers",
          "share": 1,
          "executionMode": "human"
        },
        {
          "packetId": "HEL-512",
          "resourceRef": "ai-coding-agents",
          "share": 0.6,
          "executionMode": "ai_generation"
        },
        {
          "packetId": "HEL-512",
          "resourceRef": "engineers",
          "share": 0.4,
          "executionMode": "human"
        },
        {
          "packetId": "HEL-513",
          "resourceRef": "engineers",
          "share": 1,
          "executionMode": "human"
        },
        {
          "packetId": "HEL-514",
          "resourceRef": "engineers",
          "share": 1,
          "executionMode": "human"
        },
        {
          "packetId": "HEL-515",
          "resourceRef": "engineers",
          "share": 1,
          "executionMode": "human"
        },
        {
          "packetId": "HEL-516",
          "resourceRef": "ai-coding-agents",
          "share": 0.6,
          "executionMode": "ai_generation"
        },
        {
          "packetId": "HEL-516",
          "resourceRef": "engineers",
          "share": 0.4,
          "executionMode": "human"
        },
        {
          "packetId": "HEL-517",
          "resourceRef": "ai-coding-agents",
          "share": 0.6,
          "executionMode": "ai_generation"
        },
        {
          "packetId": "HEL-517",
          "resourceRef": "engineers",
          "share": 0.4,
          "executionMode": "human"
        },
        {
          "packetId": "HEL-518",
          "resourceRef": "engineers",
          "share": 1,
          "executionMode": "human"
        },
        {
          "packetId": "HEL-519",
          "resourceRef": "engineers",
          "share": 1,
          "executionMode": "human"
        },
        {
          "packetId": "HEL-520",
          "resourceRef": "ai-coding-agents",
          "share": 0.6,
          "executionMode": "ai_generation"
        },
        {
          "packetId": "HEL-520",
          "resourceRef": "engineers",
          "share": 0.4,
          "executionMode": "human"
        }
      ],
      "reviewChains": {
        "HEL-501": [
          {
            "resourceRef": "senior-engineers-clinical-platform-",
            "hours": {
              "optimistic": 5.2,
              "expected": 7.800000000000001,
              "pessimistic": 11.700000000000001
            },
            "kind": "code_review"
          }
        ],
        "HEL-502": [
          {
            "resourceRef": "senior-engineers-clinical-platform-",
            "hours": {
              "optimistic": 3.2,
              "expected": 4.800000000000001,
              "pessimistic": 7.2
            },
            "kind": "code_review"
          }
        ],
        "HEL-503": [
          {
            "resourceRef": "senior-engineers-clinical-platform-",
            "hours": {
              "optimistic": 3.2,
              "expected": 4.800000000000001,
              "pessimistic": 7.2
            },
            "kind": "code_review"
          }
        ],
        "HEL-504": [
          {
            "resourceRef": "senior-engineers-clinical-platform-",
            "hours": {
              "optimistic": 3.2,
              "expected": 4.800000000000001,
              "pessimistic": 7.2
            },
            "kind": "code_review"
          }
        ],
        "HEL-505": [
          {
            "resourceRef": "senior-engineers-clinical-platform-",
            "hours": {
              "optimistic": 3.2,
              "expected": 4.800000000000001,
              "pessimistic": 7.2
            },
            "kind": "code_review"
          }
        ],
        "HEL-506": [
          {
            "resourceRef": "senior-engineers-clinical-platform-",
            "hours": {
              "optimistic": 2,
              "expected": 3,
              "pessimistic": 4.5
            },
            "kind": "code_review"
          }
        ],
        "HEL-507": [
          {
            "resourceRef": "senior-engineers-clinical-platform-",
            "hours": {
              "optimistic": 3.2,
              "expected": 4.800000000000001,
              "pessimistic": 7.2
            },
            "kind": "code_review"
          }
        ],
        "HEL-508": [
          {
            "resourceRef": "senior-engineers-clinical-platform-",
            "hours": {
              "optimistic": 1.2000000000000002,
              "expected": 1.8,
              "pessimistic": 2.7
            },
            "kind": "code_review"
          }
        ],
        "HEL-509": [
          {
            "resourceRef": "senior-engineers-clinical-platform-",
            "hours": {
              "optimistic": 3.2,
              "expected": 4.800000000000001,
              "pessimistic": 7.2
            },
            "kind": "code_review"
          }
        ],
        "HEL-510": [
          {
            "resourceRef": "senior-engineers-clinical-platform-",
            "hours": {
              "optimistic": 2,
              "expected": 3,
              "pessimistic": 4.5
            },
            "kind": "code_review"
          }
        ],
        "HEL-511": [
          {
            "resourceRef": "senior-engineers-clinical-platform-",
            "hours": {
              "optimistic": 3.2,
              "expected": 4.800000000000001,
              "pessimistic": 7.2
            },
            "kind": "code_review"
          }
        ],
        "HEL-512": [
          {
            "resourceRef": "senior-engineers-clinical-platform-",
            "hours": {
              "optimistic": 1.2000000000000002,
              "expected": 2,
              "pessimistic": 4
            },
            "kind": "code_review"
          }
        ],
        "HEL-513": [
          {
            "resourceRef": "senior-engineers-clinical-platform-",
            "hours": {
              "optimistic": 2,
              "expected": 3,
              "pessimistic": 4.5
            },
            "kind": "code_review"
          }
        ],
        "HEL-514": [
          {
            "resourceRef": "senior-engineers-clinical-platform-",
            "hours": {
              "optimistic": 1.2000000000000002,
              "expected": 1.8,
              "pessimistic": 2.7
            },
            "kind": "code_review"
          }
        ],
        "HEL-515": [
          {
            "resourceRef": "senior-engineers-clinical-platform-",
            "hours": {
              "optimistic": 1.2000000000000002,
              "expected": 1.8,
              "pessimistic": 2.7
            },
            "kind": "code_review"
          }
        ],
        "HEL-516": [
          {
            "resourceRef": "senior-engineers-clinical-platform-",
            "hours": {
              "optimistic": 2,
              "expected": 3,
              "pessimistic": 4.5
            },
            "kind": "code_review"
          }
        ],
        "HEL-517": [
          {
            "resourceRef": "senior-engineers-clinical-platform-",
            "hours": {
              "optimistic": 1,
              "expected": 2,
              "pessimistic": 4
            },
            "kind": "code_review"
          }
        ],
        "HEL-518": [
          {
            "resourceRef": "senior-engineers-clinical-platform-",
            "hours": {
              "optimistic": 3.2,
              "expected": 4.800000000000001,
              "pessimistic": 7.2
            },
            "kind": "code_review"
          }
        ],
        "HEL-519": [
          {
            "resourceRef": "senior-engineers-clinical-platform-",
            "hours": {
              "optimistic": 2,
              "expected": 3,
              "pessimistic": 4.5
            },
            "kind": "code_review"
          }
        ],
        "HEL-520": [
          {
            "resourceRef": "senior-engineers-clinical-platform-",
            "hours": {
              "optimistic": 2,
              "expected": 3,
              "pessimistic": 4.5
            },
            "kind": "code_review"
          }
        ]
      },
      "mentorships": [],
      "cost": {
        "labor": {
          "optimistic": 20423.2,
          "expected": 35886.48,
          "pessimistic": 62363.7
        },
        "ai": {
          "optimistic": 11.62,
          "expected": 17.43,
          "pessimistic": 26.15
        },
        "mentor": {
          "optimistic": 0,
          "expected": 0,
          "pessimistic": 0
        },
        "reviewer": {
          "optimistic": 4762.8,
          "expected": 8243.2,
          "pessimistic": 14612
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
          "optimistic": 476.76,
          "expected": 721.68,
          "pessimistic": 1101.44
        },
        "rework": {
          "optimistic": 675.89,
          "expected": 1182.31,
          "pessimistic": 2055.32
        },
        "total": {
          "optimistic": 26350.27,
          "expected": 46051.1,
          "pessimistic": 80158.61
        },
        "assumptions": [
          "AI cost for HEL-509: 30k in / 15k out tokens per effort hour, retry factor 1.18 from model reliability 0.85.",
          "AI cost for HEL-510: 30k in / 15k out tokens per effort hour, retry factor 1.18 from model reliability 0.85.",
          "AI cost for HEL-512: 30k in / 15k out tokens per effort hour, retry factor 1.18 from model reliability 0.85.",
          "AI cost for HEL-516: 30k in / 15k out tokens per effort hour, retry factor 1.18 from model reliability 0.85.",
          "AI cost for HEL-517: 30k in / 15k out tokens per effort hour, retry factor 1.18 from model reliability 0.85.",
          "AI cost for HEL-520: 30k in / 15k out tokens per effort hour, retry factor 1.18 from model reliability 0.85.",
          "Rework of AI-generated work is priced at the human fix rate (reviewer rate, else fallback), not token rates: humans diagnose and fix agent output.",
          "Coordination overhead: k=0.05 across 5 people at avg $97/h."
        ],
        "warnings": []
      },
      "durationWeeks": {
        "optimistic": 9.83,
        "expected": 14.88,
        "pessimistic": 22.71
      },
      "schedule": [
        {
          "packetId": "HEL-501",
          "startWeek": 0,
          "finishWeek": 1.98,
          "slackWeeks": 1.27,
          "onCriticalPath": false,
          "waitedForResources": false
        },
        {
          "packetId": "HEL-503",
          "startWeek": 0.45,
          "finishWeek": 2.92,
          "slackWeeks": 0.61,
          "onCriticalPath": false,
          "waitedForResources": true
        },
        {
          "packetId": "HEL-505",
          "startWeek": 0.72,
          "finishWeek": 3.86,
          "slackWeeks": 0,
          "onCriticalPath": true,
          "waitedForResources": true
        },
        {
          "packetId": "HEL-507",
          "startWeek": 1,
          "finishWeek": 4.8,
          "slackWeeks": 0,
          "onCriticalPath": true,
          "waitedForResources": true
        },
        {
          "packetId": "HEL-509",
          "startWeek": 1.27,
          "finishWeek": 5.74,
          "slackWeeks": 9.14,
          "onCriticalPath": false,
          "waitedForResources": true
        },
        {
          "packetId": "HEL-510",
          "startWeek": 1.52,
          "finishWeek": 6.33,
          "slackWeeks": 8.55,
          "onCriticalPath": false,
          "waitedForResources": true
        },
        {
          "packetId": "HEL-511",
          "startWeek": 1.68,
          "finishWeek": 7.27,
          "slackWeeks": 7.61,
          "onCriticalPath": false,
          "waitedForResources": true
        },
        {
          "packetId": "HEL-512",
          "startWeek": 1.95,
          "finishWeek": 7.66,
          "slackWeeks": 7.22,
          "onCriticalPath": false,
          "waitedForResources": true
        },
        {
          "packetId": "HEL-513",
          "startWeek": 2.05,
          "finishWeek": 8.25,
          "slackWeeks": 6.63,
          "onCriticalPath": false,
          "waitedForResources": true
        },
        {
          "packetId": "HEL-514",
          "startWeek": 2.22,
          "finishWeek": 8.6,
          "slackWeeks": 6.27,
          "onCriticalPath": false,
          "waitedForResources": true
        },
        {
          "packetId": "HEL-515",
          "startWeek": 2.32,
          "finishWeek": 8.96,
          "slackWeeks": 5.92,
          "onCriticalPath": false,
          "waitedForResources": true
        },
        {
          "packetId": "HEL-516",
          "startWeek": 2.43,
          "finishWeek": 9.54,
          "slackWeeks": 5.33,
          "onCriticalPath": false,
          "waitedForResources": true
        },
        {
          "packetId": "HEL-517",
          "startWeek": 2.58,
          "finishWeek": 9.94,
          "slackWeeks": 4.94,
          "onCriticalPath": false,
          "waitedForResources": true
        },
        {
          "packetId": "HEL-518",
          "startWeek": 2.65,
          "finishWeek": 10.88,
          "slackWeeks": 4,
          "onCriticalPath": false,
          "waitedForResources": true
        },
        {
          "packetId": "HEL-519",
          "startWeek": 2.92,
          "finishWeek": 11.47,
          "slackWeeks": 3.41,
          "onCriticalPath": false,
          "waitedForResources": true
        },
        {
          "packetId": "HEL-520",
          "startWeek": 3.09,
          "finishWeek": 12.05,
          "slackWeeks": 2.82,
          "onCriticalPath": false,
          "waitedForResources": true
        },
        {
          "packetId": "HEL-502",
          "startWeek": 3.25,
          "finishWeek": 13,
          "slackWeeks": 1.88,
          "onCriticalPath": false,
          "waitedForResources": true
        },
        {
          "packetId": "HEL-504",
          "startWeek": 3.52,
          "finishWeek": 13.94,
          "slackWeeks": 0.94,
          "onCriticalPath": false,
          "waitedForResources": true
        },
        {
          "packetId": "HEL-506",
          "startWeek": 3.86,
          "finishWeek": 14.52,
          "slackWeeks": 0.35,
          "onCriticalPath": false,
          "waitedForResources": false
        },
        {
          "packetId": "HEL-508",
          "startWeek": 4.8,
          "finishWeek": 14.88,
          "slackWeeks": 0,
          "onCriticalPath": true,
          "waitedForResources": false
        }
      ],
      "criticalPath": [
        "HEL-505",
        "HEL-507",
        "HEL-508"
      ],
      "risk": 0.117,
      "confidence": 0.661,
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
          "message": "Expected duration 14.88 weeks exceeds the 10-week deadline.",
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

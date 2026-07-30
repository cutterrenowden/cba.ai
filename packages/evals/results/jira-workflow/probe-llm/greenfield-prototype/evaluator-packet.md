# Planning analysis — SYNTHETIC — Quill Labs — contract-review copilot prototype

Goal: Ship the design-partner prototype loop (upload → summary → redline export) inside the runway allocation.
Constraints: budget $60,000, deadline none, risk tolerance high.

## Raw analysis (no exportable recommendation)

Status: failed

Warnings:
- Security sensitivity raised from declared "none" to "medium" based on task content.
- Security sensitivity raised from declared "medium" to "high" based on task content.
- Security sensitivity raised from declared "low" to "medium" based on task content.
- Security sensitivity raised from declared "low" to "medium" based on task content.
- Security sensitivity raised from declared "low" to "medium" based on task content.
- Security sensitivity raised from declared "medium" to "high" based on task content.
- Security sensitivity raised from declared "low" to "medium" based on task content.
- Security sensitivity raised from declared "none" to "medium" based on task content.
- Security sensitivity raised from declared "medium" to "high" based on task content.
- Security sensitivity raised from declared "medium" to "high" based on task content.
- Security sensitivity raised from declared "medium" to "high" based on task content.
- Security sensitivity raised from declared "none" to "low" based on task content.
- Review capacity supports 0% of the proposed AI output: full agent execution of this backlog needs 3.57 review h/wk and the org sustains 0 (demand exceeds capacity by 3.57 h/wk). Agent-heavy plans remain schedulable — their timelines stretch to fit review capacity — and are only rejected when a deadline, budget, or policy makes that stretch infeasible.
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
          "category": "frontend",
          "effortHours": {
            "optimistic": 16,
            "expected": 32,
            "pessimistic": 64
          },
          "aiSuitability": 0.75,
          "requiredSkills": [
            "HTML/CSS",
            "JavaScript",
            "Frontend framework (React/Vue/Angular)",
            "Form handling and validation",
            "API integration",
            "Responsive design",
            "UI/UX design"
          ],
          "securitySensitivity": "medium",
          "dependencies": []
        },
        {
          "id": "PROTO-602",
          "taskRefs": [
            "PROTO-602"
          ],
          "category": "backend",
          "effortHours": {
            "optimistic": 16,
            "expected": 32,
            "pessimistic": 64
          },
          "aiSuitability": 0.65,
          "requiredSkills": [
            "document processing",
            "natural language processing",
            "API development",
            "file upload handling",
            "text extraction",
            "machine learning integration"
          ],
          "securitySensitivity": "high",
          "dependencies": []
        },
        {
          "id": "PROTO-603",
          "taskRefs": [
            "PROTO-603"
          ],
          "category": "backend",
          "effortHours": {
            "optimistic": 16,
            "expected": 32,
            "pessimistic": 64
          },
          "aiSuitability": 0.65,
          "requiredSkills": [
            "backend development",
            "authentication systems",
            "session management",
            "email integration",
            "security best practices",
            "cryptography"
          ],
          "securitySensitivity": "high",
          "dependencies": []
        },
        {
          "id": "PROTO-604",
          "taskRefs": [
            "PROTO-604"
          ],
          "category": "frontend",
          "effortHours": {
            "optimistic": 16,
            "expected": 32,
            "pessimistic": 64
          },
          "aiSuitability": 0.65,
          "requiredSkills": [
            "frontend development",
            "text comparison algorithms",
            "UI/UX design",
            "document rendering",
            "diff visualization"
          ],
          "securitySensitivity": "medium",
          "dependencies": [
            "PROTO-602"
          ]
        },
        {
          "id": "PROTO-605",
          "taskRefs": [
            "PROTO-605"
          ],
          "category": "backend",
          "effortHours": {
            "optimistic": 16,
            "expected": 32,
            "pessimistic": 64
          },
          "aiSuitability": 0.5,
          "requiredSkills": [
            "Backend development",
            "Payment gateway integration",
            "Stripe API",
            "Subscription management",
            "Webhook handling",
            "Database design",
            "Security best practices for payment systems"
          ],
          "securitySensitivity": "high",
          "dependencies": []
        },
        {
          "id": "PROTO-606",
          "taskRefs": [
            "PROTO-606"
          ],
          "category": "research",
          "effortHours": {
            "optimistic": 16,
            "expected": 32,
            "pessimistic": 64
          },
          "aiSuitability": 0.5,
          "requiredSkills": [
            "PDF parsing/extraction",
            "API integration",
            "benchmarking and evaluation",
            "data quality assessment",
            "technical writing"
          ],
          "securitySensitivity": "medium",
          "dependencies": []
        },
        {
          "id": "PROTO-607",
          "taskRefs": [
            "PROTO-607"
          ],
          "category": "backend",
          "effortHours": {
            "optimistic": 16,
            "expected": 32,
            "pessimistic": 64
          },
          "aiSuitability": 0.45,
          "requiredSkills": [
            "Document generation",
            "Word/OOXML format expertise",
            "Tracked changes API knowledge",
            "File format compatibility testing",
            "Backend integration"
          ],
          "securitySensitivity": "medium",
          "blastRadius": "high",
          "dependencies": [
            "PROTO-602"
          ]
        },
        {
          "id": "PROTO-608",
          "taskRefs": [
            "PROTO-608"
          ],
          "category": "backend",
          "effortHours": {
            "optimistic": 16,
            "expected": 32,
            "pessimistic": 64
          },
          "aiSuitability": 0.55,
          "requiredSkills": [
            "backend development",
            "database design",
            "authentication and authorization",
            "role-based access control (RBAC)",
            "API design",
            "multi-tenancy patterns"
          ],
          "securitySensitivity": "high",
          "dependencies": [
            "PROTO-603"
          ]
        },
        {
          "id": "PROTO-609",
          "taskRefs": [
            "PROTO-609"
          ],
          "category": "data",
          "effortHours": {
            "optimistic": 16,
            "expected": 32,
            "pessimistic": 64
          },
          "aiSuitability": 0.65,
          "requiredSkills": [
            "Python",
            "LLM/prompt engineering",
            "evaluation framework design",
            "data analysis",
            "testing methodology",
            "metrics definition"
          ],
          "securitySensitivity": "medium",
          "dependencies": []
        },
        {
          "id": "PROTO-610",
          "taskRefs": [
            "PROTO-610"
          ],
          "category": "backend",
          "effortHours": {
            "optimistic": 16,
            "expected": 32,
            "pessimistic": 64
          },
          "aiSuitability": 0.45,
          "requiredSkills": [
            "encryption/cryptography",
            "secure key management",
            "backend development",
            "data storage/persistence",
            "secure deletion patterns",
            "compliance/data protection"
          ],
          "securitySensitivity": "high",
          "blastRadius": "high",
          "dependencies": []
        },
        {
          "id": "PROTO-611",
          "taskRefs": [
            "PROTO-611"
          ],
          "category": "data",
          "effortHours": {
            "optimistic": 16,
            "expected": 32,
            "pessimistic": 64
          },
          "aiSuitability": 0.3,
          "requiredSkills": [
            "data curation",
            "legal research",
            "licensing compliance",
            "documentation",
            "contract domain knowledge"
          ],
          "securitySensitivity": "medium",
          "dependencies": []
        },
        {
          "id": "PROTO-612",
          "taskRefs": [
            "PROTO-612"
          ],
          "category": "frontend",
          "effortHours": {
            "optimistic": 16,
            "expected": 32,
            "pessimistic": 64
          },
          "aiSuitability": 0.55,
          "requiredSkills": [
            "Frontend development",
            "JavaScript/TypeScript",
            "UI/UX implementation",
            "Session recording libraries",
            "Privacy engineering",
            "Analytics integration",
            "Data storage/API integration"
          ],
          "securitySensitivity": "high",
          "dependencies": []
        },
        {
          "id": "PROTO-613",
          "taskRefs": [
            "PROTO-613"
          ],
          "category": "infra",
          "effortHours": {
            "optimistic": 16,
            "expected": 32,
            "pessimistic": 64
          },
          "aiSuitability": 0.45,
          "requiredSkills": [
            "DevOps",
            "CI/CD pipeline configuration",
            "Infrastructure as Code",
            "Cloud platform administration",
            "Deployment automation",
            "Environment management"
          ],
          "securitySensitivity": "high",
          "blastRadius": "high",
          "dependencies": []
        },
        {
          "id": "PROTO-614",
          "taskRefs": [
            "PROTO-614"
          ],
          "category": "docs",
          "effortHours": {
            "optimistic": 16,
            "expected": 32,
            "pessimistic": 64
          },
          "aiSuitability": 0.3,
          "requiredSkills": [
            "security compliance",
            "SOC 2 framework knowledge",
            "information security policies",
            "technical writing",
            "cross-functional stakeholder management"
          ],
          "securitySensitivity": "high",
          "blastRadius": "medium",
          "dependencies": []
        },
        {
          "id": "PROTO-615",
          "taskRefs": [
            "PROTO-615"
          ],
          "category": "docs",
          "effortHours": {
            "optimistic": 16,
            "expected": 32,
            "pessimistic": 64
          },
          "aiSuitability": 0.4,
          "requiredSkills": [
            "copywriting",
            "marketing strategy",
            "product messaging",
            "stakeholder communication"
          ],
          "securitySensitivity": "none",
          "dependencies": []
        },
        {
          "id": "PROTO-616",
          "taskRefs": [
            "PROTO-616"
          ],
          "category": "frontend",
          "effortHours": {
            "optimistic": 16,
            "expected": 32,
            "pessimistic": 64
          },
          "aiSuitability": 0.35,
          "requiredSkills": [
            "UI/UX design",
            "CSS/styling",
            "design systems",
            "frontend development",
            "visual design",
            "copywriting"
          ],
          "securitySensitivity": "low",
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
              "optimistic": 2,
              "expected": 4,
              "pessimistic": 8
            },
            "kind": "code_review"
          }
        ],
        "PROTO-602": [
          {
            "resourceRef": "founding-engineers",
            "hours": {
              "optimistic": 2.5999999999999996,
              "expected": 5.199999999999999,
              "pessimistic": 10.399999999999999
            },
            "kind": "code_review"
          }
        ],
        "PROTO-603": [
          {
            "resourceRef": "founding-engineers",
            "hours": {
              "optimistic": 2.84,
              "expected": 5.68,
              "pessimistic": 11.36
            },
            "kind": "code_review"
          }
        ],
        "PROTO-604": [
          {
            "resourceRef": "founding-engineers",
            "hours": {
              "optimistic": 2.5999999999999996,
              "expected": 5.199999999999999,
              "pessimistic": 10.399999999999999
            },
            "kind": "code_review"
          }
        ],
        "PROTO-605": [
          {
            "resourceRef": "founding-engineers",
            "hours": {
              "optimistic": 2.84,
              "expected": 5.68,
              "pessimistic": 11.36
            },
            "kind": "code_review"
          }
        ],
        "PROTO-606": [
          {
            "resourceRef": "founding-engineers",
            "hours": {
              "optimistic": 2.48,
              "expected": 4.96,
              "pessimistic": 9.92
            },
            "kind": "code_review"
          }
        ],
        "PROTO-607": [
          {
            "resourceRef": "founding-engineers",
            "hours": {
              "optimistic": 2.5999999999999996,
              "expected": 5.199999999999999,
              "pessimistic": 10.399999999999999
            },
            "kind": "code_review"
          }
        ],
        "PROTO-608": [
          {
            "resourceRef": "founding-engineers",
            "hours": {
              "optimistic": 2.5999999999999996,
              "expected": 5.199999999999999,
              "pessimistic": 10.399999999999999
            },
            "kind": "code_review"
          }
        ],
        "PROTO-609": [
          {
            "resourceRef": "founding-engineers",
            "hours": {
              "optimistic": 2.5999999999999996,
              "expected": 5.199999999999999,
              "pessimistic": 10.399999999999999
            },
            "kind": "code_review"
          }
        ],
        "PROTO-610": [
          {
            "resourceRef": "founding-engineers",
            "hours": {
              "optimistic": 2.84,
              "expected": 5.68,
              "pessimistic": 11.36
            },
            "kind": "code_review"
          }
        ],
        "PROTO-611": [
          {
            "resourceRef": "founding-engineers",
            "hours": {
              "optimistic": 2.84,
              "expected": 5.68,
              "pessimistic": 11.36
            },
            "kind": "code_review"
          }
        ],
        "PROTO-612": [
          {
            "resourceRef": "founding-engineers",
            "hours": {
              "optimistic": 2.5999999999999996,
              "expected": 5.199999999999999,
              "pessimistic": 10.399999999999999
            },
            "kind": "code_review"
          }
        ],
        "PROTO-613": [
          {
            "resourceRef": "founding-engineers",
            "hours": {
              "optimistic": 2.84,
              "expected": 5.68,
              "pessimistic": 11.36
            },
            "kind": "code_review"
          }
        ],
        "PROTO-614": [
          {
            "resourceRef": "founding-engineers",
            "hours": {
              "optimistic": 2.96,
              "expected": 5.92,
              "pessimistic": 11.84
            },
            "kind": "code_review"
          }
        ],
        "PROTO-615": [
          {
            "resourceRef": "founding-engineers",
            "hours": {
              "optimistic": 2.84,
              "expected": 5.68,
              "pessimistic": 11.36
            },
            "kind": "code_review"
          }
        ],
        "PROTO-616": [
          {
            "resourceRef": "founding-engineers",
            "hours": {
              "optimistic": 2.5999999999999996,
              "expected": 5.199999999999999,
              "pessimistic": 10.399999999999999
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
          "optimistic": 3414.4,
          "expected": 8109.2,
          "pessimistic": 19632.8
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
          "optimistic": 19.71,
          "expected": 39.43,
          "pessimistic": 78.8
        },
        "rework": {
          "optimistic": 921.6,
          "expected": 2188.8,
          "pessimistic": 5299.2
        },
        "total": {
          "optimistic": 24835.71,
          "expected": 58977.43,
          "pessimistic": 142770.8
        },
        "assumptions": [
          "Coordination overhead: k=0.05 across 2 people at avg $95/h."
        ],
        "warnings": []
      },
      "durationWeeks": {
        "optimistic": 4.15,
        "expected": 8.3,
        "pessimistic": 16.59
      },
      "schedule": [
        {
          "packetId": "PROTO-601",
          "startWeek": 0,
          "finishWeek": 0.5,
          "slackWeeks": 7.8,
          "onCriticalPath": false,
          "waitedForResources": false
        },
        {
          "packetId": "PROTO-602",
          "startWeek": 0.5,
          "finishWeek": 1.02,
          "slackWeeks": 5.73,
          "onCriticalPath": false,
          "waitedForResources": true
        },
        {
          "packetId": "PROTO-603",
          "startWeek": 1.02,
          "finishWeek": 1.54,
          "slackWeeks": 6.24,
          "onCriticalPath": false,
          "waitedForResources": true
        },
        {
          "packetId": "PROTO-605",
          "startWeek": 1.54,
          "finishWeek": 2.06,
          "slackWeeks": 6.23,
          "onCriticalPath": false,
          "waitedForResources": true
        },
        {
          "packetId": "PROTO-606",
          "startWeek": 2.06,
          "finishWeek": 2.58,
          "slackWeeks": 5.72,
          "onCriticalPath": false,
          "waitedForResources": true
        },
        {
          "packetId": "PROTO-609",
          "startWeek": 2.58,
          "finishWeek": 3.09,
          "slackWeeks": 5.2,
          "onCriticalPath": false,
          "waitedForResources": true
        },
        {
          "packetId": "PROTO-610",
          "startWeek": 3.09,
          "finishWeek": 3.62,
          "slackWeeks": 4.68,
          "onCriticalPath": false,
          "waitedForResources": true
        },
        {
          "packetId": "PROTO-611",
          "startWeek": 3.62,
          "finishWeek": 4.14,
          "slackWeeks": 4.16,
          "onCriticalPath": false,
          "waitedForResources": true
        },
        {
          "packetId": "PROTO-612",
          "startWeek": 4.14,
          "finishWeek": 4.66,
          "slackWeeks": 3.64,
          "onCriticalPath": false,
          "waitedForResources": true
        },
        {
          "packetId": "PROTO-613",
          "startWeek": 4.66,
          "finishWeek": 5.18,
          "slackWeeks": 3.12,
          "onCriticalPath": false,
          "waitedForResources": true
        },
        {
          "packetId": "PROTO-614",
          "startWeek": 5.18,
          "finishWeek": 5.71,
          "slackWeeks": 2.59,
          "onCriticalPath": false,
          "waitedForResources": true
        },
        {
          "packetId": "PROTO-615",
          "startWeek": 5.71,
          "finishWeek": 6.23,
          "slackWeeks": 2.07,
          "onCriticalPath": false,
          "waitedForResources": true
        },
        {
          "packetId": "PROTO-616",
          "startWeek": 6.23,
          "finishWeek": 6.75,
          "slackWeeks": 1.55,
          "onCriticalPath": false,
          "waitedForResources": true
        },
        {
          "packetId": "PROTO-604",
          "startWeek": 6.75,
          "finishWeek": 7.26,
          "slackWeeks": 1.03,
          "onCriticalPath": false,
          "waitedForResources": true
        },
        {
          "packetId": "PROTO-607",
          "startWeek": 7.26,
          "finishWeek": 7.78,
          "slackWeeks": 0.52,
          "onCriticalPath": false,
          "waitedForResources": true
        },
        {
          "packetId": "PROTO-608",
          "startWeek": 7.78,
          "finishWeek": 8.3,
          "slackWeeks": 0,
          "onCriticalPath": true,
          "waitedForResources": true
        }
      ],
      "criticalPath": [
        "PROTO-608"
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
          "message": "Plan needs 10.28 review h/wk but the org sustains 0 (review capacity supports 0% of the plan's demand). This plan is infeasible at current review capacity: reduce the agent share or scope, or add review capacity. (Reviewer-bound plans that CAN stretch their timeline are not rejected - they carry a timeline warning instead.)",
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
          "category": "frontend",
          "effortHours": {
            "optimistic": 16,
            "expected": 32,
            "pessimistic": 64
          },
          "aiSuitability": 0.75,
          "requiredSkills": [
            "HTML/CSS",
            "JavaScript",
            "Frontend framework (React/Vue/Angular)",
            "Form handling and validation",
            "API integration",
            "Responsive design",
            "UI/UX design"
          ],
          "securitySensitivity": "medium",
          "dependencies": []
        },
        {
          "id": "PROTO-602",
          "taskRefs": [
            "PROTO-602"
          ],
          "category": "backend",
          "effortHours": {
            "optimistic": 16,
            "expected": 32,
            "pessimistic": 64
          },
          "aiSuitability": 0.65,
          "requiredSkills": [
            "document processing",
            "natural language processing",
            "API development",
            "file upload handling",
            "text extraction",
            "machine learning integration"
          ],
          "securitySensitivity": "high",
          "dependencies": []
        },
        {
          "id": "PROTO-603",
          "taskRefs": [
            "PROTO-603"
          ],
          "category": "backend",
          "effortHours": {
            "optimistic": 16,
            "expected": 32,
            "pessimistic": 64
          },
          "aiSuitability": 0.65,
          "requiredSkills": [
            "backend development",
            "authentication systems",
            "session management",
            "email integration",
            "security best practices",
            "cryptography"
          ],
          "securitySensitivity": "high",
          "dependencies": []
        },
        {
          "id": "PROTO-604",
          "taskRefs": [
            "PROTO-604"
          ],
          "category": "frontend",
          "effortHours": {
            "optimistic": 16,
            "expected": 32,
            "pessimistic": 64
          },
          "aiSuitability": 0.65,
          "requiredSkills": [
            "frontend development",
            "text comparison algorithms",
            "UI/UX design",
            "document rendering",
            "diff visualization"
          ],
          "securitySensitivity": "medium",
          "dependencies": [
            "PROTO-602"
          ]
        },
        {
          "id": "PROTO-605",
          "taskRefs": [
            "PROTO-605"
          ],
          "category": "backend",
          "effortHours": {
            "optimistic": 16,
            "expected": 32,
            "pessimistic": 64
          },
          "aiSuitability": 0.5,
          "requiredSkills": [
            "Backend development",
            "Payment gateway integration",
            "Stripe API",
            "Subscription management",
            "Webhook handling",
            "Database design",
            "Security best practices for payment systems"
          ],
          "securitySensitivity": "high",
          "dependencies": []
        },
        {
          "id": "PROTO-606",
          "taskRefs": [
            "PROTO-606"
          ],
          "category": "research",
          "effortHours": {
            "optimistic": 16,
            "expected": 32,
            "pessimistic": 64
          },
          "aiSuitability": 0.5,
          "requiredSkills": [
            "PDF parsing/extraction",
            "API integration",
            "benchmarking and evaluation",
            "data quality assessment",
            "technical writing"
          ],
          "securitySensitivity": "medium",
          "dependencies": []
        },
        {
          "id": "PROTO-607",
          "taskRefs": [
            "PROTO-607"
          ],
          "category": "backend",
          "effortHours": {
            "optimistic": 16,
            "expected": 32,
            "pessimistic": 64
          },
          "aiSuitability": 0.45,
          "requiredSkills": [
            "Document generation",
            "Word/OOXML format expertise",
            "Tracked changes API knowledge",
            "File format compatibility testing",
            "Backend integration"
          ],
          "securitySensitivity": "medium",
          "blastRadius": "high",
          "dependencies": [
            "PROTO-602"
          ]
        },
        {
          "id": "PROTO-608",
          "taskRefs": [
            "PROTO-608"
          ],
          "category": "backend",
          "effortHours": {
            "optimistic": 16,
            "expected": 32,
            "pessimistic": 64
          },
          "aiSuitability": 0.55,
          "requiredSkills": [
            "backend development",
            "database design",
            "authentication and authorization",
            "role-based access control (RBAC)",
            "API design",
            "multi-tenancy patterns"
          ],
          "securitySensitivity": "high",
          "dependencies": [
            "PROTO-603"
          ]
        },
        {
          "id": "PROTO-609",
          "taskRefs": [
            "PROTO-609"
          ],
          "category": "data",
          "effortHours": {
            "optimistic": 16,
            "expected": 32,
            "pessimistic": 64
          },
          "aiSuitability": 0.65,
          "requiredSkills": [
            "Python",
            "LLM/prompt engineering",
            "evaluation framework design",
            "data analysis",
            "testing methodology",
            "metrics definition"
          ],
          "securitySensitivity": "medium",
          "dependencies": []
        },
        {
          "id": "PROTO-610",
          "taskRefs": [
            "PROTO-610"
          ],
          "category": "backend",
          "effortHours": {
            "optimistic": 16,
            "expected": 32,
            "pessimistic": 64
          },
          "aiSuitability": 0.45,
          "requiredSkills": [
            "encryption/cryptography",
            "secure key management",
            "backend development",
            "data storage/persistence",
            "secure deletion patterns",
            "compliance/data protection"
          ],
          "securitySensitivity": "high",
          "blastRadius": "high",
          "dependencies": []
        },
        {
          "id": "PROTO-611",
          "taskRefs": [
            "PROTO-611"
          ],
          "category": "data",
          "effortHours": {
            "optimistic": 16,
            "expected": 32,
            "pessimistic": 64
          },
          "aiSuitability": 0.3,
          "requiredSkills": [
            "data curation",
            "legal research",
            "licensing compliance",
            "documentation",
            "contract domain knowledge"
          ],
          "securitySensitivity": "medium",
          "dependencies": []
        },
        {
          "id": "PROTO-612",
          "taskRefs": [
            "PROTO-612"
          ],
          "category": "frontend",
          "effortHours": {
            "optimistic": 16,
            "expected": 32,
            "pessimistic": 64
          },
          "aiSuitability": 0.55,
          "requiredSkills": [
            "Frontend development",
            "JavaScript/TypeScript",
            "UI/UX implementation",
            "Session recording libraries",
            "Privacy engineering",
            "Analytics integration",
            "Data storage/API integration"
          ],
          "securitySensitivity": "high",
          "dependencies": []
        },
        {
          "id": "PROTO-613",
          "taskRefs": [
            "PROTO-613"
          ],
          "category": "infra",
          "effortHours": {
            "optimistic": 16,
            "expected": 32,
            "pessimistic": 64
          },
          "aiSuitability": 0.45,
          "requiredSkills": [
            "DevOps",
            "CI/CD pipeline configuration",
            "Infrastructure as Code",
            "Cloud platform administration",
            "Deployment automation",
            "Environment management"
          ],
          "securitySensitivity": "high",
          "blastRadius": "high",
          "dependencies": []
        },
        {
          "id": "PROTO-614",
          "taskRefs": [
            "PROTO-614"
          ],
          "category": "docs",
          "effortHours": {
            "optimistic": 16,
            "expected": 32,
            "pessimistic": 64
          },
          "aiSuitability": 0.3,
          "requiredSkills": [
            "security compliance",
            "SOC 2 framework knowledge",
            "information security policies",
            "technical writing",
            "cross-functional stakeholder management"
          ],
          "securitySensitivity": "high",
          "blastRadius": "medium",
          "dependencies": []
        },
        {
          "id": "PROTO-615",
          "taskRefs": [
            "PROTO-615"
          ],
          "category": "docs",
          "effortHours": {
            "optimistic": 16,
            "expected": 32,
            "pessimistic": 64
          },
          "aiSuitability": 0.4,
          "requiredSkills": [
            "copywriting",
            "marketing strategy",
            "product messaging",
            "stakeholder communication"
          ],
          "securitySensitivity": "none",
          "dependencies": []
        },
        {
          "id": "PROTO-616",
          "taskRefs": [
            "PROTO-616"
          ],
          "category": "frontend",
          "effortHours": {
            "optimistic": 16,
            "expected": 32,
            "pessimistic": 64
          },
          "aiSuitability": 0.35,
          "requiredSkills": [
            "UI/UX design",
            "CSS/styling",
            "design systems",
            "frontend development",
            "visual design",
            "copywriting"
          ],
          "securitySensitivity": "low",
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
              "optimistic": 1.4,
              "expected": 2.8,
              "pessimistic": 5.6
            },
            "kind": "code_review"
          }
        ],
        "PROTO-602": [
          {
            "resourceRef": "founding-engineers",
            "hours": {
              "optimistic": 1.8199999999999996,
              "expected": 3.6399999999999992,
              "pessimistic": 7.2799999999999985
            },
            "kind": "code_review"
          }
        ],
        "PROTO-603": [
          {
            "resourceRef": "founding-engineers",
            "hours": {
              "optimistic": 1.9879999999999998,
              "expected": 3.9759999999999995,
              "pessimistic": 7.951999999999999
            },
            "kind": "code_review"
          }
        ],
        "PROTO-604": [
          {
            "resourceRef": "founding-engineers",
            "hours": {
              "optimistic": 1.8199999999999996,
              "expected": 3.6399999999999992,
              "pessimistic": 7.2799999999999985
            },
            "kind": "code_review"
          }
        ],
        "PROTO-605": [
          {
            "resourceRef": "founding-engineers",
            "hours": {
              "optimistic": 1.9879999999999998,
              "expected": 3.9759999999999995,
              "pessimistic": 7.951999999999999
            },
            "kind": "code_review"
          }
        ],
        "PROTO-606": [
          {
            "resourceRef": "founding-engineers",
            "hours": {
              "optimistic": 1.736,
              "expected": 3.472,
              "pessimistic": 6.944
            },
            "kind": "code_review"
          }
        ],
        "PROTO-607": [
          {
            "resourceRef": "founding-engineers",
            "hours": {
              "optimistic": 1.8199999999999996,
              "expected": 3.6399999999999992,
              "pessimistic": 7.2799999999999985
            },
            "kind": "code_review"
          }
        ],
        "PROTO-608": [
          {
            "resourceRef": "founding-engineers",
            "hours": {
              "optimistic": 1.8199999999999996,
              "expected": 3.6399999999999992,
              "pessimistic": 7.2799999999999985
            },
            "kind": "code_review"
          }
        ],
        "PROTO-609": [
          {
            "resourceRef": "founding-engineers",
            "hours": {
              "optimistic": 1.8199999999999996,
              "expected": 3.6399999999999992,
              "pessimistic": 7.2799999999999985
            },
            "kind": "code_review"
          }
        ],
        "PROTO-610": [
          {
            "resourceRef": "founding-engineers",
            "hours": {
              "optimistic": 1.9879999999999998,
              "expected": 3.9759999999999995,
              "pessimistic": 7.951999999999999
            },
            "kind": "code_review"
          }
        ],
        "PROTO-611": [
          {
            "resourceRef": "founding-engineers",
            "hours": {
              "optimistic": 1.9879999999999998,
              "expected": 3.9759999999999995,
              "pessimistic": 7.951999999999999
            },
            "kind": "code_review"
          }
        ],
        "PROTO-612": [
          {
            "resourceRef": "founding-engineers",
            "hours": {
              "optimistic": 1.8199999999999996,
              "expected": 3.6399999999999992,
              "pessimistic": 7.2799999999999985
            },
            "kind": "code_review"
          }
        ],
        "PROTO-613": [
          {
            "resourceRef": "founding-engineers",
            "hours": {
              "optimistic": 1.9879999999999998,
              "expected": 3.9759999999999995,
              "pessimistic": 7.951999999999999
            },
            "kind": "code_review"
          }
        ],
        "PROTO-614": [
          {
            "resourceRef": "founding-engineers",
            "hours": {
              "optimistic": 2.072,
              "expected": 4.144,
              "pessimistic": 8.288
            },
            "kind": "code_review"
          }
        ],
        "PROTO-615": [
          {
            "resourceRef": "founding-engineers",
            "hours": {
              "optimistic": 1.9879999999999998,
              "expected": 3.9759999999999995,
              "pessimistic": 7.951999999999999
            },
            "kind": "code_review"
          }
        ],
        "PROTO-616": [
          {
            "resourceRef": "founding-engineers",
            "hours": {
              "optimistic": 1.8199999999999996,
              "expected": 3.6399999999999992,
              "pessimistic": 7.2799999999999985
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
          "optimistic": 2390.08,
          "expected": 5676.44,
          "pessimistic": 13742.96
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
          "optimistic": 13.78,
          "expected": 27.6,
          "pessimistic": 55.19
        },
        "rework": {
          "optimistic": 645.12,
          "expected": 1532.16,
          "pessimistic": 3709.44
        },
        "total": {
          "optimistic": 17384.98,
          "expected": 41284.2,
          "pessimistic": 99939.59
        },
        "assumptions": [
          "Coordination overhead: k=0.05 across 2 people at avg $95/h."
        ],
        "warnings": []
      },
      "durationWeeks": {
        "optimistic": 2.9,
        "expected": 5.81,
        "pessimistic": 11.62
      },
      "schedule": [
        {
          "packetId": "PROTO-601",
          "startWeek": 0,
          "finishWeek": 0.35,
          "slackWeeks": 5.46,
          "onCriticalPath": false,
          "waitedForResources": false
        },
        {
          "packetId": "PROTO-602",
          "startWeek": 0.35,
          "finishWeek": 0.71,
          "slackWeeks": 4.01,
          "onCriticalPath": false,
          "waitedForResources": true
        },
        {
          "packetId": "PROTO-603",
          "startWeek": 0.71,
          "finishWeek": 1.08,
          "slackWeeks": 4.37,
          "onCriticalPath": false,
          "waitedForResources": true
        },
        {
          "packetId": "PROTO-605",
          "startWeek": 1.08,
          "finishWeek": 1.44,
          "slackWeeks": 4.36,
          "onCriticalPath": false,
          "waitedForResources": true
        },
        {
          "packetId": "PROTO-606",
          "startWeek": 1.44,
          "finishWeek": 1.8,
          "slackWeeks": 4,
          "onCriticalPath": false,
          "waitedForResources": true
        },
        {
          "packetId": "PROTO-609",
          "startWeek": 1.8,
          "finishWeek": 2.17,
          "slackWeeks": 3.64,
          "onCriticalPath": false,
          "waitedForResources": true
        },
        {
          "packetId": "PROTO-610",
          "startWeek": 2.17,
          "finishWeek": 2.53,
          "slackWeeks": 3.28,
          "onCriticalPath": false,
          "waitedForResources": true
        },
        {
          "packetId": "PROTO-611",
          "startWeek": 2.53,
          "finishWeek": 2.9,
          "slackWeeks": 2.91,
          "onCriticalPath": false,
          "waitedForResources": true
        },
        {
          "packetId": "PROTO-612",
          "startWeek": 2.9,
          "finishWeek": 3.26,
          "slackWeeks": 2.55,
          "onCriticalPath": false,
          "waitedForResources": true
        },
        {
          "packetId": "PROTO-613",
          "startWeek": 3.26,
          "finishWeek": 3.63,
          "slackWeeks": 2.18,
          "onCriticalPath": false,
          "waitedForResources": true
        },
        {
          "packetId": "PROTO-614",
          "startWeek": 3.63,
          "finishWeek": 3.99,
          "slackWeeks": 1.81,
          "onCriticalPath": false,
          "waitedForResources": true
        },
        {
          "packetId": "PROTO-615",
          "startWeek": 3.99,
          "finishWeek": 4.36,
          "slackWeeks": 1.45,
          "onCriticalPath": false,
          "waitedForResources": true
        },
        {
          "packetId": "PROTO-616",
          "startWeek": 4.36,
          "finishWeek": 4.72,
          "slackWeeks": 1.08,
          "onCriticalPath": false,
          "waitedForResources": true
        },
        {
          "packetId": "PROTO-604",
          "startWeek": 4.72,
          "finishWeek": 5.08,
          "slackWeeks": 0.72,
          "onCriticalPath": false,
          "waitedForResources": true
        },
        {
          "packetId": "PROTO-607",
          "startWeek": 5.08,
          "finishWeek": 5.45,
          "slackWeeks": 0.36,
          "onCriticalPath": false,
          "waitedForResources": true
        },
        {
          "packetId": "PROTO-608",
          "startWeek": 5.45,
          "finishWeek": 5.81,
          "slackWeeks": 0,
          "onCriticalPath": true,
          "waitedForResources": true
        }
      ],
      "criticalPath": [
        "PROTO-608"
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
          "message": "Plan needs 10.28 review h/wk but the org sustains 0 (review capacity supports 0% of the plan's demand). This plan is infeasible at current review capacity: reduce the agent share or scope, or add review capacity. (Reviewer-bound plans that CAN stretch their timeline are not rejected - they carry a timeline warning instead.)",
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
- PROTO-602: Which clause taxonomy should be used? Stated as 'TBD with the first two partners' - needs resolution before implementation can be finalized.
- PROTO-606: What are the specific evaluation criteria and success metrics for choosing between LlamaParse and internal PDF extraction?
- PROTO-615: Who are the stakeholders that need to approve pricing page copy?
- What is the timeline/milestone structure for this prototype? No dates or sprints are specified.
- Are there any story point estimates or hour estimates for any of these items? None were provided in the raw backlog.
- What constitutes 'pilot tier' for PROTO-605 billing? Pricing and feature set not specified.
- PROTO-614: Which specific security questionnaire is being referenced?
- Specific user information fields to capture (email only, or name, email, phone, company, etc.) ("Landing page with waitlist", PROTO-601)
- Storage mechanism or backend API endpoint for submissions (database, third-party service like Mailchimp, Google Sheets, etc.) ("Landing page with waitlist", PROTO-601)
- Design specifications, branding guidelines, or visual mockups ("Landing page with waitlist", PROTO-601)
- Technology stack or framework preference ("Landing page with waitlist", PROTO-601)
- Form validation requirements (email format, required fields, CAPTCHA, etc.) ("Landing page with waitlist", PROTO-601)
- Privacy policy or GDPR compliance requirements for data collection ("Landing page with waitlist", PROTO-601)
- Success/error message specifications after form submission ("Landing page with waitlist", PROTO-601)
- Analytics or tracking requirements ("Landing page with waitlist", PROTO-601)
- Performance or accessibility requirements ("Landing page with waitlist", PROTO-601)
- Hosting or deployment target ("Landing page with waitlist", PROTO-601)
- Supported document formats (PDF, DOCX, TXT, etc.) ("Upload contract, get clause summary", PROTO-602)
- Maximum file size limits ("Upload contract, get clause summary", PROTO-602)
- Expected contract types or domains (commercial, employment, NDA, etc.) ("Upload contract, get clause summary", PROTO-602)
- Performance requirements (processing time, throughput) ("Upload contract, get clause summary", PROTO-602)
- Storage requirements for uploaded documents ("Upload contract, get clause summary", PROTO-602)
- Authentication/authorization requirements ("Upload contract, get clause summary", PROTO-602)
- Whether summarization uses existing ML models or requires custom training ("Upload contract, get clause summary", PROTO-602)
- Data retention and privacy requirements for uploaded contracts ("Upload contract, get clause summary", PROTO-602)
- API vs UI implementation scope ("Upload contract, get clause summary", PROTO-602)
- Definition of 'clause' granularity ("Upload contract, get clause summary", PROTO-602)
- Expected output format for summaries ("Upload contract, get clause summary", PROTO-602)
- Confirm whether "Upload contract, get clause summary" (PROTO-602) depends on "first two design partners".
- Technology stack or framework to be used ("Auth (magic link is fine)", PROTO-603)
- Email service provider or SMTP configuration requirements ("Auth (magic link is fine)", PROTO-603)
- Token expiration time for magic links ("Auth (magic link is fine)", PROTO-603)
- Session duration and timeout requirements ("Auth (magic link is fine)", PROTO-603)
- Rate limiting requirements for magic link requests ("Auth (magic link is fine)", PROTO-603)
- User model or database schema details ("Auth (magic link is fine)", PROTO-603)
- Whether existing user management system exists or needs creation ("Auth (magic link is fine)", PROTO-603)
- Multi-device session handling requirements ("Auth (magic link is fine)", PROTO-603)
- Logout functionality requirements ("Auth (magic link is fine)", PROTO-603)
- Token storage mechanism (database, cache, etc.) ("Auth (magic link is fine)", PROTO-603)
- Security standards or compliance requirements (OWASP, etc.) ("Auth (magic link is fine)", PROTO-603)
- Error handling and user feedback requirements ("Auth (magic link is fine)", PROTO-603)
- Testing requirements and coverage expectations ("Auth (magic link is fine)", PROTO-603)
- What constitutes a 'clause' - how are clause boundaries defined or detected ("Clause-diff view against our standard template", PROTO-604)
- Format of uploaded contracts (PDF, DOCX, plain text, structured data) ("Clause-diff view against our standard template", PROTO-604)
- Format and storage location of standard template clauses ("Clause-diff view against our standard template", PROTO-604)
- Specific diff algorithm requirements (word-level, character-level, semantic) ("Clause-diff view against our standard template", PROTO-604)
- Definition of 'clear, readable format' - inline diff, side-by-side, other visualization ("Clause-diff view against our standard template", PROTO-604)
- Navigation mechanism - sequential, jump-to-clause, search-based ("Clause-diff view against our standard template", PROTO-604)
- Whether this is a new view or modification of existing component ("Clause-diff view against our standard template", PROTO-604)
- Performance requirements for large contracts ("Clause-diff view against our standard template", PROTO-604)
- Whether comparison results need to be saved or exported ("Clause-diff view against our standard template", PROTO-604)
- Access control requirements for viewing contract differences ("Clause-diff view against our standard template", PROTO-604)
- Confirm whether "Clause-diff view against our standard template" (PROTO-604) depends on "uploaded contract".
- Confirm whether "Clause-diff view against our standard template" (PROTO-604) depends on "standard template".
- Pilot tier pricing amount and currency ("Billing: Stripe checkout for the pilot tier", PROTO-605)
- Billing cycle (monthly, annual, one-time) ("Billing: Stripe checkout for the pilot tier", PROTO-605)
- Whether this requires frontend changes or is backend-only ("Billing: Stripe checkout for the pilot tier", PROTO-605)
- Authentication/authorization requirements for checkout ("Billing: Stripe checkout for the pilot tier", PROTO-605)
- Database schema for storing subscription status ("Billing: Stripe checkout for the pilot tier", PROTO-605)
- Webhook endpoints needed (payment success, failure, subscription updates) ("Billing: Stripe checkout for the pilot tier", PROTO-605)
- Error handling and retry logic requirements ("Billing: Stripe checkout for the pilot tier", PROTO-605)
- Tax calculation requirements ("Billing: Stripe checkout for the pilot tier", PROTO-605)
- Refund policy and implementation needs ("Billing: Stripe checkout for the pilot tier", PROTO-605)
- PCI compliance requirements and scope ("Billing: Stripe checkout for the pilot tier", PROTO-605)
- Testing environment setup (Stripe test mode configuration) ("Billing: Stripe checkout for the pilot tier", PROTO-605)
- Email notification requirements for receipts ("Billing: Stripe checkout for the pilot tier", PROTO-605)
- Integration with existing user management system ("Billing: Stripe checkout for the pilot tier", PROTO-605)
- What constitutes 'representative contract samples' (volume, types, complexity) ("Try LlamaParse vs our own PDF extraction", PROTO-606)
- How accuracy will be measured for contract parsing (specific metrics, thresholds) ("Try LlamaParse vs our own PDF extraction", PROTO-606)
- What cost constraints or budgets apply to the evaluation ("Try LlamaParse vs our own PDF extraction", PROTO-606)
- What the internal PDF extraction solution is (technology, maturity, capabilities) ("Try LlamaParse vs our own PDF extraction", PROTO-606)
- Whether contracts contain sensitive/confidential information requiring special handling ("Try LlamaParse vs our own PDF extraction", PROTO-606)
- Timeline or effort budget for the evaluation ("Try LlamaParse vs our own PDF extraction", PROTO-606)
- Who will make the final decision and what decision criteria weights apply ("Try LlamaParse vs our own PDF extraction", PROTO-606)
- Whether there are existing performance baselines or SLAs to meet ("Try LlamaParse vs our own PDF extraction", PROTO-606)
- Confirm whether "Try LlamaParse vs our own PDF extraction" (PROTO-606) depends on "internal PDF extraction solution".
- What specific Word versions must be supported (e.g., Word 2016, 2019, 365, Mac versions) ("Redline export to Word", PROTO-607)
- What constitutes 'contract analysis' - what data/suggestions are being exported ("Redline export to Word", PROTO-607)
- What system generates the suggested modifications that need to be tracked ("Redline export to Word", PROTO-607)
- Performance requirements (document size limits, export time expectations) ("Redline export to Word", PROTO-607)
- Whether export should preserve existing document formatting or use a template ("Redline export to Word", PROTO-607)
- Authentication/authorization requirements for export functionality ("Redline export to Word", PROTO-607)
- Error handling requirements when export fails ("Redline export to Word", PROTO-607)
- Confirm whether "Redline export to Word" (PROTO-607) depends on "contract analysis".
- What roles exist beyond 'admin' and 'team member' ("Basic org/teams so partners can invite counsel", PROTO-608)
- Whether organizations can have hierarchical teams or nested structures ("Basic org/teams so partners can invite counsel", PROTO-608)
- Maximum number of team members per organization ("Basic org/teams so partners can invite counsel", PROTO-608)
- Invitation mechanism (email, link, both) ("Basic org/teams so partners can invite counsel", PROTO-608)
- Whether invited users must have existing accounts or can be provisioned ("Basic org/teams so partners can invite counsel", PROTO-608)
- Data isolation requirements between organizations ("Basic org/teams so partners can invite counsel", PROTO-608)
- Whether contracts can be shared across multiple organizations ("Basic org/teams so partners can invite counsel", PROTO-608)
- Audit logging requirements for permission changes ("Basic org/teams so partners can invite counsel", PROTO-608)
- Whether this is greenfield or integrating with existing user/auth system ("Basic org/teams so partners can invite counsel", PROTO-608)
- Frontend components scope or purely backend API ("Basic org/teams so partners can invite counsel", PROTO-608)
- What specific quality metrics should be measured (precision, recall, F1, domain-specific metrics) ("Prompt eval harness for clause extraction quality", PROTO-609)
- What constitutes the test dataset (size, source, ground truth availability) ("Prompt eval harness for clause extraction quality", PROTO-609)
- What types of clauses are being extracted (legal, contractual, policy, etc.) ("Prompt eval harness for clause extraction quality", PROTO-609)
- What LLM platform or API is being used ("Prompt eval harness for clause extraction quality", PROTO-609)
- What deployment mechanism exists for prompts ("Prompt eval harness for clause extraction quality", PROTO-609)
- Performance requirements or baseline metrics to beat ("Prompt eval harness for clause extraction quality", PROTO-609)
- Whether this integrates with existing systems or is standalone ("Prompt eval harness for clause extraction quality", PROTO-609)
- Budget constraints for LLM API calls during evaluation ("Prompt eval harness for clause extraction quality", PROTO-609)
- What format prompt variations should take ("Prompt eval harness for clause extraction quality", PROTO-609)
- Confirm whether "Prompt eval harness for clause extraction quality" (PROTO-609) depends on "test dataset".
- Encryption algorithm or standard to be used (AES-256, etc.) ("Data room: encrypt uploads, delete on request", PROTO-610)
- Key management system/service (AWS KMS, HashiCorp Vault, custom) ("Data room: encrypt uploads, delete on request", PROTO-610)
- Encryption scope: client-side, server-side, or both ("Data room: encrypt uploads, delete on request", PROTO-610)
- Key rotation policy and frequency ("Data room: encrypt uploads, delete on request", PROTO-610)
- Definition of 'verifiably' for deletion (audit logs, cryptographic proof, compliance standard) ("Data room: encrypt uploads, delete on request", PROTO-610)
- Deletion timeline/SLA after user request ("Data room: encrypt uploads, delete on request", PROTO-610)
- Whether deletion is soft delete, hard delete, or cryptographic erasure ("Data room: encrypt uploads, delete on request", PROTO-610)
- Compliance requirements (GDPR, HIPAA, SOC2, etc.) ("Data room: encrypt uploads, delete on request", PROTO-610)
- Authentication/authorization mechanism for deletion requests ("Data room: encrypt uploads, delete on request", PROTO-610)
- Storage backend being used (S3, database, filesystem) ("Data room: encrypt uploads, delete on request", PROTO-610)
- Existing data room infrastructure or greenfield implementation ("Data room: encrypt uploads, delete on request", PROTO-610)
- Target number of contracts or dataset size ("Demo dataset of public contracts", PROTO-611)
- Specific contract types needed (e.g., employment, procurement, service agreements) ("Demo dataset of public contracts", PROTO-611)
- Geographic or jurisdictional scope of contracts ("Demo dataset of public contracts", PROTO-611)
- Preferred sources or repositories to search ("Demo dataset of public contracts", PROTO-611)
- Format requirements for the dataset (CSV, JSON, database) ("Demo dataset of public contracts", PROTO-611)
- Documentation format or template requirements ("Demo dataset of public contracts", PROTO-611)
- Whether contracts need to be in specific languages ("Demo dataset of public contracts", PROTO-611)
- Whether personally identifiable information needs redaction ("Demo dataset of public contracts", PROTO-611)
- Integration requirements with existing systems ("Demo dataset of public contracts", PROTO-611)
- Timeline or priority level ("Demo dataset of public contracts", PROTO-611)
- Which session replay library or technology to use (e.g., rrweb, LogRocket, custom solution) ("Feedback widget + session replay", PROTO-612)
- Specific privacy requirements and compliance standards (GDPR, CCPA, etc.) ("Feedback widget + session replay", PROTO-612)
- What user interactions should be captured vs. redacted (passwords, PII, sensitive fields) ("Feedback widget + session replay", PROTO-612)
- Storage backend and retention policy for feedback and session data ("Feedback widget + session replay", PROTO-612)
- Feedback widget design specifications and placement strategy ("Feedback widget + session replay", PROTO-612)
- Performance budget for session replay (impact on page load, runtime overhead) ("Feedback widget + session replay", PROTO-612)
- Authentication/authorization requirements for accessing replay data ("Feedback widget + session replay", PROTO-612)
- Data anonymization or pseudonymization requirements ("Feedback widget + session replay", PROTO-612)
- Integration points with existing analytics infrastructure ("Feedback widget + session replay", PROTO-612)
- Sampling rate for session replay (record all sessions or percentage) ("Feedback widget + session replay", PROTO-612)
- Target cloud platform or infrastructure provider (AWS, Azure, GCP, on-premise) ("Deploy pipeline (staging + prod)", PROTO-613)
- CI/CD tooling to be used (GitHub Actions, GitLab CI, Jenkins, etc.) ("Deploy pipeline (staging + prod)", PROTO-613)
- Application type and technology stack being deployed ("Deploy pipeline (staging + prod)", PROTO-613)
- Existing infrastructure or greenfield setup ("Deploy pipeline (staging + prod)", PROTO-613)
- Approval mechanism requirements (manual gates, automated checks, specific approvers) ("Deploy pipeline (staging + prod)", PROTO-613)
- Rollback strategy specifics (automated vs manual, rollback window, data migration handling) ("Deploy pipeline (staging + prod)", PROTO-613)
- Compliance or regulatory requirements affecting deployment ("Deploy pipeline (staging + prod)", PROTO-613)
- Scale and traffic expectations for staging vs production ("Deploy pipeline (staging + prod)", PROTO-613)
- Monitoring and alerting requirements for deployments ("Deploy pipeline (staging + prod)", PROTO-613)
- Secret management and credential handling approach ("Deploy pipeline (staging + prod)", PROTO-613)
- Which specific security questionnaire or framework is being used ("SOC 2 lite: answer the security questionnaire", PROTO-614)
- Who are the 'appropriate stakeholders' for review ("SOC 2 lite: answer the security questionnaire", PROTO-614)
- What existing security documentation is available ("SOC 2 lite: answer the security questionnaire", PROTO-614)
- Current state of security controls and policies ("SOC 2 lite: answer the security questionnaire", PROTO-614)
- Timeline or deadline for completion ("SOC 2 lite: answer the security questionnaire", PROTO-614)
- Whether external auditor or consultant involvement is required ("SOC 2 lite: answer the security questionnaire", PROTO-614)
- Scope of SOC 2 compliance effort (Type I vs Type II, which trust service criteria) ("SOC 2 lite: answer the security questionnaire", PROTO-614)
- Number of pricing tiers to be described ("Figure out pricing page copy", PROTO-615)
- Specific features or benefits included in each tier ("Figure out pricing page copy", PROTO-615)
- Target audience or customer segments for each tier ("Figure out pricing page copy", PROTO-615)
- Existing product messaging guidelines or brand voice documentation ("Figure out pricing page copy", PROTO-615)
- Identity of stakeholders who must approve the copy ("Figure out pricing page copy", PROTO-615)
- Approval process and criteria ("Figure out pricing page copy", PROTO-615)
- Deadline or timeline constraints ("Figure out pricing page copy", PROTO-615)
- Whether pricing amounts/numbers are already determined or need to be included ("Figure out pricing page copy", PROTO-615)
- Competitive positioning or differentiation requirements ("Figure out pricing page copy", PROTO-615)
- Page length or format constraints ("Figure out pricing page copy", PROTO-615)
- Which design system should be used or does one need to be created ("Make the app not look like a prototype", PROTO-616)
- Number of screens/views that need polish ("Make the app not look like a prototype", PROTO-616)
- What constitutes 'final copy' - is there approved brand voice/tone guidance ("Make the app not look like a prototype", PROTO-616)
- Specific visual issues or prototype elements that need addressing ("Make the app not look like a prototype", PROTO-616)
- Target user personas or brand guidelines ("Make the app not look like a prototype", PROTO-616)
- Whether this includes responsive design across devices ("Make the app not look like a prototype", PROTO-616)
- Accessibility requirements (WCAG compliance level) ("Make the app not look like a prototype", PROTO-616)
- Browser/platform support requirements ("Make the app not look like a prototype", PROTO-616)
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

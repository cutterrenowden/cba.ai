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
- Security sensitivity raised from declared "none" to "medium" based on task content.
- Security sensitivity raised from declared "medium" to "high" based on task content.
- Security sensitivity raised from declared "medium" to "high" based on task content.
- Security sensitivity raised from declared "none" to "low" based on task content.
- Review capacity supports 0% of the proposed AI output: full agent execution of this backlog needs 3.59 review h/wk and the org sustains 0 (demand exceeds capacity by 3.59 h/wk). Agent-heavy plans remain schedulable — their timelines stretch to fit review capacity — and are only rejected when a deadline, budget, or policy makes that stretch infeasible.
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
          "aiSuitability": 0.55,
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
            "text diff algorithms",
            "UI/UX design",
            "document comparison visualization",
            "contract domain knowledge"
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
          "aiSuitability": 0.55,
          "requiredSkills": [
            "Backend development",
            "Payment gateway integration",
            "Stripe API",
            "Webhook handling",
            "Database schema design",
            "Authentication/authorization"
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
            "Python or relevant programming language",
            "Data extraction evaluation",
            "Performance benchmarking",
            "Technical writing"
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
            "Tracked changes implementation",
            "File format conversion",
            "Contract/legal document handling"
          ],
          "securitySensitivity": "medium",
          "dependencies": [
            "PROTO-604"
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
            "API design",
            "invitation/email systems",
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
            "LLM prompt engineering",
            "evaluation framework design",
            "metrics definition",
            "data analysis",
            "testing methodology"
          ],
          "securitySensitivity": "low",
          "dependencies": [
            "PROTO-602"
          ]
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
            "security best practices",
            "compliance (data protection regulations)"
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
            "data sourcing",
            "data anonymization",
            "domain knowledge of public contracts",
            "data validation"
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
            "Third-party integration",
            "Privacy compliance",
            "UX design",
            "Analytics implementation"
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
            "Environment management",
            "Rollback strategies"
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
            "technical writing",
            "security architecture understanding",
            "documentation"
          ],
          "securitySensitivity": "high",
          "dependencies": [
            "PROTO-610"
          ]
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
            "value proposition development",
            "pricing strategy"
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
          "aiSuitability": 0.4,
          "requiredSkills": [
            "UI/UX design",
            "CSS/styling",
            "design systems",
            "frontend development",
            "visual design"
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
              "optimistic": 2.84,
              "expected": 5.68,
              "pessimistic": 11.36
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
              "optimistic": 2.96,
              "expected": 5.92,
              "pessimistic": 11.84
            },
            "kind": "code_review"
          }
        ],
        "PROTO-611": [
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
          "optimistic": 3424,
          "expected": 8132,
          "pessimistic": 19688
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
          "pessimistic": 78.85
        },
        "rework": {
          "optimistic": 921.6,
          "expected": 2188.8,
          "pessimistic": 5299.2
        },
        "total": {
          "optimistic": 24845.31,
          "expected": 59000.23,
          "pessimistic": 142826.05
        },
        "assumptions": [
          "Coordination overhead: k=0.05 across 2 people at avg $95/h."
        ],
        "warnings": []
      },
      "durationWeeks": {
        "optimistic": 4.15,
        "expected": 8.3,
        "pessimistic": 16.6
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
          "slackWeeks": 4.68,
          "onCriticalPath": false,
          "waitedForResources": true
        },
        {
          "packetId": "PROTO-603",
          "startWeek": 1.02,
          "finishWeek": 1.54,
          "slackWeeks": 4.68,
          "onCriticalPath": false,
          "waitedForResources": true
        },
        {
          "packetId": "PROTO-605",
          "startWeek": 1.54,
          "finishWeek": 2.06,
          "slackWeeks": 6.24,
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
          "packetId": "PROTO-610",
          "startWeek": 2.58,
          "finishWeek": 3.1,
          "slackWeeks": 4.15,
          "onCriticalPath": false,
          "waitedForResources": true
        },
        {
          "packetId": "PROTO-611",
          "startWeek": 3.1,
          "finishWeek": 3.62,
          "slackWeeks": 4.68,
          "onCriticalPath": false,
          "waitedForResources": true
        },
        {
          "packetId": "PROTO-612",
          "startWeek": 3.62,
          "finishWeek": 4.14,
          "slackWeeks": 4.16,
          "onCriticalPath": false,
          "waitedForResources": true
        },
        {
          "packetId": "PROTO-613",
          "startWeek": 4.14,
          "finishWeek": 4.66,
          "slackWeeks": 3.64,
          "onCriticalPath": false,
          "waitedForResources": true
        },
        {
          "packetId": "PROTO-615",
          "startWeek": 4.66,
          "finishWeek": 5.18,
          "slackWeeks": 3.12,
          "onCriticalPath": false,
          "waitedForResources": true
        },
        {
          "packetId": "PROTO-616",
          "startWeek": 5.18,
          "finishWeek": 5.7,
          "slackWeeks": 2.6,
          "onCriticalPath": false,
          "waitedForResources": true
        },
        {
          "packetId": "PROTO-604",
          "startWeek": 5.7,
          "finishWeek": 6.22,
          "slackWeeks": 1.56,
          "onCriticalPath": false,
          "waitedForResources": true
        },
        {
          "packetId": "PROTO-608",
          "startWeek": 6.22,
          "finishWeek": 6.73,
          "slackWeeks": 1.57,
          "onCriticalPath": false,
          "waitedForResources": true
        },
        {
          "packetId": "PROTO-609",
          "startWeek": 6.73,
          "finishWeek": 7.25,
          "slackWeeks": 1.05,
          "onCriticalPath": false,
          "waitedForResources": true
        },
        {
          "packetId": "PROTO-614",
          "startWeek": 7.25,
          "finishWeek": 7.78,
          "slackWeeks": 0.52,
          "onCriticalPath": false,
          "waitedForResources": true
        },
        {
          "packetId": "PROTO-607",
          "startWeek": 7.78,
          "finishWeek": 8.3,
          "slackWeeks": 0,
          "onCriticalPath": true,
          "waitedForResources": true
        }
      ],
      "criticalPath": [
        "PROTO-607"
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
          "message": "Plan needs 10.31 review h/wk but the org sustains 0 (review capacity supports 0% of the plan's demand). This plan is infeasible at current review capacity: reduce the agent share or scope, or add review capacity. (Reviewer-bound plans that CAN stretch their timeline are not rejected - they carry a timeline warning instead.)",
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
          "aiSuitability": 0.55,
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
            "text diff algorithms",
            "UI/UX design",
            "document comparison visualization",
            "contract domain knowledge"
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
          "aiSuitability": 0.55,
          "requiredSkills": [
            "Backend development",
            "Payment gateway integration",
            "Stripe API",
            "Webhook handling",
            "Database schema design",
            "Authentication/authorization"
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
            "Python or relevant programming language",
            "Data extraction evaluation",
            "Performance benchmarking",
            "Technical writing"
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
            "Tracked changes implementation",
            "File format conversion",
            "Contract/legal document handling"
          ],
          "securitySensitivity": "medium",
          "dependencies": [
            "PROTO-604"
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
            "API design",
            "invitation/email systems",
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
            "LLM prompt engineering",
            "evaluation framework design",
            "metrics definition",
            "data analysis",
            "testing methodology"
          ],
          "securitySensitivity": "low",
          "dependencies": [
            "PROTO-602"
          ]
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
            "security best practices",
            "compliance (data protection regulations)"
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
            "data sourcing",
            "data anonymization",
            "domain knowledge of public contracts",
            "data validation"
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
            "Third-party integration",
            "Privacy compliance",
            "UX design",
            "Analytics implementation"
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
            "Environment management",
            "Rollback strategies"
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
            "technical writing",
            "security architecture understanding",
            "documentation"
          ],
          "securitySensitivity": "high",
          "dependencies": [
            "PROTO-610"
          ]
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
            "value proposition development",
            "pricing strategy"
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
          "aiSuitability": 0.4,
          "requiredSkills": [
            "UI/UX design",
            "CSS/styling",
            "design systems",
            "frontend development",
            "visual design"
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
              "optimistic": 1.9879999999999998,
              "expected": 3.9759999999999995,
              "pessimistic": 7.951999999999999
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
              "optimistic": 2.072,
              "expected": 4.144,
              "pessimistic": 8.288
            },
            "kind": "code_review"
          }
        ],
        "PROTO-611": [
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
          "optimistic": 2396.8,
          "expected": 5692.4,
          "pessimistic": 13781.6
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
          "optimistic": 17391.7,
          "expected": 41300.16,
          "pessimistic": 99978.23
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
          "slackWeeks": 3.28,
          "onCriticalPath": false,
          "waitedForResources": true
        },
        {
          "packetId": "PROTO-603",
          "startWeek": 0.71,
          "finishWeek": 1.08,
          "slackWeeks": 3.27,
          "onCriticalPath": false,
          "waitedForResources": true
        },
        {
          "packetId": "PROTO-605",
          "startWeek": 1.08,
          "finishWeek": 1.44,
          "slackWeeks": 4.37,
          "onCriticalPath": false,
          "waitedForResources": true
        },
        {
          "packetId": "PROTO-606",
          "startWeek": 1.44,
          "finishWeek": 1.8,
          "slackWeeks": 4.01,
          "onCriticalPath": false,
          "waitedForResources": true
        },
        {
          "packetId": "PROTO-610",
          "startWeek": 1.8,
          "finishWeek": 2.17,
          "slackWeeks": 2.9,
          "onCriticalPath": false,
          "waitedForResources": true
        },
        {
          "packetId": "PROTO-611",
          "startWeek": 2.17,
          "finishWeek": 2.53,
          "slackWeeks": 3.28,
          "onCriticalPath": false,
          "waitedForResources": true
        },
        {
          "packetId": "PROTO-612",
          "startWeek": 2.53,
          "finishWeek": 2.9,
          "slackWeeks": 2.91,
          "onCriticalPath": false,
          "waitedForResources": true
        },
        {
          "packetId": "PROTO-613",
          "startWeek": 2.9,
          "finishWeek": 3.26,
          "slackWeeks": 2.55,
          "onCriticalPath": false,
          "waitedForResources": true
        },
        {
          "packetId": "PROTO-615",
          "startWeek": 3.26,
          "finishWeek": 3.63,
          "slackWeeks": 2.18,
          "onCriticalPath": false,
          "waitedForResources": true
        },
        {
          "packetId": "PROTO-616",
          "startWeek": 3.63,
          "finishWeek": 3.99,
          "slackWeeks": 1.82,
          "onCriticalPath": false,
          "waitedForResources": true
        },
        {
          "packetId": "PROTO-604",
          "startWeek": 3.99,
          "finishWeek": 4.35,
          "slackWeeks": 1.09,
          "onCriticalPath": false,
          "waitedForResources": true
        },
        {
          "packetId": "PROTO-608",
          "startWeek": 4.35,
          "finishWeek": 4.71,
          "slackWeeks": 1.1,
          "onCriticalPath": false,
          "waitedForResources": true
        },
        {
          "packetId": "PROTO-609",
          "startWeek": 4.71,
          "finishWeek": 5.07,
          "slackWeeks": 0.73,
          "onCriticalPath": false,
          "waitedForResources": true
        },
        {
          "packetId": "PROTO-614",
          "startWeek": 5.07,
          "finishWeek": 5.44,
          "slackWeeks": 0.37,
          "onCriticalPath": false,
          "waitedForResources": true
        },
        {
          "packetId": "PROTO-607",
          "startWeek": 5.44,
          "finishWeek": 5.81,
          "slackWeeks": 0,
          "onCriticalPath": true,
          "waitedForResources": true
        }
      ],
      "criticalPath": [
        "PROTO-607"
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
          "message": "Plan needs 10.31 review h/wk but the org sustains 0 (review capacity supports 0% of the plan's demand). This plan is infeasible at current review capacity: reduce the agent share or scope, or add review capacity. (Reviewer-bound plans that CAN stretch their timeline are not rejected - they carry a timeline warning instead.)",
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
- PROTO-606: What are the specific evaluation criteria for comparing LlamaParse vs custom PDF extraction (accuracy thresholds, performance requirements, cost constraints)?
- PROTO-610: What is the specific encryption standard to be used for uploads?
- PROTO-610: What is the retention policy and timeline for deletion requests?
- PROTO-612: What privacy controls are needed for session replay to comply with data protection requirements?
- PROTO-615: What are the actual pricing tiers and amounts for the pilot?
- Specific user information fields to capture (email only, or name, email, phone, company, etc.) ("Landing page with waitlist", PROTO-601)
- Storage mechanism or backend service to use (database type, API endpoint, third-party service like Mailchimp) ("Landing page with waitlist", PROTO-601)
- Design specifications or brand guidelines ("Landing page with waitlist", PROTO-601)
- Technology stack or framework preference ("Landing page with waitlist", PROTO-601)
- Validation requirements for form fields ("Landing page with waitlist", PROTO-601)
- Success/error message handling requirements ("Landing page with waitlist", PROTO-601)
- Privacy policy or GDPR compliance requirements ("Landing page with waitlist", PROTO-601)
- Analytics or tracking requirements ("Landing page with waitlist", PROTO-601)
- Performance or accessibility standards to meet ("Landing page with waitlist", PROTO-601)
- Whether email confirmation or double opt-in is required ("Landing page with waitlist", PROTO-601)
- Supported document formats (PDF, DOCX, TXT, etc.) ("Upload contract, get clause summary", PROTO-602)
- Maximum file size limits ("Upload contract, get clause summary", PROTO-602)
- Expected contract types or domains (commercial, employment, real estate, etc.) ("Upload contract, get clause summary", PROTO-602)
- Summarization approach (extractive, abstractive, rule-based) ("Upload contract, get clause summary", PROTO-602)
- Storage requirements for uploaded documents ("Upload contract, get clause summary", PROTO-602)
- Authentication and authorization requirements ("Upload contract, get clause summary", PROTO-602)
- Performance/latency requirements ("Upload contract, get clause summary", PROTO-602)
- Which NLP/ML services or libraries are approved for use ("Upload contract, get clause summary", PROTO-602)
- Data retention and privacy requirements for uploaded contracts ("Upload contract, get clause summary", PROTO-602)
- Whether this includes frontend upload UI or backend API only ("Upload contract, get clause summary", PROTO-602)
- Technology stack or framework to be used ("Auth (magic link is fine)", PROTO-603)
- Email service provider or SMTP configuration requirements ("Auth (magic link is fine)", PROTO-603)
- Session storage mechanism (Redis, database, JWT, etc.) ("Auth (magic link is fine)", PROTO-603)
- Token expiration time requirements ("Auth (magic link is fine)", PROTO-603)
- Rate limiting requirements for magic link requests ("Auth (magic link is fine)", PROTO-603)
- Multi-device session handling requirements ("Auth (magic link is fine)", PROTO-603)
- Logout functionality requirements ("Auth (magic link is fine)", PROTO-603)
- Session timeout duration ("Auth (magic link is fine)", PROTO-603)
- HTTPS/TLS requirements ("Auth (magic link is fine)", PROTO-603)
- CSRF protection requirements ("Auth (magic link is fine)", PROTO-603)
- Database schema or existing user model ("Auth (magic link is fine)", PROTO-603)
- Integration points with existing systems ("Auth (magic link is fine)", PROTO-603)
- Compliance requirements (GDPR, SOC2, etc.) ("Auth (magic link is fine)", PROTO-603)
- Password fallback or magic-link-only authentication ("Auth (magic link is fine)", PROTO-603)
- What constitutes a 'clause' - how are clause boundaries determined ("Clause-diff view against our standard template", PROTO-604)
- What type of diff algorithm is expected (character-level, word-level, line-level, semantic) ("Clause-diff view against our standard template", PROTO-604)
- How should differences be visually highlighted (color scheme, side-by-side vs. inline) ("Clause-diff view against our standard template", PROTO-604)
- What is the source and format of the 'standard template' ("Clause-diff view against our standard template", PROTO-604)
- What format are uploaded contracts in (PDF, DOCX, plain text) ("Clause-diff view against our standard template", PROTO-604)
- Whether comparison is purely textual or should detect semantic equivalence ("Clause-diff view against our standard template", PROTO-604)
- Navigation requirements - keyboard shortcuts, next/previous buttons, jump-to-clause ("Clause-diff view against our standard template", PROTO-604)
- Performance requirements for large contracts ("Clause-diff view against our standard template", PROTO-604)
- Whether users can accept/reject differences or just view them ("Clause-diff view against our standard template", PROTO-604)
- Access control - who can view comparisons, are contracts sensitive data ("Clause-diff view against our standard template", PROTO-604)
- Confirm whether "Clause-diff view against our standard template" (PROTO-604) depends on "uploaded contract".
- Confirm whether "Clause-diff view against our standard template" (PROTO-604) depends on "standard template".
- What constitutes the 'pilot tier' - pricing, features, or access levels ("Billing: Stripe checkout for the pilot tier", PROTO-605)
- Whether this is a one-time payment or recurring subscription ("Billing: Stripe checkout for the pilot tier", PROTO-605)
- What 'user access' means - specific features, API limits, or system permissions ("Billing: Stripe checkout for the pilot tier", PROTO-605)
- How payment confirmation should be verified (webhook vs polling) ("Billing: Stripe checkout for the pilot tier", PROTO-605)
- Whether existing user management/authentication system exists ("Billing: Stripe checkout for the pilot tier", PROTO-605)
- Database schema for storing subscription state ("Billing: Stripe checkout for the pilot tier", PROTO-605)
- Required compliance standards (PCI-DSS, GDPR, etc.) ("Billing: Stripe checkout for the pilot tier", PROTO-605)
- Error handling requirements for failed payments ("Billing: Stripe checkout for the pilot tier", PROTO-605)
- Refund or cancellation policy requirements ("Billing: Stripe checkout for the pilot tier", PROTO-605)
- Whether test mode or production Stripe account should be used initially ("Billing: Stripe checkout for the pilot tier", PROTO-605)
- Frontend requirements or if this is backend-only ("Billing: Stripe checkout for the pilot tier", PROTO-605)
- What specific contract types or formats need to be parsed ("Try LlamaParse vs our own PDF extraction", PROTO-606)
- What accuracy threshold is acceptable for production use ("Try LlamaParse vs our own PDF extraction", PROTO-606)
- What performance requirements exist (throughput, latency) ("Try LlamaParse vs our own PDF extraction", PROTO-606)
- What budget constraints exist for third-party services ("Try LlamaParse vs our own PDF extraction", PROTO-606)
- What data fields need to be extracted from contracts ("Try LlamaParse vs our own PDF extraction", PROTO-606)
- Whether sample contracts are already available or need to be created/anonymized ("Try LlamaParse vs our own PDF extraction", PROTO-606)
- Who makes the final decision on which solution to use ("Try LlamaParse vs our own PDF extraction", PROTO-606)
- Whether there are existing custom PDF extraction components to evaluate or if they need to be built first ("Try LlamaParse vs our own PDF extraction", PROTO-606)
- Source format of contract changes (database schema, internal representation) ("Redline export to Word", PROTO-607)
- Specific Word version or OOXML standard to target ("Redline export to Word", PROTO-607)
- Definition of 'properly formatted' tracked changes (revision types, author attribution, timestamps) ("Redline export to Word", PROTO-607)
- What constitutes 'clause modifications' in the system ("Redline export to Word", PROTO-607)
- Performance requirements (document size limits, export speed) ("Redline export to Word", PROTO-607)
- Error handling requirements for export failures ("Redline export to Word", PROTO-607)
- Whether export is synchronous or asynchronous ("Redline export to Word", PROTO-607)
- Authentication/authorization requirements for export feature ("Redline export to Word", PROTO-607)
- Supported contract types or templates ("Redline export to Word", PROTO-607)
- What constitutes 'appropriate access to contracts' - read-only, edit, specific permission levels? ("Basic org/teams so partners can invite counsel", PROTO-608)
- Can users belong to multiple organizations? ("Basic org/teams so partners can invite counsel", PROTO-608)
- What roles exist beyond 'organization owner' and 'team member'? ("Basic org/teams so partners can invite counsel", PROTO-608)
- Are there team hierarchies or just flat organization membership? ("Basic org/teams so partners can invite counsel", PROTO-608)
- What authentication method for invitations - email tokens, magic links, account creation flow? ("Basic org/teams so partners can invite counsel", PROTO-608)
- What happens to contracts when team members are removed? ("Basic org/teams so partners can invite counsel", PROTO-608)
- Are there limits on organization size or number of invitations? ("Basic org/teams so partners can invite counsel", PROTO-608)
- Does this require frontend UI changes or is it API-only? ("Basic org/teams so partners can invite counsel", PROTO-608)
- What is the existing contract data model that needs integration? ("Basic org/teams so partners can invite counsel", PROTO-608)
- Are there billing/subscription implications for multi-user organizations? ("Basic org/teams so partners can invite counsel", PROTO-608)
- Confirm whether "Basic org/teams so partners can invite counsel" (PROTO-608) depends on "contracts".
- What specific quality metrics should be measured (precision, recall, F1, domain-specific metrics) ("Prompt eval harness for clause extraction quality", PROTO-609)
- What constitutes a 'clause' in this context and what extraction quality means ("Prompt eval harness for clause extraction quality", PROTO-609)
- What LLM or API is being used for clause extraction ("Prompt eval harness for clause extraction quality", PROTO-609)
- What format the prompts should take ("Prompt eval harness for clause extraction quality", PROTO-609)
- What the input data format is (documents, contracts, legal text, etc.) ("Prompt eval harness for clause extraction quality", PROTO-609)
- Whether ground truth/labeled data exists for evaluation ("Prompt eval harness for clause extraction quality", PROTO-609)
- What logging infrastructure or tools should be used ("Prompt eval harness for clause extraction quality", PROTO-609)
- Performance requirements or scale (number of prompts, test cases) ("Prompt eval harness for clause extraction quality", PROTO-609)
- Whether this integrates with existing testing infrastructure ("Prompt eval harness for clause extraction quality", PROTO-609)
- Which encryption algorithm or standard should be used (AES-256, RSA, etc.) ("Data room: encrypt uploads, delete on request", PROTO-610)
- Where encryption keys should be stored (HSM, KMS service like AWS KMS, vault) ("Data room: encrypt uploads, delete on request", PROTO-610)
- Key rotation policy and frequency ("Data room: encrypt uploads, delete on request", PROTO-610)
- Whether encryption is file-level, field-level, or database-level ("Data room: encrypt uploads, delete on request", PROTO-610)
- Deletion confirmation mechanism (email, UI notification, audit log) ("Data room: encrypt uploads, delete on request", PROTO-610)
- Retention period before permanent deletion or immediate deletion ("Data room: encrypt uploads, delete on request", PROTO-610)
- Compliance requirements (GDPR, HIPAA, SOC2, etc.) ("Data room: encrypt uploads, delete on request", PROTO-610)
- Authentication/authorization requirements for deletion requests ("Data room: encrypt uploads, delete on request", PROTO-610)
- Audit logging requirements for encryption and deletion operations ("Data room: encrypt uploads, delete on request", PROTO-610)
- Performance requirements for encryption/decryption operations ("Data room: encrypt uploads, delete on request", PROTO-610)
- Backup and disaster recovery implications for encrypted data ("Data room: encrypt uploads, delete on request", PROTO-610)
- Whether this integrates with existing storage infrastructure or requires new components ("Data room: encrypt uploads, delete on request", PROTO-610)
- Number of contracts needed in the dataset ("Demo dataset of public contracts", PROTO-611)
- Specific contract types or domains to include ("Demo dataset of public contracts", PROTO-611)
- Geographic scope or jurisdiction of contracts ("Demo dataset of public contracts", PROTO-611)
- Anonymization requirements and standards to follow ("Demo dataset of public contracts", PROTO-611)
- Format and structure requirements for the dataset ("Demo dataset of public contracts", PROTO-611)
- Access method and storage location for the dataset ("Demo dataset of public contracts", PROTO-611)
- Legal or compliance requirements for using public contracts ("Demo dataset of public contracts", PROTO-611)
- Size or volume constraints for the dataset ("Demo dataset of public contracts", PROTO-611)
- What constitutes 'verified' for sourcing criteria ("Demo dataset of public contracts", PROTO-611)
- Integration points or systems that will consume this dataset ("Demo dataset of public contracts", PROTO-611)
- Which feedback widget tool/library to use (build custom vs. third-party like Hotjar, Intercom, UserVoice) ("Feedback widget + session replay", PROTO-612)
- Which session replay tool to use (FullStory, LogRocket, Sentry, custom) ("Feedback widget + session replay", PROTO-612)
- Specific privacy requirements or compliance standards (GDPR, CCPA, HIPAA) ("Feedback widget + session replay", PROTO-612)
- Data retention policies for feedback and session recordings ("Feedback widget + session replay", PROTO-612)
- What data should be masked or excluded from session replay ("Feedback widget + session replay", PROTO-612)
- Storage backend for feedback data ("Feedback widget + session replay", PROTO-612)
- Authentication/authorization requirements for accessing feedback data ("Feedback widget + session replay", PROTO-612)
- Performance budget or constraints for session replay scripts ("Feedback widget + session replay", PROTO-612)
- Sampling rate for session recordings ("Feedback widget + session replay", PROTO-612)
- User consent mechanism requirements ("Feedback widget + session replay", PROTO-612)
- Target cloud platform or infrastructure provider (AWS, Azure, GCP, on-premise) ("Deploy pipeline (staging + prod)", PROTO-613)
- CI/CD tool to be used (GitHub Actions, GitLab CI, Jenkins, CircleCI, etc.) ("Deploy pipeline (staging + prod)", PROTO-613)
- Application architecture and technology stack being deployed ("Deploy pipeline (staging + prod)", PROTO-613)
- Existing infrastructure or greenfield setup ("Deploy pipeline (staging + prod)", PROTO-613)
- Security and compliance requirements ("Deploy pipeline (staging + prod)", PROTO-613)
- Secrets management approach ("Deploy pipeline (staging + prod)", PROTO-613)
- Monitoring and alerting requirements ("Deploy pipeline (staging + prod)", PROTO-613)
- Deployment strategy (blue-green, canary, rolling) ("Deploy pipeline (staging + prod)", PROTO-613)
- Infrastructure as Code tool preference (Terraform, CloudFormation, Pulumi, etc.) ("Deploy pipeline (staging + prod)", PROTO-613)
- Environment parity requirements between staging and production ("Deploy pipeline (staging + prod)", PROTO-613)
- Approval gates or manual intervention points in the pipeline ("Deploy pipeline (staging + prod)", PROTO-613)
- Which specific security questionnaire or framework is being used ("SOC 2 lite: answer the security questionnaire", PROTO-614)
- Who is requesting the questionnaire (customer, auditor, internal assessment) ("SOC 2 lite: answer the security questionnaire", PROTO-614)
- Scope of SOC 2 compliance (Type I vs Type II, which trust service criteria) ("SOC 2 lite: answer the security questionnaire", PROTO-614)
- Timeline or deadline for completion ("SOC 2 lite: answer the security questionnaire", PROTO-614)
- Current state of security documentation ("SOC 2 lite: answer the security questionnaire", PROTO-614)
- Who constitutes 'technical leadership' for review ("SOC 2 lite: answer the security questionnaire", PROTO-614)
- Format or template of the questionnaire ("SOC 2 lite: answer the security questionnaire", PROTO-614)
- Whether external compliance consultants are involved ("SOC 2 lite: answer the security questionnaire", PROTO-614)
- Number of pricing tiers to be created ("Figure out pricing page copy", PROTO-615)
- Target audience or customer segments ("Figure out pricing page copy", PROTO-615)
- Existing brand voice guidelines or style guide ("Figure out pricing page copy", PROTO-615)
- Competitive pricing context or benchmarks ("Figure out pricing page copy", PROTO-615)
- Product features to be included in each tier ("Figure out pricing page copy", PROTO-615)
- Who will review and approve the copy ("Figure out pricing page copy", PROTO-615)
- Timeline or deadline for completion ("Figure out pricing page copy", PROTO-615)
- Whether pricing amounts are already determined or need to be defined ("Figure out pricing page copy", PROTO-615)
- Integration requirements with existing website or platform ("Figure out pricing page copy", PROTO-615)
- Which specific design system to use or whether one needs to be created ("Make the app not look like a prototype", PROTO-616)
- Number of pages/views that need polish ("Make the app not look like a prototype", PROTO-616)
- What constitutes 'visual polish' in this context (animations, spacing, typography, colors, etc.) ("Make the app not look like a prototype", PROTO-616)
- Types and locations of placeholder content to be replaced ("Make the app not look like a prototype", PROTO-616)
- Specific UI/UX issues or pain points identified in the current prototype ("Make the app not look like a prototype", PROTO-616)
- Target user personas or use cases that define 'production-ready' ("Make the app not look like a prototype", PROTO-616)
- Whether design mockups or specifications already exist ("Make the app not look like a prototype", PROTO-616)
- Browser/device compatibility requirements ("Make the app not look like a prototype", PROTO-616)
- Accessibility standards to meet (WCAG level, etc.) ("Make the app not look like a prototype", PROTO-616)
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

# Planning analysis — SYNTHETIC — Harborline Logistics — platform & SRE quarter

Goal: Be peak-ready by Oct 16: alert noise halved, static keys gone, capacity plan approved.
Constraints: budget $180,000, deadline 11 weeks, risk tolerance low.

## Raw analysis (no exportable recommendation)

Status: failed

Warnings:
- Security sensitivity raised from declared "low" to "high" based on task content.
- Security sensitivity raised from declared "none" to "medium" based on task content.
- Security sensitivity raised from declared "none" to "medium" based on task content.
- Security sensitivity raised from declared "medium" to "high" based on task content.
- Security sensitivity raised from declared "medium" to "high" based on task content.
- Security sensitivity raised from declared "none" to "low" based on task content.
- Security sensitivity raised from declared "low" to "medium" based on task content.
- Security sensitivity raised from declared "none" to "low" based on task content.
- Security sensitivity raised from declared "none" to "low" based on task content.
- Security sensitivity raised from declared "none" to "medium" based on task content.
- Security sensitivity raised from declared "low" to "medium" based on task content.
- Security sensitivity raised from declared "medium" to "high" based on task content.
- Security sensitivity raised from declared "none" to "low" based on task content.
- Security sensitivity raised from declared "none" to "medium" based on task content.
- Security sensitivity raised from declared "none" to "medium" based on task content.
- Security sensitivity raised from declared "none" to "low" based on task content.
- Security sensitivity raised from declared "low" to "medium" based on task content.
- Security sensitivity raised from declared "low" to "medium" based on task content.
- Security sensitivity raised from declared "low" to "medium" based on task content.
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
          "aiSuitability": 0.45,
          "requiredSkills": [
            "Terraform",
            "Infrastructure as Code",
            "CI/CD pipeline configuration",
            "Cloud infrastructure (AWS/GCP/Azure)",
            "Drift detection tooling"
          ],
          "securitySensitivity": "high",
          "blastRadius": "medium",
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
          "aiSuitability": 0.45,
          "requiredSkills": [
            "Kubernetes",
            "cert-manager",
            "TLS/PKI",
            "infrastructure automation",
            "monitoring and alerting",
            "security best practices"
          ],
          "securitySensitivity": "high",
          "blastRadius": "medium",
          "dependencies": []
        },
        {
          "id": "SRE-403",
          "taskRefs": [
            "SRE-403"
          ],
          "category": "docs",
          "effortHours": {
            "optimistic": 12,
            "expected": 18,
            "pessimistic": 27
          },
          "aiSuitability": 0.55,
          "requiredSkills": [
            "technical writing",
            "incident response",
            "warehouse-sync system knowledge",
            "observability/monitoring",
            "operational procedures"
          ],
          "securitySensitivity": "medium",
          "blastRadius": "low",
          "dependencies": []
        },
        {
          "id": "SRE-404",
          "taskRefs": [
            "SRE-404"
          ],
          "category": "infra",
          "effortHours": {
            "optimistic": 32,
            "expected": 48,
            "pessimistic": 72
          },
          "aiSuitability": 0.3,
          "requiredSkills": [
            "SRE/operations",
            "alerting systems (e.g. PagerDuty, Prometheus, Datadog)",
            "SLO/SLI design",
            "burn rate calculations",
            "incident analysis"
          ],
          "securitySensitivity": "medium",
          "blastRadius": "low",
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
          "aiSuitability": 0.3,
          "requiredSkills": [
            "PostgreSQL administration",
            "Database upgrade procedures",
            "Failover orchestration",
            "Shell scripting",
            "Production operations",
            "Incident management"
          ],
          "securitySensitivity": "high",
          "blastRadius": "high",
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
          "aiSuitability": 0.2,
          "requiredSkills": [
            "Kubernetes administration",
            "Cluster upgrade procedures",
            "Infrastructure operations",
            "Workload validation and testing",
            "Zero-downtime deployment strategies",
            "Troubleshooting and rollback procedures"
          ],
          "securitySensitivity": "high",
          "blastRadius": "high",
          "dependencies": [
            "SRE-401"
          ]
        },
        {
          "id": "SRE-407",
          "taskRefs": [
            "SRE-407"
          ],
          "category": "infra",
          "effortHours": {
            "optimistic": 20,
            "expected": 30,
            "pessimistic": 45
          },
          "aiSuitability": 0.75,
          "requiredSkills": [
            "observability/monitoring",
            "dashboard templating",
            "metrics systems (Prometheus/Grafana or similar)",
            "scripting/automation"
          ],
          "securitySensitivity": "low",
          "blastRadius": "low",
          "dependencies": []
        },
        {
          "id": "SRE-408",
          "taskRefs": [
            "SRE-408"
          ],
          "category": "backend",
          "effortHours": {
            "optimistic": 20,
            "expected": 30,
            "pessimistic": 45
          },
          "aiSuitability": 0.65,
          "requiredSkills": [
            "API integration",
            "scheduling/cron",
            "incident management systems",
            "chat platform APIs",
            "data aggregation",
            "error handling and reliability patterns"
          ],
          "securitySensitivity": "medium",
          "blastRadius": "low",
          "dependencies": []
        },
        {
          "id": "SRE-409",
          "taskRefs": [
            "SRE-409"
          ],
          "category": "backend",
          "effortHours": {
            "optimistic": 16,
            "expected": 32,
            "pessimistic": 64
          },
          "aiSuitability": 0.3,
          "requiredSkills": [
            "performance profiling",
            "distributed systems debugging",
            "API monitoring and observability",
            "log analysis",
            "database query optimization",
            "system architecture knowledge"
          ],
          "securitySensitivity": "low",
          "blastRadius": "medium",
          "dependencies": []
        },
        {
          "id": "SRE-410",
          "taskRefs": [
            "SRE-410"
          ],
          "category": "data",
          "effortHours": {
            "optimistic": 20,
            "expected": 30,
            "pessimistic": 45
          },
          "aiSuitability": 0.45,
          "requiredSkills": [
            "data analysis",
            "forecasting",
            "capacity planning",
            "spreadsheet modeling or statistical tools",
            "operations research",
            "business analysis"
          ],
          "securitySensitivity": "low",
          "blastRadius": "high",
          "dependencies": []
        },
        {
          "id": "SRE-411",
          "taskRefs": [
            "SRE-411"
          ],
          "category": "infra",
          "effortHours": {
            "optimistic": 20,
            "expected": 30,
            "pessimistic": 45
          },
          "aiSuitability": 0.25,
          "requiredSkills": [
            "chaos engineering",
            "distributed systems",
            "infrastructure operations",
            "observability and monitoring",
            "incident response",
            "system architecture"
          ],
          "securitySensitivity": "medium",
          "blastRadius": "medium",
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
          "aiSuitability": 0.55,
          "requiredSkills": [
            "CI/CD systems",
            "cloud infrastructure",
            "spot instance management",
            "infrastructure automation",
            "cost optimization",
            "monitoring and observability"
          ],
          "securitySensitivity": "medium",
          "blastRadius": "medium",
          "dependencies": []
        },
        {
          "id": "SRE-413",
          "taskRefs": [
            "SRE-413"
          ],
          "category": "infra",
          "effortHours": {
            "optimistic": 32,
            "expected": 48,
            "pessimistic": 72
          },
          "aiSuitability": 0.35,
          "requiredSkills": [
            "cloud infrastructure",
            "workload identity federation",
            "IAM and authentication",
            "service configuration",
            "secrets management",
            "deployment orchestration"
          ],
          "securitySensitivity": "high",
          "blastRadius": "medium",
          "dependencies": []
        },
        {
          "id": "SRE-414",
          "taskRefs": [
            "SRE-414"
          ],
          "category": "infra",
          "effortHours": {
            "optimistic": 12,
            "expected": 18,
            "pessimistic": 27
          },
          "aiSuitability": 0.2,
          "requiredSkills": [
            "database administration",
            "backup and recovery procedures",
            "disaster recovery planning",
            "documentation",
            "compliance processes"
          ],
          "securitySensitivity": "high",
          "blastRadius": "high",
          "dependencies": []
        },
        {
          "id": "SRE-415",
          "taskRefs": [
            "SRE-415"
          ],
          "category": "infra",
          "effortHours": {
            "optimistic": 12,
            "expected": 18,
            "pessimistic": 27
          },
          "aiSuitability": 0.35,
          "requiredSkills": [
            "Kubernetes cluster management",
            "Cloud infrastructure optimization",
            "Autoscaling configuration",
            "Performance monitoring and analysis",
            "Cost analysis"
          ],
          "securitySensitivity": "low",
          "blastRadius": "low",
          "dependencies": []
        },
        {
          "id": "SRE-416",
          "taskRefs": [
            "SRE-416"
          ],
          "category": "infra",
          "effortHours": {
            "optimistic": 12,
            "expected": 18,
            "pessimistic": 27
          },
          "aiSuitability": 0.65,
          "requiredSkills": [
            "log pipeline configuration",
            "observability infrastructure",
            "log filtering/routing",
            "cost optimization",
            "monitoring and metrics"
          ],
          "securitySensitivity": "medium",
          "blastRadius": "low",
          "dependencies": []
        },
        {
          "id": "SRE-417",
          "taskRefs": [
            "SRE-417"
          ],
          "category": "infra",
          "effortHours": {
            "optimistic": 16,
            "expected": 32,
            "pessimistic": 64
          },
          "aiSuitability": 0.35,
          "requiredSkills": [
            "CI/CD pipeline debugging",
            "deployment systems",
            "concurrency and race condition analysis",
            "caching mechanisms",
            "distributed systems locking",
            "observability and monitoring"
          ],
          "securitySensitivity": "medium",
          "blastRadius": "medium",
          "dependencies": []
        },
        {
          "id": "SRE-418",
          "taskRefs": [
            "SRE-418"
          ],
          "category": "data",
          "effortHours": {
            "optimistic": 12,
            "expected": 18,
            "pessimistic": 27
          },
          "aiSuitability": 0.3,
          "requiredSkills": [
            "data governance",
            "service catalog management",
            "metadata management",
            "documentation",
            "process design"
          ],
          "securitySensitivity": "low",
          "blastRadius": "low",
          "dependencies": []
        },
        {
          "id": "SRE-419",
          "taskRefs": [
            "SRE-419"
          ],
          "category": "docs",
          "effortHours": {
            "optimistic": 20,
            "expected": 30,
            "pessimistic": 45
          },
          "aiSuitability": 0.3,
          "requiredSkills": [
            "incident analysis",
            "technical writing",
            "facilitation",
            "root cause analysis",
            "stakeholder communication"
          ],
          "securitySensitivity": "medium",
          "blastRadius": "low",
          "dependencies": []
        },
        {
          "id": "SRE-420",
          "taskRefs": [
            "SRE-420"
          ],
          "category": "infra",
          "effortHours": {
            "optimistic": 32,
            "expected": 48,
            "pessimistic": 72
          },
          "aiSuitability": 0.65,
          "requiredSkills": [
            "DevOps",
            "Shell scripting",
            "Build automation",
            "Dependency management",
            "Documentation"
          ],
          "securitySensitivity": "medium",
          "blastRadius": "low",
          "dependencies": []
        },
        {
          "id": "SRE-421",
          "taskRefs": [
            "SRE-421"
          ],
          "category": "infra",
          "effortHours": {
            "optimistic": 20,
            "expected": 30,
            "pessimistic": 45
          },
          "aiSuitability": 0.45,
          "requiredSkills": [
            "Kubernetes",
            "Network policies",
            "Security engineering",
            "Infrastructure as code",
            "Testing and validation"
          ],
          "securitySensitivity": "high",
          "blastRadius": "high",
          "dependencies": [
            "SRE-406"
          ]
        },
        {
          "id": "SRE-422",
          "taskRefs": [
            "SRE-422"
          ],
          "category": "infra",
          "effortHours": {
            "optimistic": 12,
            "expected": 18,
            "pessimistic": 27
          },
          "aiSuitability": 0.65,
          "requiredSkills": [
            "monitoring and observability",
            "webhook integration",
            "alerting systems",
            "scheduling/cron",
            "synthetic monitoring tools",
            "logging infrastructure"
          ],
          "securitySensitivity": "medium",
          "blastRadius": "low",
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
              "optimistic": 5.68,
              "expected": 8.52,
              "pessimistic": 12.78
            },
            "kind": "code_review"
          }
        ],
        "SRE-402": [
          {
            "resourceRef": "staff-sre-sole-approver-",
            "hours": {
              "optimistic": 5.68,
              "expected": 8.52,
              "pessimistic": 12.78
            },
            "kind": "code_review"
          }
        ],
        "SRE-403": [
          {
            "resourceRef": "staff-sre-sole-approver-",
            "hours": {
              "optimistic": 1.9499999999999997,
              "expected": 2.925,
              "pessimistic": 4.387499999999999
            },
            "kind": "code_review"
          }
        ],
        "SRE-404": [
          {
            "resourceRef": "staff-sre-sole-approver-",
            "hours": {
              "optimistic": 5.68,
              "expected": 8.52,
              "pessimistic": 12.78
            },
            "kind": "code_review"
          }
        ],
        "SRE-405": [
          {
            "resourceRef": "staff-sre-sole-approver-",
            "hours": {
              "optimistic": 5.68,
              "expected": 8.52,
              "pessimistic": 12.78
            },
            "kind": "code_review"
          }
        ],
        "SRE-406": [
          {
            "resourceRef": "staff-sre-sole-approver-",
            "hours": {
              "optimistic": 5.92,
              "expected": 8.879999999999999,
              "pessimistic": 13.32
            },
            "kind": "code_review"
          }
        ],
        "SRE-407": [
          {
            "resourceRef": "staff-sre-sole-approver-",
            "hours": {
              "optimistic": 2.5,
              "expected": 3.75,
              "pessimistic": 5.625
            },
            "kind": "code_review"
          }
        ],
        "SRE-408": [
          {
            "resourceRef": "staff-sre-sole-approver-",
            "hours": {
              "optimistic": 3.1,
              "expected": 4.65,
              "pessimistic": 6.975
            },
            "kind": "code_review"
          }
        ],
        "SRE-409": [
          {
            "resourceRef": "staff-sre-sole-approver-",
            "hours": {
              "optimistic": 2.84,
              "expected": 5.68,
              "pessimistic": 11.36
            },
            "kind": "code_review"
          }
        ],
        "SRE-410": [
          {
            "resourceRef": "staff-sre-sole-approver-",
            "hours": {
              "optimistic": 3.2499999999999996,
              "expected": 4.874999999999999,
              "pessimistic": 7.312499999999999
            },
            "kind": "code_review"
          }
        ],
        "SRE-411": [
          {
            "resourceRef": "staff-sre-sole-approver-",
            "hours": {
              "optimistic": 3.55,
              "expected": 5.324999999999999,
              "pessimistic": 7.9875
            },
            "kind": "code_review"
          }
        ],
        "SRE-412": [
          {
            "resourceRef": "staff-sre-sole-approver-",
            "hours": {
              "optimistic": 3.2499999999999996,
              "expected": 4.874999999999999,
              "pessimistic": 7.312499999999999
            },
            "kind": "code_review"
          }
        ],
        "SRE-413": [
          {
            "resourceRef": "staff-sre-sole-approver-",
            "hours": {
              "optimistic": 5.68,
              "expected": 8.52,
              "pessimistic": 12.78
            },
            "kind": "code_review"
          }
        ],
        "SRE-414": [
          {
            "resourceRef": "staff-sre-sole-approver-",
            "hours": {
              "optimistic": 2.04,
              "expected": 3.0599999999999996,
              "pessimistic": 4.59
            },
            "kind": "code_review"
          }
        ],
        "SRE-415": [
          {
            "resourceRef": "staff-sre-sole-approver-",
            "hours": {
              "optimistic": 2.13,
              "expected": 3.195,
              "pessimistic": 4.7924999999999995
            },
            "kind": "code_review"
          }
        ],
        "SRE-416": [
          {
            "resourceRef": "staff-sre-sole-approver-",
            "hours": {
              "optimistic": 1.9499999999999997,
              "expected": 2.925,
              "pessimistic": 4.387499999999999
            },
            "kind": "code_review"
          }
        ],
        "SRE-417": [
          {
            "resourceRef": "staff-sre-sole-approver-",
            "hours": {
              "optimistic": 2.84,
              "expected": 5.68,
              "pessimistic": 11.36
            },
            "kind": "code_review"
          }
        ],
        "SRE-418": [
          {
            "resourceRef": "staff-sre-sole-approver-",
            "hours": {
              "optimistic": 1.8599999999999999,
              "expected": 2.79,
              "pessimistic": 4.185
            },
            "kind": "code_review"
          }
        ],
        "SRE-419": [
          {
            "resourceRef": "staff-sre-sole-approver-",
            "hours": {
              "optimistic": 3.1,
              "expected": 4.65,
              "pessimistic": 6.975
            },
            "kind": "code_review"
          }
        ],
        "SRE-420": [
          {
            "resourceRef": "staff-sre-sole-approver-",
            "hours": {
              "optimistic": 5.199999999999999,
              "expected": 7.799999999999999,
              "pessimistic": 11.7
            },
            "kind": "code_review"
          }
        ],
        "SRE-421": [
          {
            "resourceRef": "staff-sre-sole-approver-",
            "hours": {
              "optimistic": 3.55,
              "expected": 5.324999999999999,
              "pessimistic": 7.9875
            },
            "kind": "code_review"
          }
        ],
        "SRE-422": [
          {
            "resourceRef": "staff-sre-sole-approver-",
            "hours": {
              "optimistic": 1.8599999999999999,
              "expected": 2.79,
              "pessimistic": 4.185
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
          "optimistic": 9514.8,
          "expected": 17048.5,
          "pessimistic": 31076.51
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
          "optimistic": 438.75,
          "expected": 673.65,
          "pessimistic": 1040.85
        },
        "rework": {
          "optimistic": 1819.58,
          "expected": 3295.62,
          "pessimistic": 5988.6
        },
        "total": {
          "optimistic": 45469.13,
          "expected": 82047.77,
          "pessimistic": 149005.96
        },
        "assumptions": [
          "Coordination overhead: k=0.05 across 4 people at avg $113/h."
        ],
        "warnings": []
      },
      "durationWeeks": {
        "optimistic": 13,
        "expected": 19.96,
        "pessimistic": 30.84
      },
      "schedule": [
        {
          "packetId": "SRE-401",
          "startWeek": 0,
          "finishWeek": 1.98,
          "slackWeeks": 5.99,
          "onCriticalPath": false,
          "waitedForResources": false
        },
        {
          "packetId": "SRE-402",
          "startWeek": 0.63,
          "finishWeek": 3.33,
          "slackWeeks": 16.62,
          "onCriticalPath": false,
          "waitedForResources": true
        },
        {
          "packetId": "SRE-403",
          "startWeek": 1.25,
          "finishWeek": 3.8,
          "slackWeeks": 16.16,
          "onCriticalPath": false,
          "waitedForResources": true
        },
        {
          "packetId": "SRE-404",
          "startWeek": 1.49,
          "finishWeek": 5.15,
          "slackWeeks": 14.81,
          "onCriticalPath": false,
          "waitedForResources": true
        },
        {
          "packetId": "SRE-405",
          "startWeek": 2.12,
          "finishWeek": 6.5,
          "slackWeeks": 13.46,
          "onCriticalPath": false,
          "waitedForResources": true
        },
        {
          "packetId": "SRE-407",
          "startWeek": 2.75,
          "finishWeek": 7.1,
          "slackWeeks": 1.5,
          "onCriticalPath": false,
          "waitedForResources": true
        },
        {
          "packetId": "SRE-408",
          "startWeek": 3.14,
          "finishWeek": 7.83,
          "slackWeeks": 12.12,
          "onCriticalPath": false,
          "waitedForResources": true
        },
        {
          "packetId": "SRE-409",
          "startWeek": 3.53,
          "finishWeek": 8.74,
          "slackWeeks": 11.22,
          "onCriticalPath": false,
          "waitedForResources": true
        },
        {
          "packetId": "SRE-410",
          "startWeek": 3.95,
          "finishWeek": 9.51,
          "slackWeeks": 10.45,
          "onCriticalPath": false,
          "waitedForResources": true
        },
        {
          "packetId": "SRE-412",
          "startWeek": 4.34,
          "finishWeek": 10.28,
          "slackWeeks": 9.67,
          "onCriticalPath": false,
          "waitedForResources": true
        },
        {
          "packetId": "SRE-413",
          "startWeek": 4.73,
          "finishWeek": 11.64,
          "slackWeeks": 8.32,
          "onCriticalPath": false,
          "waitedForResources": true
        },
        {
          "packetId": "SRE-414",
          "startWeek": 5.36,
          "finishWeek": 12.12,
          "slackWeeks": 7.83,
          "onCriticalPath": false,
          "waitedForResources": true
        },
        {
          "packetId": "SRE-415",
          "startWeek": 5.59,
          "finishWeek": 12.63,
          "slackWeeks": 7.33,
          "onCriticalPath": false,
          "waitedForResources": true
        },
        {
          "packetId": "SRE-416",
          "startWeek": 5.83,
          "finishWeek": 13.09,
          "slackWeeks": 6.86,
          "onCriticalPath": false,
          "waitedForResources": true
        },
        {
          "packetId": "SRE-417",
          "startWeek": 6.07,
          "finishWeek": 13.99,
          "slackWeeks": 5.96,
          "onCriticalPath": false,
          "waitedForResources": true
        },
        {
          "packetId": "SRE-418",
          "startWeek": 6.48,
          "finishWeek": 14.44,
          "slackWeeks": 5.52,
          "onCriticalPath": false,
          "waitedForResources": true
        },
        {
          "packetId": "SRE-419",
          "startWeek": 6.72,
          "finishWeek": 15.18,
          "slackWeeks": 4.78,
          "onCriticalPath": false,
          "waitedForResources": true
        },
        {
          "packetId": "SRE-420",
          "startWeek": 7.11,
          "finishWeek": 16.41,
          "slackWeeks": 3.54,
          "onCriticalPath": false,
          "waitedForResources": true
        },
        {
          "packetId": "SRE-422",
          "startWeek": 7.74,
          "finishWeek": 16.86,
          "slackWeeks": 3.1,
          "onCriticalPath": false,
          "waitedForResources": true
        },
        {
          "packetId": "SRE-406",
          "startWeek": 7.97,
          "finishWeek": 18.27,
          "slackWeeks": 0,
          "onCriticalPath": true,
          "waitedForResources": true
        },
        {
          "packetId": "SRE-411",
          "startWeek": 8.6,
          "finishWeek": 19.11,
          "slackWeeks": 0.85,
          "onCriticalPath": false,
          "waitedForResources": true
        },
        {
          "packetId": "SRE-421",
          "startWeek": 18.27,
          "finishWeek": 19.96,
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
          "message": "Expected duration 19.96 weeks exceeds the 11-week deadline.",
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
          "aiSuitability": 0.45,
          "requiredSkills": [
            "Terraform",
            "Infrastructure as Code",
            "CI/CD pipeline configuration",
            "Cloud infrastructure (AWS/GCP/Azure)",
            "Drift detection tooling"
          ],
          "securitySensitivity": "high",
          "blastRadius": "medium",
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
          "aiSuitability": 0.45,
          "requiredSkills": [
            "Kubernetes",
            "cert-manager",
            "TLS/PKI",
            "infrastructure automation",
            "monitoring and alerting",
            "security best practices"
          ],
          "securitySensitivity": "high",
          "blastRadius": "medium",
          "dependencies": []
        },
        {
          "id": "SRE-403",
          "taskRefs": [
            "SRE-403"
          ],
          "category": "docs",
          "effortHours": {
            "optimistic": 12,
            "expected": 18,
            "pessimistic": 27
          },
          "aiSuitability": 0.55,
          "requiredSkills": [
            "technical writing",
            "incident response",
            "warehouse-sync system knowledge",
            "observability/monitoring",
            "operational procedures"
          ],
          "securitySensitivity": "medium",
          "blastRadius": "low",
          "dependencies": []
        },
        {
          "id": "SRE-404",
          "taskRefs": [
            "SRE-404"
          ],
          "category": "infra",
          "effortHours": {
            "optimistic": 32,
            "expected": 48,
            "pessimistic": 72
          },
          "aiSuitability": 0.3,
          "requiredSkills": [
            "SRE/operations",
            "alerting systems (e.g. PagerDuty, Prometheus, Datadog)",
            "SLO/SLI design",
            "burn rate calculations",
            "incident analysis"
          ],
          "securitySensitivity": "medium",
          "blastRadius": "low",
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
          "aiSuitability": 0.3,
          "requiredSkills": [
            "PostgreSQL administration",
            "Database upgrade procedures",
            "Failover orchestration",
            "Shell scripting",
            "Production operations",
            "Incident management"
          ],
          "securitySensitivity": "high",
          "blastRadius": "high",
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
          "aiSuitability": 0.2,
          "requiredSkills": [
            "Kubernetes administration",
            "Cluster upgrade procedures",
            "Infrastructure operations",
            "Workload validation and testing",
            "Zero-downtime deployment strategies",
            "Troubleshooting and rollback procedures"
          ],
          "securitySensitivity": "high",
          "blastRadius": "high",
          "dependencies": [
            "SRE-401"
          ]
        },
        {
          "id": "SRE-407",
          "taskRefs": [
            "SRE-407"
          ],
          "category": "infra",
          "effortHours": {
            "optimistic": 20,
            "expected": 30,
            "pessimistic": 45
          },
          "aiSuitability": 0.75,
          "requiredSkills": [
            "observability/monitoring",
            "dashboard templating",
            "metrics systems (Prometheus/Grafana or similar)",
            "scripting/automation"
          ],
          "securitySensitivity": "low",
          "blastRadius": "low",
          "dependencies": []
        },
        {
          "id": "SRE-408",
          "taskRefs": [
            "SRE-408"
          ],
          "category": "backend",
          "effortHours": {
            "optimistic": 20,
            "expected": 30,
            "pessimistic": 45
          },
          "aiSuitability": 0.65,
          "requiredSkills": [
            "API integration",
            "scheduling/cron",
            "incident management systems",
            "chat platform APIs",
            "data aggregation",
            "error handling and reliability patterns"
          ],
          "securitySensitivity": "medium",
          "blastRadius": "low",
          "dependencies": []
        },
        {
          "id": "SRE-409",
          "taskRefs": [
            "SRE-409"
          ],
          "category": "backend",
          "effortHours": {
            "optimistic": 16,
            "expected": 32,
            "pessimistic": 64
          },
          "aiSuitability": 0.3,
          "requiredSkills": [
            "performance profiling",
            "distributed systems debugging",
            "API monitoring and observability",
            "log analysis",
            "database query optimization",
            "system architecture knowledge"
          ],
          "securitySensitivity": "low",
          "blastRadius": "medium",
          "dependencies": []
        },
        {
          "id": "SRE-410",
          "taskRefs": [
            "SRE-410"
          ],
          "category": "data",
          "effortHours": {
            "optimistic": 20,
            "expected": 30,
            "pessimistic": 45
          },
          "aiSuitability": 0.45,
          "requiredSkills": [
            "data analysis",
            "forecasting",
            "capacity planning",
            "spreadsheet modeling or statistical tools",
            "operations research",
            "business analysis"
          ],
          "securitySensitivity": "low",
          "blastRadius": "high",
          "dependencies": []
        },
        {
          "id": "SRE-411",
          "taskRefs": [
            "SRE-411"
          ],
          "category": "infra",
          "effortHours": {
            "optimistic": 20,
            "expected": 30,
            "pessimistic": 45
          },
          "aiSuitability": 0.25,
          "requiredSkills": [
            "chaos engineering",
            "distributed systems",
            "infrastructure operations",
            "observability and monitoring",
            "incident response",
            "system architecture"
          ],
          "securitySensitivity": "medium",
          "blastRadius": "medium",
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
          "aiSuitability": 0.55,
          "requiredSkills": [
            "CI/CD systems",
            "cloud infrastructure",
            "spot instance management",
            "infrastructure automation",
            "cost optimization",
            "monitoring and observability"
          ],
          "securitySensitivity": "medium",
          "blastRadius": "medium",
          "dependencies": []
        },
        {
          "id": "SRE-413",
          "taskRefs": [
            "SRE-413"
          ],
          "category": "infra",
          "effortHours": {
            "optimistic": 32,
            "expected": 48,
            "pessimistic": 72
          },
          "aiSuitability": 0.35,
          "requiredSkills": [
            "cloud infrastructure",
            "workload identity federation",
            "IAM and authentication",
            "service configuration",
            "secrets management",
            "deployment orchestration"
          ],
          "securitySensitivity": "high",
          "blastRadius": "medium",
          "dependencies": []
        },
        {
          "id": "SRE-414",
          "taskRefs": [
            "SRE-414"
          ],
          "category": "infra",
          "effortHours": {
            "optimistic": 12,
            "expected": 18,
            "pessimistic": 27
          },
          "aiSuitability": 0.2,
          "requiredSkills": [
            "database administration",
            "backup and recovery procedures",
            "disaster recovery planning",
            "documentation",
            "compliance processes"
          ],
          "securitySensitivity": "high",
          "blastRadius": "high",
          "dependencies": []
        },
        {
          "id": "SRE-415",
          "taskRefs": [
            "SRE-415"
          ],
          "category": "infra",
          "effortHours": {
            "optimistic": 12,
            "expected": 18,
            "pessimistic": 27
          },
          "aiSuitability": 0.35,
          "requiredSkills": [
            "Kubernetes cluster management",
            "Cloud infrastructure optimization",
            "Autoscaling configuration",
            "Performance monitoring and analysis",
            "Cost analysis"
          ],
          "securitySensitivity": "low",
          "blastRadius": "low",
          "dependencies": []
        },
        {
          "id": "SRE-416",
          "taskRefs": [
            "SRE-416"
          ],
          "category": "infra",
          "effortHours": {
            "optimistic": 12,
            "expected": 18,
            "pessimistic": 27
          },
          "aiSuitability": 0.65,
          "requiredSkills": [
            "log pipeline configuration",
            "observability infrastructure",
            "log filtering/routing",
            "cost optimization",
            "monitoring and metrics"
          ],
          "securitySensitivity": "medium",
          "blastRadius": "low",
          "dependencies": []
        },
        {
          "id": "SRE-417",
          "taskRefs": [
            "SRE-417"
          ],
          "category": "infra",
          "effortHours": {
            "optimistic": 16,
            "expected": 32,
            "pessimistic": 64
          },
          "aiSuitability": 0.35,
          "requiredSkills": [
            "CI/CD pipeline debugging",
            "deployment systems",
            "concurrency and race condition analysis",
            "caching mechanisms",
            "distributed systems locking",
            "observability and monitoring"
          ],
          "securitySensitivity": "medium",
          "blastRadius": "medium",
          "dependencies": []
        },
        {
          "id": "SRE-418",
          "taskRefs": [
            "SRE-418"
          ],
          "category": "data",
          "effortHours": {
            "optimistic": 12,
            "expected": 18,
            "pessimistic": 27
          },
          "aiSuitability": 0.3,
          "requiredSkills": [
            "data governance",
            "service catalog management",
            "metadata management",
            "documentation",
            "process design"
          ],
          "securitySensitivity": "low",
          "blastRadius": "low",
          "dependencies": []
        },
        {
          "id": "SRE-419",
          "taskRefs": [
            "SRE-419"
          ],
          "category": "docs",
          "effortHours": {
            "optimistic": 20,
            "expected": 30,
            "pessimistic": 45
          },
          "aiSuitability": 0.3,
          "requiredSkills": [
            "incident analysis",
            "technical writing",
            "facilitation",
            "root cause analysis",
            "stakeholder communication"
          ],
          "securitySensitivity": "medium",
          "blastRadius": "low",
          "dependencies": []
        },
        {
          "id": "SRE-420",
          "taskRefs": [
            "SRE-420"
          ],
          "category": "infra",
          "effortHours": {
            "optimistic": 32,
            "expected": 48,
            "pessimistic": 72
          },
          "aiSuitability": 0.65,
          "requiredSkills": [
            "DevOps",
            "Shell scripting",
            "Build automation",
            "Dependency management",
            "Documentation"
          ],
          "securitySensitivity": "medium",
          "blastRadius": "low",
          "dependencies": []
        },
        {
          "id": "SRE-421",
          "taskRefs": [
            "SRE-421"
          ],
          "category": "infra",
          "effortHours": {
            "optimistic": 20,
            "expected": 30,
            "pessimistic": 45
          },
          "aiSuitability": 0.45,
          "requiredSkills": [
            "Kubernetes",
            "Network policies",
            "Security engineering",
            "Infrastructure as code",
            "Testing and validation"
          ],
          "securitySensitivity": "high",
          "blastRadius": "high",
          "dependencies": [
            "SRE-406"
          ]
        },
        {
          "id": "SRE-422",
          "taskRefs": [
            "SRE-422"
          ],
          "category": "infra",
          "effortHours": {
            "optimistic": 12,
            "expected": 18,
            "pessimistic": 27
          },
          "aiSuitability": 0.65,
          "requiredSkills": [
            "monitoring and observability",
            "webhook integration",
            "alerting systems",
            "scheduling/cron",
            "synthetic monitoring tools",
            "logging infrastructure"
          ],
          "securitySensitivity": "medium",
          "blastRadius": "low",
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
          "resourceRef": "ai-coding-agents",
          "share": 1,
          "executionMode": "ai_generation"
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
          "resourceRef": "ai-coding-agents",
          "share": 1,
          "executionMode": "ai_generation"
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
              "optimistic": 5.68,
              "expected": 8.52,
              "pessimistic": 12.78
            },
            "kind": "code_review"
          }
        ],
        "SRE-402": [
          {
            "resourceRef": "staff-sre-sole-approver-",
            "hours": {
              "optimistic": 5.68,
              "expected": 8.52,
              "pessimistic": 12.78
            },
            "kind": "code_review"
          }
        ],
        "SRE-403": [
          {
            "resourceRef": "staff-sre-sole-approver-",
            "hours": {
              "optimistic": 1.9499999999999997,
              "expected": 2.925,
              "pessimistic": 4.387499999999999
            },
            "kind": "code_review"
          }
        ],
        "SRE-404": [
          {
            "resourceRef": "staff-sre-sole-approver-",
            "hours": {
              "optimistic": 5.68,
              "expected": 8.52,
              "pessimistic": 12.78
            },
            "kind": "code_review"
          }
        ],
        "SRE-405": [
          {
            "resourceRef": "staff-sre-sole-approver-",
            "hours": {
              "optimistic": 5.68,
              "expected": 8.52,
              "pessimistic": 12.78
            },
            "kind": "code_review"
          }
        ],
        "SRE-406": [
          {
            "resourceRef": "staff-sre-sole-approver-",
            "hours": {
              "optimistic": 5.92,
              "expected": 8.879999999999999,
              "pessimistic": 13.32
            },
            "kind": "code_review"
          }
        ],
        "SRE-407": [
          {
            "resourceRef": "staff-sre-sole-approver-",
            "hours": {
              "optimistic": 2.5,
              "expected": 3.75,
              "pessimistic": 5.625
            },
            "kind": "code_review"
          }
        ],
        "SRE-408": [
          {
            "resourceRef": "staff-sre-sole-approver-",
            "hours": {
              "optimistic": 3.1,
              "expected": 4.65,
              "pessimistic": 6.975
            },
            "kind": "code_review"
          }
        ],
        "SRE-409": [
          {
            "resourceRef": "staff-sre-sole-approver-",
            "hours": {
              "optimistic": 2.84,
              "expected": 5.68,
              "pessimistic": 11.36
            },
            "kind": "code_review"
          }
        ],
        "SRE-410": [
          {
            "resourceRef": "staff-sre-sole-approver-",
            "hours": {
              "optimistic": 3.2499999999999996,
              "expected": 4.874999999999999,
              "pessimistic": 7.312499999999999
            },
            "kind": "code_review"
          }
        ],
        "SRE-411": [
          {
            "resourceRef": "staff-sre-sole-approver-",
            "hours": {
              "optimistic": 3.55,
              "expected": 5.324999999999999,
              "pessimistic": 7.9875
            },
            "kind": "code_review"
          }
        ],
        "SRE-412": [
          {
            "resourceRef": "staff-sre-sole-approver-",
            "hours": {
              "optimistic": 3.2499999999999996,
              "expected": 4.874999999999999,
              "pessimistic": 7.312499999999999
            },
            "kind": "code_review"
          }
        ],
        "SRE-413": [
          {
            "resourceRef": "staff-sre-sole-approver-",
            "hours": {
              "optimistic": 5.68,
              "expected": 8.52,
              "pessimistic": 12.78
            },
            "kind": "code_review"
          }
        ],
        "SRE-414": [
          {
            "resourceRef": "staff-sre-sole-approver-",
            "hours": {
              "optimistic": 2.04,
              "expected": 3.0599999999999996,
              "pessimistic": 4.59
            },
            "kind": "code_review"
          }
        ],
        "SRE-415": [
          {
            "resourceRef": "staff-sre-sole-approver-",
            "hours": {
              "optimistic": 2.13,
              "expected": 3.195,
              "pessimistic": 4.7924999999999995
            },
            "kind": "code_review"
          }
        ],
        "SRE-416": [
          {
            "resourceRef": "staff-sre-sole-approver-",
            "hours": {
              "optimistic": 1.9499999999999997,
              "expected": 2.925,
              "pessimistic": 4.387499999999999
            },
            "kind": "code_review"
          }
        ],
        "SRE-417": [
          {
            "resourceRef": "staff-sre-sole-approver-",
            "hours": {
              "optimistic": 2.84,
              "expected": 5.68,
              "pessimistic": 11.36
            },
            "kind": "code_review"
          }
        ],
        "SRE-418": [
          {
            "resourceRef": "staff-sre-sole-approver-",
            "hours": {
              "optimistic": 1.8599999999999999,
              "expected": 2.79,
              "pessimistic": 4.185
            },
            "kind": "code_review"
          }
        ],
        "SRE-419": [
          {
            "resourceRef": "staff-sre-sole-approver-",
            "hours": {
              "optimistic": 3.1,
              "expected": 4.65,
              "pessimistic": 6.975
            },
            "kind": "code_review"
          }
        ],
        "SRE-420": [
          {
            "resourceRef": "staff-sre-sole-approver-",
            "hours": {
              "optimistic": 5.199999999999999,
              "expected": 7.799999999999999,
              "pessimistic": 11.7
            },
            "kind": "code_review"
          }
        ],
        "SRE-421": [
          {
            "resourceRef": "staff-sre-sole-approver-",
            "hours": {
              "optimistic": 3.55,
              "expected": 5.324999999999999,
              "pessimistic": 7.9875
            },
            "kind": "code_review"
          }
        ],
        "SRE-422": [
          {
            "resourceRef": "staff-sre-sole-approver-",
            "hours": {
              "optimistic": 1.8599999999999999,
              "expected": 2.79,
              "pessimistic": 4.185
            },
            "kind": "code_review"
          }
        ]
      },
      "mentorships": [],
      "cost": {
        "labor": {
          "optimistic": 24480,
          "expected": 44710,
          "pessimistic": 82100
        },
        "ai": {
          "optimistic": 31.26,
          "expected": 46.88,
          "pessimistic": 70.33
        },
        "mentor": {
          "optimistic": 0,
          "expected": 0,
          "pessimistic": 0
        },
        "reviewer": {
          "optimistic": 9514.8,
          "expected": 17048.5,
          "pessimistic": 31076.51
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
          "optimistic": 83.31,
          "expected": 127.52,
          "pessimistic": 196.31
        },
        "rework": {
          "optimistic": 2151.36,
          "expected": 3865.86,
          "pessimistic": 6999.48
        },
        "total": {
          "optimistic": 36260.73,
          "expected": 65798.76,
          "pessimistic": 120442.63
        },
        "assumptions": [
          "AI cost for SRE-403: 30k in / 15k out tokens per effort hour, retry factor 1.16 from model reliability 0.86.",
          "AI cost for SRE-407: 30k in / 15k out tokens per effort hour, retry factor 1.16 from model reliability 0.86.",
          "AI cost for SRE-408: 30k in / 15k out tokens per effort hour, retry factor 1.16 from model reliability 0.86.",
          "AI cost for SRE-412: 30k in / 15k out tokens per effort hour, retry factor 1.16 from model reliability 0.86.",
          "AI cost for SRE-416: 30k in / 15k out tokens per effort hour, retry factor 1.16 from model reliability 0.86.",
          "AI cost for SRE-420: 30k in / 15k out tokens per effort hour, retry factor 1.16 from model reliability 0.86.",
          "AI cost for SRE-422: 30k in / 15k out tokens per effort hour, retry factor 1.16 from model reliability 0.86.",
          "Rework of AI-generated work is priced at the human fix rate (reviewer rate, else fallback), not token rates: humans diagnose and fix agent output.",
          "Coordination overhead: k=0.05 across 2 people at avg $113/h."
        ],
        "warnings": []
      },
      "durationWeeks": {
        "optimistic": 14.81,
        "expected": 22.67,
        "pessimistic": 34.9
      },
      "schedule": [
        {
          "packetId": "SRE-401",
          "startWeek": 0,
          "finishWeek": 3.23,
          "slackWeeks": 13.16,
          "onCriticalPath": false,
          "waitedForResources": false
        },
        {
          "packetId": "SRE-403",
          "startWeek": 0,
          "finishWeek": 5.58,
          "slackWeeks": 17.09,
          "onCriticalPath": false,
          "waitedForResources": false
        },
        {
          "packetId": "SRE-407",
          "startWeek": 0.11,
          "finishWeek": 9.48,
          "slackWeeks": 8.8,
          "onCriticalPath": false,
          "waitedForResources": true
        },
        {
          "packetId": "SRE-408",
          "startWeek": 0.3,
          "finishWeek": 10.22,
          "slackWeeks": 12.45,
          "onCriticalPath": false,
          "waitedForResources": true
        },
        {
          "packetId": "SRE-412",
          "startWeek": 0.49,
          "finishWeek": 12.66,
          "slackWeeks": 10,
          "onCriticalPath": false,
          "waitedForResources": true
        },
        {
          "packetId": "SRE-416",
          "startWeek": 0.68,
          "finishWeek": 15.47,
          "slackWeeks": 7.19,
          "onCriticalPath": false,
          "waitedForResources": true
        },
        {
          "packetId": "SRE-420",
          "startWeek": 0.79,
          "finishWeek": 18.79,
          "slackWeeks": 3.87,
          "onCriticalPath": false,
          "waitedForResources": true
        },
        {
          "packetId": "SRE-422",
          "startWeek": 1.09,
          "finishWeek": 19.24,
          "slackWeeks": 3.43,
          "onCriticalPath": false,
          "waitedForResources": true
        },
        {
          "packetId": "SRE-402",
          "startWeek": 1.88,
          "finishWeek": 5.12,
          "slackWeeks": 17.55,
          "onCriticalPath": false,
          "waitedForResources": true
        },
        {
          "packetId": "SRE-404",
          "startWeek": 3.76,
          "finishWeek": 7,
          "slackWeeks": 15.67,
          "onCriticalPath": false,
          "waitedForResources": true
        },
        {
          "packetId": "SRE-405",
          "startWeek": 5.65,
          "finishWeek": 8.88,
          "slackWeeks": 13.79,
          "onCriticalPath": false,
          "waitedForResources": true
        },
        {
          "packetId": "SRE-409",
          "startWeek": 7.53,
          "finishWeek": 11.12,
          "slackWeeks": 11.55,
          "onCriticalPath": false,
          "waitedForResources": true
        },
        {
          "packetId": "SRE-410",
          "startWeek": 8.78,
          "finishWeek": 11.89,
          "slackWeeks": 10.78,
          "onCriticalPath": false,
          "waitedForResources": true
        },
        {
          "packetId": "SRE-413",
          "startWeek": 9.96,
          "finishWeek": 14.02,
          "slackWeeks": 8.65,
          "onCriticalPath": false,
          "waitedForResources": true
        },
        {
          "packetId": "SRE-414",
          "startWeek": 11.84,
          "finishWeek": 14.5,
          "slackWeeks": 8.17,
          "onCriticalPath": false,
          "waitedForResources": true
        },
        {
          "packetId": "SRE-415",
          "startWeek": 12.55,
          "finishWeek": 15.01,
          "slackWeeks": 7.66,
          "onCriticalPath": false,
          "waitedForResources": true
        },
        {
          "packetId": "SRE-417",
          "startWeek": 13.25,
          "finishWeek": 16.38,
          "slackWeeks": 6.29,
          "onCriticalPath": false,
          "waitedForResources": true
        },
        {
          "packetId": "SRE-418",
          "startWeek": 14.51,
          "finishWeek": 16.82,
          "slackWeeks": 5.85,
          "onCriticalPath": false,
          "waitedForResources": true
        },
        {
          "packetId": "SRE-419",
          "startWeek": 15.22,
          "finishWeek": 17.56,
          "slackWeeks": 5.11,
          "onCriticalPath": false,
          "waitedForResources": true
        },
        {
          "packetId": "SRE-406",
          "startWeek": 16.39,
          "finishWeek": 20.65,
          "slackWeeks": 0,
          "onCriticalPath": true,
          "waitedForResources": true
        },
        {
          "packetId": "SRE-411",
          "startWeek": 18.27,
          "finishWeek": 21.49,
          "slackWeeks": 1.18,
          "onCriticalPath": false,
          "waitedForResources": true
        },
        {
          "packetId": "SRE-421",
          "startWeek": 20.65,
          "finishWeek": 22.67,
          "slackWeeks": 0,
          "onCriticalPath": true,
          "waitedForResources": false
        }
      ],
      "criticalPath": [
        "SRE-406",
        "SRE-421"
      ],
      "risk": 0.244,
      "confidence": 0.639,
      "paretoOptimal": false,
      "dominatedBy": [],
      "tags": [],
      "requiresHumanReview": true,
      "reviewReasons": [
        "Plan allocates people to work; final personnel decisions remain human-controlled.",
        "AI implements security-sensitive work; requires explicit human approval."
      ],
      "rejectionReasons": [
        {
          "code": "AI_ON_SECURITY_SENSITIVE",
          "message": "Packet SRE-403 is medium-sensitivity and assigned to AI implementation; company policy does not allow this.",
          "bindingConstraint": "AI usage policy (security sensitivity)"
        },
        {
          "code": "AI_ON_SECURITY_SENSITIVE",
          "message": "Packet SRE-408 is medium-sensitivity and assigned to AI implementation; company policy does not allow this.",
          "bindingConstraint": "AI usage policy (security sensitivity)"
        },
        {
          "code": "AI_ON_SECURITY_SENSITIVE",
          "message": "Packet SRE-412 is medium-sensitivity and assigned to AI implementation; company policy does not allow this.",
          "bindingConstraint": "AI usage policy (security sensitivity)"
        },
        {
          "code": "AI_ON_SECURITY_SENSITIVE",
          "message": "Packet SRE-416 is medium-sensitivity and assigned to AI implementation; company policy does not allow this.",
          "bindingConstraint": "AI usage policy (security sensitivity)"
        },
        {
          "code": "AI_ON_SECURITY_SENSITIVE",
          "message": "Packet SRE-420 is medium-sensitivity and assigned to AI implementation; company policy does not allow this.",
          "bindingConstraint": "AI usage policy (security sensitivity)"
        },
        {
          "code": "AI_ON_SECURITY_SENSITIVE",
          "message": "Packet SRE-422 is medium-sensitivity and assigned to AI implementation; company policy does not allow this.",
          "bindingConstraint": "AI usage policy (security sensitivity)"
        },
        {
          "code": "DEADLINE_EXCEEDED",
          "message": "Expected duration 22.67 weeks exceeds the 11-week deadline.",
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
          "aiSuitability": 0.45,
          "requiredSkills": [
            "Terraform",
            "Infrastructure as Code",
            "CI/CD pipeline configuration",
            "Cloud infrastructure (AWS/GCP/Azure)",
            "Drift detection tooling"
          ],
          "securitySensitivity": "high",
          "blastRadius": "medium",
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
          "aiSuitability": 0.45,
          "requiredSkills": [
            "Kubernetes",
            "cert-manager",
            "TLS/PKI",
            "infrastructure automation",
            "monitoring and alerting",
            "security best practices"
          ],
          "securitySensitivity": "high",
          "blastRadius": "medium",
          "dependencies": []
        },
        {
          "id": "SRE-403",
          "taskRefs": [
            "SRE-403"
          ],
          "category": "docs",
          "effortHours": {
            "optimistic": 12,
            "expected": 18,
            "pessimistic": 27
          },
          "aiSuitability": 0.55,
          "requiredSkills": [
            "technical writing",
            "incident response",
            "warehouse-sync system knowledge",
            "observability/monitoring",
            "operational procedures"
          ],
          "securitySensitivity": "medium",
          "blastRadius": "low",
          "dependencies": []
        },
        {
          "id": "SRE-404",
          "taskRefs": [
            "SRE-404"
          ],
          "category": "infra",
          "effortHours": {
            "optimistic": 32,
            "expected": 48,
            "pessimistic": 72
          },
          "aiSuitability": 0.3,
          "requiredSkills": [
            "SRE/operations",
            "alerting systems (e.g. PagerDuty, Prometheus, Datadog)",
            "SLO/SLI design",
            "burn rate calculations",
            "incident analysis"
          ],
          "securitySensitivity": "medium",
          "blastRadius": "low",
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
          "aiSuitability": 0.3,
          "requiredSkills": [
            "PostgreSQL administration",
            "Database upgrade procedures",
            "Failover orchestration",
            "Shell scripting",
            "Production operations",
            "Incident management"
          ],
          "securitySensitivity": "high",
          "blastRadius": "high",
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
          "aiSuitability": 0.2,
          "requiredSkills": [
            "Kubernetes administration",
            "Cluster upgrade procedures",
            "Infrastructure operations",
            "Workload validation and testing",
            "Zero-downtime deployment strategies",
            "Troubleshooting and rollback procedures"
          ],
          "securitySensitivity": "high",
          "blastRadius": "high",
          "dependencies": [
            "SRE-401"
          ]
        },
        {
          "id": "SRE-407",
          "taskRefs": [
            "SRE-407"
          ],
          "category": "infra",
          "effortHours": {
            "optimistic": 20,
            "expected": 30,
            "pessimistic": 45
          },
          "aiSuitability": 0.75,
          "requiredSkills": [
            "observability/monitoring",
            "dashboard templating",
            "metrics systems (Prometheus/Grafana or similar)",
            "scripting/automation"
          ],
          "securitySensitivity": "low",
          "blastRadius": "low",
          "dependencies": []
        },
        {
          "id": "SRE-408",
          "taskRefs": [
            "SRE-408"
          ],
          "category": "backend",
          "effortHours": {
            "optimistic": 20,
            "expected": 30,
            "pessimistic": 45
          },
          "aiSuitability": 0.65,
          "requiredSkills": [
            "API integration",
            "scheduling/cron",
            "incident management systems",
            "chat platform APIs",
            "data aggregation",
            "error handling and reliability patterns"
          ],
          "securitySensitivity": "medium",
          "blastRadius": "low",
          "dependencies": []
        },
        {
          "id": "SRE-409",
          "taskRefs": [
            "SRE-409"
          ],
          "category": "backend",
          "effortHours": {
            "optimistic": 16,
            "expected": 32,
            "pessimistic": 64
          },
          "aiSuitability": 0.3,
          "requiredSkills": [
            "performance profiling",
            "distributed systems debugging",
            "API monitoring and observability",
            "log analysis",
            "database query optimization",
            "system architecture knowledge"
          ],
          "securitySensitivity": "low",
          "blastRadius": "medium",
          "dependencies": []
        },
        {
          "id": "SRE-410",
          "taskRefs": [
            "SRE-410"
          ],
          "category": "data",
          "effortHours": {
            "optimistic": 20,
            "expected": 30,
            "pessimistic": 45
          },
          "aiSuitability": 0.45,
          "requiredSkills": [
            "data analysis",
            "forecasting",
            "capacity planning",
            "spreadsheet modeling or statistical tools",
            "operations research",
            "business analysis"
          ],
          "securitySensitivity": "low",
          "blastRadius": "high",
          "dependencies": []
        },
        {
          "id": "SRE-411",
          "taskRefs": [
            "SRE-411"
          ],
          "category": "infra",
          "effortHours": {
            "optimistic": 20,
            "expected": 30,
            "pessimistic": 45
          },
          "aiSuitability": 0.25,
          "requiredSkills": [
            "chaos engineering",
            "distributed systems",
            "infrastructure operations",
            "observability and monitoring",
            "incident response",
            "system architecture"
          ],
          "securitySensitivity": "medium",
          "blastRadius": "medium",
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
          "aiSuitability": 0.55,
          "requiredSkills": [
            "CI/CD systems",
            "cloud infrastructure",
            "spot instance management",
            "infrastructure automation",
            "cost optimization",
            "monitoring and observability"
          ],
          "securitySensitivity": "medium",
          "blastRadius": "medium",
          "dependencies": []
        },
        {
          "id": "SRE-413",
          "taskRefs": [
            "SRE-413"
          ],
          "category": "infra",
          "effortHours": {
            "optimistic": 32,
            "expected": 48,
            "pessimistic": 72
          },
          "aiSuitability": 0.35,
          "requiredSkills": [
            "cloud infrastructure",
            "workload identity federation",
            "IAM and authentication",
            "service configuration",
            "secrets management",
            "deployment orchestration"
          ],
          "securitySensitivity": "high",
          "blastRadius": "medium",
          "dependencies": []
        },
        {
          "id": "SRE-414",
          "taskRefs": [
            "SRE-414"
          ],
          "category": "infra",
          "effortHours": {
            "optimistic": 12,
            "expected": 18,
            "pessimistic": 27
          },
          "aiSuitability": 0.2,
          "requiredSkills": [
            "database administration",
            "backup and recovery procedures",
            "disaster recovery planning",
            "documentation",
            "compliance processes"
          ],
          "securitySensitivity": "high",
          "blastRadius": "high",
          "dependencies": []
        },
        {
          "id": "SRE-415",
          "taskRefs": [
            "SRE-415"
          ],
          "category": "infra",
          "effortHours": {
            "optimistic": 12,
            "expected": 18,
            "pessimistic": 27
          },
          "aiSuitability": 0.35,
          "requiredSkills": [
            "Kubernetes cluster management",
            "Cloud infrastructure optimization",
            "Autoscaling configuration",
            "Performance monitoring and analysis",
            "Cost analysis"
          ],
          "securitySensitivity": "low",
          "blastRadius": "low",
          "dependencies": []
        },
        {
          "id": "SRE-416",
          "taskRefs": [
            "SRE-416"
          ],
          "category": "infra",
          "effortHours": {
            "optimistic": 12,
            "expected": 18,
            "pessimistic": 27
          },
          "aiSuitability": 0.65,
          "requiredSkills": [
            "log pipeline configuration",
            "observability infrastructure",
            "log filtering/routing",
            "cost optimization",
            "monitoring and metrics"
          ],
          "securitySensitivity": "medium",
          "blastRadius": "low",
          "dependencies": []
        },
        {
          "id": "SRE-417",
          "taskRefs": [
            "SRE-417"
          ],
          "category": "infra",
          "effortHours": {
            "optimistic": 16,
            "expected": 32,
            "pessimistic": 64
          },
          "aiSuitability": 0.35,
          "requiredSkills": [
            "CI/CD pipeline debugging",
            "deployment systems",
            "concurrency and race condition analysis",
            "caching mechanisms",
            "distributed systems locking",
            "observability and monitoring"
          ],
          "securitySensitivity": "medium",
          "blastRadius": "medium",
          "dependencies": []
        },
        {
          "id": "SRE-418",
          "taskRefs": [
            "SRE-418"
          ],
          "category": "data",
          "effortHours": {
            "optimistic": 12,
            "expected": 18,
            "pessimistic": 27
          },
          "aiSuitability": 0.3,
          "requiredSkills": [
            "data governance",
            "service catalog management",
            "metadata management",
            "documentation",
            "process design"
          ],
          "securitySensitivity": "low",
          "blastRadius": "low",
          "dependencies": []
        },
        {
          "id": "SRE-419",
          "taskRefs": [
            "SRE-419"
          ],
          "category": "docs",
          "effortHours": {
            "optimistic": 20,
            "expected": 30,
            "pessimistic": 45
          },
          "aiSuitability": 0.3,
          "requiredSkills": [
            "incident analysis",
            "technical writing",
            "facilitation",
            "root cause analysis",
            "stakeholder communication"
          ],
          "securitySensitivity": "medium",
          "blastRadius": "low",
          "dependencies": []
        },
        {
          "id": "SRE-420",
          "taskRefs": [
            "SRE-420"
          ],
          "category": "infra",
          "effortHours": {
            "optimistic": 32,
            "expected": 48,
            "pessimistic": 72
          },
          "aiSuitability": 0.65,
          "requiredSkills": [
            "DevOps",
            "Shell scripting",
            "Build automation",
            "Dependency management",
            "Documentation"
          ],
          "securitySensitivity": "medium",
          "blastRadius": "low",
          "dependencies": []
        },
        {
          "id": "SRE-421",
          "taskRefs": [
            "SRE-421"
          ],
          "category": "infra",
          "effortHours": {
            "optimistic": 20,
            "expected": 30,
            "pessimistic": 45
          },
          "aiSuitability": 0.45,
          "requiredSkills": [
            "Kubernetes",
            "Network policies",
            "Security engineering",
            "Infrastructure as code",
            "Testing and validation"
          ],
          "securitySensitivity": "high",
          "blastRadius": "high",
          "dependencies": [
            "SRE-406"
          ]
        },
        {
          "id": "SRE-422",
          "taskRefs": [
            "SRE-422"
          ],
          "category": "infra",
          "effortHours": {
            "optimistic": 12,
            "expected": 18,
            "pessimistic": 27
          },
          "aiSuitability": 0.65,
          "requiredSkills": [
            "monitoring and observability",
            "webhook integration",
            "alerting systems",
            "scheduling/cron",
            "synthetic monitoring tools",
            "logging infrastructure"
          ],
          "securitySensitivity": "medium",
          "blastRadius": "low",
          "dependencies": []
        }
      ],
      "assignments": [
        {
          "packetId": "SRE-401",
          "resourceRef": "ai-coding-agents",
          "share": 0.5,
          "executionMode": "ai_generation"
        },
        {
          "packetId": "SRE-401",
          "resourceRef": "platform-engineers",
          "share": 0.5,
          "executionMode": "human"
        },
        {
          "packetId": "SRE-402",
          "resourceRef": "ai-coding-agents",
          "share": 0.5,
          "executionMode": "ai_generation"
        },
        {
          "packetId": "SRE-402",
          "resourceRef": "platform-engineers",
          "share": 0.5,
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
          "share": 0.3,
          "executionMode": "ai_generation"
        },
        {
          "packetId": "SRE-404",
          "resourceRef": "platform-engineers",
          "share": 0.7,
          "executionMode": "human"
        },
        {
          "packetId": "SRE-405",
          "resourceRef": "ai-coding-agents",
          "share": 0.3,
          "executionMode": "ai_generation"
        },
        {
          "packetId": "SRE-405",
          "resourceRef": "platform-engineers",
          "share": 0.7,
          "executionMode": "human"
        },
        {
          "packetId": "SRE-406",
          "resourceRef": "ai-coding-agents",
          "share": 0.2,
          "executionMode": "ai_generation"
        },
        {
          "packetId": "SRE-406",
          "resourceRef": "platform-engineers",
          "share": 0.8,
          "executionMode": "human"
        },
        {
          "packetId": "SRE-407",
          "resourceRef": "ai-coding-agents",
          "share": 0.8,
          "executionMode": "ai_generation"
        },
        {
          "packetId": "SRE-407",
          "resourceRef": "platform-engineers",
          "share": 0.2,
          "executionMode": "human"
        },
        {
          "packetId": "SRE-408",
          "resourceRef": "ai-coding-agents",
          "share": 0.7,
          "executionMode": "ai_generation"
        },
        {
          "packetId": "SRE-408",
          "resourceRef": "platform-engineers",
          "share": 0.3,
          "executionMode": "human"
        },
        {
          "packetId": "SRE-409",
          "resourceRef": "ai-coding-agents",
          "share": 0.3,
          "executionMode": "ai_generation"
        },
        {
          "packetId": "SRE-409",
          "resourceRef": "platform-engineers",
          "share": 0.7,
          "executionMode": "human"
        },
        {
          "packetId": "SRE-410",
          "resourceRef": "ai-coding-agents",
          "share": 0.5,
          "executionMode": "ai_generation"
        },
        {
          "packetId": "SRE-410",
          "resourceRef": "platform-engineers",
          "share": 0.5,
          "executionMode": "human"
        },
        {
          "packetId": "SRE-411",
          "resourceRef": "ai-coding-agents",
          "share": 0.3,
          "executionMode": "ai_generation"
        },
        {
          "packetId": "SRE-411",
          "resourceRef": "platform-engineers",
          "share": 0.7,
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
          "resourceRef": "ai-coding-agents",
          "share": 0.4,
          "executionMode": "ai_generation"
        },
        {
          "packetId": "SRE-413",
          "resourceRef": "platform-engineers",
          "share": 0.6,
          "executionMode": "human"
        },
        {
          "packetId": "SRE-414",
          "resourceRef": "ai-coding-agents",
          "share": 0.2,
          "executionMode": "ai_generation"
        },
        {
          "packetId": "SRE-414",
          "resourceRef": "platform-engineers",
          "share": 0.8,
          "executionMode": "human"
        },
        {
          "packetId": "SRE-415",
          "resourceRef": "ai-coding-agents",
          "share": 0.4,
          "executionMode": "ai_generation"
        },
        {
          "packetId": "SRE-415",
          "resourceRef": "platform-engineers",
          "share": 0.6,
          "executionMode": "human"
        },
        {
          "packetId": "SRE-416",
          "resourceRef": "ai-coding-agents",
          "share": 0.7,
          "executionMode": "ai_generation"
        },
        {
          "packetId": "SRE-416",
          "resourceRef": "platform-engineers",
          "share": 0.3,
          "executionMode": "human"
        },
        {
          "packetId": "SRE-417",
          "resourceRef": "ai-coding-agents",
          "share": 0.4,
          "executionMode": "ai_generation"
        },
        {
          "packetId": "SRE-417",
          "resourceRef": "platform-engineers",
          "share": 0.6,
          "executionMode": "human"
        },
        {
          "packetId": "SRE-418",
          "resourceRef": "ai-coding-agents",
          "share": 0.3,
          "executionMode": "ai_generation"
        },
        {
          "packetId": "SRE-418",
          "resourceRef": "platform-engineers",
          "share": 0.7,
          "executionMode": "human"
        },
        {
          "packetId": "SRE-419",
          "resourceRef": "ai-coding-agents",
          "share": 0.3,
          "executionMode": "ai_generation"
        },
        {
          "packetId": "SRE-419",
          "resourceRef": "platform-engineers",
          "share": 0.7,
          "executionMode": "human"
        },
        {
          "packetId": "SRE-420",
          "resourceRef": "ai-coding-agents",
          "share": 0.7,
          "executionMode": "ai_generation"
        },
        {
          "packetId": "SRE-420",
          "resourceRef": "platform-engineers",
          "share": 0.3,
          "executionMode": "human"
        },
        {
          "packetId": "SRE-421",
          "resourceRef": "ai-coding-agents",
          "share": 0.5,
          "executionMode": "ai_generation"
        },
        {
          "packetId": "SRE-421",
          "resourceRef": "platform-engineers",
          "share": 0.5,
          "executionMode": "human"
        },
        {
          "packetId": "SRE-422",
          "resourceRef": "ai-coding-agents",
          "share": 0.7,
          "executionMode": "ai_generation"
        },
        {
          "packetId": "SRE-422",
          "resourceRef": "platform-engineers",
          "share": 0.3,
          "executionMode": "human"
        }
      ],
      "reviewChains": {
        "SRE-401": [
          {
            "resourceRef": "staff-sre-sole-approver-",
            "hours": {
              "optimistic": 5.68,
              "expected": 8.52,
              "pessimistic": 12.78
            },
            "kind": "code_review"
          }
        ],
        "SRE-402": [
          {
            "resourceRef": "staff-sre-sole-approver-",
            "hours": {
              "optimistic": 5.68,
              "expected": 8.52,
              "pessimistic": 12.78
            },
            "kind": "code_review"
          }
        ],
        "SRE-403": [
          {
            "resourceRef": "staff-sre-sole-approver-",
            "hours": {
              "optimistic": 1.9499999999999997,
              "expected": 2.925,
              "pessimistic": 4.387499999999999
            },
            "kind": "code_review"
          }
        ],
        "SRE-404": [
          {
            "resourceRef": "staff-sre-sole-approver-",
            "hours": {
              "optimistic": 5.68,
              "expected": 8.52,
              "pessimistic": 12.78
            },
            "kind": "code_review"
          }
        ],
        "SRE-405": [
          {
            "resourceRef": "staff-sre-sole-approver-",
            "hours": {
              "optimistic": 5.68,
              "expected": 8.52,
              "pessimistic": 12.78
            },
            "kind": "code_review"
          }
        ],
        "SRE-406": [
          {
            "resourceRef": "staff-sre-sole-approver-",
            "hours": {
              "optimistic": 5.92,
              "expected": 8.879999999999999,
              "pessimistic": 13.32
            },
            "kind": "code_review"
          }
        ],
        "SRE-407": [
          {
            "resourceRef": "staff-sre-sole-approver-",
            "hours": {
              "optimistic": 2.5,
              "expected": 3.75,
              "pessimistic": 5.625
            },
            "kind": "code_review"
          }
        ],
        "SRE-408": [
          {
            "resourceRef": "staff-sre-sole-approver-",
            "hours": {
              "optimistic": 3.1,
              "expected": 4.65,
              "pessimistic": 6.975
            },
            "kind": "code_review"
          }
        ],
        "SRE-409": [
          {
            "resourceRef": "staff-sre-sole-approver-",
            "hours": {
              "optimistic": 2.84,
              "expected": 5.68,
              "pessimistic": 11.36
            },
            "kind": "code_review"
          }
        ],
        "SRE-410": [
          {
            "resourceRef": "staff-sre-sole-approver-",
            "hours": {
              "optimistic": 3.2499999999999996,
              "expected": 4.874999999999999,
              "pessimistic": 7.312499999999999
            },
            "kind": "code_review"
          }
        ],
        "SRE-411": [
          {
            "resourceRef": "staff-sre-sole-approver-",
            "hours": {
              "optimistic": 3.55,
              "expected": 5.324999999999999,
              "pessimistic": 7.9875
            },
            "kind": "code_review"
          }
        ],
        "SRE-412": [
          {
            "resourceRef": "staff-sre-sole-approver-",
            "hours": {
              "optimistic": 3.2499999999999996,
              "expected": 4.874999999999999,
              "pessimistic": 7.312499999999999
            },
            "kind": "code_review"
          }
        ],
        "SRE-413": [
          {
            "resourceRef": "staff-sre-sole-approver-",
            "hours": {
              "optimistic": 5.68,
              "expected": 8.52,
              "pessimistic": 12.78
            },
            "kind": "code_review"
          }
        ],
        "SRE-414": [
          {
            "resourceRef": "staff-sre-sole-approver-",
            "hours": {
              "optimistic": 2.04,
              "expected": 3.0599999999999996,
              "pessimistic": 4.59
            },
            "kind": "code_review"
          }
        ],
        "SRE-415": [
          {
            "resourceRef": "staff-sre-sole-approver-",
            "hours": {
              "optimistic": 2.13,
              "expected": 3.195,
              "pessimistic": 4.7924999999999995
            },
            "kind": "code_review"
          }
        ],
        "SRE-416": [
          {
            "resourceRef": "staff-sre-sole-approver-",
            "hours": {
              "optimistic": 1.9499999999999997,
              "expected": 2.925,
              "pessimistic": 4.387499999999999
            },
            "kind": "code_review"
          }
        ],
        "SRE-417": [
          {
            "resourceRef": "staff-sre-sole-approver-",
            "hours": {
              "optimistic": 2.84,
              "expected": 5.68,
              "pessimistic": 11.36
            },
            "kind": "code_review"
          }
        ],
        "SRE-418": [
          {
            "resourceRef": "staff-sre-sole-approver-",
            "hours": {
              "optimistic": 1.8599999999999999,
              "expected": 2.79,
              "pessimistic": 4.185
            },
            "kind": "code_review"
          }
        ],
        "SRE-419": [
          {
            "resourceRef": "staff-sre-sole-approver-",
            "hours": {
              "optimistic": 3.1,
              "expected": 4.65,
              "pessimistic": 6.975
            },
            "kind": "code_review"
          }
        ],
        "SRE-420": [
          {
            "resourceRef": "staff-sre-sole-approver-",
            "hours": {
              "optimistic": 5.199999999999999,
              "expected": 7.799999999999999,
              "pessimistic": 11.7
            },
            "kind": "code_review"
          }
        ],
        "SRE-421": [
          {
            "resourceRef": "staff-sre-sole-approver-",
            "hours": {
              "optimistic": 3.55,
              "expected": 5.324999999999999,
              "pessimistic": 7.9875
            },
            "kind": "code_review"
          }
        ],
        "SRE-422": [
          {
            "resourceRef": "staff-sre-sole-approver-",
            "hours": {
              "optimistic": 1.8599999999999999,
              "expected": 2.79,
              "pessimistic": 4.185
            },
            "kind": "code_review"
          }
        ]
      },
      "mentorships": [],
      "cost": {
        "labor": {
          "optimistic": 18374.4,
          "expected": 33422,
          "pessimistic": 61060
        },
        "ai": {
          "optimistic": 51.96,
          "expected": 79.31,
          "pessimistic": 121.7
        },
        "mentor": {
          "optimistic": 0,
          "expected": 0,
          "pessimistic": 0
        },
        "reviewer": {
          "optimistic": 9514.8,
          "expected": 17048.5,
          "pessimistic": 31076.51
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
          "optimistic": 431.66,
          "expected": 662.85,
          "pessimistic": 1024.99
        },
        "rework": {
          "optimistic": 2371.16,
          "expected": 4260.28,
          "pessimistic": 7737.98
        },
        "total": {
          "optimistic": 30743.98,
          "expected": 55472.94,
          "pessimistic": 101021.18
        },
        "assumptions": [
          "AI cost for SRE-401: 30k in / 15k out tokens per effort hour, retry factor 1.16 from model reliability 0.86.",
          "AI cost for SRE-402: 30k in / 15k out tokens per effort hour, retry factor 1.16 from model reliability 0.86.",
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
          "AI cost for SRE-413: 30k in / 15k out tokens per effort hour, retry factor 1.16 from model reliability 0.86.",
          "AI cost for SRE-414: 30k in / 15k out tokens per effort hour, retry factor 1.16 from model reliability 0.86.",
          "AI cost for SRE-415: 30k in / 15k out tokens per effort hour, retry factor 1.16 from model reliability 0.86.",
          "AI cost for SRE-416: 30k in / 15k out tokens per effort hour, retry factor 1.16 from model reliability 0.86.",
          "AI cost for SRE-417: 30k in / 15k out tokens per effort hour, retry factor 1.16 from model reliability 0.86.",
          "AI cost for SRE-418: 30k in / 15k out tokens per effort hour, retry factor 1.16 from model reliability 0.86.",
          "AI cost for SRE-419: 30k in / 15k out tokens per effort hour, retry factor 1.16 from model reliability 0.86.",
          "AI cost for SRE-420: 30k in / 15k out tokens per effort hour, retry factor 1.16 from model reliability 0.86.",
          "AI cost for SRE-421: 30k in / 15k out tokens per effort hour, retry factor 1.16 from model reliability 0.86.",
          "AI cost for SRE-422: 30k in / 15k out tokens per effort hour, retry factor 1.16 from model reliability 0.86.",
          "Rework of AI-generated work is priced at the human fix rate (reviewer rate, else fallback), not token rates: humans diagnose and fix agent output.",
          "Coordination overhead: k=0.05 across 4 people at avg $113/h."
        ],
        "warnings": []
      },
      "durationWeeks": {
        "optimistic": 12.79,
        "expected": 19.64,
        "pessimistic": 30.37
      },
      "schedule": [
        {
          "packetId": "SRE-401",
          "startWeek": 0,
          "finishWeek": 1.67,
          "slackWeeks": 3.38,
          "onCriticalPath": false,
          "waitedForResources": false
        },
        {
          "packetId": "SRE-402",
          "startWeek": 0.31,
          "finishWeek": 3.02,
          "slackWeeks": 16.62,
          "onCriticalPath": false,
          "waitedForResources": true
        },
        {
          "packetId": "SRE-403",
          "startWeek": 0.63,
          "finishWeek": 3.48,
          "slackWeeks": 16.16,
          "onCriticalPath": false,
          "waitedForResources": true
        },
        {
          "packetId": "SRE-404",
          "startWeek": 0.76,
          "finishWeek": 4.84,
          "slackWeeks": 14.81,
          "onCriticalPath": false,
          "waitedForResources": true
        },
        {
          "packetId": "SRE-405",
          "startWeek": 1.2,
          "finishWeek": 6.19,
          "slackWeeks": 13.46,
          "onCriticalPath": false,
          "waitedForResources": true
        },
        {
          "packetId": "SRE-407",
          "startWeek": 1.64,
          "finishWeek": 6.78,
          "slackWeeks": 0,
          "onCriticalPath": true,
          "waitedForResources": true
        },
        {
          "packetId": "SRE-408",
          "startWeek": 1.94,
          "finishWeek": 7.52,
          "slackWeeks": 12.12,
          "onCriticalPath": false,
          "waitedForResources": true
        },
        {
          "packetId": "SRE-409",
          "startWeek": 2.2,
          "finishWeek": 8.42,
          "slackWeeks": 11.22,
          "onCriticalPath": false,
          "waitedForResources": true
        },
        {
          "packetId": "SRE-410",
          "startWeek": 2.5,
          "finishWeek": 9.2,
          "slackWeeks": 10.45,
          "onCriticalPath": false,
          "waitedForResources": true
        },
        {
          "packetId": "SRE-412",
          "startWeek": 2.69,
          "finishWeek": 9.97,
          "slackWeeks": 9.67,
          "onCriticalPath": false,
          "waitedForResources": true
        },
        {
          "packetId": "SRE-413",
          "startWeek": 2.92,
          "finishWeek": 11.32,
          "slackWeeks": 8.32,
          "onCriticalPath": false,
          "waitedForResources": true
        },
        {
          "packetId": "SRE-414",
          "startWeek": 3.29,
          "finishWeek": 11.81,
          "slackWeeks": 7.83,
          "onCriticalPath": false,
          "waitedForResources": true
        },
        {
          "packetId": "SRE-415",
          "startWeek": 3.48,
          "finishWeek": 12.32,
          "slackWeeks": 7.33,
          "onCriticalPath": false,
          "waitedForResources": true
        },
        {
          "packetId": "SRE-416",
          "startWeek": 3.62,
          "finishWeek": 12.78,
          "slackWeeks": 6.86,
          "onCriticalPath": false,
          "waitedForResources": true
        },
        {
          "packetId": "SRE-417",
          "startWeek": 3.78,
          "finishWeek": 13.68,
          "slackWeeks": 5.96,
          "onCriticalPath": false,
          "waitedForResources": true
        },
        {
          "packetId": "SRE-418",
          "startWeek": 4.03,
          "finishWeek": 14.12,
          "slackWeeks": 5.52,
          "onCriticalPath": false,
          "waitedForResources": true
        },
        {
          "packetId": "SRE-419",
          "startWeek": 4.2,
          "finishWeek": 14.86,
          "slackWeeks": 4.78,
          "onCriticalPath": false,
          "waitedForResources": true
        },
        {
          "packetId": "SRE-420",
          "startWeek": 4.47,
          "finishWeek": 16.1,
          "slackWeeks": 3.54,
          "onCriticalPath": false,
          "waitedForResources": true
        },
        {
          "packetId": "SRE-422",
          "startWeek": 4.89,
          "finishWeek": 16.54,
          "slackWeeks": 3.1,
          "onCriticalPath": false,
          "waitedForResources": true
        },
        {
          "packetId": "SRE-406",
          "startWeek": 5.05,
          "finishWeek": 17.95,
          "slackWeeks": 0,
          "onCriticalPath": true,
          "waitedForResources": true
        },
        {
          "packetId": "SRE-411",
          "startWeek": 6.78,
          "finishWeek": 18.8,
          "slackWeeks": 0.85,
          "onCriticalPath": false,
          "waitedForResources": false
        },
        {
          "packetId": "SRE-421",
          "startWeek": 17.95,
          "finishWeek": 19.64,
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
      "risk": 0.352,
      "confidence": 0.64,
      "paretoOptimal": false,
      "dominatedBy": [],
      "tags": [],
      "requiresHumanReview": true,
      "reviewReasons": [
        "Plan allocates people to work; final personnel decisions remain human-controlled.",
        "AI implements security-sensitive work; requires explicit human approval."
      ],
      "rejectionReasons": [
        {
          "code": "AI_ON_SECURITY_SENSITIVE",
          "message": "Packet SRE-401 is high-sensitivity and assigned to AI implementation; company policy does not allow this.",
          "bindingConstraint": "AI usage policy (security sensitivity)"
        },
        {
          "code": "AI_ON_SECURITY_SENSITIVE",
          "message": "Packet SRE-402 is high-sensitivity and assigned to AI implementation; company policy does not allow this.",
          "bindingConstraint": "AI usage policy (security sensitivity)"
        },
        {
          "code": "AI_ON_SECURITY_SENSITIVE",
          "message": "Packet SRE-403 is medium-sensitivity and assigned to AI implementation; company policy does not allow this.",
          "bindingConstraint": "AI usage policy (security sensitivity)"
        },
        {
          "code": "AI_ON_SECURITY_SENSITIVE",
          "message": "Packet SRE-404 is medium-sensitivity and assigned to AI implementation; company policy does not allow this.",
          "bindingConstraint": "AI usage policy (security sensitivity)"
        },
        {
          "code": "AI_ON_SECURITY_SENSITIVE",
          "message": "Packet SRE-405 is high-sensitivity and assigned to AI implementation; company policy does not allow this.",
          "bindingConstraint": "AI usage policy (security sensitivity)"
        },
        {
          "code": "AI_ON_SECURITY_SENSITIVE",
          "message": "Packet SRE-406 is high-sensitivity and assigned to AI implementation; company policy does not allow this.",
          "bindingConstraint": "AI usage policy (security sensitivity)"
        },
        {
          "code": "AI_ON_SECURITY_SENSITIVE",
          "message": "Packet SRE-408 is medium-sensitivity and assigned to AI implementation; company policy does not allow this.",
          "bindingConstraint": "AI usage policy (security sensitivity)"
        },
        {
          "code": "AI_ON_SECURITY_SENSITIVE",
          "message": "Packet SRE-411 is medium-sensitivity and assigned to AI implementation; company policy does not allow this.",
          "bindingConstraint": "AI usage policy (security sensitivity)"
        },
        {
          "code": "AI_ON_SECURITY_SENSITIVE",
          "message": "Packet SRE-412 is medium-sensitivity and assigned to AI implementation; company policy does not allow this.",
          "bindingConstraint": "AI usage policy (security sensitivity)"
        },
        {
          "code": "AI_ON_SECURITY_SENSITIVE",
          "message": "Packet SRE-413 is high-sensitivity and assigned to AI implementation; company policy does not allow this.",
          "bindingConstraint": "AI usage policy (security sensitivity)"
        },
        {
          "code": "AI_ON_SECURITY_SENSITIVE",
          "message": "Packet SRE-414 is high-sensitivity and assigned to AI implementation; company policy does not allow this.",
          "bindingConstraint": "AI usage policy (security sensitivity)"
        },
        {
          "code": "AI_ON_SECURITY_SENSITIVE",
          "message": "Packet SRE-416 is medium-sensitivity and assigned to AI implementation; company policy does not allow this.",
          "bindingConstraint": "AI usage policy (security sensitivity)"
        },
        {
          "code": "AI_ON_SECURITY_SENSITIVE",
          "message": "Packet SRE-417 is medium-sensitivity and assigned to AI implementation; company policy does not allow this.",
          "bindingConstraint": "AI usage policy (security sensitivity)"
        },
        {
          "code": "AI_ON_SECURITY_SENSITIVE",
          "message": "Packet SRE-419 is medium-sensitivity and assigned to AI implementation; company policy does not allow this.",
          "bindingConstraint": "AI usage policy (security sensitivity)"
        },
        {
          "code": "AI_ON_SECURITY_SENSITIVE",
          "message": "Packet SRE-420 is medium-sensitivity and assigned to AI implementation; company policy does not allow this.",
          "bindingConstraint": "AI usage policy (security sensitivity)"
        },
        {
          "code": "AI_ON_SECURITY_SENSITIVE",
          "message": "Packet SRE-421 is high-sensitivity and assigned to AI implementation; company policy does not allow this.",
          "bindingConstraint": "AI usage policy (security sensitivity)"
        },
        {
          "code": "AI_ON_SECURITY_SENSITIVE",
          "message": "Packet SRE-422 is medium-sensitivity and assigned to AI implementation; company policy does not allow this.",
          "bindingConstraint": "AI usage policy (security sensitivity)"
        },
        {
          "code": "DEADLINE_EXCEEDED",
          "message": "Expected duration 19.64 weeks exceeds the 11-week deadline.",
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
          "aiSuitability": 0.45,
          "requiredSkills": [
            "Terraform",
            "Infrastructure as Code",
            "CI/CD pipeline configuration",
            "Cloud infrastructure (AWS/GCP/Azure)",
            "Drift detection tooling"
          ],
          "securitySensitivity": "high",
          "blastRadius": "medium",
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
          "aiSuitability": 0.45,
          "requiredSkills": [
            "Kubernetes",
            "cert-manager",
            "TLS/PKI",
            "infrastructure automation",
            "monitoring and alerting",
            "security best practices"
          ],
          "securitySensitivity": "high",
          "blastRadius": "medium",
          "dependencies": []
        },
        {
          "id": "SRE-403",
          "taskRefs": [
            "SRE-403"
          ],
          "category": "docs",
          "effortHours": {
            "optimistic": 12,
            "expected": 18,
            "pessimistic": 27
          },
          "aiSuitability": 0.55,
          "requiredSkills": [
            "technical writing",
            "incident response",
            "warehouse-sync system knowledge",
            "observability/monitoring",
            "operational procedures"
          ],
          "securitySensitivity": "medium",
          "blastRadius": "low",
          "dependencies": []
        },
        {
          "id": "SRE-404",
          "taskRefs": [
            "SRE-404"
          ],
          "category": "infra",
          "effortHours": {
            "optimistic": 32,
            "expected": 48,
            "pessimistic": 72
          },
          "aiSuitability": 0.3,
          "requiredSkills": [
            "SRE/operations",
            "alerting systems (e.g. PagerDuty, Prometheus, Datadog)",
            "SLO/SLI design",
            "burn rate calculations",
            "incident analysis"
          ],
          "securitySensitivity": "medium",
          "blastRadius": "low",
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
          "aiSuitability": 0.3,
          "requiredSkills": [
            "PostgreSQL administration",
            "Database upgrade procedures",
            "Failover orchestration",
            "Shell scripting",
            "Production operations",
            "Incident management"
          ],
          "securitySensitivity": "high",
          "blastRadius": "high",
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
          "aiSuitability": 0.2,
          "requiredSkills": [
            "Kubernetes administration",
            "Cluster upgrade procedures",
            "Infrastructure operations",
            "Workload validation and testing",
            "Zero-downtime deployment strategies",
            "Troubleshooting and rollback procedures"
          ],
          "securitySensitivity": "high",
          "blastRadius": "high",
          "dependencies": [
            "SRE-401"
          ]
        },
        {
          "id": "SRE-407",
          "taskRefs": [
            "SRE-407"
          ],
          "category": "infra",
          "effortHours": {
            "optimistic": 20,
            "expected": 30,
            "pessimistic": 45
          },
          "aiSuitability": 0.75,
          "requiredSkills": [
            "observability/monitoring",
            "dashboard templating",
            "metrics systems (Prometheus/Grafana or similar)",
            "scripting/automation"
          ],
          "securitySensitivity": "low",
          "blastRadius": "low",
          "dependencies": []
        },
        {
          "id": "SRE-408",
          "taskRefs": [
            "SRE-408"
          ],
          "category": "backend",
          "effortHours": {
            "optimistic": 20,
            "expected": 30,
            "pessimistic": 45
          },
          "aiSuitability": 0.65,
          "requiredSkills": [
            "API integration",
            "scheduling/cron",
            "incident management systems",
            "chat platform APIs",
            "data aggregation",
            "error handling and reliability patterns"
          ],
          "securitySensitivity": "medium",
          "blastRadius": "low",
          "dependencies": []
        },
        {
          "id": "SRE-409",
          "taskRefs": [
            "SRE-409"
          ],
          "category": "backend",
          "effortHours": {
            "optimistic": 16,
            "expected": 32,
            "pessimistic": 64
          },
          "aiSuitability": 0.3,
          "requiredSkills": [
            "performance profiling",
            "distributed systems debugging",
            "API monitoring and observability",
            "log analysis",
            "database query optimization",
            "system architecture knowledge"
          ],
          "securitySensitivity": "low",
          "blastRadius": "medium",
          "dependencies": []
        },
        {
          "id": "SRE-410",
          "taskRefs": [
            "SRE-410"
          ],
          "category": "data",
          "effortHours": {
            "optimistic": 20,
            "expected": 30,
            "pessimistic": 45
          },
          "aiSuitability": 0.45,
          "requiredSkills": [
            "data analysis",
            "forecasting",
            "capacity planning",
            "spreadsheet modeling or statistical tools",
            "operations research",
            "business analysis"
          ],
          "securitySensitivity": "low",
          "blastRadius": "high",
          "dependencies": []
        },
        {
          "id": "SRE-411",
          "taskRefs": [
            "SRE-411"
          ],
          "category": "infra",
          "effortHours": {
            "optimistic": 20,
            "expected": 30,
            "pessimistic": 45
          },
          "aiSuitability": 0.25,
          "requiredSkills": [
            "chaos engineering",
            "distributed systems",
            "infrastructure operations",
            "observability and monitoring",
            "incident response",
            "system architecture"
          ],
          "securitySensitivity": "medium",
          "blastRadius": "medium",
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
          "aiSuitability": 0.55,
          "requiredSkills": [
            "CI/CD systems",
            "cloud infrastructure",
            "spot instance management",
            "infrastructure automation",
            "cost optimization",
            "monitoring and observability"
          ],
          "securitySensitivity": "medium",
          "blastRadius": "medium",
          "dependencies": []
        },
        {
          "id": "SRE-413",
          "taskRefs": [
            "SRE-413"
          ],
          "category": "infra",
          "effortHours": {
            "optimistic": 32,
            "expected": 48,
            "pessimistic": 72
          },
          "aiSuitability": 0.35,
          "requiredSkills": [
            "cloud infrastructure",
            "workload identity federation",
            "IAM and authentication",
            "service configuration",
            "secrets management",
            "deployment orchestration"
          ],
          "securitySensitivity": "high",
          "blastRadius": "medium",
          "dependencies": []
        },
        {
          "id": "SRE-414",
          "taskRefs": [
            "SRE-414"
          ],
          "category": "infra",
          "effortHours": {
            "optimistic": 12,
            "expected": 18,
            "pessimistic": 27
          },
          "aiSuitability": 0.2,
          "requiredSkills": [
            "database administration",
            "backup and recovery procedures",
            "disaster recovery planning",
            "documentation",
            "compliance processes"
          ],
          "securitySensitivity": "high",
          "blastRadius": "high",
          "dependencies": []
        },
        {
          "id": "SRE-415",
          "taskRefs": [
            "SRE-415"
          ],
          "category": "infra",
          "effortHours": {
            "optimistic": 12,
            "expected": 18,
            "pessimistic": 27
          },
          "aiSuitability": 0.35,
          "requiredSkills": [
            "Kubernetes cluster management",
            "Cloud infrastructure optimization",
            "Autoscaling configuration",
            "Performance monitoring and analysis",
            "Cost analysis"
          ],
          "securitySensitivity": "low",
          "blastRadius": "low",
          "dependencies": []
        },
        {
          "id": "SRE-416",
          "taskRefs": [
            "SRE-416"
          ],
          "category": "infra",
          "effortHours": {
            "optimistic": 12,
            "expected": 18,
            "pessimistic": 27
          },
          "aiSuitability": 0.65,
          "requiredSkills": [
            "log pipeline configuration",
            "observability infrastructure",
            "log filtering/routing",
            "cost optimization",
            "monitoring and metrics"
          ],
          "securitySensitivity": "medium",
          "blastRadius": "low",
          "dependencies": []
        },
        {
          "id": "SRE-417",
          "taskRefs": [
            "SRE-417"
          ],
          "category": "infra",
          "effortHours": {
            "optimistic": 16,
            "expected": 32,
            "pessimistic": 64
          },
          "aiSuitability": 0.35,
          "requiredSkills": [
            "CI/CD pipeline debugging",
            "deployment systems",
            "concurrency and race condition analysis",
            "caching mechanisms",
            "distributed systems locking",
            "observability and monitoring"
          ],
          "securitySensitivity": "medium",
          "blastRadius": "medium",
          "dependencies": []
        },
        {
          "id": "SRE-418",
          "taskRefs": [
            "SRE-418"
          ],
          "category": "data",
          "effortHours": {
            "optimistic": 12,
            "expected": 18,
            "pessimistic": 27
          },
          "aiSuitability": 0.3,
          "requiredSkills": [
            "data governance",
            "service catalog management",
            "metadata management",
            "documentation",
            "process design"
          ],
          "securitySensitivity": "low",
          "blastRadius": "low",
          "dependencies": []
        },
        {
          "id": "SRE-419",
          "taskRefs": [
            "SRE-419"
          ],
          "category": "docs",
          "effortHours": {
            "optimistic": 20,
            "expected": 30,
            "pessimistic": 45
          },
          "aiSuitability": 0.3,
          "requiredSkills": [
            "incident analysis",
            "technical writing",
            "facilitation",
            "root cause analysis",
            "stakeholder communication"
          ],
          "securitySensitivity": "medium",
          "blastRadius": "low",
          "dependencies": []
        },
        {
          "id": "SRE-420",
          "taskRefs": [
            "SRE-420"
          ],
          "category": "infra",
          "effortHours": {
            "optimistic": 32,
            "expected": 48,
            "pessimistic": 72
          },
          "aiSuitability": 0.65,
          "requiredSkills": [
            "DevOps",
            "Shell scripting",
            "Build automation",
            "Dependency management",
            "Documentation"
          ],
          "securitySensitivity": "medium",
          "blastRadius": "low",
          "dependencies": []
        },
        {
          "id": "SRE-421",
          "taskRefs": [
            "SRE-421"
          ],
          "category": "infra",
          "effortHours": {
            "optimistic": 20,
            "expected": 30,
            "pessimistic": 45
          },
          "aiSuitability": 0.45,
          "requiredSkills": [
            "Kubernetes",
            "Network policies",
            "Security engineering",
            "Infrastructure as code",
            "Testing and validation"
          ],
          "securitySensitivity": "high",
          "blastRadius": "high",
          "dependencies": [
            "SRE-406"
          ]
        },
        {
          "id": "SRE-422",
          "taskRefs": [
            "SRE-422"
          ],
          "category": "infra",
          "effortHours": {
            "optimistic": 12,
            "expected": 18,
            "pessimistic": 27
          },
          "aiSuitability": 0.65,
          "requiredSkills": [
            "monitoring and observability",
            "webhook integration",
            "alerting systems",
            "scheduling/cron",
            "synthetic monitoring tools",
            "logging infrastructure"
          ],
          "securitySensitivity": "medium",
          "blastRadius": "low",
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
              "optimistic": 3.9759999999999995,
              "expected": 5.9639999999999995,
              "pessimistic": 8.946
            },
            "kind": "code_review"
          }
        ],
        "SRE-402": [
          {
            "resourceRef": "staff-sre-sole-approver-",
            "hours": {
              "optimistic": 3.9759999999999995,
              "expected": 5.9639999999999995,
              "pessimistic": 8.946
            },
            "kind": "code_review"
          }
        ],
        "SRE-403": [
          {
            "resourceRef": "staff-sre-sole-approver-",
            "hours": {
              "optimistic": 1.3649999999999998,
              "expected": 2.0474999999999994,
              "pessimistic": 3.071249999999999
            },
            "kind": "code_review"
          }
        ],
        "SRE-404": [
          {
            "resourceRef": "staff-sre-sole-approver-",
            "hours": {
              "optimistic": 3.9759999999999995,
              "expected": 5.9639999999999995,
              "pessimistic": 8.946
            },
            "kind": "code_review"
          }
        ],
        "SRE-405": [
          {
            "resourceRef": "staff-sre-sole-approver-",
            "hours": {
              "optimistic": 3.9759999999999995,
              "expected": 5.9639999999999995,
              "pessimistic": 8.946
            },
            "kind": "code_review"
          }
        ],
        "SRE-406": [
          {
            "resourceRef": "staff-sre-sole-approver-",
            "hours": {
              "optimistic": 4.144,
              "expected": 6.216,
              "pessimistic": 9.324
            },
            "kind": "code_review"
          }
        ],
        "SRE-407": [
          {
            "resourceRef": "staff-sre-sole-approver-",
            "hours": {
              "optimistic": 1.75,
              "expected": 2.625,
              "pessimistic": 3.9374999999999996
            },
            "kind": "code_review"
          }
        ],
        "SRE-408": [
          {
            "resourceRef": "staff-sre-sole-approver-",
            "hours": {
              "optimistic": 2.17,
              "expected": 3.255,
              "pessimistic": 4.8825
            },
            "kind": "code_review"
          }
        ],
        "SRE-409": [
          {
            "resourceRef": "staff-sre-sole-approver-",
            "hours": {
              "optimistic": 1.9879999999999998,
              "expected": 3.9759999999999995,
              "pessimistic": 7.951999999999999
            },
            "kind": "code_review"
          }
        ],
        "SRE-410": [
          {
            "resourceRef": "staff-sre-sole-approver-",
            "hours": {
              "optimistic": 2.2749999999999995,
              "expected": 3.412499999999999,
              "pessimistic": 5.118749999999999
            },
            "kind": "code_review"
          }
        ],
        "SRE-411": [
          {
            "resourceRef": "staff-sre-sole-approver-",
            "hours": {
              "optimistic": 2.485,
              "expected": 3.7274999999999996,
              "pessimistic": 5.59125
            },
            "kind": "code_review"
          }
        ],
        "SRE-412": [
          {
            "resourceRef": "staff-sre-sole-approver-",
            "hours": {
              "optimistic": 2.2749999999999995,
              "expected": 3.412499999999999,
              "pessimistic": 5.118749999999999
            },
            "kind": "code_review"
          }
        ],
        "SRE-413": [
          {
            "resourceRef": "staff-sre-sole-approver-",
            "hours": {
              "optimistic": 3.9759999999999995,
              "expected": 5.9639999999999995,
              "pessimistic": 8.946
            },
            "kind": "code_review"
          }
        ],
        "SRE-414": [
          {
            "resourceRef": "staff-sre-sole-approver-",
            "hours": {
              "optimistic": 1.4279999999999997,
              "expected": 2.1419999999999995,
              "pessimistic": 3.2129999999999996
            },
            "kind": "code_review"
          }
        ],
        "SRE-415": [
          {
            "resourceRef": "staff-sre-sole-approver-",
            "hours": {
              "optimistic": 1.4909999999999999,
              "expected": 2.2365,
              "pessimistic": 3.3547499999999997
            },
            "kind": "code_review"
          }
        ],
        "SRE-416": [
          {
            "resourceRef": "staff-sre-sole-approver-",
            "hours": {
              "optimistic": 1.3649999999999998,
              "expected": 2.0474999999999994,
              "pessimistic": 3.071249999999999
            },
            "kind": "code_review"
          }
        ],
        "SRE-417": [
          {
            "resourceRef": "staff-sre-sole-approver-",
            "hours": {
              "optimistic": 1.9879999999999998,
              "expected": 3.9759999999999995,
              "pessimistic": 7.951999999999999
            },
            "kind": "code_review"
          }
        ],
        "SRE-418": [
          {
            "resourceRef": "staff-sre-sole-approver-",
            "hours": {
              "optimistic": 1.302,
              "expected": 1.953,
              "pessimistic": 2.9295
            },
            "kind": "code_review"
          }
        ],
        "SRE-419": [
          {
            "resourceRef": "staff-sre-sole-approver-",
            "hours": {
              "optimistic": 2.17,
              "expected": 3.255,
              "pessimistic": 4.8825
            },
            "kind": "code_review"
          }
        ],
        "SRE-420": [
          {
            "resourceRef": "staff-sre-sole-approver-",
            "hours": {
              "optimistic": 3.6399999999999992,
              "expected": 5.459999999999999,
              "pessimistic": 8.189999999999998
            },
            "kind": "code_review"
          }
        ],
        "SRE-421": [
          {
            "resourceRef": "staff-sre-sole-approver-",
            "hours": {
              "optimistic": 2.485,
              "expected": 3.7274999999999996,
              "pessimistic": 5.59125
            },
            "kind": "code_review"
          }
        ],
        "SRE-422": [
          {
            "resourceRef": "staff-sre-sole-approver-",
            "hours": {
              "optimistic": 1.302,
              "expected": 1.953,
              "pessimistic": 2.9295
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
          "optimistic": 6660.36,
          "expected": 11933.95,
          "pessimistic": 21753.56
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
          "optimistic": 307.13,
          "expected": 471.49,
          "pessimistic": 728.66
        },
        "rework": {
          "optimistic": 1273.71,
          "expected": 2306.93,
          "pessimistic": 4192.02
        },
        "total": {
          "optimistic": 31828.4,
          "expected": 57433.37,
          "pessimistic": 104304.24
        },
        "assumptions": [
          "Coordination overhead: k=0.05 across 4 people at avg $113/h."
        ],
        "warnings": []
      },
      "durationWeeks": {
        "optimistic": 9.1,
        "expected": 13.97,
        "pessimistic": 21.59
      },
      "schedule": [
        {
          "packetId": "SRE-401",
          "startWeek": 0,
          "finishWeek": 1.39,
          "slackWeeks": 4.2,
          "onCriticalPath": false,
          "waitedForResources": false
        },
        {
          "packetId": "SRE-402",
          "startWeek": 0.44,
          "finishWeek": 2.33,
          "slackWeeks": 11.64,
          "onCriticalPath": false,
          "waitedForResources": true
        },
        {
          "packetId": "SRE-403",
          "startWeek": 0.88,
          "finishWeek": 2.66,
          "slackWeeks": 11.31,
          "onCriticalPath": false,
          "waitedForResources": true
        },
        {
          "packetId": "SRE-404",
          "startWeek": 1.04,
          "finishWeek": 3.6,
          "slackWeeks": 10.37,
          "onCriticalPath": false,
          "waitedForResources": true
        },
        {
          "packetId": "SRE-405",
          "startWeek": 1.48,
          "finishWeek": 4.55,
          "slackWeeks": 9.42,
          "onCriticalPath": false,
          "waitedForResources": true
        },
        {
          "packetId": "SRE-407",
          "startWeek": 1.92,
          "finishWeek": 4.97,
          "slackWeeks": 1.05,
          "onCriticalPath": false,
          "waitedForResources": true
        },
        {
          "packetId": "SRE-408",
          "startWeek": 2.2,
          "finishWeek": 5.48,
          "slackWeeks": 8.49,
          "onCriticalPath": false,
          "waitedForResources": true
        },
        {
          "packetId": "SRE-409",
          "startWeek": 2.47,
          "finishWeek": 6.12,
          "slackWeeks": 7.85,
          "onCriticalPath": false,
          "waitedForResources": true
        },
        {
          "packetId": "SRE-410",
          "startWeek": 2.76,
          "finishWeek": 6.66,
          "slackWeeks": 7.31,
          "onCriticalPath": false,
          "waitedForResources": true
        },
        {
          "packetId": "SRE-412",
          "startWeek": 3.04,
          "finishWeek": 7.2,
          "slackWeeks": 6.77,
          "onCriticalPath": false,
          "waitedForResources": true
        },
        {
          "packetId": "SRE-413",
          "startWeek": 3.31,
          "finishWeek": 8.15,
          "slackWeeks": 5.82,
          "onCriticalPath": false,
          "waitedForResources": true
        },
        {
          "packetId": "SRE-414",
          "startWeek": 3.75,
          "finishWeek": 8.49,
          "slackWeeks": 5.48,
          "onCriticalPath": false,
          "waitedForResources": true
        },
        {
          "packetId": "SRE-415",
          "startWeek": 3.92,
          "finishWeek": 8.84,
          "slackWeeks": 5.13,
          "onCriticalPath": false,
          "waitedForResources": true
        },
        {
          "packetId": "SRE-416",
          "startWeek": 4.08,
          "finishWeek": 9.17,
          "slackWeeks": 4.8,
          "onCriticalPath": false,
          "waitedForResources": true
        },
        {
          "packetId": "SRE-417",
          "startWeek": 4.25,
          "finishWeek": 9.8,
          "slackWeeks": 4.17,
          "onCriticalPath": false,
          "waitedForResources": true
        },
        {
          "packetId": "SRE-418",
          "startWeek": 4.54,
          "finishWeek": 10.11,
          "slackWeeks": 3.86,
          "onCriticalPath": false,
          "waitedForResources": true
        },
        {
          "packetId": "SRE-419",
          "startWeek": 4.7,
          "finishWeek": 10.62,
          "slackWeeks": 3.35,
          "onCriticalPath": false,
          "waitedForResources": true
        },
        {
          "packetId": "SRE-420",
          "startWeek": 4.98,
          "finishWeek": 11.49,
          "slackWeeks": 2.48,
          "onCriticalPath": false,
          "waitedForResources": true
        },
        {
          "packetId": "SRE-422",
          "startWeek": 5.42,
          "finishWeek": 11.8,
          "slackWeeks": 2.17,
          "onCriticalPath": false,
          "waitedForResources": true
        },
        {
          "packetId": "SRE-406",
          "startWeek": 5.58,
          "finishWeek": 12.79,
          "slackWeeks": 0,
          "onCriticalPath": true,
          "waitedForResources": true
        },
        {
          "packetId": "SRE-411",
          "startWeek": 6.02,
          "finishWeek": 13.38,
          "slackWeeks": 0.59,
          "onCriticalPath": false,
          "waitedForResources": true
        },
        {
          "packetId": "SRE-421",
          "startWeek": 12.79,
          "finishWeek": 13.97,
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
          "message": "Expected duration 13.97 weeks exceeds the 11-week deadline.",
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
          "aiSuitability": 0.45,
          "requiredSkills": [
            "Terraform",
            "Infrastructure as Code",
            "CI/CD pipeline configuration",
            "Cloud infrastructure (AWS/GCP/Azure)",
            "Drift detection tooling"
          ],
          "securitySensitivity": "high",
          "blastRadius": "medium",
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
          "aiSuitability": 0.45,
          "requiredSkills": [
            "Kubernetes",
            "cert-manager",
            "TLS/PKI",
            "infrastructure automation",
            "monitoring and alerting",
            "security best practices"
          ],
          "securitySensitivity": "high",
          "blastRadius": "medium",
          "dependencies": []
        },
        {
          "id": "SRE-403",
          "taskRefs": [
            "SRE-403"
          ],
          "category": "docs",
          "effortHours": {
            "optimistic": 12,
            "expected": 18,
            "pessimistic": 27
          },
          "aiSuitability": 0.55,
          "requiredSkills": [
            "technical writing",
            "incident response",
            "warehouse-sync system knowledge",
            "observability/monitoring",
            "operational procedures"
          ],
          "securitySensitivity": "medium",
          "blastRadius": "low",
          "dependencies": []
        },
        {
          "id": "SRE-404",
          "taskRefs": [
            "SRE-404"
          ],
          "category": "infra",
          "effortHours": {
            "optimistic": 32,
            "expected": 48,
            "pessimistic": 72
          },
          "aiSuitability": 0.3,
          "requiredSkills": [
            "SRE/operations",
            "alerting systems (e.g. PagerDuty, Prometheus, Datadog)",
            "SLO/SLI design",
            "burn rate calculations",
            "incident analysis"
          ],
          "securitySensitivity": "medium",
          "blastRadius": "low",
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
          "aiSuitability": 0.3,
          "requiredSkills": [
            "PostgreSQL administration",
            "Database upgrade procedures",
            "Failover orchestration",
            "Shell scripting",
            "Production operations",
            "Incident management"
          ],
          "securitySensitivity": "high",
          "blastRadius": "high",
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
          "aiSuitability": 0.2,
          "requiredSkills": [
            "Kubernetes administration",
            "Cluster upgrade procedures",
            "Infrastructure operations",
            "Workload validation and testing",
            "Zero-downtime deployment strategies",
            "Troubleshooting and rollback procedures"
          ],
          "securitySensitivity": "high",
          "blastRadius": "high",
          "dependencies": [
            "SRE-401"
          ]
        },
        {
          "id": "SRE-407",
          "taskRefs": [
            "SRE-407"
          ],
          "category": "infra",
          "effortHours": {
            "optimistic": 20,
            "expected": 30,
            "pessimistic": 45
          },
          "aiSuitability": 0.75,
          "requiredSkills": [
            "observability/monitoring",
            "dashboard templating",
            "metrics systems (Prometheus/Grafana or similar)",
            "scripting/automation"
          ],
          "securitySensitivity": "low",
          "blastRadius": "low",
          "dependencies": []
        },
        {
          "id": "SRE-408",
          "taskRefs": [
            "SRE-408"
          ],
          "category": "backend",
          "effortHours": {
            "optimistic": 20,
            "expected": 30,
            "pessimistic": 45
          },
          "aiSuitability": 0.65,
          "requiredSkills": [
            "API integration",
            "scheduling/cron",
            "incident management systems",
            "chat platform APIs",
            "data aggregation",
            "error handling and reliability patterns"
          ],
          "securitySensitivity": "medium",
          "blastRadius": "low",
          "dependencies": []
        },
        {
          "id": "SRE-409",
          "taskRefs": [
            "SRE-409"
          ],
          "category": "backend",
          "effortHours": {
            "optimistic": 16,
            "expected": 32,
            "pessimistic": 64
          },
          "aiSuitability": 0.3,
          "requiredSkills": [
            "performance profiling",
            "distributed systems debugging",
            "API monitoring and observability",
            "log analysis",
            "database query optimization",
            "system architecture knowledge"
          ],
          "securitySensitivity": "low",
          "blastRadius": "medium",
          "dependencies": []
        },
        {
          "id": "SRE-410",
          "taskRefs": [
            "SRE-410"
          ],
          "category": "data",
          "effortHours": {
            "optimistic": 20,
            "expected": 30,
            "pessimistic": 45
          },
          "aiSuitability": 0.45,
          "requiredSkills": [
            "data analysis",
            "forecasting",
            "capacity planning",
            "spreadsheet modeling or statistical tools",
            "operations research",
            "business analysis"
          ],
          "securitySensitivity": "low",
          "blastRadius": "high",
          "dependencies": []
        },
        {
          "id": "SRE-411",
          "taskRefs": [
            "SRE-411"
          ],
          "category": "infra",
          "effortHours": {
            "optimistic": 20,
            "expected": 30,
            "pessimistic": 45
          },
          "aiSuitability": 0.25,
          "requiredSkills": [
            "chaos engineering",
            "distributed systems",
            "infrastructure operations",
            "observability and monitoring",
            "incident response",
            "system architecture"
          ],
          "securitySensitivity": "medium",
          "blastRadius": "medium",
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
          "aiSuitability": 0.55,
          "requiredSkills": [
            "CI/CD systems",
            "cloud infrastructure",
            "spot instance management",
            "infrastructure automation",
            "cost optimization",
            "monitoring and observability"
          ],
          "securitySensitivity": "medium",
          "blastRadius": "medium",
          "dependencies": []
        },
        {
          "id": "SRE-413",
          "taskRefs": [
            "SRE-413"
          ],
          "category": "infra",
          "effortHours": {
            "optimistic": 32,
            "expected": 48,
            "pessimistic": 72
          },
          "aiSuitability": 0.35,
          "requiredSkills": [
            "cloud infrastructure",
            "workload identity federation",
            "IAM and authentication",
            "service configuration",
            "secrets management",
            "deployment orchestration"
          ],
          "securitySensitivity": "high",
          "blastRadius": "medium",
          "dependencies": []
        },
        {
          "id": "SRE-414",
          "taskRefs": [
            "SRE-414"
          ],
          "category": "infra",
          "effortHours": {
            "optimistic": 12,
            "expected": 18,
            "pessimistic": 27
          },
          "aiSuitability": 0.2,
          "requiredSkills": [
            "database administration",
            "backup and recovery procedures",
            "disaster recovery planning",
            "documentation",
            "compliance processes"
          ],
          "securitySensitivity": "high",
          "blastRadius": "high",
          "dependencies": []
        },
        {
          "id": "SRE-415",
          "taskRefs": [
            "SRE-415"
          ],
          "category": "infra",
          "effortHours": {
            "optimistic": 12,
            "expected": 18,
            "pessimistic": 27
          },
          "aiSuitability": 0.35,
          "requiredSkills": [
            "Kubernetes cluster management",
            "Cloud infrastructure optimization",
            "Autoscaling configuration",
            "Performance monitoring and analysis",
            "Cost analysis"
          ],
          "securitySensitivity": "low",
          "blastRadius": "low",
          "dependencies": []
        },
        {
          "id": "SRE-416",
          "taskRefs": [
            "SRE-416"
          ],
          "category": "infra",
          "effortHours": {
            "optimistic": 12,
            "expected": 18,
            "pessimistic": 27
          },
          "aiSuitability": 0.65,
          "requiredSkills": [
            "log pipeline configuration",
            "observability infrastructure",
            "log filtering/routing",
            "cost optimization",
            "monitoring and metrics"
          ],
          "securitySensitivity": "medium",
          "blastRadius": "low",
          "dependencies": []
        },
        {
          "id": "SRE-417",
          "taskRefs": [
            "SRE-417"
          ],
          "category": "infra",
          "effortHours": {
            "optimistic": 16,
            "expected": 32,
            "pessimistic": 64
          },
          "aiSuitability": 0.35,
          "requiredSkills": [
            "CI/CD pipeline debugging",
            "deployment systems",
            "concurrency and race condition analysis",
            "caching mechanisms",
            "distributed systems locking",
            "observability and monitoring"
          ],
          "securitySensitivity": "medium",
          "blastRadius": "medium",
          "dependencies": []
        },
        {
          "id": "SRE-418",
          "taskRefs": [
            "SRE-418"
          ],
          "category": "data",
          "effortHours": {
            "optimistic": 12,
            "expected": 18,
            "pessimistic": 27
          },
          "aiSuitability": 0.3,
          "requiredSkills": [
            "data governance",
            "service catalog management",
            "metadata management",
            "documentation",
            "process design"
          ],
          "securitySensitivity": "low",
          "blastRadius": "low",
          "dependencies": []
        },
        {
          "id": "SRE-419",
          "taskRefs": [
            "SRE-419"
          ],
          "category": "docs",
          "effortHours": {
            "optimistic": 20,
            "expected": 30,
            "pessimistic": 45
          },
          "aiSuitability": 0.3,
          "requiredSkills": [
            "incident analysis",
            "technical writing",
            "facilitation",
            "root cause analysis",
            "stakeholder communication"
          ],
          "securitySensitivity": "medium",
          "blastRadius": "low",
          "dependencies": []
        },
        {
          "id": "SRE-420",
          "taskRefs": [
            "SRE-420"
          ],
          "category": "infra",
          "effortHours": {
            "optimistic": 32,
            "expected": 48,
            "pessimistic": 72
          },
          "aiSuitability": 0.65,
          "requiredSkills": [
            "DevOps",
            "Shell scripting",
            "Build automation",
            "Dependency management",
            "Documentation"
          ],
          "securitySensitivity": "medium",
          "blastRadius": "low",
          "dependencies": []
        },
        {
          "id": "SRE-421",
          "taskRefs": [
            "SRE-421"
          ],
          "category": "infra",
          "effortHours": {
            "optimistic": 20,
            "expected": 30,
            "pessimistic": 45
          },
          "aiSuitability": 0.45,
          "requiredSkills": [
            "Kubernetes",
            "Network policies",
            "Security engineering",
            "Infrastructure as code",
            "Testing and validation"
          ],
          "securitySensitivity": "high",
          "blastRadius": "high",
          "dependencies": [
            "SRE-406"
          ]
        },
        {
          "id": "SRE-422",
          "taskRefs": [
            "SRE-422"
          ],
          "category": "infra",
          "effortHours": {
            "optimistic": 12,
            "expected": 18,
            "pessimistic": 27
          },
          "aiSuitability": 0.65,
          "requiredSkills": [
            "monitoring and observability",
            "webhook integration",
            "alerting systems",
            "scheduling/cron",
            "synthetic monitoring tools",
            "logging infrastructure"
          ],
          "securitySensitivity": "medium",
          "blastRadius": "low",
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
          "resourceRef": "ai-coding-agents",
          "share": 1,
          "executionMode": "ai_generation"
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
          "resourceRef": "ai-coding-agents",
          "share": 1,
          "executionMode": "ai_generation"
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
              "optimistic": 3.9759999999999995,
              "expected": 5.9639999999999995,
              "pessimistic": 8.946
            },
            "kind": "code_review"
          }
        ],
        "SRE-402": [
          {
            "resourceRef": "staff-sre-sole-approver-",
            "hours": {
              "optimistic": 3.9759999999999995,
              "expected": 5.9639999999999995,
              "pessimistic": 8.946
            },
            "kind": "code_review"
          }
        ],
        "SRE-403": [
          {
            "resourceRef": "staff-sre-sole-approver-",
            "hours": {
              "optimistic": 1.3649999999999998,
              "expected": 2.0474999999999994,
              "pessimistic": 4
            },
            "kind": "code_review"
          }
        ],
        "SRE-404": [
          {
            "resourceRef": "staff-sre-sole-approver-",
            "hours": {
              "optimistic": 3.9759999999999995,
              "expected": 5.9639999999999995,
              "pessimistic": 8.946
            },
            "kind": "code_review"
          }
        ],
        "SRE-405": [
          {
            "resourceRef": "staff-sre-sole-approver-",
            "hours": {
              "optimistic": 3.9759999999999995,
              "expected": 5.9639999999999995,
              "pessimistic": 8.946
            },
            "kind": "code_review"
          }
        ],
        "SRE-406": [
          {
            "resourceRef": "staff-sre-sole-approver-",
            "hours": {
              "optimistic": 4.144,
              "expected": 6.216,
              "pessimistic": 9.324
            },
            "kind": "code_review"
          }
        ],
        "SRE-407": [
          {
            "resourceRef": "staff-sre-sole-approver-",
            "hours": {
              "optimistic": 1.75,
              "expected": 2.625,
              "pessimistic": 4
            },
            "kind": "code_review"
          }
        ],
        "SRE-408": [
          {
            "resourceRef": "staff-sre-sole-approver-",
            "hours": {
              "optimistic": 2.17,
              "expected": 3.255,
              "pessimistic": 4.8825
            },
            "kind": "code_review"
          }
        ],
        "SRE-409": [
          {
            "resourceRef": "staff-sre-sole-approver-",
            "hours": {
              "optimistic": 1.9879999999999998,
              "expected": 3.9759999999999995,
              "pessimistic": 7.951999999999999
            },
            "kind": "code_review"
          }
        ],
        "SRE-410": [
          {
            "resourceRef": "staff-sre-sole-approver-",
            "hours": {
              "optimistic": 2.2749999999999995,
              "expected": 3.412499999999999,
              "pessimistic": 5.118749999999999
            },
            "kind": "code_review"
          }
        ],
        "SRE-411": [
          {
            "resourceRef": "staff-sre-sole-approver-",
            "hours": {
              "optimistic": 2.485,
              "expected": 3.7274999999999996,
              "pessimistic": 5.59125
            },
            "kind": "code_review"
          }
        ],
        "SRE-412": [
          {
            "resourceRef": "staff-sre-sole-approver-",
            "hours": {
              "optimistic": 2.2749999999999995,
              "expected": 3.412499999999999,
              "pessimistic": 5.118749999999999
            },
            "kind": "code_review"
          }
        ],
        "SRE-413": [
          {
            "resourceRef": "staff-sre-sole-approver-",
            "hours": {
              "optimistic": 3.9759999999999995,
              "expected": 5.9639999999999995,
              "pessimistic": 8.946
            },
            "kind": "code_review"
          }
        ],
        "SRE-414": [
          {
            "resourceRef": "staff-sre-sole-approver-",
            "hours": {
              "optimistic": 1.4279999999999997,
              "expected": 2.1419999999999995,
              "pessimistic": 3.2129999999999996
            },
            "kind": "code_review"
          }
        ],
        "SRE-415": [
          {
            "resourceRef": "staff-sre-sole-approver-",
            "hours": {
              "optimistic": 1.4909999999999999,
              "expected": 2.2365,
              "pessimistic": 3.3547499999999997
            },
            "kind": "code_review"
          }
        ],
        "SRE-416": [
          {
            "resourceRef": "staff-sre-sole-approver-",
            "hours": {
              "optimistic": 1.3649999999999998,
              "expected": 2.0474999999999994,
              "pessimistic": 4
            },
            "kind": "code_review"
          }
        ],
        "SRE-417": [
          {
            "resourceRef": "staff-sre-sole-approver-",
            "hours": {
              "optimistic": 1.9879999999999998,
              "expected": 3.9759999999999995,
              "pessimistic": 7.951999999999999
            },
            "kind": "code_review"
          }
        ],
        "SRE-418": [
          {
            "resourceRef": "staff-sre-sole-approver-",
            "hours": {
              "optimistic": 1.302,
              "expected": 1.953,
              "pessimistic": 2.9295
            },
            "kind": "code_review"
          }
        ],
        "SRE-419": [
          {
            "resourceRef": "staff-sre-sole-approver-",
            "hours": {
              "optimistic": 2.17,
              "expected": 3.255,
              "pessimistic": 4.8825
            },
            "kind": "code_review"
          }
        ],
        "SRE-420": [
          {
            "resourceRef": "staff-sre-sole-approver-",
            "hours": {
              "optimistic": 3.6399999999999992,
              "expected": 5.459999999999999,
              "pessimistic": 8.189999999999998
            },
            "kind": "code_review"
          }
        ],
        "SRE-421": [
          {
            "resourceRef": "staff-sre-sole-approver-",
            "hours": {
              "optimistic": 2.485,
              "expected": 3.7274999999999996,
              "pessimistic": 5.59125
            },
            "kind": "code_review"
          }
        ],
        "SRE-422": [
          {
            "resourceRef": "staff-sre-sole-approver-",
            "hours": {
              "optimistic": 1.302,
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
          "optimistic": 17136,
          "expected": 31297,
          "pessimistic": 57470
        },
        "ai": {
          "optimistic": 21.88,
          "expected": 32.82,
          "pessimistic": 49.23
        },
        "mentor": {
          "optimistic": 0,
          "expected": 0,
          "pessimistic": 0
        },
        "reviewer": {
          "optimistic": 6660.36,
          "expected": 11940.53,
          "pessimistic": 22246.99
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
          "optimistic": 58.33,
          "expected": 89.33,
          "pessimistic": 139.28
        },
        "rework": {
          "optimistic": 1505.95,
          "expected": 2706.1,
          "pessimistic": 4899.64
        },
        "total": {
          "optimistic": 25382.52,
          "expected": 46065.78,
          "pessimistic": 84805.14
        },
        "assumptions": [
          "AI cost for SRE-403: 30k in / 15k out tokens per effort hour, retry factor 1.16 from model reliability 0.86.",
          "AI cost for SRE-407: 30k in / 15k out tokens per effort hour, retry factor 1.16 from model reliability 0.86.",
          "AI cost for SRE-408: 30k in / 15k out tokens per effort hour, retry factor 1.16 from model reliability 0.86.",
          "AI cost for SRE-412: 30k in / 15k out tokens per effort hour, retry factor 1.16 from model reliability 0.86.",
          "AI cost for SRE-416: 30k in / 15k out tokens per effort hour, retry factor 1.16 from model reliability 0.86.",
          "AI cost for SRE-420: 30k in / 15k out tokens per effort hour, retry factor 1.16 from model reliability 0.86.",
          "AI cost for SRE-422: 30k in / 15k out tokens per effort hour, retry factor 1.16 from model reliability 0.86.",
          "Rework of AI-generated work is priced at the human fix rate (reviewer rate, else fallback), not token rates: humans diagnose and fix agent output.",
          "Coordination overhead: k=0.05 across 2 people at avg $113/h."
        ],
        "warnings": []
      },
      "durationWeeks": {
        "optimistic": 10.37,
        "expected": 15.88,
        "pessimistic": 24.76
      },
      "schedule": [
        {
          "packetId": "SRE-401",
          "startWeek": 0,
          "finishWeek": 2.26,
          "slackWeeks": 9.21,
          "onCriticalPath": false,
          "waitedForResources": false
        },
        {
          "packetId": "SRE-403",
          "startWeek": 0,
          "finishWeek": 3.91,
          "slackWeeks": 11.97,
          "onCriticalPath": false,
          "waitedForResources": false
        },
        {
          "packetId": "SRE-407",
          "startWeek": 0.08,
          "finishWeek": 6.63,
          "slackWeeks": 6.16,
          "onCriticalPath": false,
          "waitedForResources": true
        },
        {
          "packetId": "SRE-408",
          "startWeek": 0.21,
          "finishWeek": 7.15,
          "slackWeeks": 8.72,
          "onCriticalPath": false,
          "waitedForResources": true
        },
        {
          "packetId": "SRE-412",
          "startWeek": 0.34,
          "finishWeek": 8.87,
          "slackWeeks": 7.01,
          "onCriticalPath": false,
          "waitedForResources": true
        },
        {
          "packetId": "SRE-416",
          "startWeek": 0.47,
          "finishWeek": 10.83,
          "slackWeeks": 5.04,
          "onCriticalPath": false,
          "waitedForResources": true
        },
        {
          "packetId": "SRE-420",
          "startWeek": 0.55,
          "finishWeek": 13.16,
          "slackWeeks": 2.72,
          "onCriticalPath": false,
          "waitedForResources": true
        },
        {
          "packetId": "SRE-422",
          "startWeek": 0.76,
          "finishWeek": 13.47,
          "slackWeeks": 2.4,
          "onCriticalPath": false,
          "waitedForResources": true
        },
        {
          "packetId": "SRE-402",
          "startWeek": 1.32,
          "finishWeek": 3.58,
          "slackWeeks": 12.29,
          "onCriticalPath": false,
          "waitedForResources": true
        },
        {
          "packetId": "SRE-404",
          "startWeek": 2.64,
          "finishWeek": 4.9,
          "slackWeeks": 10.98,
          "onCriticalPath": false,
          "waitedForResources": true
        },
        {
          "packetId": "SRE-405",
          "startWeek": 3.95,
          "finishWeek": 6.22,
          "slackWeeks": 9.66,
          "onCriticalPath": false,
          "waitedForResources": true
        },
        {
          "packetId": "SRE-409",
          "startWeek": 5.27,
          "finishWeek": 7.78,
          "slackWeeks": 8.09,
          "onCriticalPath": false,
          "waitedForResources": true
        },
        {
          "packetId": "SRE-410",
          "startWeek": 6.15,
          "finishWeek": 8.32,
          "slackWeeks": 7.55,
          "onCriticalPath": false,
          "waitedForResources": true
        },
        {
          "packetId": "SRE-413",
          "startWeek": 6.97,
          "finishWeek": 9.81,
          "slackWeeks": 6.06,
          "onCriticalPath": false,
          "waitedForResources": true
        },
        {
          "packetId": "SRE-414",
          "startWeek": 8.29,
          "finishWeek": 10.15,
          "slackWeeks": 5.72,
          "onCriticalPath": false,
          "waitedForResources": true
        },
        {
          "packetId": "SRE-415",
          "startWeek": 8.78,
          "finishWeek": 10.51,
          "slackWeeks": 5.37,
          "onCriticalPath": false,
          "waitedForResources": true
        },
        {
          "packetId": "SRE-417",
          "startWeek": 9.28,
          "finishWeek": 11.46,
          "slackWeeks": 4.41,
          "onCriticalPath": false,
          "waitedForResources": true
        },
        {
          "packetId": "SRE-418",
          "startWeek": 10.16,
          "finishWeek": 11.77,
          "slackWeeks": 4.1,
          "onCriticalPath": false,
          "waitedForResources": true
        },
        {
          "packetId": "SRE-419",
          "startWeek": 10.65,
          "finishWeek": 12.29,
          "slackWeeks": 3.59,
          "onCriticalPath": false,
          "waitedForResources": true
        },
        {
          "packetId": "SRE-406",
          "startWeek": 11.47,
          "finishWeek": 14.46,
          "slackWeeks": 0,
          "onCriticalPath": true,
          "waitedForResources": true
        },
        {
          "packetId": "SRE-411",
          "startWeek": 12.79,
          "finishWeek": 15.05,
          "slackWeeks": 0.82,
          "onCriticalPath": false,
          "waitedForResources": true
        },
        {
          "packetId": "SRE-421",
          "startWeek": 14.46,
          "finishWeek": 15.88,
          "slackWeeks": 0,
          "onCriticalPath": true,
          "waitedForResources": false
        }
      ],
      "criticalPath": [
        "SRE-406",
        "SRE-421"
      ],
      "risk": 0.244,
      "confidence": 0.634,
      "paretoOptimal": false,
      "dominatedBy": [],
      "tags": [],
      "requiresHumanReview": true,
      "reviewReasons": [
        "Plan allocates people to work; final personnel decisions remain human-controlled.",
        "AI implements security-sensitive work; requires explicit human approval."
      ],
      "rejectionReasons": [
        {
          "code": "AI_ON_SECURITY_SENSITIVE",
          "message": "Packet SRE-403 is medium-sensitivity and assigned to AI implementation; company policy does not allow this.",
          "bindingConstraint": "AI usage policy (security sensitivity)"
        },
        {
          "code": "AI_ON_SECURITY_SENSITIVE",
          "message": "Packet SRE-408 is medium-sensitivity and assigned to AI implementation; company policy does not allow this.",
          "bindingConstraint": "AI usage policy (security sensitivity)"
        },
        {
          "code": "AI_ON_SECURITY_SENSITIVE",
          "message": "Packet SRE-412 is medium-sensitivity and assigned to AI implementation; company policy does not allow this.",
          "bindingConstraint": "AI usage policy (security sensitivity)"
        },
        {
          "code": "AI_ON_SECURITY_SENSITIVE",
          "message": "Packet SRE-416 is medium-sensitivity and assigned to AI implementation; company policy does not allow this.",
          "bindingConstraint": "AI usage policy (security sensitivity)"
        },
        {
          "code": "AI_ON_SECURITY_SENSITIVE",
          "message": "Packet SRE-420 is medium-sensitivity and assigned to AI implementation; company policy does not allow this.",
          "bindingConstraint": "AI usage policy (security sensitivity)"
        },
        {
          "code": "AI_ON_SECURITY_SENSITIVE",
          "message": "Packet SRE-422 is medium-sensitivity and assigned to AI implementation; company policy does not allow this.",
          "bindingConstraint": "AI usage policy (security sensitivity)"
        },
        {
          "code": "DEADLINE_EXCEEDED",
          "message": "Expected duration 15.88 weeks exceeds the 11-week deadline.",
          "bindingConstraint": "deadline"
        }
      ],
      "warnings": [
        "Timeline includes resource waits: some packets are delayed by resource contention, not dependencies."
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
          "aiSuitability": 0.45,
          "requiredSkills": [
            "Terraform",
            "Infrastructure as Code",
            "CI/CD pipeline configuration",
            "Cloud infrastructure (AWS/GCP/Azure)",
            "Drift detection tooling"
          ],
          "securitySensitivity": "high",
          "blastRadius": "medium",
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
          "aiSuitability": 0.45,
          "requiredSkills": [
            "Kubernetes",
            "cert-manager",
            "TLS/PKI",
            "infrastructure automation",
            "monitoring and alerting",
            "security best practices"
          ],
          "securitySensitivity": "high",
          "blastRadius": "medium",
          "dependencies": []
        },
        {
          "id": "SRE-403",
          "taskRefs": [
            "SRE-403"
          ],
          "category": "docs",
          "effortHours": {
            "optimistic": 12,
            "expected": 18,
            "pessimistic": 27
          },
          "aiSuitability": 0.55,
          "requiredSkills": [
            "technical writing",
            "incident response",
            "warehouse-sync system knowledge",
            "observability/monitoring",
            "operational procedures"
          ],
          "securitySensitivity": "medium",
          "blastRadius": "low",
          "dependencies": []
        },
        {
          "id": "SRE-404",
          "taskRefs": [
            "SRE-404"
          ],
          "category": "infra",
          "effortHours": {
            "optimistic": 32,
            "expected": 48,
            "pessimistic": 72
          },
          "aiSuitability": 0.3,
          "requiredSkills": [
            "SRE/operations",
            "alerting systems (e.g. PagerDuty, Prometheus, Datadog)",
            "SLO/SLI design",
            "burn rate calculations",
            "incident analysis"
          ],
          "securitySensitivity": "medium",
          "blastRadius": "low",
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
          "aiSuitability": 0.3,
          "requiredSkills": [
            "PostgreSQL administration",
            "Database upgrade procedures",
            "Failover orchestration",
            "Shell scripting",
            "Production operations",
            "Incident management"
          ],
          "securitySensitivity": "high",
          "blastRadius": "high",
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
          "aiSuitability": 0.2,
          "requiredSkills": [
            "Kubernetes administration",
            "Cluster upgrade procedures",
            "Infrastructure operations",
            "Workload validation and testing",
            "Zero-downtime deployment strategies",
            "Troubleshooting and rollback procedures"
          ],
          "securitySensitivity": "high",
          "blastRadius": "high",
          "dependencies": [
            "SRE-401"
          ]
        },
        {
          "id": "SRE-407",
          "taskRefs": [
            "SRE-407"
          ],
          "category": "infra",
          "effortHours": {
            "optimistic": 20,
            "expected": 30,
            "pessimistic": 45
          },
          "aiSuitability": 0.75,
          "requiredSkills": [
            "observability/monitoring",
            "dashboard templating",
            "metrics systems (Prometheus/Grafana or similar)",
            "scripting/automation"
          ],
          "securitySensitivity": "low",
          "blastRadius": "low",
          "dependencies": []
        },
        {
          "id": "SRE-408",
          "taskRefs": [
            "SRE-408"
          ],
          "category": "backend",
          "effortHours": {
            "optimistic": 20,
            "expected": 30,
            "pessimistic": 45
          },
          "aiSuitability": 0.65,
          "requiredSkills": [
            "API integration",
            "scheduling/cron",
            "incident management systems",
            "chat platform APIs",
            "data aggregation",
            "error handling and reliability patterns"
          ],
          "securitySensitivity": "medium",
          "blastRadius": "low",
          "dependencies": []
        },
        {
          "id": "SRE-409",
          "taskRefs": [
            "SRE-409"
          ],
          "category": "backend",
          "effortHours": {
            "optimistic": 16,
            "expected": 32,
            "pessimistic": 64
          },
          "aiSuitability": 0.3,
          "requiredSkills": [
            "performance profiling",
            "distributed systems debugging",
            "API monitoring and observability",
            "log analysis",
            "database query optimization",
            "system architecture knowledge"
          ],
          "securitySensitivity": "low",
          "blastRadius": "medium",
          "dependencies": []
        },
        {
          "id": "SRE-410",
          "taskRefs": [
            "SRE-410"
          ],
          "category": "data",
          "effortHours": {
            "optimistic": 20,
            "expected": 30,
            "pessimistic": 45
          },
          "aiSuitability": 0.45,
          "requiredSkills": [
            "data analysis",
            "forecasting",
            "capacity planning",
            "spreadsheet modeling or statistical tools",
            "operations research",
            "business analysis"
          ],
          "securitySensitivity": "low",
          "blastRadius": "high",
          "dependencies": []
        },
        {
          "id": "SRE-411",
          "taskRefs": [
            "SRE-411"
          ],
          "category": "infra",
          "effortHours": {
            "optimistic": 20,
            "expected": 30,
            "pessimistic": 45
          },
          "aiSuitability": 0.25,
          "requiredSkills": [
            "chaos engineering",
            "distributed systems",
            "infrastructure operations",
            "observability and monitoring",
            "incident response",
            "system architecture"
          ],
          "securitySensitivity": "medium",
          "blastRadius": "medium",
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
          "aiSuitability": 0.55,
          "requiredSkills": [
            "CI/CD systems",
            "cloud infrastructure",
            "spot instance management",
            "infrastructure automation",
            "cost optimization",
            "monitoring and observability"
          ],
          "securitySensitivity": "medium",
          "blastRadius": "medium",
          "dependencies": []
        },
        {
          "id": "SRE-413",
          "taskRefs": [
            "SRE-413"
          ],
          "category": "infra",
          "effortHours": {
            "optimistic": 32,
            "expected": 48,
            "pessimistic": 72
          },
          "aiSuitability": 0.35,
          "requiredSkills": [
            "cloud infrastructure",
            "workload identity federation",
            "IAM and authentication",
            "service configuration",
            "secrets management",
            "deployment orchestration"
          ],
          "securitySensitivity": "high",
          "blastRadius": "medium",
          "dependencies": []
        },
        {
          "id": "SRE-414",
          "taskRefs": [
            "SRE-414"
          ],
          "category": "infra",
          "effortHours": {
            "optimistic": 12,
            "expected": 18,
            "pessimistic": 27
          },
          "aiSuitability": 0.2,
          "requiredSkills": [
            "database administration",
            "backup and recovery procedures",
            "disaster recovery planning",
            "documentation",
            "compliance processes"
          ],
          "securitySensitivity": "high",
          "blastRadius": "high",
          "dependencies": []
        },
        {
          "id": "SRE-415",
          "taskRefs": [
            "SRE-415"
          ],
          "category": "infra",
          "effortHours": {
            "optimistic": 12,
            "expected": 18,
            "pessimistic": 27
          },
          "aiSuitability": 0.35,
          "requiredSkills": [
            "Kubernetes cluster management",
            "Cloud infrastructure optimization",
            "Autoscaling configuration",
            "Performance monitoring and analysis",
            "Cost analysis"
          ],
          "securitySensitivity": "low",
          "blastRadius": "low",
          "dependencies": []
        },
        {
          "id": "SRE-416",
          "taskRefs": [
            "SRE-416"
          ],
          "category": "infra",
          "effortHours": {
            "optimistic": 12,
            "expected": 18,
            "pessimistic": 27
          },
          "aiSuitability": 0.65,
          "requiredSkills": [
            "log pipeline configuration",
            "observability infrastructure",
            "log filtering/routing",
            "cost optimization",
            "monitoring and metrics"
          ],
          "securitySensitivity": "medium",
          "blastRadius": "low",
          "dependencies": []
        },
        {
          "id": "SRE-417",
          "taskRefs": [
            "SRE-417"
          ],
          "category": "infra",
          "effortHours": {
            "optimistic": 16,
            "expected": 32,
            "pessimistic": 64
          },
          "aiSuitability": 0.35,
          "requiredSkills": [
            "CI/CD pipeline debugging",
            "deployment systems",
            "concurrency and race condition analysis",
            "caching mechanisms",
            "distributed systems locking",
            "observability and monitoring"
          ],
          "securitySensitivity": "medium",
          "blastRadius": "medium",
          "dependencies": []
        },
        {
          "id": "SRE-418",
          "taskRefs": [
            "SRE-418"
          ],
          "category": "data",
          "effortHours": {
            "optimistic": 12,
            "expected": 18,
            "pessimistic": 27
          },
          "aiSuitability": 0.3,
          "requiredSkills": [
            "data governance",
            "service catalog management",
            "metadata management",
            "documentation",
            "process design"
          ],
          "securitySensitivity": "low",
          "blastRadius": "low",
          "dependencies": []
        },
        {
          "id": "SRE-419",
          "taskRefs": [
            "SRE-419"
          ],
          "category": "docs",
          "effortHours": {
            "optimistic": 20,
            "expected": 30,
            "pessimistic": 45
          },
          "aiSuitability": 0.3,
          "requiredSkills": [
            "incident analysis",
            "technical writing",
            "facilitation",
            "root cause analysis",
            "stakeholder communication"
          ],
          "securitySensitivity": "medium",
          "blastRadius": "low",
          "dependencies": []
        },
        {
          "id": "SRE-420",
          "taskRefs": [
            "SRE-420"
          ],
          "category": "infra",
          "effortHours": {
            "optimistic": 32,
            "expected": 48,
            "pessimistic": 72
          },
          "aiSuitability": 0.65,
          "requiredSkills": [
            "DevOps",
            "Shell scripting",
            "Build automation",
            "Dependency management",
            "Documentation"
          ],
          "securitySensitivity": "medium",
          "blastRadius": "low",
          "dependencies": []
        },
        {
          "id": "SRE-421",
          "taskRefs": [
            "SRE-421"
          ],
          "category": "infra",
          "effortHours": {
            "optimistic": 20,
            "expected": 30,
            "pessimistic": 45
          },
          "aiSuitability": 0.45,
          "requiredSkills": [
            "Kubernetes",
            "Network policies",
            "Security engineering",
            "Infrastructure as code",
            "Testing and validation"
          ],
          "securitySensitivity": "high",
          "blastRadius": "high",
          "dependencies": [
            "SRE-406"
          ]
        },
        {
          "id": "SRE-422",
          "taskRefs": [
            "SRE-422"
          ],
          "category": "infra",
          "effortHours": {
            "optimistic": 12,
            "expected": 18,
            "pessimistic": 27
          },
          "aiSuitability": 0.65,
          "requiredSkills": [
            "monitoring and observability",
            "webhook integration",
            "alerting systems",
            "scheduling/cron",
            "synthetic monitoring tools",
            "logging infrastructure"
          ],
          "securitySensitivity": "medium",
          "blastRadius": "low",
          "dependencies": []
        }
      ],
      "assignments": [
        {
          "packetId": "SRE-401",
          "resourceRef": "ai-coding-agents",
          "share": 0.5,
          "executionMode": "ai_generation"
        },
        {
          "packetId": "SRE-401",
          "resourceRef": "platform-engineers",
          "share": 0.5,
          "executionMode": "human"
        },
        {
          "packetId": "SRE-402",
          "resourceRef": "ai-coding-agents",
          "share": 0.5,
          "executionMode": "ai_generation"
        },
        {
          "packetId": "SRE-402",
          "resourceRef": "platform-engineers",
          "share": 0.5,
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
          "share": 0.3,
          "executionMode": "ai_generation"
        },
        {
          "packetId": "SRE-404",
          "resourceRef": "platform-engineers",
          "share": 0.7,
          "executionMode": "human"
        },
        {
          "packetId": "SRE-405",
          "resourceRef": "ai-coding-agents",
          "share": 0.3,
          "executionMode": "ai_generation"
        },
        {
          "packetId": "SRE-405",
          "resourceRef": "platform-engineers",
          "share": 0.7,
          "executionMode": "human"
        },
        {
          "packetId": "SRE-406",
          "resourceRef": "ai-coding-agents",
          "share": 0.2,
          "executionMode": "ai_generation"
        },
        {
          "packetId": "SRE-406",
          "resourceRef": "platform-engineers",
          "share": 0.8,
          "executionMode": "human"
        },
        {
          "packetId": "SRE-407",
          "resourceRef": "ai-coding-agents",
          "share": 0.8,
          "executionMode": "ai_generation"
        },
        {
          "packetId": "SRE-407",
          "resourceRef": "platform-engineers",
          "share": 0.2,
          "executionMode": "human"
        },
        {
          "packetId": "SRE-408",
          "resourceRef": "ai-coding-agents",
          "share": 0.7,
          "executionMode": "ai_generation"
        },
        {
          "packetId": "SRE-408",
          "resourceRef": "platform-engineers",
          "share": 0.3,
          "executionMode": "human"
        },
        {
          "packetId": "SRE-409",
          "resourceRef": "ai-coding-agents",
          "share": 0.3,
          "executionMode": "ai_generation"
        },
        {
          "packetId": "SRE-409",
          "resourceRef": "platform-engineers",
          "share": 0.7,
          "executionMode": "human"
        },
        {
          "packetId": "SRE-410",
          "resourceRef": "ai-coding-agents",
          "share": 0.5,
          "executionMode": "ai_generation"
        },
        {
          "packetId": "SRE-410",
          "resourceRef": "platform-engineers",
          "share": 0.5,
          "executionMode": "human"
        },
        {
          "packetId": "SRE-411",
          "resourceRef": "ai-coding-agents",
          "share": 0.3,
          "executionMode": "ai_generation"
        },
        {
          "packetId": "SRE-411",
          "resourceRef": "platform-engineers",
          "share": 0.7,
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
          "resourceRef": "ai-coding-agents",
          "share": 0.4,
          "executionMode": "ai_generation"
        },
        {
          "packetId": "SRE-413",
          "resourceRef": "platform-engineers",
          "share": 0.6,
          "executionMode": "human"
        },
        {
          "packetId": "SRE-414",
          "resourceRef": "ai-coding-agents",
          "share": 0.2,
          "executionMode": "ai_generation"
        },
        {
          "packetId": "SRE-414",
          "resourceRef": "platform-engineers",
          "share": 0.8,
          "executionMode": "human"
        },
        {
          "packetId": "SRE-415",
          "resourceRef": "ai-coding-agents",
          "share": 0.4,
          "executionMode": "ai_generation"
        },
        {
          "packetId": "SRE-415",
          "resourceRef": "platform-engineers",
          "share": 0.6,
          "executionMode": "human"
        },
        {
          "packetId": "SRE-416",
          "resourceRef": "ai-coding-agents",
          "share": 0.7,
          "executionMode": "ai_generation"
        },
        {
          "packetId": "SRE-416",
          "resourceRef": "platform-engineers",
          "share": 0.3,
          "executionMode": "human"
        },
        {
          "packetId": "SRE-417",
          "resourceRef": "ai-coding-agents",
          "share": 0.4,
          "executionMode": "ai_generation"
        },
        {
          "packetId": "SRE-417",
          "resourceRef": "platform-engineers",
          "share": 0.6,
          "executionMode": "human"
        },
        {
          "packetId": "SRE-418",
          "resourceRef": "ai-coding-agents",
          "share": 0.3,
          "executionMode": "ai_generation"
        },
        {
          "packetId": "SRE-418",
          "resourceRef": "platform-engineers",
          "share": 0.7,
          "executionMode": "human"
        },
        {
          "packetId": "SRE-419",
          "resourceRef": "ai-coding-agents",
          "share": 0.3,
          "executionMode": "ai_generation"
        },
        {
          "packetId": "SRE-419",
          "resourceRef": "platform-engineers",
          "share": 0.7,
          "executionMode": "human"
        },
        {
          "packetId": "SRE-420",
          "resourceRef": "ai-coding-agents",
          "share": 0.7,
          "executionMode": "ai_generation"
        },
        {
          "packetId": "SRE-420",
          "resourceRef": "platform-engineers",
          "share": 0.3,
          "executionMode": "human"
        },
        {
          "packetId": "SRE-421",
          "resourceRef": "ai-coding-agents",
          "share": 0.5,
          "executionMode": "ai_generation"
        },
        {
          "packetId": "SRE-421",
          "resourceRef": "platform-engineers",
          "share": 0.5,
          "executionMode": "human"
        },
        {
          "packetId": "SRE-422",
          "resourceRef": "ai-coding-agents",
          "share": 0.7,
          "executionMode": "ai_generation"
        },
        {
          "packetId": "SRE-422",
          "resourceRef": "platform-engineers",
          "share": 0.3,
          "executionMode": "human"
        }
      ],
      "reviewChains": {
        "SRE-401": [
          {
            "resourceRef": "staff-sre-sole-approver-",
            "hours": {
              "optimistic": 3.9759999999999995,
              "expected": 5.9639999999999995,
              "pessimistic": 8.946
            },
            "kind": "code_review"
          }
        ],
        "SRE-402": [
          {
            "resourceRef": "staff-sre-sole-approver-",
            "hours": {
              "optimistic": 3.9759999999999995,
              "expected": 5.9639999999999995,
              "pessimistic": 8.946
            },
            "kind": "code_review"
          }
        ],
        "SRE-403": [
          {
            "resourceRef": "staff-sre-sole-approver-",
            "hours": {
              "optimistic": 1.3649999999999998,
              "expected": 2.0474999999999994,
              "pessimistic": 4
            },
            "kind": "code_review"
          }
        ],
        "SRE-404": [
          {
            "resourceRef": "staff-sre-sole-approver-",
            "hours": {
              "optimistic": 3.9759999999999995,
              "expected": 5.9639999999999995,
              "pessimistic": 8.946
            },
            "kind": "code_review"
          }
        ],
        "SRE-405": [
          {
            "resourceRef": "staff-sre-sole-approver-",
            "hours": {
              "optimistic": 3.9759999999999995,
              "expected": 5.9639999999999995,
              "pessimistic": 8.946
            },
            "kind": "code_review"
          }
        ],
        "SRE-406": [
          {
            "resourceRef": "staff-sre-sole-approver-",
            "hours": {
              "optimistic": 4.144,
              "expected": 6.216,
              "pessimistic": 9.324
            },
            "kind": "code_review"
          }
        ],
        "SRE-407": [
          {
            "resourceRef": "staff-sre-sole-approver-",
            "hours": {
              "optimistic": 1.75,
              "expected": 2.625,
              "pessimistic": 4
            },
            "kind": "code_review"
          }
        ],
        "SRE-408": [
          {
            "resourceRef": "staff-sre-sole-approver-",
            "hours": {
              "optimistic": 2.17,
              "expected": 3.255,
              "pessimistic": 4.8825
            },
            "kind": "code_review"
          }
        ],
        "SRE-409": [
          {
            "resourceRef": "staff-sre-sole-approver-",
            "hours": {
              "optimistic": 1.9879999999999998,
              "expected": 3.9759999999999995,
              "pessimistic": 7.951999999999999
            },
            "kind": "code_review"
          }
        ],
        "SRE-410": [
          {
            "resourceRef": "staff-sre-sole-approver-",
            "hours": {
              "optimistic": 2.2749999999999995,
              "expected": 3.412499999999999,
              "pessimistic": 5.118749999999999
            },
            "kind": "code_review"
          }
        ],
        "SRE-411": [
          {
            "resourceRef": "staff-sre-sole-approver-",
            "hours": {
              "optimistic": 2.485,
              "expected": 3.7274999999999996,
              "pessimistic": 5.59125
            },
            "kind": "code_review"
          }
        ],
        "SRE-412": [
          {
            "resourceRef": "staff-sre-sole-approver-",
            "hours": {
              "optimistic": 2.2749999999999995,
              "expected": 3.412499999999999,
              "pessimistic": 5.118749999999999
            },
            "kind": "code_review"
          }
        ],
        "SRE-413": [
          {
            "resourceRef": "staff-sre-sole-approver-",
            "hours": {
              "optimistic": 3.9759999999999995,
              "expected": 5.9639999999999995,
              "pessimistic": 8.946
            },
            "kind": "code_review"
          }
        ],
        "SRE-414": [
          {
            "resourceRef": "staff-sre-sole-approver-",
            "hours": {
              "optimistic": 1.4279999999999997,
              "expected": 2.1419999999999995,
              "pessimistic": 4
            },
            "kind": "code_review"
          }
        ],
        "SRE-415": [
          {
            "resourceRef": "staff-sre-sole-approver-",
            "hours": {
              "optimistic": 1.4909999999999999,
              "expected": 2.2365,
              "pessimistic": 4
            },
            "kind": "code_review"
          }
        ],
        "SRE-416": [
          {
            "resourceRef": "staff-sre-sole-approver-",
            "hours": {
              "optimistic": 1.3649999999999998,
              "expected": 2.0474999999999994,
              "pessimistic": 4
            },
            "kind": "code_review"
          }
        ],
        "SRE-417": [
          {
            "resourceRef": "staff-sre-sole-approver-",
            "hours": {
              "optimistic": 1.9879999999999998,
              "expected": 3.9759999999999995,
              "pessimistic": 7.951999999999999
            },
            "kind": "code_review"
          }
        ],
        "SRE-418": [
          {
            "resourceRef": "staff-sre-sole-approver-",
            "hours": {
              "optimistic": 1.302,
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
              "optimistic": 2.17,
              "expected": 3.255,
              "pessimistic": 4.8825
            },
            "kind": "code_review"
          }
        ],
        "SRE-420": [
          {
            "resourceRef": "staff-sre-sole-approver-",
            "hours": {
              "optimistic": 3.6399999999999992,
              "expected": 5.459999999999999,
              "pessimistic": 8.189999999999998
            },
            "kind": "code_review"
          }
        ],
        "SRE-421": [
          {
            "resourceRef": "staff-sre-sole-approver-",
            "hours": {
              "optimistic": 2.485,
              "expected": 3.7274999999999996,
              "pessimistic": 5.59125
            },
            "kind": "code_review"
          }
        ],
        "SRE-422": [
          {
            "resourceRef": "staff-sre-sole-approver-",
            "hours": {
              "optimistic": 1.302,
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
          "optimistic": 12862.08,
          "expected": 23395.4,
          "pessimistic": 42742
        },
        "ai": {
          "optimistic": 36.37,
          "expected": 55.52,
          "pessimistic": 85.19
        },
        "mentor": {
          "optimistic": 0,
          "expected": 0,
          "pessimistic": 0
        },
        "reviewer": {
          "optimistic": 6660.36,
          "expected": 11947.11,
          "pessimistic": 22659.94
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
          "optimistic": 302.4,
          "expected": 464.74,
          "pessimistic": 746.89
        },
        "rework": {
          "optimistic": 1659.81,
          "expected": 2982.19,
          "pessimistic": 5416.59
        },
        "total": {
          "optimistic": 21521.02,
          "expected": 38844.96,
          "pessimistic": 71650.61
        },
        "assumptions": [
          "AI cost for SRE-401: 30k in / 15k out tokens per effort hour, retry factor 1.16 from model reliability 0.86.",
          "AI cost for SRE-402: 30k in / 15k out tokens per effort hour, retry factor 1.16 from model reliability 0.86.",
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
          "AI cost for SRE-413: 30k in / 15k out tokens per effort hour, retry factor 1.16 from model reliability 0.86.",
          "AI cost for SRE-414: 30k in / 15k out tokens per effort hour, retry factor 1.16 from model reliability 0.86.",
          "AI cost for SRE-415: 30k in / 15k out tokens per effort hour, retry factor 1.16 from model reliability 0.86.",
          "AI cost for SRE-416: 30k in / 15k out tokens per effort hour, retry factor 1.16 from model reliability 0.86.",
          "AI cost for SRE-417: 30k in / 15k out tokens per effort hour, retry factor 1.16 from model reliability 0.86.",
          "AI cost for SRE-418: 30k in / 15k out tokens per effort hour, retry factor 1.16 from model reliability 0.86.",
          "AI cost for SRE-419: 30k in / 15k out tokens per effort hour, retry factor 1.16 from model reliability 0.86.",
          "AI cost for SRE-420: 30k in / 15k out tokens per effort hour, retry factor 1.16 from model reliability 0.86.",
          "AI cost for SRE-421: 30k in / 15k out tokens per effort hour, retry factor 1.16 from model reliability 0.86.",
          "AI cost for SRE-422: 30k in / 15k out tokens per effort hour, retry factor 1.16 from model reliability 0.86.",
          "Rework of AI-generated work is priced at the human fix rate (reviewer rate, else fallback), not token rates: humans diagnose and fix agent output.",
          "Coordination overhead: k=0.05 across 4 people at avg $113/h."
        ],
        "warnings": []
      },
      "durationWeeks": {
        "optimistic": 8.96,
        "expected": 13.77,
        "pessimistic": 22.13
      },
      "schedule": [
        {
          "packetId": "SRE-401",
          "startWeek": 0,
          "finishWeek": 1.17,
          "slackWeeks": 2.37,
          "onCriticalPath": false,
          "waitedForResources": false
        },
        {
          "packetId": "SRE-402",
          "startWeek": 0.22,
          "finishWeek": 2.11,
          "slackWeeks": 11.65,
          "onCriticalPath": false,
          "waitedForResources": true
        },
        {
          "packetId": "SRE-403",
          "startWeek": 0.44,
          "finishWeek": 2.44,
          "slackWeeks": 11.33,
          "onCriticalPath": false,
          "waitedForResources": true
        },
        {
          "packetId": "SRE-404",
          "startWeek": 0.53,
          "finishWeek": 3.38,
          "slackWeeks": 10.38,
          "onCriticalPath": false,
          "waitedForResources": true
        },
        {
          "packetId": "SRE-405",
          "startWeek": 0.84,
          "finishWeek": 4.33,
          "slackWeeks": 9.43,
          "onCriticalPath": false,
          "waitedForResources": true
        },
        {
          "packetId": "SRE-407",
          "startWeek": 1.15,
          "finishWeek": 4.75,
          "slackWeeks": 0,
          "onCriticalPath": true,
          "waitedForResources": true
        },
        {
          "packetId": "SRE-408",
          "startWeek": 1.36,
          "finishWeek": 5.26,
          "slackWeeks": 8.5,
          "onCriticalPath": false,
          "waitedForResources": true
        },
        {
          "packetId": "SRE-409",
          "startWeek": 1.54,
          "finishWeek": 5.9,
          "slackWeeks": 7.87,
          "onCriticalPath": false,
          "waitedForResources": true
        },
        {
          "packetId": "SRE-410",
          "startWeek": 1.75,
          "finishWeek": 6.44,
          "slackWeeks": 7.33,
          "onCriticalPath": false,
          "waitedForResources": true
        },
        {
          "packetId": "SRE-412",
          "startWeek": 1.88,
          "finishWeek": 6.98,
          "slackWeeks": 6.79,
          "onCriticalPath": false,
          "waitedForResources": true
        },
        {
          "packetId": "SRE-413",
          "startWeek": 2.04,
          "finishWeek": 7.93,
          "slackWeeks": 5.84,
          "onCriticalPath": false,
          "waitedForResources": true
        },
        {
          "packetId": "SRE-414",
          "startWeek": 2.31,
          "finishWeek": 8.27,
          "slackWeeks": 5.5,
          "onCriticalPath": false,
          "waitedForResources": true
        },
        {
          "packetId": "SRE-415",
          "startWeek": 2.44,
          "finishWeek": 8.62,
          "slackWeeks": 5.14,
          "onCriticalPath": false,
          "waitedForResources": true
        },
        {
          "packetId": "SRE-416",
          "startWeek": 2.54,
          "finishWeek": 8.95,
          "slackWeeks": 4.82,
          "onCriticalPath": false,
          "waitedForResources": true
        },
        {
          "packetId": "SRE-417",
          "startWeek": 2.65,
          "finishWeek": 9.58,
          "slackWeeks": 4.19,
          "onCriticalPath": false,
          "waitedForResources": true
        },
        {
          "packetId": "SRE-418",
          "startWeek": 2.82,
          "finishWeek": 9.89,
          "slackWeeks": 3.87,
          "onCriticalPath": false,
          "waitedForResources": true
        },
        {
          "packetId": "SRE-419",
          "startWeek": 2.94,
          "finishWeek": 10.41,
          "slackWeeks": 3.35,
          "onCriticalPath": false,
          "waitedForResources": true
        },
        {
          "packetId": "SRE-420",
          "startWeek": 3.13,
          "finishWeek": 11.28,
          "slackWeeks": 2.49,
          "onCriticalPath": false,
          "waitedForResources": true
        },
        {
          "packetId": "SRE-422",
          "startWeek": 3.42,
          "finishWeek": 11.6,
          "slackWeeks": 2.17,
          "onCriticalPath": false,
          "waitedForResources": true
        },
        {
          "packetId": "SRE-406",
          "startWeek": 3.53,
          "finishWeek": 12.58,
          "slackWeeks": 0,
          "onCriticalPath": true,
          "waitedForResources": true
        },
        {
          "packetId": "SRE-411",
          "startWeek": 4.75,
          "finishWeek": 13.17,
          "slackWeeks": 0.59,
          "onCriticalPath": false,
          "waitedForResources": false
        },
        {
          "packetId": "SRE-421",
          "startWeek": 12.58,
          "finishWeek": 13.77,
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
      "risk": 0.352,
      "confidence": 0.626,
      "paretoOptimal": false,
      "dominatedBy": [],
      "tags": [],
      "requiresHumanReview": true,
      "reviewReasons": [
        "Plan allocates people to work; final personnel decisions remain human-controlled.",
        "AI implements security-sensitive work; requires explicit human approval."
      ],
      "rejectionReasons": [
        {
          "code": "AI_ON_SECURITY_SENSITIVE",
          "message": "Packet SRE-401 is high-sensitivity and assigned to AI implementation; company policy does not allow this.",
          "bindingConstraint": "AI usage policy (security sensitivity)"
        },
        {
          "code": "AI_ON_SECURITY_SENSITIVE",
          "message": "Packet SRE-402 is high-sensitivity and assigned to AI implementation; company policy does not allow this.",
          "bindingConstraint": "AI usage policy (security sensitivity)"
        },
        {
          "code": "AI_ON_SECURITY_SENSITIVE",
          "message": "Packet SRE-403 is medium-sensitivity and assigned to AI implementation; company policy does not allow this.",
          "bindingConstraint": "AI usage policy (security sensitivity)"
        },
        {
          "code": "AI_ON_SECURITY_SENSITIVE",
          "message": "Packet SRE-404 is medium-sensitivity and assigned to AI implementation; company policy does not allow this.",
          "bindingConstraint": "AI usage policy (security sensitivity)"
        },
        {
          "code": "AI_ON_SECURITY_SENSITIVE",
          "message": "Packet SRE-405 is high-sensitivity and assigned to AI implementation; company policy does not allow this.",
          "bindingConstraint": "AI usage policy (security sensitivity)"
        },
        {
          "code": "AI_ON_SECURITY_SENSITIVE",
          "message": "Packet SRE-406 is high-sensitivity and assigned to AI implementation; company policy does not allow this.",
          "bindingConstraint": "AI usage policy (security sensitivity)"
        },
        {
          "code": "AI_ON_SECURITY_SENSITIVE",
          "message": "Packet SRE-408 is medium-sensitivity and assigned to AI implementation; company policy does not allow this.",
          "bindingConstraint": "AI usage policy (security sensitivity)"
        },
        {
          "code": "AI_ON_SECURITY_SENSITIVE",
          "message": "Packet SRE-411 is medium-sensitivity and assigned to AI implementation; company policy does not allow this.",
          "bindingConstraint": "AI usage policy (security sensitivity)"
        },
        {
          "code": "AI_ON_SECURITY_SENSITIVE",
          "message": "Packet SRE-412 is medium-sensitivity and assigned to AI implementation; company policy does not allow this.",
          "bindingConstraint": "AI usage policy (security sensitivity)"
        },
        {
          "code": "AI_ON_SECURITY_SENSITIVE",
          "message": "Packet SRE-413 is high-sensitivity and assigned to AI implementation; company policy does not allow this.",
          "bindingConstraint": "AI usage policy (security sensitivity)"
        },
        {
          "code": "AI_ON_SECURITY_SENSITIVE",
          "message": "Packet SRE-414 is high-sensitivity and assigned to AI implementation; company policy does not allow this.",
          "bindingConstraint": "AI usage policy (security sensitivity)"
        },
        {
          "code": "AI_ON_SECURITY_SENSITIVE",
          "message": "Packet SRE-416 is medium-sensitivity and assigned to AI implementation; company policy does not allow this.",
          "bindingConstraint": "AI usage policy (security sensitivity)"
        },
        {
          "code": "AI_ON_SECURITY_SENSITIVE",
          "message": "Packet SRE-417 is medium-sensitivity and assigned to AI implementation; company policy does not allow this.",
          "bindingConstraint": "AI usage policy (security sensitivity)"
        },
        {
          "code": "AI_ON_SECURITY_SENSITIVE",
          "message": "Packet SRE-419 is medium-sensitivity and assigned to AI implementation; company policy does not allow this.",
          "bindingConstraint": "AI usage policy (security sensitivity)"
        },
        {
          "code": "AI_ON_SECURITY_SENSITIVE",
          "message": "Packet SRE-420 is medium-sensitivity and assigned to AI implementation; company policy does not allow this.",
          "bindingConstraint": "AI usage policy (security sensitivity)"
        },
        {
          "code": "AI_ON_SECURITY_SENSITIVE",
          "message": "Packet SRE-421 is high-sensitivity and assigned to AI implementation; company policy does not allow this.",
          "bindingConstraint": "AI usage policy (security sensitivity)"
        },
        {
          "code": "AI_ON_SECURITY_SENSITIVE",
          "message": "Packet SRE-422 is medium-sensitivity and assigned to AI implementation; company policy does not allow this.",
          "bindingConstraint": "AI usage policy (security sensitivity)"
        },
        {
          "code": "DEADLINE_EXCEEDED",
          "message": "Expected duration 13.77 weeks exceeds the 11-week deadline.",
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
- SRE-404: What is the specific target metric for 'Highest' priority - is this more urgent than 'High' priority items?
- SRE-409: No story points or time estimate provided - what is the expected effort?
- SRE-417: No story points or time estimate provided - what is the expected effort?
- SRE-401: What is the specific blast radius for infrastructure drift reconciliation?
- SRE-404: Priority is marked as 'Highest' but the schema only supports critical|high|medium|low - should this be 'critical'?
- Multiple items lack explicit security sensitivity ratings - should these be inferred or left as 'none'?
- Multiple items lack explicit blast radius ratings - should these be inferred based on scope?
- Which cloud provider(s) are involved (AWS, GCP, Azure, etc.) ("Terraform modules: converge staging and prod drift", SRE-401)
- What types of resources have drifted (compute, networking, security groups, databases, etc.) ("Terraform modules: converge staging and prod drift", SRE-401)
- Whether the drift is in staging, prod, or both environments ("Terraform modules: converge staging and prod drift", SRE-401)
- Root cause of the drift (manual changes, failed automation, etc.) ("Terraform modules: converge staging and prod drift", SRE-401)
- Current CI/CD tooling in use (GitHub Actions, GitLab CI, Jenkins, etc.) ("Terraform modules: converge staging and prod drift", SRE-401)
- Whether there are existing drift detection tools or this needs to be built from scratch ("Terraform modules: converge staging and prod drift", SRE-401)
- Team ownership and who has context on why resources drifted ("Terraform modules: converge staging and prod drift", SRE-401)
- Whether any drifted resources are security-critical (IAM roles, security groups, encryption settings) ("Terraform modules: converge staging and prod drift", SRE-401)
- Which specific internal services require certificate automation ("Automate certificate rotation for internal services", SRE-402)
- Current certificate authority or issuer being used ("Automate certificate rotation for internal services", SRE-402)
- Desired certificate lifetime for short-lived certs ("Automate certificate rotation for internal services", SRE-402)
- Existing infrastructure platform (Kubernetes cluster details, version) ("Automate certificate rotation for internal services", SRE-402)
- Current monitoring/alerting system to integrate with ("Automate certificate rotation for internal services", SRE-402)
- Number of certificates currently managed manually ("Automate certificate rotation for internal services", SRE-402)
- Rollback strategy if automation fails ("Automate certificate rotation for internal services", SRE-402)
- Whether cert-manager is already present in the environment or needs initial deployment ("Automate certificate rotation for internal services", SRE-402)
- Service mesh or ingress controller dependencies ("Automate certificate rotation for internal services", SRE-402)
- Compliance or audit requirements for certificate management ("Automate certificate rotation for internal services", SRE-402)
- Details of incident INC-2291 (root cause, impact, what went wrong) ("Runbook: warehouse-sync incident response", SRE-403)
- Current state of warehouse-sync documentation (if any exists) ("Runbook: warehouse-sync incident response", SRE-403)
- Specific dashboards currently used for monitoring warehouse-sync ("Runbook: warehouse-sync incident response", SRE-403)
- Existing rollback mechanisms or procedures for the sync pipeline ("Runbook: warehouse-sync incident response", SRE-403)
- Team composition and who should review/approve ("Runbook: warehouse-sync incident response", SRE-403)
- Format or template requirements for the runbook ("Runbook: warehouse-sync incident response", SRE-403)
- Location where runbook should be stored/published ("Runbook: warehouse-sync incident response", SRE-403)
- Confirm whether "Runbook: warehouse-sync incident response" (SRE-403) depends on "INC-2291".
- Which alerting system(s) are in use ("Alert audit: cut pager noise by 50%", SRE-404)
- Definition of 'top services' (how many services, selection criteria) ("Alert audit: cut pager noise by 50%", SRE-404)
- Current baseline pager noise metric (alerts per day/week, or pages sent) ("Alert audit: cut pager noise by 50%", SRE-404)
- Time period for measuring the 50% reduction ("Alert audit: cut pager noise by 50%", SRE-404)
- Existing SLO/SLI definitions for services ("Alert audit: cut pager noise by 50%", SRE-404)
- Criteria for 'appropriately' downgrading alerts ("Alert audit: cut pager noise by 50%", SRE-404)
- Who owns approval for deleting production alerts ("Alert audit: cut pager noise by 50%", SRE-404)
- Whether there are compliance or audit requirements for alert retention ("Alert audit: cut pager noise by 50%", SRE-404)
- Target minor version number ("Postgres minor upgrades across 14 clusters", SRE-405)
- Current version(s) of the 14 clusters ("Postgres minor upgrades across 14 clusters", SRE-405)
- Size and criticality of each cluster ("Postgres minor upgrades across 14 clusters", SRE-405)
- Expected duration of each failover window ("Postgres minor upgrades across 14 clusters", SRE-405)
- Rollback procedure requirements ("Postgres minor upgrades across 14 clusters", SRE-405)
- Whether upgrades can be parallelized or must be sequential ("Postgres minor upgrades across 14 clusters", SRE-405)
- Specific validation criteria for cluster health ("Postgres minor upgrades across 14 clusters", SRE-405)
- On-call or approval requirements for production changes ("Postgres minor upgrades across 14 clusters", SRE-405)
- Current Kubernetes version of the 3 clusters ("Kubernetes 1.31 upgrade (3 clusters)", SRE-406)
- Cluster environment types (production, staging, development) ("Kubernetes 1.31 upgrade (3 clusters)", SRE-406)
- Cluster size and node count ("Kubernetes 1.31 upgrade (3 clusters)", SRE-406)
- Specific workloads running on the clusters ("Kubernetes 1.31 upgrade (3 clusters)", SRE-406)
- Upgrade strategy (rolling, blue-green, in-place) ("Kubernetes 1.31 upgrade (3 clusters)", SRE-406)
- Maintenance window availability or requirement for true zero-downtime ("Kubernetes 1.31 upgrade (3 clusters)", SRE-406)
- Backup and rollback procedures ("Kubernetes 1.31 upgrade (3 clusters)", SRE-406)
- Known breaking changes between current version and 1.31 ("Kubernetes 1.31 upgrade (3 clusters)", SRE-406)
- Testing requirements and validation criteria details ("Kubernetes 1.31 upgrade (3 clusters)", SRE-406)
- Cluster naming or identification ("Kubernetes 1.31 upgrade (3 clusters)", SRE-406)
- Cloud provider or on-premises infrastructure ("Kubernetes 1.31 upgrade (3 clusters)", SRE-406)
- What does 'RED' stand for or what metrics does it include (Rate/Error/Duration is common but not stated) ("Standardize service dashboards from templates", SRE-407)
- Which monitoring/dashboard platform is being used (Grafana, Datadog, CloudWatch, etc.) ("Standardize service dashboards from templates", SRE-407)
- Location or identifier of the 'golden template repo' ("Standardize service dashboards from templates", SRE-407)
- List or identifiers of the 23 services that need dashboards ("Standardize service dashboards from templates", SRE-407)
- Whether automation/scripting is expected or manual generation is acceptable ("Standardize service dashboards from templates", SRE-407)
- What 'accessible' means (permissions, network access, specific user groups) ("Standardize service dashboards from templates", SRE-407)
- Definition of 'functional' for acceptance (what tests or validation is required) ("Standardize service dashboards from templates", SRE-407)
- Confirm whether "Standardize service dashboards from templates" (SRE-407) depends on "golden template repo".
- Which pager/incident management system to integrate with (PagerDuty, Opsgenie, etc.) ("On-call handover automation", SRE-408)
- Which chat platform and channel to post to (Slack, Teams, etc.) ("On-call handover automation", SRE-408)
- What constitutes 'rotation time' - specific schedule or trigger mechanism ("On-call handover automation", SRE-408)
- Format and structure requirements for the handover document ("On-call handover automation", SRE-408)
- Time window for pager history to include (last 24h, last week, since last rotation) ("On-call handover automation", SRE-408)
- Definition of 'open incident notes' - which fields/metadata to extract ("On-call handover automation", SRE-408)
- Authentication and authorization approach for system integrations ("On-call handover automation", SRE-408)
- Failure handling requirements - what happens if automation fails during rotation ("On-call handover automation", SRE-408)
- Whether this replaces existing manual process or augments it ("On-call handover automation", SRE-408)
- Magnitude of the latency spike (baseline vs. spike latency) ("Root-cause the weekly latency spike on the routing API", SRE-409)
- When during the week the spike occurs (specific day/time) ("Root-cause the weekly latency spike on the routing API", SRE-409)
- Duration of each spike ("Root-cause the weekly latency spike on the routing API", SRE-409)
- When the spikes first started occurring ("Root-cause the weekly latency spike on the routing API", SRE-409)
- Current monitoring/observability tools available ("Root-cause the weekly latency spike on the routing API", SRE-409)
- Routing API architecture and dependencies ("Root-cause the weekly latency spike on the routing API", SRE-409)
- Recent changes to the routing API or related systems ("Root-cause the weekly latency spike on the routing API", SRE-409)
- Traffic patterns and load characteristics ("Root-cause the weekly latency spike on the routing API", SRE-409)
- SLA or performance requirements for the routing API ("Root-cause the weekly latency spike on the routing API", SRE-409)
- Scope of investigation (time budget, depth expected) ("Root-cause the weekly latency spike on the routing API", SRE-409)
- What constitutes 'last year's peak data' - specific months, metrics, or data sources ("Capacity model for peak season (Nov-Dec)", SRE-410)
- Definition of 'fleet' - type of vehicles, equipment, or resources being sized ("Capacity model for peak season (Nov-Dec)", SRE-410)
- What variables or constraints should the capacity model include beyond volume growth ("Capacity model for peak season (Nov-Dec)", SRE-410)
- Format or tool requirements for the capacity model ("Capacity model for peak season (Nov-Dec)", SRE-410)
- Who must approve the reservation plan ("Capacity model for peak season (Nov-Dec)", SRE-410)
- What a 'reservation plan' entails - allocation strategy, booking rules, or resource assignment ("Capacity model for peak season (Nov-Dec)", SRE-410)
- Whether there are existing models or templates to build upon ("Capacity model for peak season (Nov-Dec)", SRE-410)
- Service level targets or operational constraints to incorporate ("Capacity model for peak season (Nov-Dec)", SRE-410)
- Budget constraints for fleet expansion ("Capacity model for peak season (Nov-Dec)", SRE-410)
- Which specific components constitute the 'dispatch stack' ("Chaos drill: zone failure for the dispatch stack", SRE-411)
- What cloud provider or infrastructure platform is being used ("Chaos drill: zone failure for the dispatch stack", SRE-411)
- Scope of the zone failure (single zone, multi-zone, specific services) ("Chaos drill: zone failure for the dispatch stack", SRE-411)
- Expected system behavior during zone failure (graceful degradation, failover, etc.) ("Chaos drill: zone failure for the dispatch stack", SRE-411)
- Blast radius constraints or safety requirements for the drill ("Chaos drill: zone failure for the dispatch stack", SRE-411)
- Whether this is a production or non-production environment drill ("Chaos drill: zone failure for the dispatch stack", SRE-411)
- Rollback procedures or abort criteria ("Chaos drill: zone failure for the dispatch stack", SRE-411)
- Stakeholder notification requirements ("Chaos drill: zone failure for the dispatch stack", SRE-411)
- Success criteria beyond observation and documentation ("Chaos drill: zone failure for the dispatch stack", SRE-411)
- Timeline or duration constraints for the drill ("Chaos drill: zone failure for the dispatch stack", SRE-411)
- Confirm whether "Chaos drill: zone failure for the dispatch stack" (SRE-411) depends on "dispatch stack".
- Which CI platform is being used (GitHub Actions, GitLab CI, Jenkins, CircleCI, etc.) ("Migrate CI runners to spot instances with fallback", SRE-412)
- Which cloud provider (AWS, GCP, Azure) ("Migrate CI runners to spot instances with fallback", SRE-412)
- Current CI runner configuration and scale ("Migrate CI runners to spot instances with fallback", SRE-412)
- Acceptable interruption rate or reliability SLA ("Migrate CI runners to spot instances with fallback", SRE-412)
- Budget constraints or target cost savings percentage ("Migrate CI runners to spot instances with fallback", SRE-412)
- Existing monitoring and alerting infrastructure ("Migrate CI runners to spot instances with fallback", SRE-412)
- Whether this affects all pipelines or specific ones ("Migrate CI runners to spot instances with fallback", SRE-412)
- Fallback trigger criteria (immediate, after N retries, time-based) ("Migrate CI runners to spot instances with fallback", SRE-412)
- Current cost baseline for comparison ("Migrate CI runners to spot instances with fallback", SRE-412)
- Which specific 9 services need migration ("Secrets: rotate long-lived cloud keys to workload identity", SRE-413)
- Which cloud provider(s) are involved ("Secrets: rotate long-lived cloud keys to workload identity", SRE-413)
- Current authentication architecture and dependencies ("Secrets: rotate long-lived cloud keys to workload identity", SRE-413)
- Service criticality levels and acceptable maintenance windows ("Secrets: rotate long-lived cloud keys to workload identity", SRE-413)
- Existing workload identity infrastructure availability ("Secrets: rotate long-lived cloud keys to workload identity", SRE-413)
- Rollback procedures and requirements ("Secrets: rotate long-lived cloud keys to workload identity", SRE-413)
- Testing environment availability for validation ("Secrets: rotate long-lived cloud keys to workload identity", SRE-413)
- Monitoring and alerting requirements for authentication failures ("Secrets: rotate long-lived cloud keys to workload identity", SRE-413)
- Which specific order databases are in scope ("Backup restore drill for the order databases", SRE-414)
- What environment the drill should be executed in (production, staging, dedicated DR environment) ("Backup restore drill for the order databases", SRE-414)
- Who must review and approve the drill results ("Backup restore drill for the order databases", SRE-414)
- What documentation format or template is required for compliance ("Backup restore drill for the order databases", SRE-414)
- What constitutes a successful restore (data integrity checks, application connectivity tests, etc.) ("Backup restore drill for the order databases", SRE-414)
- What the remediation process is if the 4h objective is not met ("Backup restore drill for the order databases", SRE-414)
- Whether this drill requires coordination with other teams or scheduled downtime ("Backup restore drill for the order databases", SRE-414)
- Which specific analytics cluster (name, environment, cloud provider) ("Cost: rightsize the analytics cluster", SRE-415)
- Current node pool configuration (number of pools, instance types, current min/max settings) ("Cost: rightsize the analytics cluster", SRE-415)
- Time period and methodology for the 22% utilization measurement ("Cost: rightsize the analytics cluster", SRE-415)
- Peak utilization patterns and variance ("Cost: rightsize the analytics cluster", SRE-415)
- Performance SLAs or acceptable performance thresholds ("Cost: rightsize the analytics cluster", SRE-415)
- Target utilization percentage or cost reduction goal ("Cost: rightsize the analytics cluster", SRE-415)
- Rollback plan or testing strategy ("Cost: rightsize the analytics cluster", SRE-415)
- Approval requirements for infrastructure changes ("Cost: rightsize the analytics cluster", SRE-415)
- Maintenance window or deployment constraints ("Cost: rightsize the analytics cluster", SRE-415)
- Which log pipeline technology/tool is being used (e.g., Fluentd, Logstash, Vector, CloudWatch, Datadog agent) ("Log pipeline: drop debug logs at the edge", SRE-416)
- What 'at the edge' means in this architecture (application hosts, edge proxies, CDN nodes, container sidecars) ("Log pipeline: drop debug logs at the edge", SRE-416)
- Current log volume baseline and target reduction percentage ("Log pipeline: drop debug logs at the edge", SRE-416)
- Definition of 'debug-level logs' in this system (log level field, specific patterns, source services) ("Log pipeline: drop debug logs at the edge", SRE-416)
- Which logs are considered 'critical' and must be preserved ("Log pipeline: drop debug logs at the edge", SRE-416)
- How log volume reduction will be measured (metrics system, time period) ("Log pipeline: drop debug logs at the edge", SRE-416)
- Expected or target cost savings amount ("Log pipeline: drop debug logs at the edge", SRE-416)
- Rollback plan if critical logs are inadvertently dropped ("Log pipeline: drop debug logs at the edge", SRE-416)
- Specific deployment platform or tooling being used ("Fix flaky deploy pipeline on Mondays", SRE-417)
- Current locking mechanism implementation details ("Fix flaky deploy pipeline on Mondays", SRE-417)
- Cache warmup job schedule and trigger conditions ("Fix flaky deploy pipeline on Mondays", SRE-417)
- Why failures are specific to Monday mornings (weekend schedule, batch jobs, traffic patterns) ("Fix flaky deploy pipeline on Mondays", SRE-417)
- Current monitoring and logging infrastructure available for diagnosis ("Fix flaky deploy pipeline on Mondays", SRE-417)
- Definition of 'acceptable level' for deploy success rate ("Fix flaky deploy pipeline on Mondays", SRE-417)
- Number of weeks required for validation ("Fix flaky deploy pipeline on Mondays", SRE-417)
- Rollback plan if fix causes other issues ("Fix flaky deploy pipeline on Mondays", SRE-417)
- Which service catalog system or platform is being used ("Service catalog: ownership metadata completeness", SRE-418)
- Current state: how many services exist and what percentage already have ownership metadata ("Service catalog: ownership metadata completeness", SRE-418)
- Definition of 'complete' ownership metadata beyond the three fields mentioned ("Service catalog: ownership metadata completeness", SRE-418)
- Who is responsible for providing ownership information for each service ("Service catalog: ownership metadata completeness", SRE-418)
- Validation criteria and acceptance thresholds ("Service catalog: ownership metadata completeness", SRE-418)
- Format or schema requirements for metadata fields ("Service catalog: ownership metadata completeness", SRE-418)
- Frequency of metadata maintenance process ("Service catalog: ownership metadata completeness", SRE-418)
- Integration requirements with other systems (CMDB, incident management, etc.) ("Service catalog: ownership metadata completeness", SRE-418)
- Severity or scope of the 5 incidents requiring postmortems ("Incident postmortem backlog (5 outstanding)", SRE-419)
- Which systems or services were affected by the incidents ("Incident postmortem backlog (5 outstanding)", SRE-419)
- Timeline constraints or deadlines for completion ("Incident postmortem backlog (5 outstanding)", SRE-419)
- Stakeholder list or distribution requirements ("Incident postmortem backlog (5 outstanding)", SRE-419)
- Postmortem template or format requirements ("Incident postmortem backlog (5 outstanding)", SRE-419)
- Whether incident data/logs are already collected or need gathering ("Incident postmortem backlog (5 outstanding)", SRE-419)
- Team members who participated in incident response ("Incident postmortem backlog (5 outstanding)", SRE-419)
- Existing action item tracking system or process ("Incident postmortem backlog (5 outstanding)", SRE-419)
- Target operating systems or platforms (Linux, macOS, Windows, containers) ("Developer environment: one-command bootstrap", SRE-420)
- Technology stack and specific dependencies to be installed ("Developer environment: one-command bootstrap", SRE-420)
- Current developer environment setup process or baseline onboarding time ("Developer environment: one-command bootstrap", SRE-420)
- Authentication requirements (package registries, internal repositories, cloud services) ("Developer environment: one-command bootstrap", SRE-420)
- Network environment constraints (proxy, firewall, air-gapped) ("Developer environment: one-command bootstrap", SRE-420)
- Required IDE or editor configurations ("Developer environment: one-command bootstrap", SRE-420)
- Database or service dependencies (local vs remote) ("Developer environment: one-command bootstrap", SRE-420)
- Success criteria for 'reduced onboarding time' (specific target or percentage) ("Developer environment: one-command bootstrap", SRE-420)
- Testing scope (manual testing, automated CI, multiple environments) ("Developer environment: one-command bootstrap", SRE-420)
- Current network architecture and service topology of the payments namespace ("Network policy rollout for the payments namespace", SRE-421)
- List of services within the payments namespace and their communication requirements ("Network policy rollout for the payments namespace", SRE-421)
- Specific ingress and egress rules needed ("Network policy rollout for the payments namespace", SRE-421)
- External dependencies and third-party integrations requiring network access ("Network policy rollout for the payments namespace", SRE-421)
- Existing security policies or compliance requirements ("Network policy rollout for the payments namespace", SRE-421)
- Definition of 'function correctly' - specific test scenarios or validation criteria ("Network policy rollout for the payments namespace", SRE-421)
- Rollout strategy (blue-green, canary, immediate) ("Network policy rollout for the payments namespace", SRE-421)
- Rollback plan if policies break functionality ("Network policy rollout for the payments namespace", SRE-421)
- Monitoring and alerting requirements during rollout ("Network policy rollout for the payments namespace", SRE-421)
- Number and identity of partner webhooks to be monitored ("Nightly synthetic checks for partner webhooks", SRE-422)
- Specific validation criteria for webhook endpoints (what constitutes success/failure) ("Nightly synthetic checks for partner webhooks", SRE-422)
- Existing monitoring/alerting infrastructure and tools in use ("Nightly synthetic checks for partner webhooks", SRE-422)
- Alert destination and escalation policy (who gets notified, how) ("Nightly synthetic checks for partner webhooks", SRE-422)
- Retention requirements for check results and logs ("Nightly synthetic checks for partner webhooks", SRE-422)
- Authentication/authorization requirements for webhook checks ("Nightly synthetic checks for partner webhooks", SRE-422)
- Expected response time thresholds ("Nightly synthetic checks for partner webhooks", SRE-422)
- Definition of 'appropriate alerts' (severity levels, channels) ("Nightly synthetic checks for partner webhooks", SRE-422)
- Whether checks should send actual test payloads or just health checks ("Nightly synthetic checks for partner webhooks", SRE-422)
- Estimate effort for "Root-cause the weekly latency spike on the routing API" (SRE-409).
- Estimate effort for "Fix flaky deploy pipeline on Mondays" (SRE-417).

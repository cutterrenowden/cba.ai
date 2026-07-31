# Planning analysis — SYNTHETIC — Brightpath Payments — Q4 platform quarter

Goal: Land the payouts launch and audit work before Nov 6 without breaching the Q4 budget.
Constraints: budget $520,000, deadline 14 weeks, risk tolerance low.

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
          "ref": "mid-level-product-engineers",
          "label": "Mid-level product engineers",
          "type": "engineer",
          "level": "mid",
          "quantity": 7
        },
        {
          "ref": "senior-platform-engineers",
          "label": "Senior platform engineers",
          "type": "engineer",
          "level": "senior",
          "quantity": 1
        }
      ],
      "packets": [
        {
          "id": "PAY-101",
          "taskRefs": [
            "PAY-101"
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
            "pci",
            "synthetic-fixture"
          ],
          "securitySensitivity": "high",
          "dependencies": []
        },
        {
          "id": "PAY-102",
          "taskRefs": [
            "PAY-102"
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
            "PAY-101"
          ]
        },
        {
          "id": "PAY-103",
          "taskRefs": [
            "PAY-103"
          ],
          "category": "ledger",
          "effortHours": {
            "optimistic": 52,
            "expected": 78,
            "pessimistic": 117
          },
          "aiSuitability": 0.6,
          "requiredSkills": [
            "ledger",
            "synthetic-fixture"
          ],
          "securitySensitivity": "none",
          "dependencies": []
        },
        {
          "id": "PAY-104",
          "taskRefs": [
            "PAY-104"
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
          "dependencies": [
            "PAY-103"
          ]
        },
        {
          "id": "PAY-105",
          "taskRefs": [
            "PAY-105"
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
          "id": "PAY-106",
          "taskRefs": [
            "PAY-106"
          ],
          "category": "risk",
          "effortHours": {
            "optimistic": 52,
            "expected": 78,
            "pessimistic": 117
          },
          "aiSuitability": 0.6,
          "requiredSkills": [
            "risk",
            "synthetic-fixture"
          ],
          "securitySensitivity": "none",
          "dependencies": []
        },
        {
          "id": "PAY-107",
          "taskRefs": [
            "PAY-107"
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
          "dependencies": [
            "PAY-106"
          ]
        },
        {
          "id": "PAY-108",
          "taskRefs": [
            "PAY-108"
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
            "PAY-107"
          ]
        },
        {
          "id": "PAY-109",
          "taskRefs": [
            "PAY-109"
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
          "id": "PAY-110",
          "taskRefs": [
            "PAY-110"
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
          "id": "PAY-111",
          "taskRefs": [
            "PAY-111"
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
          "id": "PAY-112",
          "taskRefs": [
            "PAY-112"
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
          "id": "PAY-113",
          "taskRefs": [
            "PAY-113"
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
          "id": "PAY-114",
          "taskRefs": [
            "PAY-114"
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
          "id": "PAY-115",
          "taskRefs": [
            "PAY-115"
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
          "id": "PAY-116",
          "taskRefs": [
            "PAY-116"
          ],
          "category": "synthetic-fixture",
          "effortHours": {
            "optimistic": 52,
            "expected": 78,
            "pessimistic": 117
          },
          "aiSuitability": 0.6,
          "requiredSkills": [
            "synthetic-fixture"
          ],
          "securitySensitivity": "none",
          "dependencies": []
        },
        {
          "id": "PAY-117",
          "taskRefs": [
            "PAY-117"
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
          "id": "PAY-118",
          "taskRefs": [
            "PAY-118"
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
          "id": "PAY-119",
          "taskRefs": [
            "PAY-119"
          ],
          "category": "risk",
          "effortHours": {
            "optimistic": 52,
            "expected": 78,
            "pessimistic": 117
          },
          "aiSuitability": 0.6,
          "requiredSkills": [
            "risk",
            "synthetic-fixture"
          ],
          "securitySensitivity": "none",
          "dependencies": []
        },
        {
          "id": "PAY-120",
          "taskRefs": [
            "PAY-120"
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
          "dependencies": [
            "PAY-119"
          ]
        },
        {
          "id": "PAY-121",
          "taskRefs": [
            "PAY-121"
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
          "id": "PAY-122",
          "taskRefs": [
            "PAY-122"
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
            "compliance",
            "synthetic-fixture"
          ],
          "securitySensitivity": "high",
          "dependencies": []
        },
        {
          "id": "PAY-123",
          "taskRefs": [
            "PAY-123"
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
          "id": "PAY-124",
          "taskRefs": [
            "PAY-124"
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
          "id": "PAY-125",
          "taskRefs": [
            "PAY-125"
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
          "id": "PAY-126",
          "taskRefs": [
            "PAY-126"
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
          "id": "PAY-127",
          "taskRefs": [
            "PAY-127"
          ],
          "category": "infra",
          "effortHours": {
            "optimistic": 12,
            "expected": 18,
            "pessimistic": 27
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
          "id": "PAY-128",
          "taskRefs": [
            "PAY-128"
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
          "id": "PAY-129",
          "taskRefs": [
            "PAY-129"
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
          "id": "PAY-130",
          "taskRefs": [
            "PAY-130"
          ],
          "category": "risk",
          "effortHours": {
            "optimistic": 32,
            "expected": 48,
            "pessimistic": 72
          },
          "aiSuitability": 0.6,
          "requiredSkills": [
            "risk",
            "synthetic-fixture"
          ],
          "securitySensitivity": "none",
          "dependencies": []
        },
        {
          "id": "PAY-131",
          "taskRefs": [
            "PAY-131"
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
          "id": "PAY-132",
          "taskRefs": [
            "PAY-132"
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
          "id": "PAY-133",
          "taskRefs": [
            "PAY-133"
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
          "id": "PAY-134",
          "taskRefs": [
            "PAY-134"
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
          "dependencies": [
            "PAY-107"
          ]
        }
      ],
      "assignments": [
        {
          "packetId": "PAY-101",
          "resourceRef": "mid-level-product-engineers",
          "share": 1,
          "executionMode": "human"
        },
        {
          "packetId": "PAY-102",
          "resourceRef": "mid-level-product-engineers",
          "share": 1,
          "executionMode": "human"
        },
        {
          "packetId": "PAY-103",
          "resourceRef": "mid-level-product-engineers",
          "share": 1,
          "executionMode": "human"
        },
        {
          "packetId": "PAY-104",
          "resourceRef": "mid-level-product-engineers",
          "share": 1,
          "executionMode": "human"
        },
        {
          "packetId": "PAY-105",
          "resourceRef": "mid-level-product-engineers",
          "share": 1,
          "executionMode": "human"
        },
        {
          "packetId": "PAY-106",
          "resourceRef": "mid-level-product-engineers",
          "share": 1,
          "executionMode": "human"
        },
        {
          "packetId": "PAY-107",
          "resourceRef": "mid-level-product-engineers",
          "share": 1,
          "executionMode": "human"
        },
        {
          "packetId": "PAY-108",
          "resourceRef": "mid-level-product-engineers",
          "share": 1,
          "executionMode": "human"
        },
        {
          "packetId": "PAY-109",
          "resourceRef": "mid-level-product-engineers",
          "share": 1,
          "executionMode": "human"
        },
        {
          "packetId": "PAY-110",
          "resourceRef": "mid-level-product-engineers",
          "share": 1,
          "executionMode": "human"
        },
        {
          "packetId": "PAY-111",
          "resourceRef": "mid-level-product-engineers",
          "share": 1,
          "executionMode": "human"
        },
        {
          "packetId": "PAY-112",
          "resourceRef": "mid-level-product-engineers",
          "share": 1,
          "executionMode": "human"
        },
        {
          "packetId": "PAY-113",
          "resourceRef": "mid-level-product-engineers",
          "share": 1,
          "executionMode": "human"
        },
        {
          "packetId": "PAY-114",
          "resourceRef": "mid-level-product-engineers",
          "share": 1,
          "executionMode": "human"
        },
        {
          "packetId": "PAY-115",
          "resourceRef": "mid-level-product-engineers",
          "share": 1,
          "executionMode": "human"
        },
        {
          "packetId": "PAY-116",
          "resourceRef": "mid-level-product-engineers",
          "share": 1,
          "executionMode": "human"
        },
        {
          "packetId": "PAY-117",
          "resourceRef": "mid-level-product-engineers",
          "share": 1,
          "executionMode": "human"
        },
        {
          "packetId": "PAY-118",
          "resourceRef": "mid-level-product-engineers",
          "share": 1,
          "executionMode": "human"
        },
        {
          "packetId": "PAY-119",
          "resourceRef": "mid-level-product-engineers",
          "share": 1,
          "executionMode": "human"
        },
        {
          "packetId": "PAY-120",
          "resourceRef": "mid-level-product-engineers",
          "share": 1,
          "executionMode": "human"
        },
        {
          "packetId": "PAY-121",
          "resourceRef": "mid-level-product-engineers",
          "share": 1,
          "executionMode": "human"
        },
        {
          "packetId": "PAY-122",
          "resourceRef": "mid-level-product-engineers",
          "share": 1,
          "executionMode": "human"
        },
        {
          "packetId": "PAY-123",
          "resourceRef": "mid-level-product-engineers",
          "share": 1,
          "executionMode": "human"
        },
        {
          "packetId": "PAY-124",
          "resourceRef": "mid-level-product-engineers",
          "share": 1,
          "executionMode": "human"
        },
        {
          "packetId": "PAY-125",
          "resourceRef": "mid-level-product-engineers",
          "share": 1,
          "executionMode": "human"
        },
        {
          "packetId": "PAY-126",
          "resourceRef": "mid-level-product-engineers",
          "share": 1,
          "executionMode": "human"
        },
        {
          "packetId": "PAY-127",
          "resourceRef": "mid-level-product-engineers",
          "share": 1,
          "executionMode": "human"
        },
        {
          "packetId": "PAY-128",
          "resourceRef": "mid-level-product-engineers",
          "share": 1,
          "executionMode": "human"
        },
        {
          "packetId": "PAY-129",
          "resourceRef": "mid-level-product-engineers",
          "share": 1,
          "executionMode": "human"
        },
        {
          "packetId": "PAY-130",
          "resourceRef": "mid-level-product-engineers",
          "share": 1,
          "executionMode": "human"
        },
        {
          "packetId": "PAY-131",
          "resourceRef": "mid-level-product-engineers",
          "share": 1,
          "executionMode": "human"
        },
        {
          "packetId": "PAY-132",
          "resourceRef": "mid-level-product-engineers",
          "share": 1,
          "executionMode": "human"
        },
        {
          "packetId": "PAY-133",
          "resourceRef": "mid-level-product-engineers",
          "share": 1,
          "executionMode": "human"
        },
        {
          "packetId": "PAY-134",
          "resourceRef": "mid-level-product-engineers",
          "share": 1,
          "executionMode": "human"
        }
      ],
      "reviewChains": {
        "PAY-101": [
          {
            "resourceRef": "senior-platform-engineers",
            "hours": {
              "optimistic": 5.2,
              "expected": 7.800000000000001,
              "pessimistic": 11.700000000000001
            },
            "kind": "code_review"
          }
        ],
        "PAY-102": [
          {
            "resourceRef": "senior-platform-engineers",
            "hours": {
              "optimistic": 3.2,
              "expected": 4.800000000000001,
              "pessimistic": 7.2
            },
            "kind": "code_review"
          }
        ],
        "PAY-103": [
          {
            "resourceRef": "senior-platform-engineers",
            "hours": {
              "optimistic": 5.2,
              "expected": 7.800000000000001,
              "pessimistic": 11.700000000000001
            },
            "kind": "code_review"
          }
        ],
        "PAY-104": [
          {
            "resourceRef": "senior-platform-engineers",
            "hours": {
              "optimistic": 3.2,
              "expected": 4.800000000000001,
              "pessimistic": 7.2
            },
            "kind": "code_review"
          }
        ],
        "PAY-105": [
          {
            "resourceRef": "senior-platform-engineers",
            "hours": {
              "optimistic": 1.6,
              "expected": 3.2,
              "pessimistic": 6.4
            },
            "kind": "code_review"
          }
        ],
        "PAY-106": [
          {
            "resourceRef": "senior-platform-engineers",
            "hours": {
              "optimistic": 5.2,
              "expected": 7.800000000000001,
              "pessimistic": 11.700000000000001
            },
            "kind": "code_review"
          }
        ],
        "PAY-107": [
          {
            "resourceRef": "senior-platform-engineers",
            "hours": {
              "optimistic": 3.2,
              "expected": 4.800000000000001,
              "pessimistic": 7.2
            },
            "kind": "code_review"
          }
        ],
        "PAY-108": [
          {
            "resourceRef": "senior-platform-engineers",
            "hours": {
              "optimistic": 2,
              "expected": 3,
              "pessimistic": 4.5
            },
            "kind": "code_review"
          }
        ],
        "PAY-109": [
          {
            "resourceRef": "senior-platform-engineers",
            "hours": {
              "optimistic": 3.2,
              "expected": 4.800000000000001,
              "pessimistic": 7.2
            },
            "kind": "code_review"
          }
        ],
        "PAY-110": [
          {
            "resourceRef": "senior-platform-engineers",
            "hours": {
              "optimistic": 2,
              "expected": 3,
              "pessimistic": 4.5
            },
            "kind": "code_review"
          }
        ],
        "PAY-111": [
          {
            "resourceRef": "senior-platform-engineers",
            "hours": {
              "optimistic": 1.6,
              "expected": 3.2,
              "pessimistic": 6.4
            },
            "kind": "code_review"
          }
        ],
        "PAY-112": [
          {
            "resourceRef": "senior-platform-engineers",
            "hours": {
              "optimistic": 2,
              "expected": 3,
              "pessimistic": 4.5
            },
            "kind": "code_review"
          }
        ],
        "PAY-113": [
          {
            "resourceRef": "senior-platform-engineers",
            "hours": {
              "optimistic": 1.2000000000000002,
              "expected": 1.8,
              "pessimistic": 2.7
            },
            "kind": "code_review"
          }
        ],
        "PAY-114": [
          {
            "resourceRef": "senior-platform-engineers",
            "hours": {
              "optimistic": 2,
              "expected": 3,
              "pessimistic": 4.5
            },
            "kind": "code_review"
          }
        ],
        "PAY-115": [
          {
            "resourceRef": "senior-platform-engineers",
            "hours": {
              "optimistic": 3.2,
              "expected": 4.800000000000001,
              "pessimistic": 7.2
            },
            "kind": "code_review"
          }
        ],
        "PAY-116": [
          {
            "resourceRef": "senior-platform-engineers",
            "hours": {
              "optimistic": 5.2,
              "expected": 7.800000000000001,
              "pessimistic": 11.700000000000001
            },
            "kind": "code_review"
          }
        ],
        "PAY-117": [
          {
            "resourceRef": "senior-platform-engineers",
            "hours": {
              "optimistic": 1.2000000000000002,
              "expected": 1.8,
              "pessimistic": 2.7
            },
            "kind": "code_review"
          }
        ],
        "PAY-118": [
          {
            "resourceRef": "senior-platform-engineers",
            "hours": {
              "optimistic": 2,
              "expected": 3,
              "pessimistic": 4.5
            },
            "kind": "code_review"
          }
        ],
        "PAY-119": [
          {
            "resourceRef": "senior-platform-engineers",
            "hours": {
              "optimistic": 5.2,
              "expected": 7.800000000000001,
              "pessimistic": 11.700000000000001
            },
            "kind": "code_review"
          }
        ],
        "PAY-120": [
          {
            "resourceRef": "senior-platform-engineers",
            "hours": {
              "optimistic": 3.2,
              "expected": 4.800000000000001,
              "pessimistic": 7.2
            },
            "kind": "code_review"
          }
        ],
        "PAY-121": [
          {
            "resourceRef": "senior-platform-engineers",
            "hours": {
              "optimistic": 1.6,
              "expected": 3.2,
              "pessimistic": 6.4
            },
            "kind": "code_review"
          }
        ],
        "PAY-122": [
          {
            "resourceRef": "senior-platform-engineers",
            "hours": {
              "optimistic": 2,
              "expected": 3,
              "pessimistic": 4.5
            },
            "kind": "code_review"
          }
        ],
        "PAY-123": [
          {
            "resourceRef": "senior-platform-engineers",
            "hours": {
              "optimistic": 2,
              "expected": 3,
              "pessimistic": 4.5
            },
            "kind": "code_review"
          }
        ],
        "PAY-124": [
          {
            "resourceRef": "senior-platform-engineers",
            "hours": {
              "optimistic": 1.2000000000000002,
              "expected": 1.8,
              "pessimistic": 2.7
            },
            "kind": "code_review"
          }
        ],
        "PAY-125": [
          {
            "resourceRef": "senior-platform-engineers",
            "hours": {
              "optimistic": 2,
              "expected": 3,
              "pessimistic": 4.5
            },
            "kind": "code_review"
          }
        ],
        "PAY-126": [
          {
            "resourceRef": "senior-platform-engineers",
            "hours": {
              "optimistic": 2,
              "expected": 3,
              "pessimistic": 4.5
            },
            "kind": "code_review"
          }
        ],
        "PAY-127": [
          {
            "resourceRef": "senior-platform-engineers",
            "hours": {
              "optimistic": 1.2000000000000002,
              "expected": 1.8,
              "pessimistic": 2.7
            },
            "kind": "code_review"
          }
        ],
        "PAY-128": [
          {
            "resourceRef": "senior-platform-engineers",
            "hours": {
              "optimistic": 3.2,
              "expected": 4.800000000000001,
              "pessimistic": 7.2
            },
            "kind": "code_review"
          }
        ],
        "PAY-129": [
          {
            "resourceRef": "senior-platform-engineers",
            "hours": {
              "optimistic": 1.6,
              "expected": 3.2,
              "pessimistic": 6.4
            },
            "kind": "code_review"
          }
        ],
        "PAY-130": [
          {
            "resourceRef": "senior-platform-engineers",
            "hours": {
              "optimistic": 3.2,
              "expected": 4.800000000000001,
              "pessimistic": 7.2
            },
            "kind": "code_review"
          }
        ],
        "PAY-131": [
          {
            "resourceRef": "senior-platform-engineers",
            "hours": {
              "optimistic": 1.2000000000000002,
              "expected": 1.8,
              "pessimistic": 2.7
            },
            "kind": "code_review"
          }
        ],
        "PAY-132": [
          {
            "resourceRef": "senior-platform-engineers",
            "hours": {
              "optimistic": 2,
              "expected": 3,
              "pessimistic": 4.5
            },
            "kind": "code_review"
          }
        ],
        "PAY-133": [
          {
            "resourceRef": "senior-platform-engineers",
            "hours": {
              "optimistic": 1.2000000000000002,
              "expected": 1.8,
              "pessimistic": 2.7
            },
            "kind": "code_review"
          }
        ],
        "PAY-134": [
          {
            "resourceRef": "senior-platform-engineers",
            "hours": {
              "optimistic": 3.2,
              "expected": 4.800000000000001,
              "pessimistic": 7.2
            },
            "kind": "code_review"
          }
        ]
      },
      "mentorships": [],
      "cost": {
        "labor": {
          "optimistic": 66300,
          "expected": 119504,
          "pessimistic": 214302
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
          "optimistic": 9282,
          "expected": 16296,
          "pessimistic": 29414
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
          "optimistic": 3063.42,
          "expected": 4705.79,
          "pessimistic": 7277.09
        },
        "rework": {
          "optimistic": 2784.6,
          "expected": 5019.17,
          "pessimistic": 9000.68
        },
        "total": {
          "optimistic": 81430.02,
          "expected": 145524.96,
          "pessimistic": 259993.77
        },
        "assumptions": [
          "Coordination overhead: k=0.05 across 8 people at avg $104/h."
        ],
        "warnings": []
      },
      "durationWeeks": {
        "optimistic": 21.04,
        "expected": 32.32,
        "pessimistic": 49.98
      },
      "schedule": [
        {
          "packetId": "PAY-101",
          "startWeek": 0,
          "finishWeek": 2.2,
          "slackWeeks": 2.88,
          "onCriticalPath": false,
          "waitedForResources": false
        },
        {
          "packetId": "PAY-103",
          "startWeek": 0.36,
          "finishWeek": 4.03,
          "slackWeeks": 1.27,
          "onCriticalPath": false,
          "waitedForResources": true
        },
        {
          "packetId": "PAY-105",
          "startWeek": 0.73,
          "finishWeek": 4.79,
          "slackWeeks": 27.53,
          "onCriticalPath": false,
          "waitedForResources": true
        },
        {
          "packetId": "PAY-106",
          "startWeek": 0.88,
          "finishWeek": 6.62,
          "slackWeeks": 0,
          "onCriticalPath": true,
          "waitedForResources": true
        },
        {
          "packetId": "PAY-109",
          "startWeek": 1.24,
          "finishWeek": 7.75,
          "slackWeeks": 24.56,
          "onCriticalPath": false,
          "waitedForResources": true
        },
        {
          "packetId": "PAY-110",
          "startWeek": 1.47,
          "finishWeek": 8.46,
          "slackWeeks": 23.86,
          "onCriticalPath": false,
          "waitedForResources": true
        },
        {
          "packetId": "PAY-111",
          "startWeek": 1.61,
          "finishWeek": 9.21,
          "slackWeeks": 23.11,
          "onCriticalPath": false,
          "waitedForResources": true
        },
        {
          "packetId": "PAY-112",
          "startWeek": 1.76,
          "finishWeek": 9.92,
          "slackWeeks": 22.4,
          "onCriticalPath": false,
          "waitedForResources": true
        },
        {
          "packetId": "PAY-113",
          "startWeek": 1.9,
          "finishWeek": 10.34,
          "slackWeeks": 21.98,
          "onCriticalPath": false,
          "waitedForResources": true
        },
        {
          "packetId": "PAY-114",
          "startWeek": 1.98,
          "finishWeek": 11.05,
          "slackWeeks": 21.27,
          "onCriticalPath": false,
          "waitedForResources": true
        },
        {
          "packetId": "PAY-115",
          "startWeek": 2.12,
          "finishWeek": 12.18,
          "slackWeeks": 20.14,
          "onCriticalPath": false,
          "waitedForResources": true
        },
        {
          "packetId": "PAY-116",
          "startWeek": 2.34,
          "finishWeek": 14.01,
          "slackWeeks": 18.31,
          "onCriticalPath": false,
          "waitedForResources": true
        },
        {
          "packetId": "PAY-117",
          "startWeek": 2.71,
          "finishWeek": 14.43,
          "slackWeeks": 17.88,
          "onCriticalPath": false,
          "waitedForResources": true
        },
        {
          "packetId": "PAY-118",
          "startWeek": 2.79,
          "finishWeek": 15.14,
          "slackWeeks": 17.18,
          "onCriticalPath": false,
          "waitedForResources": true
        },
        {
          "packetId": "PAY-119",
          "startWeek": 2.93,
          "finishWeek": 16.98,
          "slackWeeks": 0,
          "onCriticalPath": true,
          "waitedForResources": true
        },
        {
          "packetId": "PAY-121",
          "startWeek": 3.3,
          "finishWeek": 17.73,
          "slackWeeks": 14.59,
          "onCriticalPath": false,
          "waitedForResources": true
        },
        {
          "packetId": "PAY-122",
          "startWeek": 3.45,
          "finishWeek": 18.43,
          "slackWeeks": 13.88,
          "onCriticalPath": false,
          "waitedForResources": true
        },
        {
          "packetId": "PAY-123",
          "startWeek": 3.59,
          "finishWeek": 19.14,
          "slackWeeks": 13.18,
          "onCriticalPath": false,
          "waitedForResources": true
        },
        {
          "packetId": "PAY-124",
          "startWeek": 3.73,
          "finishWeek": 19.56,
          "slackWeeks": 12.75,
          "onCriticalPath": false,
          "waitedForResources": true
        },
        {
          "packetId": "PAY-125",
          "startWeek": 3.81,
          "finishWeek": 20.27,
          "slackWeeks": 12.05,
          "onCriticalPath": false,
          "waitedForResources": true
        },
        {
          "packetId": "PAY-126",
          "startWeek": 3.95,
          "finishWeek": 20.98,
          "slackWeeks": 11.34,
          "onCriticalPath": false,
          "waitedForResources": true
        },
        {
          "packetId": "PAY-127",
          "startWeek": 4.09,
          "finishWeek": 21.4,
          "slackWeeks": 10.92,
          "onCriticalPath": false,
          "waitedForResources": true
        },
        {
          "packetId": "PAY-128",
          "startWeek": 4.17,
          "finishWeek": 22.53,
          "slackWeeks": 9.79,
          "onCriticalPath": false,
          "waitedForResources": true
        },
        {
          "packetId": "PAY-129",
          "startWeek": 4.4,
          "finishWeek": 23.28,
          "slackWeeks": 9.04,
          "onCriticalPath": false,
          "waitedForResources": true
        },
        {
          "packetId": "PAY-130",
          "startWeek": 4.55,
          "finishWeek": 24.41,
          "slackWeeks": 7.91,
          "onCriticalPath": false,
          "waitedForResources": true
        },
        {
          "packetId": "PAY-131",
          "startWeek": 4.77,
          "finishWeek": 24.83,
          "slackWeeks": 7.48,
          "onCriticalPath": false,
          "waitedForResources": true
        },
        {
          "packetId": "PAY-132",
          "startWeek": 4.86,
          "finishWeek": 25.54,
          "slackWeeks": 6.78,
          "onCriticalPath": false,
          "waitedForResources": true
        },
        {
          "packetId": "PAY-133",
          "startWeek": 5,
          "finishWeek": 25.96,
          "slackWeeks": 6.35,
          "onCriticalPath": false,
          "waitedForResources": true
        },
        {
          "packetId": "PAY-102",
          "startWeek": 5.08,
          "finishWeek": 27.09,
          "slackWeeks": 5.22,
          "onCriticalPath": false,
          "waitedForResources": true
        },
        {
          "packetId": "PAY-104",
          "startWeek": 5.3,
          "finishWeek": 28.22,
          "slackWeeks": 4.09,
          "onCriticalPath": false,
          "waitedForResources": true
        },
        {
          "packetId": "PAY-107",
          "startWeek": 6.62,
          "finishWeek": 29.35,
          "slackWeeks": 0,
          "onCriticalPath": true,
          "waitedForResources": false
        },
        {
          "packetId": "PAY-120",
          "startWeek": 16.98,
          "finishWeek": 30.48,
          "slackWeeks": 1.84,
          "onCriticalPath": false,
          "waitedForResources": false
        },
        {
          "packetId": "PAY-108",
          "startWeek": 29.35,
          "finishWeek": 31.19,
          "slackWeeks": 1.13,
          "onCriticalPath": false,
          "waitedForResources": false
        },
        {
          "packetId": "PAY-134",
          "startWeek": 29.49,
          "finishWeek": 32.32,
          "slackWeeks": 0,
          "onCriticalPath": true,
          "waitedForResources": true
        }
      ],
      "criticalPath": [
        "PAY-106",
        "PAY-119",
        "PAY-107",
        "PAY-134"
      ],
      "risk": 0.084,
      "confidence": 0.646,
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
          "message": "Expected duration 32.32 weeks exceeds the 14-week deadline.",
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
          "ref": "mid-level-product-engineers",
          "label": "Mid-level product engineers",
          "type": "engineer",
          "level": "mid",
          "quantity": 1
        },
        {
          "ref": "senior-platform-engineers",
          "label": "Senior platform engineers",
          "type": "engineer",
          "level": "senior",
          "quantity": 1
        }
      ],
      "packets": [
        {
          "id": "PAY-101",
          "taskRefs": [
            "PAY-101"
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
            "pci",
            "synthetic-fixture"
          ],
          "securitySensitivity": "high",
          "dependencies": []
        },
        {
          "id": "PAY-102",
          "taskRefs": [
            "PAY-102"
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
            "PAY-101"
          ]
        },
        {
          "id": "PAY-103",
          "taskRefs": [
            "PAY-103"
          ],
          "category": "ledger",
          "effortHours": {
            "optimistic": 52,
            "expected": 78,
            "pessimistic": 117
          },
          "aiSuitability": 0.6,
          "requiredSkills": [
            "ledger",
            "synthetic-fixture"
          ],
          "securitySensitivity": "none",
          "dependencies": []
        },
        {
          "id": "PAY-104",
          "taskRefs": [
            "PAY-104"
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
          "dependencies": [
            "PAY-103"
          ]
        },
        {
          "id": "PAY-105",
          "taskRefs": [
            "PAY-105"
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
          "id": "PAY-106",
          "taskRefs": [
            "PAY-106"
          ],
          "category": "risk",
          "effortHours": {
            "optimistic": 52,
            "expected": 78,
            "pessimistic": 117
          },
          "aiSuitability": 0.6,
          "requiredSkills": [
            "risk",
            "synthetic-fixture"
          ],
          "securitySensitivity": "none",
          "dependencies": []
        },
        {
          "id": "PAY-107",
          "taskRefs": [
            "PAY-107"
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
          "dependencies": [
            "PAY-106"
          ]
        },
        {
          "id": "PAY-108",
          "taskRefs": [
            "PAY-108"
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
            "PAY-107"
          ]
        },
        {
          "id": "PAY-109",
          "taskRefs": [
            "PAY-109"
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
          "id": "PAY-110",
          "taskRefs": [
            "PAY-110"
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
          "id": "PAY-111",
          "taskRefs": [
            "PAY-111"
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
          "id": "PAY-112",
          "taskRefs": [
            "PAY-112"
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
          "id": "PAY-113",
          "taskRefs": [
            "PAY-113"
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
          "id": "PAY-114",
          "taskRefs": [
            "PAY-114"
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
          "id": "PAY-115",
          "taskRefs": [
            "PAY-115"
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
          "id": "PAY-116",
          "taskRefs": [
            "PAY-116"
          ],
          "category": "synthetic-fixture",
          "effortHours": {
            "optimistic": 52,
            "expected": 78,
            "pessimistic": 117
          },
          "aiSuitability": 0.6,
          "requiredSkills": [
            "synthetic-fixture"
          ],
          "securitySensitivity": "none",
          "dependencies": []
        },
        {
          "id": "PAY-117",
          "taskRefs": [
            "PAY-117"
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
          "id": "PAY-118",
          "taskRefs": [
            "PAY-118"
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
          "id": "PAY-119",
          "taskRefs": [
            "PAY-119"
          ],
          "category": "risk",
          "effortHours": {
            "optimistic": 52,
            "expected": 78,
            "pessimistic": 117
          },
          "aiSuitability": 0.6,
          "requiredSkills": [
            "risk",
            "synthetic-fixture"
          ],
          "securitySensitivity": "none",
          "dependencies": []
        },
        {
          "id": "PAY-120",
          "taskRefs": [
            "PAY-120"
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
          "dependencies": [
            "PAY-119"
          ]
        },
        {
          "id": "PAY-121",
          "taskRefs": [
            "PAY-121"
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
          "id": "PAY-122",
          "taskRefs": [
            "PAY-122"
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
            "compliance",
            "synthetic-fixture"
          ],
          "securitySensitivity": "high",
          "dependencies": []
        },
        {
          "id": "PAY-123",
          "taskRefs": [
            "PAY-123"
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
          "id": "PAY-124",
          "taskRefs": [
            "PAY-124"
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
          "id": "PAY-125",
          "taskRefs": [
            "PAY-125"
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
          "id": "PAY-126",
          "taskRefs": [
            "PAY-126"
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
          "id": "PAY-127",
          "taskRefs": [
            "PAY-127"
          ],
          "category": "infra",
          "effortHours": {
            "optimistic": 12,
            "expected": 18,
            "pessimistic": 27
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
          "id": "PAY-128",
          "taskRefs": [
            "PAY-128"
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
          "id": "PAY-129",
          "taskRefs": [
            "PAY-129"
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
          "id": "PAY-130",
          "taskRefs": [
            "PAY-130"
          ],
          "category": "risk",
          "effortHours": {
            "optimistic": 32,
            "expected": 48,
            "pessimistic": 72
          },
          "aiSuitability": 0.6,
          "requiredSkills": [
            "risk",
            "synthetic-fixture"
          ],
          "securitySensitivity": "none",
          "dependencies": []
        },
        {
          "id": "PAY-131",
          "taskRefs": [
            "PAY-131"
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
          "id": "PAY-132",
          "taskRefs": [
            "PAY-132"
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
          "id": "PAY-133",
          "taskRefs": [
            "PAY-133"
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
          "id": "PAY-134",
          "taskRefs": [
            "PAY-134"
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
          "dependencies": [
            "PAY-107"
          ]
        }
      ],
      "assignments": [
        {
          "packetId": "PAY-101",
          "resourceRef": "mid-level-product-engineers",
          "share": 1,
          "executionMode": "human"
        },
        {
          "packetId": "PAY-102",
          "resourceRef": "mid-level-product-engineers",
          "share": 1,
          "executionMode": "human"
        },
        {
          "packetId": "PAY-103",
          "resourceRef": "ai-coding-agents",
          "share": 1,
          "executionMode": "ai_generation"
        },
        {
          "packetId": "PAY-104",
          "resourceRef": "ai-coding-agents",
          "share": 1,
          "executionMode": "ai_generation"
        },
        {
          "packetId": "PAY-105",
          "resourceRef": "ai-coding-agents",
          "share": 1,
          "executionMode": "ai_generation"
        },
        {
          "packetId": "PAY-106",
          "resourceRef": "ai-coding-agents",
          "share": 1,
          "executionMode": "ai_generation"
        },
        {
          "packetId": "PAY-107",
          "resourceRef": "ai-coding-agents",
          "share": 1,
          "executionMode": "ai_generation"
        },
        {
          "packetId": "PAY-108",
          "resourceRef": "ai-coding-agents",
          "share": 1,
          "executionMode": "ai_generation"
        },
        {
          "packetId": "PAY-109",
          "resourceRef": "ai-coding-agents",
          "share": 1,
          "executionMode": "ai_generation"
        },
        {
          "packetId": "PAY-110",
          "resourceRef": "ai-coding-agents",
          "share": 1,
          "executionMode": "ai_generation"
        },
        {
          "packetId": "PAY-111",
          "resourceRef": "ai-coding-agents",
          "share": 1,
          "executionMode": "ai_generation"
        },
        {
          "packetId": "PAY-112",
          "resourceRef": "ai-coding-agents",
          "share": 1,
          "executionMode": "ai_generation"
        },
        {
          "packetId": "PAY-113",
          "resourceRef": "ai-coding-agents",
          "share": 1,
          "executionMode": "ai_generation"
        },
        {
          "packetId": "PAY-114",
          "resourceRef": "ai-coding-agents",
          "share": 1,
          "executionMode": "ai_generation"
        },
        {
          "packetId": "PAY-115",
          "resourceRef": "ai-coding-agents",
          "share": 1,
          "executionMode": "ai_generation"
        },
        {
          "packetId": "PAY-116",
          "resourceRef": "ai-coding-agents",
          "share": 1,
          "executionMode": "ai_generation"
        },
        {
          "packetId": "PAY-117",
          "resourceRef": "ai-coding-agents",
          "share": 1,
          "executionMode": "ai_generation"
        },
        {
          "packetId": "PAY-118",
          "resourceRef": "ai-coding-agents",
          "share": 1,
          "executionMode": "ai_generation"
        },
        {
          "packetId": "PAY-119",
          "resourceRef": "ai-coding-agents",
          "share": 1,
          "executionMode": "ai_generation"
        },
        {
          "packetId": "PAY-120",
          "resourceRef": "ai-coding-agents",
          "share": 1,
          "executionMode": "ai_generation"
        },
        {
          "packetId": "PAY-121",
          "resourceRef": "ai-coding-agents",
          "share": 1,
          "executionMode": "ai_generation"
        },
        {
          "packetId": "PAY-122",
          "resourceRef": "mid-level-product-engineers",
          "share": 1,
          "executionMode": "human"
        },
        {
          "packetId": "PAY-123",
          "resourceRef": "ai-coding-agents",
          "share": 1,
          "executionMode": "ai_generation"
        },
        {
          "packetId": "PAY-124",
          "resourceRef": "ai-coding-agents",
          "share": 1,
          "executionMode": "ai_generation"
        },
        {
          "packetId": "PAY-125",
          "resourceRef": "ai-coding-agents",
          "share": 1,
          "executionMode": "ai_generation"
        },
        {
          "packetId": "PAY-126",
          "resourceRef": "ai-coding-agents",
          "share": 1,
          "executionMode": "ai_generation"
        },
        {
          "packetId": "PAY-127",
          "resourceRef": "ai-coding-agents",
          "share": 1,
          "executionMode": "ai_generation"
        },
        {
          "packetId": "PAY-128",
          "resourceRef": "ai-coding-agents",
          "share": 1,
          "executionMode": "ai_generation"
        },
        {
          "packetId": "PAY-129",
          "resourceRef": "ai-coding-agents",
          "share": 1,
          "executionMode": "ai_generation"
        },
        {
          "packetId": "PAY-130",
          "resourceRef": "ai-coding-agents",
          "share": 1,
          "executionMode": "ai_generation"
        },
        {
          "packetId": "PAY-131",
          "resourceRef": "ai-coding-agents",
          "share": 1,
          "executionMode": "ai_generation"
        },
        {
          "packetId": "PAY-132",
          "resourceRef": "ai-coding-agents",
          "share": 1,
          "executionMode": "ai_generation"
        },
        {
          "packetId": "PAY-133",
          "resourceRef": "ai-coding-agents",
          "share": 1,
          "executionMode": "ai_generation"
        },
        {
          "packetId": "PAY-134",
          "resourceRef": "ai-coding-agents",
          "share": 1,
          "executionMode": "ai_generation"
        }
      ],
      "reviewChains": {
        "PAY-101": [
          {
            "resourceRef": "senior-platform-engineers",
            "hours": {
              "optimistic": 5.2,
              "expected": 7.800000000000001,
              "pessimistic": 11.700000000000001
            },
            "kind": "code_review"
          }
        ],
        "PAY-102": [
          {
            "resourceRef": "senior-platform-engineers",
            "hours": {
              "optimistic": 3.2,
              "expected": 4.800000000000001,
              "pessimistic": 7.2
            },
            "kind": "code_review"
          }
        ],
        "PAY-103": [
          {
            "resourceRef": "senior-platform-engineers",
            "hours": {
              "optimistic": 5.2,
              "expected": 7.800000000000001,
              "pessimistic": 11.700000000000001
            },
            "kind": "code_review"
          }
        ],
        "PAY-104": [
          {
            "resourceRef": "senior-platform-engineers",
            "hours": {
              "optimistic": 3.2,
              "expected": 4.800000000000001,
              "pessimistic": 7.2
            },
            "kind": "code_review"
          }
        ],
        "PAY-105": [
          {
            "resourceRef": "senior-platform-engineers",
            "hours": {
              "optimistic": 1.6,
              "expected": 3.2,
              "pessimistic": 6.4
            },
            "kind": "code_review"
          }
        ],
        "PAY-106": [
          {
            "resourceRef": "senior-platform-engineers",
            "hours": {
              "optimistic": 5.2,
              "expected": 7.800000000000001,
              "pessimistic": 11.700000000000001
            },
            "kind": "code_review"
          }
        ],
        "PAY-107": [
          {
            "resourceRef": "senior-platform-engineers",
            "hours": {
              "optimistic": 3.2,
              "expected": 4.800000000000001,
              "pessimistic": 7.2
            },
            "kind": "code_review"
          }
        ],
        "PAY-108": [
          {
            "resourceRef": "senior-platform-engineers",
            "hours": {
              "optimistic": 2,
              "expected": 3,
              "pessimistic": 4.5
            },
            "kind": "code_review"
          }
        ],
        "PAY-109": [
          {
            "resourceRef": "senior-platform-engineers",
            "hours": {
              "optimistic": 3.2,
              "expected": 4.800000000000001,
              "pessimistic": 7.2
            },
            "kind": "code_review"
          }
        ],
        "PAY-110": [
          {
            "resourceRef": "senior-platform-engineers",
            "hours": {
              "optimistic": 2,
              "expected": 3,
              "pessimistic": 4.5
            },
            "kind": "code_review"
          }
        ],
        "PAY-111": [
          {
            "resourceRef": "senior-platform-engineers",
            "hours": {
              "optimistic": 1.6,
              "expected": 3.2,
              "pessimistic": 6.4
            },
            "kind": "code_review"
          }
        ],
        "PAY-112": [
          {
            "resourceRef": "senior-platform-engineers",
            "hours": {
              "optimistic": 2,
              "expected": 3,
              "pessimistic": 4.5
            },
            "kind": "code_review"
          }
        ],
        "PAY-113": [
          {
            "resourceRef": "senior-platform-engineers",
            "hours": {
              "optimistic": 1.2000000000000002,
              "expected": 2,
              "pessimistic": 4
            },
            "kind": "code_review"
          }
        ],
        "PAY-114": [
          {
            "resourceRef": "senior-platform-engineers",
            "hours": {
              "optimistic": 2,
              "expected": 3,
              "pessimistic": 4.5
            },
            "kind": "code_review"
          }
        ],
        "PAY-115": [
          {
            "resourceRef": "senior-platform-engineers",
            "hours": {
              "optimistic": 3.2,
              "expected": 4.800000000000001,
              "pessimistic": 7.2
            },
            "kind": "code_review"
          }
        ],
        "PAY-116": [
          {
            "resourceRef": "senior-platform-engineers",
            "hours": {
              "optimistic": 5.2,
              "expected": 7.800000000000001,
              "pessimistic": 11.700000000000001
            },
            "kind": "code_review"
          }
        ],
        "PAY-117": [
          {
            "resourceRef": "senior-platform-engineers",
            "hours": {
              "optimistic": 1.2000000000000002,
              "expected": 2,
              "pessimistic": 4
            },
            "kind": "code_review"
          }
        ],
        "PAY-118": [
          {
            "resourceRef": "senior-platform-engineers",
            "hours": {
              "optimistic": 2,
              "expected": 3,
              "pessimistic": 4.5
            },
            "kind": "code_review"
          }
        ],
        "PAY-119": [
          {
            "resourceRef": "senior-platform-engineers",
            "hours": {
              "optimistic": 5.2,
              "expected": 7.800000000000001,
              "pessimistic": 11.700000000000001
            },
            "kind": "code_review"
          }
        ],
        "PAY-120": [
          {
            "resourceRef": "senior-platform-engineers",
            "hours": {
              "optimistic": 3.2,
              "expected": 4.800000000000001,
              "pessimistic": 7.2
            },
            "kind": "code_review"
          }
        ],
        "PAY-121": [
          {
            "resourceRef": "senior-platform-engineers",
            "hours": {
              "optimistic": 1.6,
              "expected": 3.2,
              "pessimistic": 6.4
            },
            "kind": "code_review"
          }
        ],
        "PAY-122": [
          {
            "resourceRef": "senior-platform-engineers",
            "hours": {
              "optimistic": 2,
              "expected": 3,
              "pessimistic": 4.5
            },
            "kind": "code_review"
          }
        ],
        "PAY-123": [
          {
            "resourceRef": "senior-platform-engineers",
            "hours": {
              "optimistic": 2,
              "expected": 3,
              "pessimistic": 4.5
            },
            "kind": "code_review"
          }
        ],
        "PAY-124": [
          {
            "resourceRef": "senior-platform-engineers",
            "hours": {
              "optimistic": 1.2000000000000002,
              "expected": 2,
              "pessimistic": 4
            },
            "kind": "code_review"
          }
        ],
        "PAY-125": [
          {
            "resourceRef": "senior-platform-engineers",
            "hours": {
              "optimistic": 2,
              "expected": 3,
              "pessimistic": 4.5
            },
            "kind": "code_review"
          }
        ],
        "PAY-126": [
          {
            "resourceRef": "senior-platform-engineers",
            "hours": {
              "optimistic": 2,
              "expected": 3,
              "pessimistic": 4.5
            },
            "kind": "code_review"
          }
        ],
        "PAY-127": [
          {
            "resourceRef": "senior-platform-engineers",
            "hours": {
              "optimistic": 1.2000000000000002,
              "expected": 2,
              "pessimistic": 4
            },
            "kind": "code_review"
          }
        ],
        "PAY-128": [
          {
            "resourceRef": "senior-platform-engineers",
            "hours": {
              "optimistic": 3.2,
              "expected": 4.800000000000001,
              "pessimistic": 7.2
            },
            "kind": "code_review"
          }
        ],
        "PAY-129": [
          {
            "resourceRef": "senior-platform-engineers",
            "hours": {
              "optimistic": 1.6,
              "expected": 3.2,
              "pessimistic": 6.4
            },
            "kind": "code_review"
          }
        ],
        "PAY-130": [
          {
            "resourceRef": "senior-platform-engineers",
            "hours": {
              "optimistic": 3.2,
              "expected": 4.800000000000001,
              "pessimistic": 7.2
            },
            "kind": "code_review"
          }
        ],
        "PAY-131": [
          {
            "resourceRef": "senior-platform-engineers",
            "hours": {
              "optimistic": 1.2000000000000002,
              "expected": 2,
              "pessimistic": 4
            },
            "kind": "code_review"
          }
        ],
        "PAY-132": [
          {
            "resourceRef": "senior-platform-engineers",
            "hours": {
              "optimistic": 2,
              "expected": 3,
              "pessimistic": 4.5
            },
            "kind": "code_review"
          }
        ],
        "PAY-133": [
          {
            "resourceRef": "senior-platform-engineers",
            "hours": {
              "optimistic": 1.2000000000000002,
              "expected": 2,
              "pessimistic": 4
            },
            "kind": "code_review"
          }
        ],
        "PAY-134": [
          {
            "resourceRef": "senior-platform-engineers",
            "hours": {
              "optimistic": 3.2,
              "expected": 4.800000000000001,
              "pessimistic": 7.2
            },
            "kind": "code_review"
          }
        ]
      },
      "mentorships": [],
      "cost": {
        "labor": {
          "optimistic": 7800,
          "expected": 13728,
          "pessimistic": 23868
        },
        "ai": {
          "optimistic": 192.71,
          "expected": 296.96,
          "pessimistic": 461.26
        },
        "mentor": {
          "optimistic": 0,
          "expected": 0,
          "pessimistic": 0
        },
        "reviewer": {
          "optimistic": 9282,
          "expected": 16440,
          "pessimistic": 30506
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
          "optimistic": 117,
          "expected": 180.86,
          "pessimistic": 286.47
        },
        "rework": {
          "optimistic": 3767.4,
          "expected": 6634.66,
          "pessimistic": 11980.42
        },
        "total": {
          "optimistic": 21159.11,
          "expected": 37280.48,
          "pessimistic": 67102.15
        },
        "assumptions": [
          "AI cost for PAY-103: 30k in / 15k out tokens per effort hour, retry factor 1.18 from model reliability 0.85.",
          "AI cost for PAY-104: 30k in / 15k out tokens per effort hour, retry factor 1.18 from model reliability 0.85.",
          "AI cost for PAY-105: 30k in / 15k out tokens per effort hour, retry factor 1.18 from model reliability 0.85.",
          "AI cost for PAY-106: 30k in / 15k out tokens per effort hour, retry factor 1.18 from model reliability 0.85.",
          "AI cost for PAY-107: 30k in / 15k out tokens per effort hour, retry factor 1.18 from model reliability 0.85.",
          "AI cost for PAY-108: 30k in / 15k out tokens per effort hour, retry factor 1.18 from model reliability 0.85.",
          "AI cost for PAY-109: 30k in / 15k out tokens per effort hour, retry factor 1.18 from model reliability 0.85.",
          "AI cost for PAY-110: 30k in / 15k out tokens per effort hour, retry factor 1.18 from model reliability 0.85.",
          "AI cost for PAY-111: 30k in / 15k out tokens per effort hour, retry factor 1.18 from model reliability 0.85.",
          "AI cost for PAY-112: 30k in / 15k out tokens per effort hour, retry factor 1.18 from model reliability 0.85.",
          "AI cost for PAY-113: 30k in / 15k out tokens per effort hour, retry factor 1.18 from model reliability 0.85.",
          "AI cost for PAY-114: 30k in / 15k out tokens per effort hour, retry factor 1.18 from model reliability 0.85.",
          "AI cost for PAY-115: 30k in / 15k out tokens per effort hour, retry factor 1.18 from model reliability 0.85.",
          "AI cost for PAY-116: 30k in / 15k out tokens per effort hour, retry factor 1.18 from model reliability 0.85.",
          "AI cost for PAY-117: 30k in / 15k out tokens per effort hour, retry factor 1.18 from model reliability 0.85.",
          "AI cost for PAY-118: 30k in / 15k out tokens per effort hour, retry factor 1.18 from model reliability 0.85.",
          "AI cost for PAY-119: 30k in / 15k out tokens per effort hour, retry factor 1.18 from model reliability 0.85.",
          "AI cost for PAY-120: 30k in / 15k out tokens per effort hour, retry factor 1.18 from model reliability 0.85.",
          "AI cost for PAY-121: 30k in / 15k out tokens per effort hour, retry factor 1.18 from model reliability 0.85.",
          "AI cost for PAY-123: 30k in / 15k out tokens per effort hour, retry factor 1.18 from model reliability 0.85.",
          "AI cost for PAY-124: 30k in / 15k out tokens per effort hour, retry factor 1.18 from model reliability 0.85.",
          "AI cost for PAY-125: 30k in / 15k out tokens per effort hour, retry factor 1.18 from model reliability 0.85.",
          "AI cost for PAY-126: 30k in / 15k out tokens per effort hour, retry factor 1.18 from model reliability 0.85.",
          "AI cost for PAY-127: 30k in / 15k out tokens per effort hour, retry factor 1.18 from model reliability 0.85.",
          "AI cost for PAY-128: 30k in / 15k out tokens per effort hour, retry factor 1.18 from model reliability 0.85.",
          "AI cost for PAY-129: 30k in / 15k out tokens per effort hour, retry factor 1.18 from model reliability 0.85.",
          "AI cost for PAY-130: 30k in / 15k out tokens per effort hour, retry factor 1.18 from model reliability 0.85.",
          "AI cost for PAY-131: 30k in / 15k out tokens per effort hour, retry factor 1.18 from model reliability 0.85.",
          "AI cost for PAY-132: 30k in / 15k out tokens per effort hour, retry factor 1.18 from model reliability 0.85.",
          "AI cost for PAY-133: 30k in / 15k out tokens per effort hour, retry factor 1.18 from model reliability 0.85.",
          "AI cost for PAY-134: 30k in / 15k out tokens per effort hour, retry factor 1.18 from model reliability 0.85.",
          "Rework of AI-generated work is priced at the human fix rate (reviewer rate, else fallback), not token rates: humans diagnose and fix agent output.",
          "Coordination overhead: k=0.05 across 2 people at avg $104/h."
        ],
        "warnings": []
      },
      "durationWeeks": {
        "optimistic": 22.5,
        "expected": 34.78,
        "pessimistic": 55.09
      },
      "schedule": [
        {
          "packetId": "PAY-101",
          "startWeek": 0,
          "finishWeek": 4.38,
          "slackWeeks": 0,
          "onCriticalPath": true,
          "waitedForResources": false
        },
        {
          "packetId": "PAY-103",
          "startWeek": 0,
          "finishWeek": 6.22,
          "slackWeeks": 0,
          "onCriticalPath": true,
          "waitedForResources": false
        },
        {
          "packetId": "PAY-105",
          "startWeek": 0.49,
          "finishWeek": 6.97,
          "slackWeeks": 27.81,
          "onCriticalPath": false,
          "waitedForResources": true
        },
        {
          "packetId": "PAY-106",
          "startWeek": 0.69,
          "finishWeek": 8.81,
          "slackWeeks": 0,
          "onCriticalPath": true,
          "waitedForResources": true
        },
        {
          "packetId": "PAY-109",
          "startWeek": 1.18,
          "finishWeek": 9.94,
          "slackWeeks": 24.85,
          "onCriticalPath": false,
          "waitedForResources": true
        },
        {
          "packetId": "PAY-110",
          "startWeek": 1.48,
          "finishWeek": 10.64,
          "slackWeeks": 24.14,
          "onCriticalPath": false,
          "waitedForResources": true
        },
        {
          "packetId": "PAY-111",
          "startWeek": 1.66,
          "finishWeek": 11.4,
          "slackWeeks": 23.39,
          "onCriticalPath": false,
          "waitedForResources": true
        },
        {
          "packetId": "PAY-112",
          "startWeek": 1.86,
          "finishWeek": 12.1,
          "slackWeeks": 22.68,
          "onCriticalPath": false,
          "waitedForResources": true
        },
        {
          "packetId": "PAY-113",
          "startWeek": 2.05,
          "finishWeek": 12.57,
          "slackWeeks": 22.21,
          "onCriticalPath": false,
          "waitedForResources": true
        },
        {
          "packetId": "PAY-114",
          "startWeek": 2.16,
          "finishWeek": 13.28,
          "slackWeeks": 21.51,
          "onCriticalPath": false,
          "waitedForResources": true
        },
        {
          "packetId": "PAY-115",
          "startWeek": 2.35,
          "finishWeek": 14.41,
          "slackWeeks": 20.38,
          "onCriticalPath": false,
          "waitedForResources": true
        },
        {
          "packetId": "PAY-122",
          "startWeek": 2.55,
          "finishWeek": 20.71,
          "slackWeeks": 14.07,
          "onCriticalPath": false,
          "waitedForResources": true
        },
        {
          "packetId": "PAY-116",
          "startWeek": 2.65,
          "finishWeek": 16.24,
          "slackWeeks": 18.54,
          "onCriticalPath": false,
          "waitedForResources": true
        },
        {
          "packetId": "PAY-117",
          "startWeek": 3.14,
          "finishWeek": 16.71,
          "slackWeeks": 18.07,
          "onCriticalPath": false,
          "waitedForResources": true
        },
        {
          "packetId": "PAY-118",
          "startWeek": 3.25,
          "finishWeek": 17.42,
          "slackWeeks": 17.36,
          "onCriticalPath": false,
          "waitedForResources": true
        },
        {
          "packetId": "PAY-119",
          "startWeek": 3.44,
          "finishWeek": 19.25,
          "slackWeeks": 0,
          "onCriticalPath": true,
          "waitedForResources": true
        },
        {
          "packetId": "PAY-121",
          "startWeek": 3.92,
          "finishWeek": 20.01,
          "slackWeeks": 14.78,
          "onCriticalPath": false,
          "waitedForResources": true
        },
        {
          "packetId": "PAY-123",
          "startWeek": 4.12,
          "finishWeek": 21.42,
          "slackWeeks": 13.36,
          "onCriticalPath": false,
          "waitedForResources": true
        },
        {
          "packetId": "PAY-124",
          "startWeek": 4.31,
          "finishWeek": 21.89,
          "slackWeeks": 12.89,
          "onCriticalPath": false,
          "waitedForResources": true
        },
        {
          "packetId": "PAY-102",
          "startWeek": 4.38,
          "finishWeek": 29.56,
          "slackWeeks": 5.22,
          "onCriticalPath": false,
          "waitedForResources": false
        },
        {
          "packetId": "PAY-125",
          "startWeek": 4.42,
          "finishWeek": 22.6,
          "slackWeeks": 12.19,
          "onCriticalPath": false,
          "waitedForResources": true
        },
        {
          "packetId": "PAY-126",
          "startWeek": 4.61,
          "finishWeek": 23.3,
          "slackWeeks": 11.48,
          "onCriticalPath": false,
          "waitedForResources": true
        },
        {
          "packetId": "PAY-127",
          "startWeek": 4.8,
          "finishWeek": 23.77,
          "slackWeeks": 11.01,
          "onCriticalPath": false,
          "waitedForResources": true
        },
        {
          "packetId": "PAY-128",
          "startWeek": 4.91,
          "finishWeek": 24.9,
          "slackWeeks": 9.88,
          "onCriticalPath": false,
          "waitedForResources": true
        },
        {
          "packetId": "PAY-129",
          "startWeek": 5.21,
          "finishWeek": 25.65,
          "slackWeeks": 9.13,
          "onCriticalPath": false,
          "waitedForResources": true
        },
        {
          "packetId": "PAY-130",
          "startWeek": 5.41,
          "finishWeek": 26.78,
          "slackWeeks": 8,
          "onCriticalPath": false,
          "waitedForResources": true
        },
        {
          "packetId": "PAY-131",
          "startWeek": 5.71,
          "finishWeek": 27.25,
          "slackWeeks": 7.53,
          "onCriticalPath": false,
          "waitedForResources": true
        },
        {
          "packetId": "PAY-132",
          "startWeek": 5.82,
          "finishWeek": 27.96,
          "slackWeeks": 6.82,
          "onCriticalPath": false,
          "waitedForResources": true
        },
        {
          "packetId": "PAY-133",
          "startWeek": 6.01,
          "finishWeek": 28.43,
          "slackWeeks": 6.35,
          "onCriticalPath": false,
          "waitedForResources": true
        },
        {
          "packetId": "PAY-104",
          "startWeek": 6.22,
          "finishWeek": 30.69,
          "slackWeeks": 4.09,
          "onCriticalPath": false,
          "waitedForResources": false
        },
        {
          "packetId": "PAY-107",
          "startWeek": 8.81,
          "finishWeek": 31.82,
          "slackWeeks": 0,
          "onCriticalPath": true,
          "waitedForResources": false
        },
        {
          "packetId": "PAY-120",
          "startWeek": 19.25,
          "finishWeek": 32.95,
          "slackWeeks": 1.84,
          "onCriticalPath": false,
          "waitedForResources": false
        },
        {
          "packetId": "PAY-108",
          "startWeek": 31.82,
          "finishWeek": 33.65,
          "slackWeeks": 1.13,
          "onCriticalPath": false,
          "waitedForResources": false
        },
        {
          "packetId": "PAY-134",
          "startWeek": 32.01,
          "finishWeek": 34.78,
          "slackWeeks": 0,
          "onCriticalPath": true,
          "waitedForResources": true
        }
      ],
      "criticalPath": [
        "PAY-101",
        "PAY-103",
        "PAY-106",
        "PAY-119",
        "PAY-107",
        "PAY-134"
      ],
      "risk": 0.349,
      "confidence": 0.638,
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
          "message": "Expected duration 34.78 weeks exceeds the 14-week deadline.",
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
          "ref": "mid-level-product-engineers",
          "label": "Mid-level product engineers",
          "type": "engineer",
          "level": "mid",
          "quantity": 7
        },
        {
          "ref": "senior-platform-engineers",
          "label": "Senior platform engineers",
          "type": "engineer",
          "level": "senior",
          "quantity": 1
        }
      ],
      "packets": [
        {
          "id": "PAY-101",
          "taskRefs": [
            "PAY-101"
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
            "pci",
            "synthetic-fixture"
          ],
          "securitySensitivity": "high",
          "dependencies": []
        },
        {
          "id": "PAY-102",
          "taskRefs": [
            "PAY-102"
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
            "PAY-101"
          ]
        },
        {
          "id": "PAY-103",
          "taskRefs": [
            "PAY-103"
          ],
          "category": "ledger",
          "effortHours": {
            "optimistic": 52,
            "expected": 78,
            "pessimistic": 117
          },
          "aiSuitability": 0.6,
          "requiredSkills": [
            "ledger",
            "synthetic-fixture"
          ],
          "securitySensitivity": "none",
          "dependencies": []
        },
        {
          "id": "PAY-104",
          "taskRefs": [
            "PAY-104"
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
          "dependencies": [
            "PAY-103"
          ]
        },
        {
          "id": "PAY-105",
          "taskRefs": [
            "PAY-105"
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
          "id": "PAY-106",
          "taskRefs": [
            "PAY-106"
          ],
          "category": "risk",
          "effortHours": {
            "optimistic": 52,
            "expected": 78,
            "pessimistic": 117
          },
          "aiSuitability": 0.6,
          "requiredSkills": [
            "risk",
            "synthetic-fixture"
          ],
          "securitySensitivity": "none",
          "dependencies": []
        },
        {
          "id": "PAY-107",
          "taskRefs": [
            "PAY-107"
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
          "dependencies": [
            "PAY-106"
          ]
        },
        {
          "id": "PAY-108",
          "taskRefs": [
            "PAY-108"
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
            "PAY-107"
          ]
        },
        {
          "id": "PAY-109",
          "taskRefs": [
            "PAY-109"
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
          "id": "PAY-110",
          "taskRefs": [
            "PAY-110"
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
          "id": "PAY-111",
          "taskRefs": [
            "PAY-111"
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
          "id": "PAY-112",
          "taskRefs": [
            "PAY-112"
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
          "id": "PAY-113",
          "taskRefs": [
            "PAY-113"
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
          "id": "PAY-114",
          "taskRefs": [
            "PAY-114"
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
          "id": "PAY-115",
          "taskRefs": [
            "PAY-115"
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
          "id": "PAY-116",
          "taskRefs": [
            "PAY-116"
          ],
          "category": "synthetic-fixture",
          "effortHours": {
            "optimistic": 52,
            "expected": 78,
            "pessimistic": 117
          },
          "aiSuitability": 0.6,
          "requiredSkills": [
            "synthetic-fixture"
          ],
          "securitySensitivity": "none",
          "dependencies": []
        },
        {
          "id": "PAY-117",
          "taskRefs": [
            "PAY-117"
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
          "id": "PAY-118",
          "taskRefs": [
            "PAY-118"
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
          "id": "PAY-119",
          "taskRefs": [
            "PAY-119"
          ],
          "category": "risk",
          "effortHours": {
            "optimistic": 52,
            "expected": 78,
            "pessimistic": 117
          },
          "aiSuitability": 0.6,
          "requiredSkills": [
            "risk",
            "synthetic-fixture"
          ],
          "securitySensitivity": "none",
          "dependencies": []
        },
        {
          "id": "PAY-120",
          "taskRefs": [
            "PAY-120"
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
          "dependencies": [
            "PAY-119"
          ]
        },
        {
          "id": "PAY-121",
          "taskRefs": [
            "PAY-121"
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
          "id": "PAY-122",
          "taskRefs": [
            "PAY-122"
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
            "compliance",
            "synthetic-fixture"
          ],
          "securitySensitivity": "high",
          "dependencies": []
        },
        {
          "id": "PAY-123",
          "taskRefs": [
            "PAY-123"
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
          "id": "PAY-124",
          "taskRefs": [
            "PAY-124"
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
          "id": "PAY-125",
          "taskRefs": [
            "PAY-125"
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
          "id": "PAY-126",
          "taskRefs": [
            "PAY-126"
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
          "id": "PAY-127",
          "taskRefs": [
            "PAY-127"
          ],
          "category": "infra",
          "effortHours": {
            "optimistic": 12,
            "expected": 18,
            "pessimistic": 27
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
          "id": "PAY-128",
          "taskRefs": [
            "PAY-128"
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
          "id": "PAY-129",
          "taskRefs": [
            "PAY-129"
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
          "id": "PAY-130",
          "taskRefs": [
            "PAY-130"
          ],
          "category": "risk",
          "effortHours": {
            "optimistic": 32,
            "expected": 48,
            "pessimistic": 72
          },
          "aiSuitability": 0.6,
          "requiredSkills": [
            "risk",
            "synthetic-fixture"
          ],
          "securitySensitivity": "none",
          "dependencies": []
        },
        {
          "id": "PAY-131",
          "taskRefs": [
            "PAY-131"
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
          "id": "PAY-132",
          "taskRefs": [
            "PAY-132"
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
          "id": "PAY-133",
          "taskRefs": [
            "PAY-133"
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
          "id": "PAY-134",
          "taskRefs": [
            "PAY-134"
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
          "dependencies": [
            "PAY-107"
          ]
        }
      ],
      "assignments": [
        {
          "packetId": "PAY-101",
          "resourceRef": "mid-level-product-engineers",
          "share": 1,
          "executionMode": "human"
        },
        {
          "packetId": "PAY-102",
          "resourceRef": "mid-level-product-engineers",
          "share": 1,
          "executionMode": "human"
        },
        {
          "packetId": "PAY-103",
          "resourceRef": "ai-coding-agents",
          "share": 0.6,
          "executionMode": "ai_generation"
        },
        {
          "packetId": "PAY-103",
          "resourceRef": "mid-level-product-engineers",
          "share": 0.4,
          "executionMode": "human"
        },
        {
          "packetId": "PAY-104",
          "resourceRef": "ai-coding-agents",
          "share": 0.6,
          "executionMode": "ai_generation"
        },
        {
          "packetId": "PAY-104",
          "resourceRef": "mid-level-product-engineers",
          "share": 0.4,
          "executionMode": "human"
        },
        {
          "packetId": "PAY-105",
          "resourceRef": "ai-coding-agents",
          "share": 0.6,
          "executionMode": "ai_generation"
        },
        {
          "packetId": "PAY-105",
          "resourceRef": "mid-level-product-engineers",
          "share": 0.4,
          "executionMode": "human"
        },
        {
          "packetId": "PAY-106",
          "resourceRef": "ai-coding-agents",
          "share": 0.6,
          "executionMode": "ai_generation"
        },
        {
          "packetId": "PAY-106",
          "resourceRef": "mid-level-product-engineers",
          "share": 0.4,
          "executionMode": "human"
        },
        {
          "packetId": "PAY-107",
          "resourceRef": "ai-coding-agents",
          "share": 0.6,
          "executionMode": "ai_generation"
        },
        {
          "packetId": "PAY-107",
          "resourceRef": "mid-level-product-engineers",
          "share": 0.4,
          "executionMode": "human"
        },
        {
          "packetId": "PAY-108",
          "resourceRef": "ai-coding-agents",
          "share": 0.6,
          "executionMode": "ai_generation"
        },
        {
          "packetId": "PAY-108",
          "resourceRef": "mid-level-product-engineers",
          "share": 0.4,
          "executionMode": "human"
        },
        {
          "packetId": "PAY-109",
          "resourceRef": "ai-coding-agents",
          "share": 0.6,
          "executionMode": "ai_generation"
        },
        {
          "packetId": "PAY-109",
          "resourceRef": "mid-level-product-engineers",
          "share": 0.4,
          "executionMode": "human"
        },
        {
          "packetId": "PAY-110",
          "resourceRef": "ai-coding-agents",
          "share": 0.6,
          "executionMode": "ai_generation"
        },
        {
          "packetId": "PAY-110",
          "resourceRef": "mid-level-product-engineers",
          "share": 0.4,
          "executionMode": "human"
        },
        {
          "packetId": "PAY-111",
          "resourceRef": "ai-coding-agents",
          "share": 0.6,
          "executionMode": "ai_generation"
        },
        {
          "packetId": "PAY-111",
          "resourceRef": "mid-level-product-engineers",
          "share": 0.4,
          "executionMode": "human"
        },
        {
          "packetId": "PAY-112",
          "resourceRef": "ai-coding-agents",
          "share": 0.6,
          "executionMode": "ai_generation"
        },
        {
          "packetId": "PAY-112",
          "resourceRef": "mid-level-product-engineers",
          "share": 0.4,
          "executionMode": "human"
        },
        {
          "packetId": "PAY-113",
          "resourceRef": "ai-coding-agents",
          "share": 0.6,
          "executionMode": "ai_generation"
        },
        {
          "packetId": "PAY-113",
          "resourceRef": "mid-level-product-engineers",
          "share": 0.4,
          "executionMode": "human"
        },
        {
          "packetId": "PAY-114",
          "resourceRef": "ai-coding-agents",
          "share": 0.6,
          "executionMode": "ai_generation"
        },
        {
          "packetId": "PAY-114",
          "resourceRef": "mid-level-product-engineers",
          "share": 0.4,
          "executionMode": "human"
        },
        {
          "packetId": "PAY-115",
          "resourceRef": "ai-coding-agents",
          "share": 0.6,
          "executionMode": "ai_generation"
        },
        {
          "packetId": "PAY-115",
          "resourceRef": "mid-level-product-engineers",
          "share": 0.4,
          "executionMode": "human"
        },
        {
          "packetId": "PAY-116",
          "resourceRef": "ai-coding-agents",
          "share": 0.6,
          "executionMode": "ai_generation"
        },
        {
          "packetId": "PAY-116",
          "resourceRef": "mid-level-product-engineers",
          "share": 0.4,
          "executionMode": "human"
        },
        {
          "packetId": "PAY-117",
          "resourceRef": "ai-coding-agents",
          "share": 0.6,
          "executionMode": "ai_generation"
        },
        {
          "packetId": "PAY-117",
          "resourceRef": "mid-level-product-engineers",
          "share": 0.4,
          "executionMode": "human"
        },
        {
          "packetId": "PAY-118",
          "resourceRef": "ai-coding-agents",
          "share": 0.6,
          "executionMode": "ai_generation"
        },
        {
          "packetId": "PAY-118",
          "resourceRef": "mid-level-product-engineers",
          "share": 0.4,
          "executionMode": "human"
        },
        {
          "packetId": "PAY-119",
          "resourceRef": "ai-coding-agents",
          "share": 0.6,
          "executionMode": "ai_generation"
        },
        {
          "packetId": "PAY-119",
          "resourceRef": "mid-level-product-engineers",
          "share": 0.4,
          "executionMode": "human"
        },
        {
          "packetId": "PAY-120",
          "resourceRef": "ai-coding-agents",
          "share": 0.6,
          "executionMode": "ai_generation"
        },
        {
          "packetId": "PAY-120",
          "resourceRef": "mid-level-product-engineers",
          "share": 0.4,
          "executionMode": "human"
        },
        {
          "packetId": "PAY-121",
          "resourceRef": "ai-coding-agents",
          "share": 0.6,
          "executionMode": "ai_generation"
        },
        {
          "packetId": "PAY-121",
          "resourceRef": "mid-level-product-engineers",
          "share": 0.4,
          "executionMode": "human"
        },
        {
          "packetId": "PAY-122",
          "resourceRef": "mid-level-product-engineers",
          "share": 1,
          "executionMode": "human"
        },
        {
          "packetId": "PAY-123",
          "resourceRef": "ai-coding-agents",
          "share": 0.6,
          "executionMode": "ai_generation"
        },
        {
          "packetId": "PAY-123",
          "resourceRef": "mid-level-product-engineers",
          "share": 0.4,
          "executionMode": "human"
        },
        {
          "packetId": "PAY-124",
          "resourceRef": "ai-coding-agents",
          "share": 0.6,
          "executionMode": "ai_generation"
        },
        {
          "packetId": "PAY-124",
          "resourceRef": "mid-level-product-engineers",
          "share": 0.4,
          "executionMode": "human"
        },
        {
          "packetId": "PAY-125",
          "resourceRef": "ai-coding-agents",
          "share": 0.6,
          "executionMode": "ai_generation"
        },
        {
          "packetId": "PAY-125",
          "resourceRef": "mid-level-product-engineers",
          "share": 0.4,
          "executionMode": "human"
        },
        {
          "packetId": "PAY-126",
          "resourceRef": "ai-coding-agents",
          "share": 0.6,
          "executionMode": "ai_generation"
        },
        {
          "packetId": "PAY-126",
          "resourceRef": "mid-level-product-engineers",
          "share": 0.4,
          "executionMode": "human"
        },
        {
          "packetId": "PAY-127",
          "resourceRef": "ai-coding-agents",
          "share": 0.6,
          "executionMode": "ai_generation"
        },
        {
          "packetId": "PAY-127",
          "resourceRef": "mid-level-product-engineers",
          "share": 0.4,
          "executionMode": "human"
        },
        {
          "packetId": "PAY-128",
          "resourceRef": "ai-coding-agents",
          "share": 0.6,
          "executionMode": "ai_generation"
        },
        {
          "packetId": "PAY-128",
          "resourceRef": "mid-level-product-engineers",
          "share": 0.4,
          "executionMode": "human"
        },
        {
          "packetId": "PAY-129",
          "resourceRef": "ai-coding-agents",
          "share": 0.6,
          "executionMode": "ai_generation"
        },
        {
          "packetId": "PAY-129",
          "resourceRef": "mid-level-product-engineers",
          "share": 0.4,
          "executionMode": "human"
        },
        {
          "packetId": "PAY-130",
          "resourceRef": "ai-coding-agents",
          "share": 0.6,
          "executionMode": "ai_generation"
        },
        {
          "packetId": "PAY-130",
          "resourceRef": "mid-level-product-engineers",
          "share": 0.4,
          "executionMode": "human"
        },
        {
          "packetId": "PAY-131",
          "resourceRef": "ai-coding-agents",
          "share": 0.6,
          "executionMode": "ai_generation"
        },
        {
          "packetId": "PAY-131",
          "resourceRef": "mid-level-product-engineers",
          "share": 0.4,
          "executionMode": "human"
        },
        {
          "packetId": "PAY-132",
          "resourceRef": "ai-coding-agents",
          "share": 0.6,
          "executionMode": "ai_generation"
        },
        {
          "packetId": "PAY-132",
          "resourceRef": "mid-level-product-engineers",
          "share": 0.4,
          "executionMode": "human"
        },
        {
          "packetId": "PAY-133",
          "resourceRef": "ai-coding-agents",
          "share": 0.6,
          "executionMode": "ai_generation"
        },
        {
          "packetId": "PAY-133",
          "resourceRef": "mid-level-product-engineers",
          "share": 0.4,
          "executionMode": "human"
        },
        {
          "packetId": "PAY-134",
          "resourceRef": "ai-coding-agents",
          "share": 0.6,
          "executionMode": "ai_generation"
        },
        {
          "packetId": "PAY-134",
          "resourceRef": "mid-level-product-engineers",
          "share": 0.4,
          "executionMode": "human"
        }
      ],
      "reviewChains": {
        "PAY-101": [
          {
            "resourceRef": "senior-platform-engineers",
            "hours": {
              "optimistic": 5.2,
              "expected": 7.800000000000001,
              "pessimistic": 11.700000000000001
            },
            "kind": "code_review"
          }
        ],
        "PAY-102": [
          {
            "resourceRef": "senior-platform-engineers",
            "hours": {
              "optimistic": 3.2,
              "expected": 4.800000000000001,
              "pessimistic": 7.2
            },
            "kind": "code_review"
          }
        ],
        "PAY-103": [
          {
            "resourceRef": "senior-platform-engineers",
            "hours": {
              "optimistic": 5.2,
              "expected": 7.800000000000001,
              "pessimistic": 11.700000000000001
            },
            "kind": "code_review"
          }
        ],
        "PAY-104": [
          {
            "resourceRef": "senior-platform-engineers",
            "hours": {
              "optimistic": 3.2,
              "expected": 4.800000000000001,
              "pessimistic": 7.2
            },
            "kind": "code_review"
          }
        ],
        "PAY-105": [
          {
            "resourceRef": "senior-platform-engineers",
            "hours": {
              "optimistic": 1.6,
              "expected": 3.2,
              "pessimistic": 6.4
            },
            "kind": "code_review"
          }
        ],
        "PAY-106": [
          {
            "resourceRef": "senior-platform-engineers",
            "hours": {
              "optimistic": 5.2,
              "expected": 7.800000000000001,
              "pessimistic": 11.700000000000001
            },
            "kind": "code_review"
          }
        ],
        "PAY-107": [
          {
            "resourceRef": "senior-platform-engineers",
            "hours": {
              "optimistic": 3.2,
              "expected": 4.800000000000001,
              "pessimistic": 7.2
            },
            "kind": "code_review"
          }
        ],
        "PAY-108": [
          {
            "resourceRef": "senior-platform-engineers",
            "hours": {
              "optimistic": 2,
              "expected": 3,
              "pessimistic": 4.5
            },
            "kind": "code_review"
          }
        ],
        "PAY-109": [
          {
            "resourceRef": "senior-platform-engineers",
            "hours": {
              "optimistic": 3.2,
              "expected": 4.800000000000001,
              "pessimistic": 7.2
            },
            "kind": "code_review"
          }
        ],
        "PAY-110": [
          {
            "resourceRef": "senior-platform-engineers",
            "hours": {
              "optimistic": 2,
              "expected": 3,
              "pessimistic": 4.5
            },
            "kind": "code_review"
          }
        ],
        "PAY-111": [
          {
            "resourceRef": "senior-platform-engineers",
            "hours": {
              "optimistic": 1.6,
              "expected": 3.2,
              "pessimistic": 6.4
            },
            "kind": "code_review"
          }
        ],
        "PAY-112": [
          {
            "resourceRef": "senior-platform-engineers",
            "hours": {
              "optimistic": 2,
              "expected": 3,
              "pessimistic": 4.5
            },
            "kind": "code_review"
          }
        ],
        "PAY-113": [
          {
            "resourceRef": "senior-platform-engineers",
            "hours": {
              "optimistic": 1.2000000000000002,
              "expected": 2,
              "pessimistic": 4
            },
            "kind": "code_review"
          }
        ],
        "PAY-114": [
          {
            "resourceRef": "senior-platform-engineers",
            "hours": {
              "optimistic": 2,
              "expected": 3,
              "pessimistic": 4.5
            },
            "kind": "code_review"
          }
        ],
        "PAY-115": [
          {
            "resourceRef": "senior-platform-engineers",
            "hours": {
              "optimistic": 3.2,
              "expected": 4.800000000000001,
              "pessimistic": 7.2
            },
            "kind": "code_review"
          }
        ],
        "PAY-116": [
          {
            "resourceRef": "senior-platform-engineers",
            "hours": {
              "optimistic": 5.2,
              "expected": 7.800000000000001,
              "pessimistic": 11.700000000000001
            },
            "kind": "code_review"
          }
        ],
        "PAY-117": [
          {
            "resourceRef": "senior-platform-engineers",
            "hours": {
              "optimistic": 1.2000000000000002,
              "expected": 2,
              "pessimistic": 4
            },
            "kind": "code_review"
          }
        ],
        "PAY-118": [
          {
            "resourceRef": "senior-platform-engineers",
            "hours": {
              "optimistic": 2,
              "expected": 3,
              "pessimistic": 4.5
            },
            "kind": "code_review"
          }
        ],
        "PAY-119": [
          {
            "resourceRef": "senior-platform-engineers",
            "hours": {
              "optimistic": 5.2,
              "expected": 7.800000000000001,
              "pessimistic": 11.700000000000001
            },
            "kind": "code_review"
          }
        ],
        "PAY-120": [
          {
            "resourceRef": "senior-platform-engineers",
            "hours": {
              "optimistic": 3.2,
              "expected": 4.800000000000001,
              "pessimistic": 7.2
            },
            "kind": "code_review"
          }
        ],
        "PAY-121": [
          {
            "resourceRef": "senior-platform-engineers",
            "hours": {
              "optimistic": 1.6,
              "expected": 3.2,
              "pessimistic": 6.4
            },
            "kind": "code_review"
          }
        ],
        "PAY-122": [
          {
            "resourceRef": "senior-platform-engineers",
            "hours": {
              "optimistic": 2,
              "expected": 3,
              "pessimistic": 4.5
            },
            "kind": "code_review"
          }
        ],
        "PAY-123": [
          {
            "resourceRef": "senior-platform-engineers",
            "hours": {
              "optimistic": 2,
              "expected": 3,
              "pessimistic": 4.5
            },
            "kind": "code_review"
          }
        ],
        "PAY-124": [
          {
            "resourceRef": "senior-platform-engineers",
            "hours": {
              "optimistic": 1.2000000000000002,
              "expected": 2,
              "pessimistic": 4
            },
            "kind": "code_review"
          }
        ],
        "PAY-125": [
          {
            "resourceRef": "senior-platform-engineers",
            "hours": {
              "optimistic": 2,
              "expected": 3,
              "pessimistic": 4.5
            },
            "kind": "code_review"
          }
        ],
        "PAY-126": [
          {
            "resourceRef": "senior-platform-engineers",
            "hours": {
              "optimistic": 2,
              "expected": 3,
              "pessimistic": 4.5
            },
            "kind": "code_review"
          }
        ],
        "PAY-127": [
          {
            "resourceRef": "senior-platform-engineers",
            "hours": {
              "optimistic": 1.2000000000000002,
              "expected": 2,
              "pessimistic": 4
            },
            "kind": "code_review"
          }
        ],
        "PAY-128": [
          {
            "resourceRef": "senior-platform-engineers",
            "hours": {
              "optimistic": 3.2,
              "expected": 4.800000000000001,
              "pessimistic": 7.2
            },
            "kind": "code_review"
          }
        ],
        "PAY-129": [
          {
            "resourceRef": "senior-platform-engineers",
            "hours": {
              "optimistic": 1.6,
              "expected": 3.2,
              "pessimistic": 6.4
            },
            "kind": "code_review"
          }
        ],
        "PAY-130": [
          {
            "resourceRef": "senior-platform-engineers",
            "hours": {
              "optimistic": 3.2,
              "expected": 4.800000000000001,
              "pessimistic": 7.2
            },
            "kind": "code_review"
          }
        ],
        "PAY-131": [
          {
            "resourceRef": "senior-platform-engineers",
            "hours": {
              "optimistic": 1.2000000000000002,
              "expected": 2,
              "pessimistic": 4
            },
            "kind": "code_review"
          }
        ],
        "PAY-132": [
          {
            "resourceRef": "senior-platform-engineers",
            "hours": {
              "optimistic": 2,
              "expected": 3,
              "pessimistic": 4.5
            },
            "kind": "code_review"
          }
        ],
        "PAY-133": [
          {
            "resourceRef": "senior-platform-engineers",
            "hours": {
              "optimistic": 1.2000000000000002,
              "expected": 2,
              "pessimistic": 4
            },
            "kind": "code_review"
          }
        ],
        "PAY-134": [
          {
            "resourceRef": "senior-platform-engineers",
            "hours": {
              "optimistic": 3.2,
              "expected": 4.800000000000001,
              "pessimistic": 7.2
            },
            "kind": "code_review"
          }
        ]
      },
      "mentorships": [],
      "cost": {
        "labor": {
          "optimistic": 31200,
          "expected": 56038.4,
          "pessimistic": 100041.6
        },
        "ai": {
          "optimistic": 115.62,
          "expected": 178.18,
          "pessimistic": 276.76
        },
        "mentor": {
          "optimistic": 0,
          "expected": 0,
          "pessimistic": 0
        },
        "reviewer": {
          "optimistic": 9282,
          "expected": 16440,
          "pessimistic": 30506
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
          "optimistic": 3063.42,
          "expected": 4746.56,
          "pessimistic": 7544.99
        },
        "rework": {
          "optimistic": 3374.28,
          "expected": 5988.46,
          "pessimistic": 10788.52
        },
        "total": {
          "optimistic": 47035.32,
          "expected": 83391.6,
          "pessimistic": 149157.87
        },
        "assumptions": [
          "AI cost for PAY-103: 30k in / 15k out tokens per effort hour, retry factor 1.18 from model reliability 0.85.",
          "AI cost for PAY-104: 30k in / 15k out tokens per effort hour, retry factor 1.18 from model reliability 0.85.",
          "AI cost for PAY-105: 30k in / 15k out tokens per effort hour, retry factor 1.18 from model reliability 0.85.",
          "AI cost for PAY-106: 30k in / 15k out tokens per effort hour, retry factor 1.18 from model reliability 0.85.",
          "AI cost for PAY-107: 30k in / 15k out tokens per effort hour, retry factor 1.18 from model reliability 0.85.",
          "AI cost for PAY-108: 30k in / 15k out tokens per effort hour, retry factor 1.18 from model reliability 0.85.",
          "AI cost for PAY-109: 30k in / 15k out tokens per effort hour, retry factor 1.18 from model reliability 0.85.",
          "AI cost for PAY-110: 30k in / 15k out tokens per effort hour, retry factor 1.18 from model reliability 0.85.",
          "AI cost for PAY-111: 30k in / 15k out tokens per effort hour, retry factor 1.18 from model reliability 0.85.",
          "AI cost for PAY-112: 30k in / 15k out tokens per effort hour, retry factor 1.18 from model reliability 0.85.",
          "AI cost for PAY-113: 30k in / 15k out tokens per effort hour, retry factor 1.18 from model reliability 0.85.",
          "AI cost for PAY-114: 30k in / 15k out tokens per effort hour, retry factor 1.18 from model reliability 0.85.",
          "AI cost for PAY-115: 30k in / 15k out tokens per effort hour, retry factor 1.18 from model reliability 0.85.",
          "AI cost for PAY-116: 30k in / 15k out tokens per effort hour, retry factor 1.18 from model reliability 0.85.",
          "AI cost for PAY-117: 30k in / 15k out tokens per effort hour, retry factor 1.18 from model reliability 0.85.",
          "AI cost for PAY-118: 30k in / 15k out tokens per effort hour, retry factor 1.18 from model reliability 0.85.",
          "AI cost for PAY-119: 30k in / 15k out tokens per effort hour, retry factor 1.18 from model reliability 0.85.",
          "AI cost for PAY-120: 30k in / 15k out tokens per effort hour, retry factor 1.18 from model reliability 0.85.",
          "AI cost for PAY-121: 30k in / 15k out tokens per effort hour, retry factor 1.18 from model reliability 0.85.",
          "AI cost for PAY-123: 30k in / 15k out tokens per effort hour, retry factor 1.18 from model reliability 0.85.",
          "AI cost for PAY-124: 30k in / 15k out tokens per effort hour, retry factor 1.18 from model reliability 0.85.",
          "AI cost for PAY-125: 30k in / 15k out tokens per effort hour, retry factor 1.18 from model reliability 0.85.",
          "AI cost for PAY-126: 30k in / 15k out tokens per effort hour, retry factor 1.18 from model reliability 0.85.",
          "AI cost for PAY-127: 30k in / 15k out tokens per effort hour, retry factor 1.18 from model reliability 0.85.",
          "AI cost for PAY-128: 30k in / 15k out tokens per effort hour, retry factor 1.18 from model reliability 0.85.",
          "AI cost for PAY-129: 30k in / 15k out tokens per effort hour, retry factor 1.18 from model reliability 0.85.",
          "AI cost for PAY-130: 30k in / 15k out tokens per effort hour, retry factor 1.18 from model reliability 0.85.",
          "AI cost for PAY-131: 30k in / 15k out tokens per effort hour, retry factor 1.18 from model reliability 0.85.",
          "AI cost for PAY-132: 30k in / 15k out tokens per effort hour, retry factor 1.18 from model reliability 0.85.",
          "AI cost for PAY-133: 30k in / 15k out tokens per effort hour, retry factor 1.18 from model reliability 0.85.",
          "AI cost for PAY-134: 30k in / 15k out tokens per effort hour, retry factor 1.18 from model reliability 0.85.",
          "Rework of AI-generated work is priced at the human fix rate (reviewer rate, else fallback), not token rates: humans diagnose and fix agent output.",
          "Coordination overhead: k=0.05 across 8 people at avg $104/h."
        ],
        "warnings": []
      },
      "durationWeeks": {
        "optimistic": 21.04,
        "expected": 32.6,
        "pessimistic": 51.82
      },
      "schedule": [
        {
          "packetId": "PAY-101",
          "startWeek": 0,
          "finishWeek": 2.2,
          "slackWeeks": 5.65,
          "onCriticalPath": false,
          "waitedForResources": false
        },
        {
          "packetId": "PAY-103",
          "startWeek": 0.36,
          "finishWeek": 4.03,
          "slackWeeks": 4.04,
          "onCriticalPath": false,
          "waitedForResources": true
        },
        {
          "packetId": "PAY-105",
          "startWeek": 0.95,
          "finishWeek": 4.79,
          "slackWeeks": 27.81,
          "onCriticalPath": false,
          "waitedForResources": true
        },
        {
          "packetId": "PAY-106",
          "startWeek": 1.19,
          "finishWeek": 6.62,
          "slackWeeks": 1.82,
          "onCriticalPath": false,
          "waitedForResources": true
        },
        {
          "packetId": "PAY-109",
          "startWeek": 1.77,
          "finishWeek": 7.75,
          "slackWeeks": 24.85,
          "onCriticalPath": false,
          "waitedForResources": true
        },
        {
          "packetId": "PAY-110",
          "startWeek": 2.13,
          "finishWeek": 8.46,
          "slackWeeks": 24.14,
          "onCriticalPath": false,
          "waitedForResources": true
        },
        {
          "packetId": "PAY-111",
          "startWeek": 2.36,
          "finishWeek": 9.21,
          "slackWeeks": 23.39,
          "onCriticalPath": false,
          "waitedForResources": true
        },
        {
          "packetId": "PAY-112",
          "startWeek": 2.6,
          "finishWeek": 9.92,
          "slackWeeks": 22.68,
          "onCriticalPath": false,
          "waitedForResources": true
        },
        {
          "packetId": "PAY-113",
          "startWeek": 2.82,
          "finishWeek": 10.39,
          "slackWeeks": 22.21,
          "onCriticalPath": false,
          "waitedForResources": true
        },
        {
          "packetId": "PAY-114",
          "startWeek": 2.96,
          "finishWeek": 11.09,
          "slackWeeks": 21.51,
          "onCriticalPath": false,
          "waitedForResources": true
        },
        {
          "packetId": "PAY-115",
          "startWeek": 3.18,
          "finishWeek": 12.22,
          "slackWeeks": 20.38,
          "onCriticalPath": false,
          "waitedForResources": true
        },
        {
          "packetId": "PAY-116",
          "startWeek": 3.54,
          "finishWeek": 14.06,
          "slackWeeks": 18.54,
          "onCriticalPath": false,
          "waitedForResources": true
        },
        {
          "packetId": "PAY-117",
          "startWeek": 4.13,
          "finishWeek": 14.53,
          "slackWeeks": 18.07,
          "onCriticalPath": false,
          "waitedForResources": true
        },
        {
          "packetId": "PAY-118",
          "startWeek": 4.26,
          "finishWeek": 15.23,
          "slackWeeks": 17.36,
          "onCriticalPath": false,
          "waitedForResources": true
        },
        {
          "packetId": "PAY-119",
          "startWeek": 4.49,
          "finishWeek": 17.07,
          "slackWeeks": 0,
          "onCriticalPath": true,
          "waitedForResources": true
        },
        {
          "packetId": "PAY-121",
          "startWeek": 5.07,
          "finishWeek": 17.82,
          "slackWeeks": 14.78,
          "onCriticalPath": false,
          "waitedForResources": true
        },
        {
          "packetId": "PAY-122",
          "startWeek": 5.31,
          "finishWeek": 18.53,
          "slackWeeks": 14.07,
          "onCriticalPath": false,
          "waitedForResources": true
        },
        {
          "packetId": "PAY-123",
          "startWeek": 5.45,
          "finishWeek": 19.23,
          "slackWeeks": 13.36,
          "onCriticalPath": false,
          "waitedForResources": true
        },
        {
          "packetId": "PAY-124",
          "startWeek": 5.68,
          "finishWeek": 19.71,
          "slackWeeks": 12.89,
          "onCriticalPath": false,
          "waitedForResources": true
        },
        {
          "packetId": "PAY-125",
          "startWeek": 5.81,
          "finishWeek": 20.41,
          "slackWeeks": 12.19,
          "onCriticalPath": false,
          "waitedForResources": true
        },
        {
          "packetId": "PAY-126",
          "startWeek": 6.04,
          "finishWeek": 21.12,
          "slackWeeks": 11.48,
          "onCriticalPath": false,
          "waitedForResources": true
        },
        {
          "packetId": "PAY-127",
          "startWeek": 6.26,
          "finishWeek": 21.59,
          "slackWeeks": 11.01,
          "onCriticalPath": false,
          "waitedForResources": true
        },
        {
          "packetId": "PAY-128",
          "startWeek": 6.4,
          "finishWeek": 22.72,
          "slackWeeks": 9.88,
          "onCriticalPath": false,
          "waitedForResources": true
        },
        {
          "packetId": "PAY-129",
          "startWeek": 6.76,
          "finishWeek": 23.47,
          "slackWeeks": 9.13,
          "onCriticalPath": false,
          "waitedForResources": true
        },
        {
          "packetId": "PAY-130",
          "startWeek": 7,
          "finishWeek": 24.6,
          "slackWeeks": 8,
          "onCriticalPath": false,
          "waitedForResources": true
        },
        {
          "packetId": "PAY-131",
          "startWeek": 7.36,
          "finishWeek": 25.07,
          "slackWeeks": 7.53,
          "onCriticalPath": false,
          "waitedForResources": true
        },
        {
          "packetId": "PAY-132",
          "startWeek": 7.49,
          "finishWeek": 25.78,
          "slackWeeks": 6.82,
          "onCriticalPath": false,
          "waitedForResources": true
        },
        {
          "packetId": "PAY-133",
          "startWeek": 7.72,
          "finishWeek": 26.25,
          "slackWeeks": 6.35,
          "onCriticalPath": false,
          "waitedForResources": true
        },
        {
          "packetId": "PAY-102",
          "startWeek": 7.85,
          "finishWeek": 27.38,
          "slackWeeks": 5.22,
          "onCriticalPath": false,
          "waitedForResources": true
        },
        {
          "packetId": "PAY-104",
          "startWeek": 8.08,
          "finishWeek": 28.51,
          "slackWeeks": 4.09,
          "onCriticalPath": false,
          "waitedForResources": true
        },
        {
          "packetId": "PAY-107",
          "startWeek": 8.44,
          "finishWeek": 29.63,
          "slackWeeks": 0,
          "onCriticalPath": true,
          "waitedForResources": true
        },
        {
          "packetId": "PAY-120",
          "startWeek": 17.07,
          "finishWeek": 30.76,
          "slackWeeks": 1.84,
          "onCriticalPath": false,
          "waitedForResources": false
        },
        {
          "packetId": "PAY-108",
          "startWeek": 29.63,
          "finishWeek": 31.47,
          "slackWeeks": 1.13,
          "onCriticalPath": false,
          "waitedForResources": false
        },
        {
          "packetId": "PAY-134",
          "startWeek": 29.86,
          "finishWeek": 32.6,
          "slackWeeks": 0,
          "onCriticalPath": true,
          "waitedForResources": true
        }
      ],
      "criticalPath": [
        "PAY-119",
        "PAY-107",
        "PAY-134"
      ],
      "risk": 0.243,
      "confidence": 0.639,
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
          "message": "Expected duration 32.6 weeks exceeds the 14-week deadline.",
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
          "ref": "mid-level-product-engineers",
          "label": "Mid-level product engineers",
          "type": "engineer",
          "level": "mid",
          "quantity": 7
        },
        {
          "ref": "senior-platform-engineers",
          "label": "Senior platform engineers",
          "type": "engineer",
          "level": "senior",
          "quantity": 1
        }
      ],
      "packets": [
        {
          "id": "PAY-101",
          "taskRefs": [
            "PAY-101"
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
            "pci",
            "synthetic-fixture"
          ],
          "securitySensitivity": "high",
          "dependencies": []
        },
        {
          "id": "PAY-102",
          "taskRefs": [
            "PAY-102"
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
            "PAY-101"
          ]
        },
        {
          "id": "PAY-103",
          "taskRefs": [
            "PAY-103"
          ],
          "category": "ledger",
          "effortHours": {
            "optimistic": 52,
            "expected": 78,
            "pessimistic": 117
          },
          "aiSuitability": 0.6,
          "requiredSkills": [
            "ledger",
            "synthetic-fixture"
          ],
          "securitySensitivity": "none",
          "dependencies": []
        },
        {
          "id": "PAY-104",
          "taskRefs": [
            "PAY-104"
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
          "dependencies": [
            "PAY-103"
          ]
        },
        {
          "id": "PAY-105",
          "taskRefs": [
            "PAY-105"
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
          "id": "PAY-106",
          "taskRefs": [
            "PAY-106"
          ],
          "category": "risk",
          "effortHours": {
            "optimistic": 52,
            "expected": 78,
            "pessimistic": 117
          },
          "aiSuitability": 0.6,
          "requiredSkills": [
            "risk",
            "synthetic-fixture"
          ],
          "securitySensitivity": "none",
          "dependencies": []
        },
        {
          "id": "PAY-107",
          "taskRefs": [
            "PAY-107"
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
          "dependencies": [
            "PAY-106"
          ]
        },
        {
          "id": "PAY-108",
          "taskRefs": [
            "PAY-108"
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
            "PAY-107"
          ]
        },
        {
          "id": "PAY-109",
          "taskRefs": [
            "PAY-109"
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
          "id": "PAY-110",
          "taskRefs": [
            "PAY-110"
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
          "id": "PAY-111",
          "taskRefs": [
            "PAY-111"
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
          "id": "PAY-112",
          "taskRefs": [
            "PAY-112"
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
          "id": "PAY-113",
          "taskRefs": [
            "PAY-113"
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
          "id": "PAY-114",
          "taskRefs": [
            "PAY-114"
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
          "id": "PAY-115",
          "taskRefs": [
            "PAY-115"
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
          "id": "PAY-116",
          "taskRefs": [
            "PAY-116"
          ],
          "category": "synthetic-fixture",
          "effortHours": {
            "optimistic": 52,
            "expected": 78,
            "pessimistic": 117
          },
          "aiSuitability": 0.6,
          "requiredSkills": [
            "synthetic-fixture"
          ],
          "securitySensitivity": "none",
          "dependencies": []
        },
        {
          "id": "PAY-117",
          "taskRefs": [
            "PAY-117"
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
          "id": "PAY-118",
          "taskRefs": [
            "PAY-118"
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
          "id": "PAY-119",
          "taskRefs": [
            "PAY-119"
          ],
          "category": "risk",
          "effortHours": {
            "optimistic": 52,
            "expected": 78,
            "pessimistic": 117
          },
          "aiSuitability": 0.6,
          "requiredSkills": [
            "risk",
            "synthetic-fixture"
          ],
          "securitySensitivity": "none",
          "dependencies": []
        },
        {
          "id": "PAY-120",
          "taskRefs": [
            "PAY-120"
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
          "dependencies": [
            "PAY-119"
          ]
        },
        {
          "id": "PAY-121",
          "taskRefs": [
            "PAY-121"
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
          "id": "PAY-122",
          "taskRefs": [
            "PAY-122"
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
            "compliance",
            "synthetic-fixture"
          ],
          "securitySensitivity": "high",
          "dependencies": []
        },
        {
          "id": "PAY-123",
          "taskRefs": [
            "PAY-123"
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
          "id": "PAY-124",
          "taskRefs": [
            "PAY-124"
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
          "id": "PAY-125",
          "taskRefs": [
            "PAY-125"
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
          "id": "PAY-126",
          "taskRefs": [
            "PAY-126"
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
          "id": "PAY-127",
          "taskRefs": [
            "PAY-127"
          ],
          "category": "infra",
          "effortHours": {
            "optimistic": 12,
            "expected": 18,
            "pessimistic": 27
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
          "id": "PAY-128",
          "taskRefs": [
            "PAY-128"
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
          "id": "PAY-129",
          "taskRefs": [
            "PAY-129"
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
          "id": "PAY-130",
          "taskRefs": [
            "PAY-130"
          ],
          "category": "risk",
          "effortHours": {
            "optimistic": 32,
            "expected": 48,
            "pessimistic": 72
          },
          "aiSuitability": 0.6,
          "requiredSkills": [
            "risk",
            "synthetic-fixture"
          ],
          "securitySensitivity": "none",
          "dependencies": []
        },
        {
          "id": "PAY-131",
          "taskRefs": [
            "PAY-131"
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
          "id": "PAY-132",
          "taskRefs": [
            "PAY-132"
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
          "id": "PAY-133",
          "taskRefs": [
            "PAY-133"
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
          "id": "PAY-134",
          "taskRefs": [
            "PAY-134"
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
          "dependencies": [
            "PAY-107"
          ]
        }
      ],
      "assignments": [
        {
          "packetId": "PAY-101",
          "resourceRef": "mid-level-product-engineers",
          "share": 1,
          "executionMode": "human"
        },
        {
          "packetId": "PAY-102",
          "resourceRef": "mid-level-product-engineers",
          "share": 1,
          "executionMode": "human"
        },
        {
          "packetId": "PAY-103",
          "resourceRef": "mid-level-product-engineers",
          "share": 1,
          "executionMode": "human"
        },
        {
          "packetId": "PAY-104",
          "resourceRef": "mid-level-product-engineers",
          "share": 1,
          "executionMode": "human"
        },
        {
          "packetId": "PAY-105",
          "resourceRef": "mid-level-product-engineers",
          "share": 1,
          "executionMode": "human"
        },
        {
          "packetId": "PAY-106",
          "resourceRef": "mid-level-product-engineers",
          "share": 1,
          "executionMode": "human"
        },
        {
          "packetId": "PAY-107",
          "resourceRef": "mid-level-product-engineers",
          "share": 1,
          "executionMode": "human"
        },
        {
          "packetId": "PAY-108",
          "resourceRef": "mid-level-product-engineers",
          "share": 1,
          "executionMode": "human"
        },
        {
          "packetId": "PAY-109",
          "resourceRef": "mid-level-product-engineers",
          "share": 1,
          "executionMode": "human"
        },
        {
          "packetId": "PAY-110",
          "resourceRef": "mid-level-product-engineers",
          "share": 1,
          "executionMode": "human"
        },
        {
          "packetId": "PAY-111",
          "resourceRef": "mid-level-product-engineers",
          "share": 1,
          "executionMode": "human"
        },
        {
          "packetId": "PAY-112",
          "resourceRef": "mid-level-product-engineers",
          "share": 1,
          "executionMode": "human"
        },
        {
          "packetId": "PAY-113",
          "resourceRef": "mid-level-product-engineers",
          "share": 1,
          "executionMode": "human"
        },
        {
          "packetId": "PAY-114",
          "resourceRef": "mid-level-product-engineers",
          "share": 1,
          "executionMode": "human"
        },
        {
          "packetId": "PAY-115",
          "resourceRef": "mid-level-product-engineers",
          "share": 1,
          "executionMode": "human"
        },
        {
          "packetId": "PAY-116",
          "resourceRef": "mid-level-product-engineers",
          "share": 1,
          "executionMode": "human"
        },
        {
          "packetId": "PAY-117",
          "resourceRef": "mid-level-product-engineers",
          "share": 1,
          "executionMode": "human"
        },
        {
          "packetId": "PAY-118",
          "resourceRef": "mid-level-product-engineers",
          "share": 1,
          "executionMode": "human"
        },
        {
          "packetId": "PAY-119",
          "resourceRef": "mid-level-product-engineers",
          "share": 1,
          "executionMode": "human"
        },
        {
          "packetId": "PAY-120",
          "resourceRef": "mid-level-product-engineers",
          "share": 1,
          "executionMode": "human"
        },
        {
          "packetId": "PAY-121",
          "resourceRef": "mid-level-product-engineers",
          "share": 1,
          "executionMode": "human"
        },
        {
          "packetId": "PAY-122",
          "resourceRef": "mid-level-product-engineers",
          "share": 1,
          "executionMode": "human"
        },
        {
          "packetId": "PAY-123",
          "resourceRef": "mid-level-product-engineers",
          "share": 1,
          "executionMode": "human"
        },
        {
          "packetId": "PAY-124",
          "resourceRef": "mid-level-product-engineers",
          "share": 1,
          "executionMode": "human"
        },
        {
          "packetId": "PAY-125",
          "resourceRef": "mid-level-product-engineers",
          "share": 1,
          "executionMode": "human"
        },
        {
          "packetId": "PAY-126",
          "resourceRef": "mid-level-product-engineers",
          "share": 1,
          "executionMode": "human"
        },
        {
          "packetId": "PAY-127",
          "resourceRef": "mid-level-product-engineers",
          "share": 1,
          "executionMode": "human"
        },
        {
          "packetId": "PAY-128",
          "resourceRef": "mid-level-product-engineers",
          "share": 1,
          "executionMode": "human"
        },
        {
          "packetId": "PAY-129",
          "resourceRef": "mid-level-product-engineers",
          "share": 1,
          "executionMode": "human"
        },
        {
          "packetId": "PAY-130",
          "resourceRef": "mid-level-product-engineers",
          "share": 1,
          "executionMode": "human"
        },
        {
          "packetId": "PAY-131",
          "resourceRef": "mid-level-product-engineers",
          "share": 1,
          "executionMode": "human"
        },
        {
          "packetId": "PAY-132",
          "resourceRef": "mid-level-product-engineers",
          "share": 1,
          "executionMode": "human"
        },
        {
          "packetId": "PAY-133",
          "resourceRef": "mid-level-product-engineers",
          "share": 1,
          "executionMode": "human"
        },
        {
          "packetId": "PAY-134",
          "resourceRef": "mid-level-product-engineers",
          "share": 1,
          "executionMode": "human"
        }
      ],
      "reviewChains": {
        "PAY-101": [
          {
            "resourceRef": "senior-platform-engineers",
            "hours": {
              "optimistic": 5.2,
              "expected": 7.800000000000001,
              "pessimistic": 11.700000000000001
            },
            "kind": "code_review"
          }
        ],
        "PAY-102": [
          {
            "resourceRef": "senior-platform-engineers",
            "hours": {
              "optimistic": 3.2,
              "expected": 4.800000000000001,
              "pessimistic": 7.2
            },
            "kind": "code_review"
          }
        ],
        "PAY-103": [
          {
            "resourceRef": "senior-platform-engineers",
            "hours": {
              "optimistic": 5.2,
              "expected": 7.800000000000001,
              "pessimistic": 11.700000000000001
            },
            "kind": "code_review"
          }
        ],
        "PAY-104": [
          {
            "resourceRef": "senior-platform-engineers",
            "hours": {
              "optimistic": 3.2,
              "expected": 4.800000000000001,
              "pessimistic": 7.2
            },
            "kind": "code_review"
          }
        ],
        "PAY-105": [
          {
            "resourceRef": "senior-platform-engineers",
            "hours": {
              "optimistic": 1.6,
              "expected": 3.2,
              "pessimistic": 6.4
            },
            "kind": "code_review"
          }
        ],
        "PAY-106": [
          {
            "resourceRef": "senior-platform-engineers",
            "hours": {
              "optimistic": 5.2,
              "expected": 7.800000000000001,
              "pessimistic": 11.700000000000001
            },
            "kind": "code_review"
          }
        ],
        "PAY-107": [
          {
            "resourceRef": "senior-platform-engineers",
            "hours": {
              "optimistic": 3.2,
              "expected": 4.800000000000001,
              "pessimistic": 7.2
            },
            "kind": "code_review"
          }
        ],
        "PAY-108": [
          {
            "resourceRef": "senior-platform-engineers",
            "hours": {
              "optimistic": 2,
              "expected": 3,
              "pessimistic": 4.5
            },
            "kind": "code_review"
          }
        ],
        "PAY-109": [
          {
            "resourceRef": "senior-platform-engineers",
            "hours": {
              "optimistic": 3.2,
              "expected": 4.800000000000001,
              "pessimistic": 7.2
            },
            "kind": "code_review"
          }
        ],
        "PAY-110": [
          {
            "resourceRef": "senior-platform-engineers",
            "hours": {
              "optimistic": 2,
              "expected": 3,
              "pessimistic": 4.5
            },
            "kind": "code_review"
          }
        ],
        "PAY-111": [
          {
            "resourceRef": "senior-platform-engineers",
            "hours": {
              "optimistic": 1.6,
              "expected": 3.2,
              "pessimistic": 6.4
            },
            "kind": "code_review"
          }
        ],
        "PAY-112": [
          {
            "resourceRef": "senior-platform-engineers",
            "hours": {
              "optimistic": 2,
              "expected": 3,
              "pessimistic": 4.5
            },
            "kind": "code_review"
          }
        ],
        "PAY-113": [
          {
            "resourceRef": "senior-platform-engineers",
            "hours": {
              "optimistic": 1.2000000000000002,
              "expected": 1.8,
              "pessimistic": 2.7
            },
            "kind": "code_review"
          }
        ],
        "PAY-114": [
          {
            "resourceRef": "senior-platform-engineers",
            "hours": {
              "optimistic": 2,
              "expected": 3,
              "pessimistic": 4.5
            },
            "kind": "code_review"
          }
        ],
        "PAY-115": [
          {
            "resourceRef": "senior-platform-engineers",
            "hours": {
              "optimistic": 3.2,
              "expected": 4.800000000000001,
              "pessimistic": 7.2
            },
            "kind": "code_review"
          }
        ],
        "PAY-116": [
          {
            "resourceRef": "senior-platform-engineers",
            "hours": {
              "optimistic": 5.2,
              "expected": 7.800000000000001,
              "pessimistic": 11.700000000000001
            },
            "kind": "code_review"
          }
        ],
        "PAY-117": [
          {
            "resourceRef": "senior-platform-engineers",
            "hours": {
              "optimistic": 1.2000000000000002,
              "expected": 1.8,
              "pessimistic": 2.7
            },
            "kind": "code_review"
          }
        ],
        "PAY-118": [
          {
            "resourceRef": "senior-platform-engineers",
            "hours": {
              "optimistic": 2,
              "expected": 3,
              "pessimistic": 4.5
            },
            "kind": "code_review"
          }
        ],
        "PAY-119": [
          {
            "resourceRef": "senior-platform-engineers",
            "hours": {
              "optimistic": 5.2,
              "expected": 7.800000000000001,
              "pessimistic": 11.700000000000001
            },
            "kind": "code_review"
          }
        ],
        "PAY-120": [
          {
            "resourceRef": "senior-platform-engineers",
            "hours": {
              "optimistic": 3.2,
              "expected": 4.800000000000001,
              "pessimistic": 7.2
            },
            "kind": "code_review"
          }
        ],
        "PAY-121": [
          {
            "resourceRef": "senior-platform-engineers",
            "hours": {
              "optimistic": 1.6,
              "expected": 3.2,
              "pessimistic": 6.4
            },
            "kind": "code_review"
          }
        ],
        "PAY-122": [
          {
            "resourceRef": "senior-platform-engineers",
            "hours": {
              "optimistic": 2,
              "expected": 3,
              "pessimistic": 4.5
            },
            "kind": "code_review"
          }
        ],
        "PAY-123": [
          {
            "resourceRef": "senior-platform-engineers",
            "hours": {
              "optimistic": 2,
              "expected": 3,
              "pessimistic": 4.5
            },
            "kind": "code_review"
          }
        ],
        "PAY-124": [
          {
            "resourceRef": "senior-platform-engineers",
            "hours": {
              "optimistic": 1.2000000000000002,
              "expected": 1.8,
              "pessimistic": 2.7
            },
            "kind": "code_review"
          }
        ],
        "PAY-125": [
          {
            "resourceRef": "senior-platform-engineers",
            "hours": {
              "optimistic": 2,
              "expected": 3,
              "pessimistic": 4.5
            },
            "kind": "code_review"
          }
        ],
        "PAY-126": [
          {
            "resourceRef": "senior-platform-engineers",
            "hours": {
              "optimistic": 2,
              "expected": 3,
              "pessimistic": 4.5
            },
            "kind": "code_review"
          }
        ],
        "PAY-127": [
          {
            "resourceRef": "senior-platform-engineers",
            "hours": {
              "optimistic": 1.2000000000000002,
              "expected": 1.8,
              "pessimistic": 2.7
            },
            "kind": "code_review"
          }
        ],
        "PAY-128": [
          {
            "resourceRef": "senior-platform-engineers",
            "hours": {
              "optimistic": 3.2,
              "expected": 4.800000000000001,
              "pessimistic": 7.2
            },
            "kind": "code_review"
          }
        ],
        "PAY-129": [
          {
            "resourceRef": "senior-platform-engineers",
            "hours": {
              "optimistic": 1.6,
              "expected": 3.2,
              "pessimistic": 6.4
            },
            "kind": "code_review"
          }
        ],
        "PAY-130": [
          {
            "resourceRef": "senior-platform-engineers",
            "hours": {
              "optimistic": 3.2,
              "expected": 4.800000000000001,
              "pessimistic": 7.2
            },
            "kind": "code_review"
          }
        ],
        "PAY-131": [
          {
            "resourceRef": "senior-platform-engineers",
            "hours": {
              "optimistic": 1.2000000000000002,
              "expected": 1.8,
              "pessimistic": 2.7
            },
            "kind": "code_review"
          }
        ],
        "PAY-132": [
          {
            "resourceRef": "senior-platform-engineers",
            "hours": {
              "optimistic": 2,
              "expected": 3,
              "pessimistic": 4.5
            },
            "kind": "code_review"
          }
        ],
        "PAY-133": [
          {
            "resourceRef": "senior-platform-engineers",
            "hours": {
              "optimistic": 1.2000000000000002,
              "expected": 1.8,
              "pessimistic": 2.7
            },
            "kind": "code_review"
          }
        ],
        "PAY-134": [
          {
            "resourceRef": "senior-platform-engineers",
            "hours": {
              "optimistic": 3.2,
              "expected": 4.800000000000001,
              "pessimistic": 7.2
            },
            "kind": "code_review"
          }
        ]
      },
      "mentorships": [],
      "cost": {
        "labor": {
          "optimistic": 46410,
          "expected": 83652.8,
          "pessimistic": 150011.4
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
          "optimistic": 9282,
          "expected": 16296,
          "pessimistic": 29414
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
          "optimistic": 3053.23,
          "expected": 4689.78,
          "pessimistic": 7253.79
        },
        "rework": {
          "optimistic": 1949.22,
          "expected": 3513.42,
          "pessimistic": 6300.48
        },
        "total": {
          "optimistic": 60694.45,
          "expected": 108152,
          "pessimistic": 192979.67
        },
        "assumptions": [
          "Coordination overhead: k=0.05 across 8 people at avg $104/h."
        ],
        "warnings": []
      },
      "durationWeeks": {
        "optimistic": 20.97,
        "expected": 32.21,
        "pessimistic": 49.82
      },
      "schedule": [
        {
          "packetId": "PAY-101",
          "startWeek": 0,
          "finishWeek": 2.09,
          "slackWeeks": 1.47,
          "onCriticalPath": false,
          "waitedForResources": false
        },
        {
          "packetId": "PAY-103",
          "startWeek": 0.25,
          "finishWeek": 3.93,
          "slackWeeks": 0,
          "onCriticalPath": true,
          "waitedForResources": true
        },
        {
          "packetId": "PAY-105",
          "startWeek": 0.51,
          "finishWeek": 4.68,
          "slackWeeks": 27.53,
          "onCriticalPath": false,
          "waitedForResources": true
        },
        {
          "packetId": "PAY-106",
          "startWeek": 0.61,
          "finishWeek": 6.51,
          "slackWeeks": 0,
          "onCriticalPath": true,
          "waitedForResources": true
        },
        {
          "packetId": "PAY-109",
          "startWeek": 0.87,
          "finishWeek": 7.64,
          "slackWeeks": 24.56,
          "onCriticalPath": false,
          "waitedForResources": true
        },
        {
          "packetId": "PAY-110",
          "startWeek": 1.03,
          "finishWeek": 8.35,
          "slackWeeks": 23.86,
          "onCriticalPath": false,
          "waitedForResources": true
        },
        {
          "packetId": "PAY-111",
          "startWeek": 1.12,
          "finishWeek": 9.1,
          "slackWeeks": 23.11,
          "onCriticalPath": false,
          "waitedForResources": true
        },
        {
          "packetId": "PAY-112",
          "startWeek": 1.23,
          "finishWeek": 9.81,
          "slackWeeks": 22.4,
          "onCriticalPath": false,
          "waitedForResources": true
        },
        {
          "packetId": "PAY-113",
          "startWeek": 1.33,
          "finishWeek": 10.23,
          "slackWeeks": 21.98,
          "onCriticalPath": false,
          "waitedForResources": true
        },
        {
          "packetId": "PAY-114",
          "startWeek": 1.39,
          "finishWeek": 10.94,
          "slackWeeks": 21.27,
          "onCriticalPath": false,
          "waitedForResources": true
        },
        {
          "packetId": "PAY-115",
          "startWeek": 1.48,
          "finishWeek": 12.07,
          "slackWeeks": 20.14,
          "onCriticalPath": false,
          "waitedForResources": true
        },
        {
          "packetId": "PAY-116",
          "startWeek": 1.64,
          "finishWeek": 13.9,
          "slackWeeks": 18.31,
          "onCriticalPath": false,
          "waitedForResources": true
        },
        {
          "packetId": "PAY-117",
          "startWeek": 1.9,
          "finishWeek": 14.33,
          "slackWeeks": 17.88,
          "onCriticalPath": false,
          "waitedForResources": true
        },
        {
          "packetId": "PAY-118",
          "startWeek": 1.95,
          "finishWeek": 15.03,
          "slackWeeks": 17.18,
          "onCriticalPath": false,
          "waitedForResources": true
        },
        {
          "packetId": "PAY-119",
          "startWeek": 2.05,
          "finishWeek": 16.87,
          "slackWeeks": 0,
          "onCriticalPath": true,
          "waitedForResources": true
        },
        {
          "packetId": "PAY-121",
          "startWeek": 2.31,
          "finishWeek": 17.62,
          "slackWeeks": 14.59,
          "onCriticalPath": false,
          "waitedForResources": true
        },
        {
          "packetId": "PAY-122",
          "startWeek": 2.41,
          "finishWeek": 18.33,
          "slackWeeks": 13.88,
          "onCriticalPath": false,
          "waitedForResources": true
        },
        {
          "packetId": "PAY-123",
          "startWeek": 2.51,
          "finishWeek": 19.03,
          "slackWeeks": 13.18,
          "onCriticalPath": false,
          "waitedForResources": true
        },
        {
          "packetId": "PAY-124",
          "startWeek": 2.61,
          "finishWeek": 19.45,
          "slackWeeks": 12.75,
          "onCriticalPath": false,
          "waitedForResources": true
        },
        {
          "packetId": "PAY-125",
          "startWeek": 2.67,
          "finishWeek": 20.16,
          "slackWeeks": 12.05,
          "onCriticalPath": false,
          "waitedForResources": true
        },
        {
          "packetId": "PAY-126",
          "startWeek": 2.76,
          "finishWeek": 20.87,
          "slackWeeks": 11.34,
          "onCriticalPath": false,
          "waitedForResources": true
        },
        {
          "packetId": "PAY-127",
          "startWeek": 2.86,
          "finishWeek": 21.29,
          "slackWeeks": 10.92,
          "onCriticalPath": false,
          "waitedForResources": true
        },
        {
          "packetId": "PAY-128",
          "startWeek": 2.92,
          "finishWeek": 22.42,
          "slackWeeks": 9.79,
          "onCriticalPath": false,
          "waitedForResources": true
        },
        {
          "packetId": "PAY-129",
          "startWeek": 3.08,
          "finishWeek": 23.17,
          "slackWeeks": 9.04,
          "onCriticalPath": false,
          "waitedForResources": true
        },
        {
          "packetId": "PAY-130",
          "startWeek": 3.18,
          "finishWeek": 24.3,
          "slackWeeks": 7.91,
          "onCriticalPath": false,
          "waitedForResources": true
        },
        {
          "packetId": "PAY-131",
          "startWeek": 3.34,
          "finishWeek": 24.73,
          "slackWeeks": 7.48,
          "onCriticalPath": false,
          "waitedForResources": true
        },
        {
          "packetId": "PAY-132",
          "startWeek": 3.4,
          "finishWeek": 25.43,
          "slackWeeks": 6.78,
          "onCriticalPath": false,
          "waitedForResources": true
        },
        {
          "packetId": "PAY-133",
          "startWeek": 3.5,
          "finishWeek": 25.85,
          "slackWeeks": 6.35,
          "onCriticalPath": false,
          "waitedForResources": true
        },
        {
          "packetId": "PAY-102",
          "startWeek": 3.56,
          "finishWeek": 26.98,
          "slackWeeks": 5.22,
          "onCriticalPath": false,
          "waitedForResources": true
        },
        {
          "packetId": "PAY-104",
          "startWeek": 3.93,
          "finishWeek": 28.11,
          "slackWeeks": 4.09,
          "onCriticalPath": false,
          "waitedForResources": false
        },
        {
          "packetId": "PAY-107",
          "startWeek": 6.51,
          "finishWeek": 29.24,
          "slackWeeks": 0,
          "onCriticalPath": true,
          "waitedForResources": false
        },
        {
          "packetId": "PAY-120",
          "startWeek": 16.87,
          "finishWeek": 30.37,
          "slackWeeks": 1.84,
          "onCriticalPath": false,
          "waitedForResources": false
        },
        {
          "packetId": "PAY-108",
          "startWeek": 29.24,
          "finishWeek": 31.08,
          "slackWeeks": 1.13,
          "onCriticalPath": false,
          "waitedForResources": false
        },
        {
          "packetId": "PAY-134",
          "startWeek": 29.34,
          "finishWeek": 32.21,
          "slackWeeks": 0,
          "onCriticalPath": true,
          "waitedForResources": true
        }
      ],
      "criticalPath": [
        "PAY-103",
        "PAY-106",
        "PAY-119",
        "PAY-107",
        "PAY-134"
      ],
      "risk": 0.084,
      "confidence": 0.647,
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
          "message": "Expected duration 32.21 weeks exceeds the 14-week deadline.",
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
          "ref": "mid-level-product-engineers",
          "label": "Mid-level product engineers",
          "type": "engineer",
          "level": "mid",
          "quantity": 1
        },
        {
          "ref": "senior-platform-engineers",
          "label": "Senior platform engineers",
          "type": "engineer",
          "level": "senior",
          "quantity": 1
        }
      ],
      "packets": [
        {
          "id": "PAY-101",
          "taskRefs": [
            "PAY-101"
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
            "pci",
            "synthetic-fixture"
          ],
          "securitySensitivity": "high",
          "dependencies": []
        },
        {
          "id": "PAY-102",
          "taskRefs": [
            "PAY-102"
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
            "PAY-101"
          ]
        },
        {
          "id": "PAY-103",
          "taskRefs": [
            "PAY-103"
          ],
          "category": "ledger",
          "effortHours": {
            "optimistic": 52,
            "expected": 78,
            "pessimistic": 117
          },
          "aiSuitability": 0.6,
          "requiredSkills": [
            "ledger",
            "synthetic-fixture"
          ],
          "securitySensitivity": "none",
          "dependencies": []
        },
        {
          "id": "PAY-104",
          "taskRefs": [
            "PAY-104"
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
          "dependencies": [
            "PAY-103"
          ]
        },
        {
          "id": "PAY-105",
          "taskRefs": [
            "PAY-105"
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
          "id": "PAY-106",
          "taskRefs": [
            "PAY-106"
          ],
          "category": "risk",
          "effortHours": {
            "optimistic": 52,
            "expected": 78,
            "pessimistic": 117
          },
          "aiSuitability": 0.6,
          "requiredSkills": [
            "risk",
            "synthetic-fixture"
          ],
          "securitySensitivity": "none",
          "dependencies": []
        },
        {
          "id": "PAY-107",
          "taskRefs": [
            "PAY-107"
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
          "dependencies": [
            "PAY-106"
          ]
        },
        {
          "id": "PAY-108",
          "taskRefs": [
            "PAY-108"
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
            "PAY-107"
          ]
        },
        {
          "id": "PAY-109",
          "taskRefs": [
            "PAY-109"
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
          "id": "PAY-110",
          "taskRefs": [
            "PAY-110"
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
          "id": "PAY-111",
          "taskRefs": [
            "PAY-111"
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
          "id": "PAY-112",
          "taskRefs": [
            "PAY-112"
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
          "id": "PAY-113",
          "taskRefs": [
            "PAY-113"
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
          "id": "PAY-114",
          "taskRefs": [
            "PAY-114"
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
          "id": "PAY-115",
          "taskRefs": [
            "PAY-115"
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
          "id": "PAY-116",
          "taskRefs": [
            "PAY-116"
          ],
          "category": "synthetic-fixture",
          "effortHours": {
            "optimistic": 52,
            "expected": 78,
            "pessimistic": 117
          },
          "aiSuitability": 0.6,
          "requiredSkills": [
            "synthetic-fixture"
          ],
          "securitySensitivity": "none",
          "dependencies": []
        },
        {
          "id": "PAY-117",
          "taskRefs": [
            "PAY-117"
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
          "id": "PAY-118",
          "taskRefs": [
            "PAY-118"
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
          "id": "PAY-119",
          "taskRefs": [
            "PAY-119"
          ],
          "category": "risk",
          "effortHours": {
            "optimistic": 52,
            "expected": 78,
            "pessimistic": 117
          },
          "aiSuitability": 0.6,
          "requiredSkills": [
            "risk",
            "synthetic-fixture"
          ],
          "securitySensitivity": "none",
          "dependencies": []
        },
        {
          "id": "PAY-120",
          "taskRefs": [
            "PAY-120"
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
          "dependencies": [
            "PAY-119"
          ]
        },
        {
          "id": "PAY-121",
          "taskRefs": [
            "PAY-121"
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
          "id": "PAY-122",
          "taskRefs": [
            "PAY-122"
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
            "compliance",
            "synthetic-fixture"
          ],
          "securitySensitivity": "high",
          "dependencies": []
        },
        {
          "id": "PAY-123",
          "taskRefs": [
            "PAY-123"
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
          "id": "PAY-124",
          "taskRefs": [
            "PAY-124"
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
          "id": "PAY-125",
          "taskRefs": [
            "PAY-125"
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
          "id": "PAY-126",
          "taskRefs": [
            "PAY-126"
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
          "id": "PAY-127",
          "taskRefs": [
            "PAY-127"
          ],
          "category": "infra",
          "effortHours": {
            "optimistic": 12,
            "expected": 18,
            "pessimistic": 27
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
          "id": "PAY-128",
          "taskRefs": [
            "PAY-128"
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
          "id": "PAY-129",
          "taskRefs": [
            "PAY-129"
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
          "id": "PAY-130",
          "taskRefs": [
            "PAY-130"
          ],
          "category": "risk",
          "effortHours": {
            "optimistic": 32,
            "expected": 48,
            "pessimistic": 72
          },
          "aiSuitability": 0.6,
          "requiredSkills": [
            "risk",
            "synthetic-fixture"
          ],
          "securitySensitivity": "none",
          "dependencies": []
        },
        {
          "id": "PAY-131",
          "taskRefs": [
            "PAY-131"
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
          "id": "PAY-132",
          "taskRefs": [
            "PAY-132"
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
          "id": "PAY-133",
          "taskRefs": [
            "PAY-133"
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
          "id": "PAY-134",
          "taskRefs": [
            "PAY-134"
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
          "dependencies": [
            "PAY-107"
          ]
        }
      ],
      "assignments": [
        {
          "packetId": "PAY-101",
          "resourceRef": "mid-level-product-engineers",
          "share": 1,
          "executionMode": "human"
        },
        {
          "packetId": "PAY-102",
          "resourceRef": "mid-level-product-engineers",
          "share": 1,
          "executionMode": "human"
        },
        {
          "packetId": "PAY-103",
          "resourceRef": "ai-coding-agents",
          "share": 1,
          "executionMode": "ai_generation"
        },
        {
          "packetId": "PAY-104",
          "resourceRef": "ai-coding-agents",
          "share": 1,
          "executionMode": "ai_generation"
        },
        {
          "packetId": "PAY-105",
          "resourceRef": "ai-coding-agents",
          "share": 1,
          "executionMode": "ai_generation"
        },
        {
          "packetId": "PAY-106",
          "resourceRef": "ai-coding-agents",
          "share": 1,
          "executionMode": "ai_generation"
        },
        {
          "packetId": "PAY-107",
          "resourceRef": "ai-coding-agents",
          "share": 1,
          "executionMode": "ai_generation"
        },
        {
          "packetId": "PAY-108",
          "resourceRef": "ai-coding-agents",
          "share": 1,
          "executionMode": "ai_generation"
        },
        {
          "packetId": "PAY-109",
          "resourceRef": "ai-coding-agents",
          "share": 1,
          "executionMode": "ai_generation"
        },
        {
          "packetId": "PAY-110",
          "resourceRef": "ai-coding-agents",
          "share": 1,
          "executionMode": "ai_generation"
        },
        {
          "packetId": "PAY-111",
          "resourceRef": "ai-coding-agents",
          "share": 1,
          "executionMode": "ai_generation"
        },
        {
          "packetId": "PAY-112",
          "resourceRef": "ai-coding-agents",
          "share": 1,
          "executionMode": "ai_generation"
        },
        {
          "packetId": "PAY-113",
          "resourceRef": "ai-coding-agents",
          "share": 1,
          "executionMode": "ai_generation"
        },
        {
          "packetId": "PAY-114",
          "resourceRef": "ai-coding-agents",
          "share": 1,
          "executionMode": "ai_generation"
        },
        {
          "packetId": "PAY-115",
          "resourceRef": "ai-coding-agents",
          "share": 1,
          "executionMode": "ai_generation"
        },
        {
          "packetId": "PAY-116",
          "resourceRef": "ai-coding-agents",
          "share": 1,
          "executionMode": "ai_generation"
        },
        {
          "packetId": "PAY-117",
          "resourceRef": "ai-coding-agents",
          "share": 1,
          "executionMode": "ai_generation"
        },
        {
          "packetId": "PAY-118",
          "resourceRef": "ai-coding-agents",
          "share": 1,
          "executionMode": "ai_generation"
        },
        {
          "packetId": "PAY-119",
          "resourceRef": "ai-coding-agents",
          "share": 1,
          "executionMode": "ai_generation"
        },
        {
          "packetId": "PAY-120",
          "resourceRef": "ai-coding-agents",
          "share": 1,
          "executionMode": "ai_generation"
        },
        {
          "packetId": "PAY-121",
          "resourceRef": "ai-coding-agents",
          "share": 1,
          "executionMode": "ai_generation"
        },
        {
          "packetId": "PAY-122",
          "resourceRef": "mid-level-product-engineers",
          "share": 1,
          "executionMode": "human"
        },
        {
          "packetId": "PAY-123",
          "resourceRef": "ai-coding-agents",
          "share": 1,
          "executionMode": "ai_generation"
        },
        {
          "packetId": "PAY-124",
          "resourceRef": "ai-coding-agents",
          "share": 1,
          "executionMode": "ai_generation"
        },
        {
          "packetId": "PAY-125",
          "resourceRef": "ai-coding-agents",
          "share": 1,
          "executionMode": "ai_generation"
        },
        {
          "packetId": "PAY-126",
          "resourceRef": "ai-coding-agents",
          "share": 1,
          "executionMode": "ai_generation"
        },
        {
          "packetId": "PAY-127",
          "resourceRef": "ai-coding-agents",
          "share": 1,
          "executionMode": "ai_generation"
        },
        {
          "packetId": "PAY-128",
          "resourceRef": "ai-coding-agents",
          "share": 1,
          "executionMode": "ai_generation"
        },
        {
          "packetId": "PAY-129",
          "resourceRef": "ai-coding-agents",
          "share": 1,
          "executionMode": "ai_generation"
        },
        {
          "packetId": "PAY-130",
          "resourceRef": "ai-coding-agents",
          "share": 1,
          "executionMode": "ai_generation"
        },
        {
          "packetId": "PAY-131",
          "resourceRef": "ai-coding-agents",
          "share": 1,
          "executionMode": "ai_generation"
        },
        {
          "packetId": "PAY-132",
          "resourceRef": "ai-coding-agents",
          "share": 1,
          "executionMode": "ai_generation"
        },
        {
          "packetId": "PAY-133",
          "resourceRef": "ai-coding-agents",
          "share": 1,
          "executionMode": "ai_generation"
        },
        {
          "packetId": "PAY-134",
          "resourceRef": "ai-coding-agents",
          "share": 1,
          "executionMode": "ai_generation"
        }
      ],
      "reviewChains": {
        "PAY-101": [
          {
            "resourceRef": "senior-platform-engineers",
            "hours": {
              "optimistic": 5.2,
              "expected": 7.800000000000001,
              "pessimistic": 11.700000000000001
            },
            "kind": "code_review"
          }
        ],
        "PAY-102": [
          {
            "resourceRef": "senior-platform-engineers",
            "hours": {
              "optimistic": 3.2,
              "expected": 4.800000000000001,
              "pessimistic": 7.2
            },
            "kind": "code_review"
          }
        ],
        "PAY-103": [
          {
            "resourceRef": "senior-platform-engineers",
            "hours": {
              "optimistic": 5.2,
              "expected": 7.800000000000001,
              "pessimistic": 11.700000000000001
            },
            "kind": "code_review"
          }
        ],
        "PAY-104": [
          {
            "resourceRef": "senior-platform-engineers",
            "hours": {
              "optimistic": 3.2,
              "expected": 4.800000000000001,
              "pessimistic": 7.2
            },
            "kind": "code_review"
          }
        ],
        "PAY-105": [
          {
            "resourceRef": "senior-platform-engineers",
            "hours": {
              "optimistic": 1.6,
              "expected": 3.2,
              "pessimistic": 6.4
            },
            "kind": "code_review"
          }
        ],
        "PAY-106": [
          {
            "resourceRef": "senior-platform-engineers",
            "hours": {
              "optimistic": 5.2,
              "expected": 7.800000000000001,
              "pessimistic": 11.700000000000001
            },
            "kind": "code_review"
          }
        ],
        "PAY-107": [
          {
            "resourceRef": "senior-platform-engineers",
            "hours": {
              "optimistic": 3.2,
              "expected": 4.800000000000001,
              "pessimistic": 7.2
            },
            "kind": "code_review"
          }
        ],
        "PAY-108": [
          {
            "resourceRef": "senior-platform-engineers",
            "hours": {
              "optimistic": 2,
              "expected": 3,
              "pessimistic": 4.5
            },
            "kind": "code_review"
          }
        ],
        "PAY-109": [
          {
            "resourceRef": "senior-platform-engineers",
            "hours": {
              "optimistic": 3.2,
              "expected": 4.800000000000001,
              "pessimistic": 7.2
            },
            "kind": "code_review"
          }
        ],
        "PAY-110": [
          {
            "resourceRef": "senior-platform-engineers",
            "hours": {
              "optimistic": 2,
              "expected": 3,
              "pessimistic": 4.5
            },
            "kind": "code_review"
          }
        ],
        "PAY-111": [
          {
            "resourceRef": "senior-platform-engineers",
            "hours": {
              "optimistic": 1.6,
              "expected": 3.2,
              "pessimistic": 6.4
            },
            "kind": "code_review"
          }
        ],
        "PAY-112": [
          {
            "resourceRef": "senior-platform-engineers",
            "hours": {
              "optimistic": 2,
              "expected": 3,
              "pessimistic": 4.5
            },
            "kind": "code_review"
          }
        ],
        "PAY-113": [
          {
            "resourceRef": "senior-platform-engineers",
            "hours": {
              "optimistic": 1.2000000000000002,
              "expected": 2,
              "pessimistic": 4
            },
            "kind": "code_review"
          }
        ],
        "PAY-114": [
          {
            "resourceRef": "senior-platform-engineers",
            "hours": {
              "optimistic": 2,
              "expected": 3,
              "pessimistic": 4.5
            },
            "kind": "code_review"
          }
        ],
        "PAY-115": [
          {
            "resourceRef": "senior-platform-engineers",
            "hours": {
              "optimistic": 3.2,
              "expected": 4.800000000000001,
              "pessimistic": 7.2
            },
            "kind": "code_review"
          }
        ],
        "PAY-116": [
          {
            "resourceRef": "senior-platform-engineers",
            "hours": {
              "optimistic": 5.2,
              "expected": 7.800000000000001,
              "pessimistic": 11.700000000000001
            },
            "kind": "code_review"
          }
        ],
        "PAY-117": [
          {
            "resourceRef": "senior-platform-engineers",
            "hours": {
              "optimistic": 1.2000000000000002,
              "expected": 2,
              "pessimistic": 4
            },
            "kind": "code_review"
          }
        ],
        "PAY-118": [
          {
            "resourceRef": "senior-platform-engineers",
            "hours": {
              "optimistic": 2,
              "expected": 3,
              "pessimistic": 4.5
            },
            "kind": "code_review"
          }
        ],
        "PAY-119": [
          {
            "resourceRef": "senior-platform-engineers",
            "hours": {
              "optimistic": 5.2,
              "expected": 7.800000000000001,
              "pessimistic": 11.700000000000001
            },
            "kind": "code_review"
          }
        ],
        "PAY-120": [
          {
            "resourceRef": "senior-platform-engineers",
            "hours": {
              "optimistic": 3.2,
              "expected": 4.800000000000001,
              "pessimistic": 7.2
            },
            "kind": "code_review"
          }
        ],
        "PAY-121": [
          {
            "resourceRef": "senior-platform-engineers",
            "hours": {
              "optimistic": 1.6,
              "expected": 3.2,
              "pessimistic": 6.4
            },
            "kind": "code_review"
          }
        ],
        "PAY-122": [
          {
            "resourceRef": "senior-platform-engineers",
            "hours": {
              "optimistic": 2,
              "expected": 3,
              "pessimistic": 4.5
            },
            "kind": "code_review"
          }
        ],
        "PAY-123": [
          {
            "resourceRef": "senior-platform-engineers",
            "hours": {
              "optimistic": 2,
              "expected": 3,
              "pessimistic": 4.5
            },
            "kind": "code_review"
          }
        ],
        "PAY-124": [
          {
            "resourceRef": "senior-platform-engineers",
            "hours": {
              "optimistic": 1.2000000000000002,
              "expected": 2,
              "pessimistic": 4
            },
            "kind": "code_review"
          }
        ],
        "PAY-125": [
          {
            "resourceRef": "senior-platform-engineers",
            "hours": {
              "optimistic": 2,
              "expected": 3,
              "pessimistic": 4.5
            },
            "kind": "code_review"
          }
        ],
        "PAY-126": [
          {
            "resourceRef": "senior-platform-engineers",
            "hours": {
              "optimistic": 2,
              "expected": 3,
              "pessimistic": 4.5
            },
            "kind": "code_review"
          }
        ],
        "PAY-127": [
          {
            "resourceRef": "senior-platform-engineers",
            "hours": {
              "optimistic": 1.2000000000000002,
              "expected": 2,
              "pessimistic": 4
            },
            "kind": "code_review"
          }
        ],
        "PAY-128": [
          {
            "resourceRef": "senior-platform-engineers",
            "hours": {
              "optimistic": 3.2,
              "expected": 4.800000000000001,
              "pessimistic": 7.2
            },
            "kind": "code_review"
          }
        ],
        "PAY-129": [
          {
            "resourceRef": "senior-platform-engineers",
            "hours": {
              "optimistic": 1.6,
              "expected": 3.2,
              "pessimistic": 6.4
            },
            "kind": "code_review"
          }
        ],
        "PAY-130": [
          {
            "resourceRef": "senior-platform-engineers",
            "hours": {
              "optimistic": 3.2,
              "expected": 4.800000000000001,
              "pessimistic": 7.2
            },
            "kind": "code_review"
          }
        ],
        "PAY-131": [
          {
            "resourceRef": "senior-platform-engineers",
            "hours": {
              "optimistic": 1.2000000000000002,
              "expected": 2,
              "pessimistic": 4
            },
            "kind": "code_review"
          }
        ],
        "PAY-132": [
          {
            "resourceRef": "senior-platform-engineers",
            "hours": {
              "optimistic": 2,
              "expected": 3,
              "pessimistic": 4.5
            },
            "kind": "code_review"
          }
        ],
        "PAY-133": [
          {
            "resourceRef": "senior-platform-engineers",
            "hours": {
              "optimistic": 1.2000000000000002,
              "expected": 2,
              "pessimistic": 4
            },
            "kind": "code_review"
          }
        ],
        "PAY-134": [
          {
            "resourceRef": "senior-platform-engineers",
            "hours": {
              "optimistic": 3.2,
              "expected": 4.800000000000001,
              "pessimistic": 7.2
            },
            "kind": "code_review"
          }
        ]
      },
      "mentorships": [],
      "cost": {
        "labor": {
          "optimistic": 5460,
          "expected": 9609.6,
          "pessimistic": 16707.6
        },
        "ai": {
          "optimistic": 134.89,
          "expected": 207.88,
          "pessimistic": 322.88
        },
        "mentor": {
          "optimistic": 0,
          "expected": 0,
          "pessimistic": 0
        },
        "reviewer": {
          "optimistic": 9282,
          "expected": 16440,
          "pessimistic": 30506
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
          "optimistic": 114.35,
          "expected": 176.9,
          "pessimistic": 280.54
        },
        "rework": {
          "optimistic": 2637.18,
          "expected": 4644.26,
          "pessimistic": 8386.29
        },
        "total": {
          "optimistic": 17628.42,
          "expected": 31078.64,
          "pessimistic": 56203.31
        },
        "assumptions": [
          "AI cost for PAY-103: 30k in / 15k out tokens per effort hour, retry factor 1.18 from model reliability 0.85.",
          "AI cost for PAY-104: 30k in / 15k out tokens per effort hour, retry factor 1.18 from model reliability 0.85.",
          "AI cost for PAY-105: 30k in / 15k out tokens per effort hour, retry factor 1.18 from model reliability 0.85.",
          "AI cost for PAY-106: 30k in / 15k out tokens per effort hour, retry factor 1.18 from model reliability 0.85.",
          "AI cost for PAY-107: 30k in / 15k out tokens per effort hour, retry factor 1.18 from model reliability 0.85.",
          "AI cost for PAY-108: 30k in / 15k out tokens per effort hour, retry factor 1.18 from model reliability 0.85.",
          "AI cost for PAY-109: 30k in / 15k out tokens per effort hour, retry factor 1.18 from model reliability 0.85.",
          "AI cost for PAY-110: 30k in / 15k out tokens per effort hour, retry factor 1.18 from model reliability 0.85.",
          "AI cost for PAY-111: 30k in / 15k out tokens per effort hour, retry factor 1.18 from model reliability 0.85.",
          "AI cost for PAY-112: 30k in / 15k out tokens per effort hour, retry factor 1.18 from model reliability 0.85.",
          "AI cost for PAY-113: 30k in / 15k out tokens per effort hour, retry factor 1.18 from model reliability 0.85.",
          "AI cost for PAY-114: 30k in / 15k out tokens per effort hour, retry factor 1.18 from model reliability 0.85.",
          "AI cost for PAY-115: 30k in / 15k out tokens per effort hour, retry factor 1.18 from model reliability 0.85.",
          "AI cost for PAY-116: 30k in / 15k out tokens per effort hour, retry factor 1.18 from model reliability 0.85.",
          "AI cost for PAY-117: 30k in / 15k out tokens per effort hour, retry factor 1.18 from model reliability 0.85.",
          "AI cost for PAY-118: 30k in / 15k out tokens per effort hour, retry factor 1.18 from model reliability 0.85.",
          "AI cost for PAY-119: 30k in / 15k out tokens per effort hour, retry factor 1.18 from model reliability 0.85.",
          "AI cost for PAY-120: 30k in / 15k out tokens per effort hour, retry factor 1.18 from model reliability 0.85.",
          "AI cost for PAY-121: 30k in / 15k out tokens per effort hour, retry factor 1.18 from model reliability 0.85.",
          "AI cost for PAY-123: 30k in / 15k out tokens per effort hour, retry factor 1.18 from model reliability 0.85.",
          "AI cost for PAY-124: 30k in / 15k out tokens per effort hour, retry factor 1.18 from model reliability 0.85.",
          "AI cost for PAY-125: 30k in / 15k out tokens per effort hour, retry factor 1.18 from model reliability 0.85.",
          "AI cost for PAY-126: 30k in / 15k out tokens per effort hour, retry factor 1.18 from model reliability 0.85.",
          "AI cost for PAY-127: 30k in / 15k out tokens per effort hour, retry factor 1.18 from model reliability 0.85.",
          "AI cost for PAY-128: 30k in / 15k out tokens per effort hour, retry factor 1.18 from model reliability 0.85.",
          "AI cost for PAY-129: 30k in / 15k out tokens per effort hour, retry factor 1.18 from model reliability 0.85.",
          "AI cost for PAY-130: 30k in / 15k out tokens per effort hour, retry factor 1.18 from model reliability 0.85.",
          "AI cost for PAY-131: 30k in / 15k out tokens per effort hour, retry factor 1.18 from model reliability 0.85.",
          "AI cost for PAY-132: 30k in / 15k out tokens per effort hour, retry factor 1.18 from model reliability 0.85.",
          "AI cost for PAY-133: 30k in / 15k out tokens per effort hour, retry factor 1.18 from model reliability 0.85.",
          "AI cost for PAY-134: 30k in / 15k out tokens per effort hour, retry factor 1.18 from model reliability 0.85.",
          "Rework of AI-generated work is priced at the human fix rate (reviewer rate, else fallback), not token rates: humans diagnose and fix agent output.",
          "Coordination overhead: k=0.05 across 2 people at avg $104/h."
        ],
        "warnings": []
      },
      "durationWeeks": {
        "optimistic": 21.99,
        "expected": 34.02,
        "pessimistic": 53.95
      },
      "schedule": [
        {
          "packetId": "PAY-101",
          "startWeek": 0,
          "finishWeek": 3.62,
          "slackWeeks": 0,
          "onCriticalPath": true,
          "waitedForResources": false
        },
        {
          "packetId": "PAY-103",
          "startWeek": 0,
          "finishWeek": 5.45,
          "slackWeeks": 0,
          "onCriticalPath": true,
          "waitedForResources": false
        },
        {
          "packetId": "PAY-105",
          "startWeek": 0.34,
          "finishWeek": 6.21,
          "slackWeeks": 27.81,
          "onCriticalPath": false,
          "waitedForResources": true
        },
        {
          "packetId": "PAY-106",
          "startWeek": 0.48,
          "finishWeek": 8.04,
          "slackWeeks": 0,
          "onCriticalPath": true,
          "waitedForResources": true
        },
        {
          "packetId": "PAY-109",
          "startWeek": 0.82,
          "finishWeek": 9.17,
          "slackWeeks": 24.85,
          "onCriticalPath": false,
          "waitedForResources": true
        },
        {
          "packetId": "PAY-110",
          "startWeek": 1.03,
          "finishWeek": 9.88,
          "slackWeeks": 24.14,
          "onCriticalPath": false,
          "waitedForResources": true
        },
        {
          "packetId": "PAY-111",
          "startWeek": 1.16,
          "finishWeek": 10.63,
          "slackWeeks": 23.39,
          "onCriticalPath": false,
          "waitedForResources": true
        },
        {
          "packetId": "PAY-112",
          "startWeek": 1.3,
          "finishWeek": 11.34,
          "slackWeeks": 22.68,
          "onCriticalPath": false,
          "waitedForResources": true
        },
        {
          "packetId": "PAY-113",
          "startWeek": 1.43,
          "finishWeek": 11.81,
          "slackWeeks": 22.21,
          "onCriticalPath": false,
          "waitedForResources": true
        },
        {
          "packetId": "PAY-114",
          "startWeek": 1.51,
          "finishWeek": 12.51,
          "slackWeeks": 21.51,
          "onCriticalPath": false,
          "waitedForResources": true
        },
        {
          "packetId": "PAY-115",
          "startWeek": 1.65,
          "finishWeek": 13.64,
          "slackWeeks": 20.38,
          "onCriticalPath": false,
          "waitedForResources": true
        },
        {
          "packetId": "PAY-122",
          "startWeek": 1.78,
          "finishWeek": 19.95,
          "slackWeeks": 14.07,
          "onCriticalPath": false,
          "waitedForResources": true
        },
        {
          "packetId": "PAY-116",
          "startWeek": 1.86,
          "finishWeek": 15.48,
          "slackWeeks": 18.54,
          "onCriticalPath": false,
          "waitedForResources": true
        },
        {
          "packetId": "PAY-117",
          "startWeek": 2.2,
          "finishWeek": 15.95,
          "slackWeeks": 18.07,
          "onCriticalPath": false,
          "waitedForResources": true
        },
        {
          "packetId": "PAY-118",
          "startWeek": 2.28,
          "finishWeek": 16.65,
          "slackWeeks": 17.36,
          "onCriticalPath": false,
          "waitedForResources": true
        },
        {
          "packetId": "PAY-119",
          "startWeek": 2.41,
          "finishWeek": 18.49,
          "slackWeeks": 0,
          "onCriticalPath": true,
          "waitedForResources": true
        },
        {
          "packetId": "PAY-121",
          "startWeek": 2.75,
          "finishWeek": 19.24,
          "slackWeeks": 14.78,
          "onCriticalPath": false,
          "waitedForResources": true
        },
        {
          "packetId": "PAY-123",
          "startWeek": 2.89,
          "finishWeek": 20.65,
          "slackWeeks": 13.36,
          "onCriticalPath": false,
          "waitedForResources": true
        },
        {
          "packetId": "PAY-124",
          "startWeek": 3.02,
          "finishWeek": 21.13,
          "slackWeeks": 12.89,
          "onCriticalPath": false,
          "waitedForResources": true
        },
        {
          "packetId": "PAY-125",
          "startWeek": 3.1,
          "finishWeek": 21.83,
          "slackWeeks": 12.19,
          "onCriticalPath": false,
          "waitedForResources": true
        },
        {
          "packetId": "PAY-126",
          "startWeek": 3.23,
          "finishWeek": 22.54,
          "slackWeeks": 11.48,
          "onCriticalPath": false,
          "waitedForResources": true
        },
        {
          "packetId": "PAY-127",
          "startWeek": 3.36,
          "finishWeek": 23.01,
          "slackWeeks": 11.01,
          "onCriticalPath": false,
          "waitedForResources": true
        },
        {
          "packetId": "PAY-128",
          "startWeek": 3.44,
          "finishWeek": 24.14,
          "slackWeeks": 9.88,
          "onCriticalPath": false,
          "waitedForResources": true
        },
        {
          "packetId": "PAY-102",
          "startWeek": 3.62,
          "finishWeek": 28.8,
          "slackWeeks": 5.22,
          "onCriticalPath": false,
          "waitedForResources": false
        },
        {
          "packetId": "PAY-129",
          "startWeek": 3.65,
          "finishWeek": 24.89,
          "slackWeeks": 9.13,
          "onCriticalPath": false,
          "waitedForResources": true
        },
        {
          "packetId": "PAY-130",
          "startWeek": 3.79,
          "finishWeek": 26.02,
          "slackWeeks": 8,
          "onCriticalPath": false,
          "waitedForResources": true
        },
        {
          "packetId": "PAY-131",
          "startWeek": 4,
          "finishWeek": 26.49,
          "slackWeeks": 7.53,
          "onCriticalPath": false,
          "waitedForResources": true
        },
        {
          "packetId": "PAY-132",
          "startWeek": 4.08,
          "finishWeek": 27.2,
          "slackWeeks": 6.82,
          "onCriticalPath": false,
          "waitedForResources": true
        },
        {
          "packetId": "PAY-133",
          "startWeek": 4.21,
          "finishWeek": 27.67,
          "slackWeeks": 6.35,
          "onCriticalPath": false,
          "waitedForResources": true
        },
        {
          "packetId": "PAY-104",
          "startWeek": 5.45,
          "finishWeek": 29.93,
          "slackWeeks": 4.09,
          "onCriticalPath": false,
          "waitedForResources": false
        },
        {
          "packetId": "PAY-107",
          "startWeek": 8.04,
          "finishWeek": 31.05,
          "slackWeeks": 0,
          "onCriticalPath": true,
          "waitedForResources": false
        },
        {
          "packetId": "PAY-120",
          "startWeek": 18.49,
          "finishWeek": 32.18,
          "slackWeeks": 1.84,
          "onCriticalPath": false,
          "waitedForResources": false
        },
        {
          "packetId": "PAY-108",
          "startWeek": 31.05,
          "finishWeek": 32.89,
          "slackWeeks": 1.13,
          "onCriticalPath": false,
          "waitedForResources": false
        },
        {
          "packetId": "PAY-134",
          "startWeek": 31.19,
          "finishWeek": 34.02,
          "slackWeeks": 0,
          "onCriticalPath": true,
          "waitedForResources": true
        }
      ],
      "criticalPath": [
        "PAY-101",
        "PAY-103",
        "PAY-106",
        "PAY-119",
        "PAY-107",
        "PAY-134"
      ],
      "risk": 0.349,
      "confidence": 0.637,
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
          "message": "Expected duration 34.02 weeks exceeds the 14-week deadline.",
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
          "ref": "mid-level-product-engineers",
          "label": "Mid-level product engineers",
          "type": "engineer",
          "level": "mid",
          "quantity": 7
        },
        {
          "ref": "senior-platform-engineers",
          "label": "Senior platform engineers",
          "type": "engineer",
          "level": "senior",
          "quantity": 1
        }
      ],
      "packets": [
        {
          "id": "PAY-101",
          "taskRefs": [
            "PAY-101"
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
            "pci",
            "synthetic-fixture"
          ],
          "securitySensitivity": "high",
          "dependencies": []
        },
        {
          "id": "PAY-102",
          "taskRefs": [
            "PAY-102"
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
            "PAY-101"
          ]
        },
        {
          "id": "PAY-103",
          "taskRefs": [
            "PAY-103"
          ],
          "category": "ledger",
          "effortHours": {
            "optimistic": 52,
            "expected": 78,
            "pessimistic": 117
          },
          "aiSuitability": 0.6,
          "requiredSkills": [
            "ledger",
            "synthetic-fixture"
          ],
          "securitySensitivity": "none",
          "dependencies": []
        },
        {
          "id": "PAY-104",
          "taskRefs": [
            "PAY-104"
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
          "dependencies": [
            "PAY-103"
          ]
        },
        {
          "id": "PAY-105",
          "taskRefs": [
            "PAY-105"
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
          "id": "PAY-106",
          "taskRefs": [
            "PAY-106"
          ],
          "category": "risk",
          "effortHours": {
            "optimistic": 52,
            "expected": 78,
            "pessimistic": 117
          },
          "aiSuitability": 0.6,
          "requiredSkills": [
            "risk",
            "synthetic-fixture"
          ],
          "securitySensitivity": "none",
          "dependencies": []
        },
        {
          "id": "PAY-107",
          "taskRefs": [
            "PAY-107"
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
          "dependencies": [
            "PAY-106"
          ]
        },
        {
          "id": "PAY-108",
          "taskRefs": [
            "PAY-108"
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
            "PAY-107"
          ]
        },
        {
          "id": "PAY-109",
          "taskRefs": [
            "PAY-109"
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
          "id": "PAY-110",
          "taskRefs": [
            "PAY-110"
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
          "id": "PAY-111",
          "taskRefs": [
            "PAY-111"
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
          "id": "PAY-112",
          "taskRefs": [
            "PAY-112"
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
          "id": "PAY-113",
          "taskRefs": [
            "PAY-113"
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
          "id": "PAY-114",
          "taskRefs": [
            "PAY-114"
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
          "id": "PAY-115",
          "taskRefs": [
            "PAY-115"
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
          "id": "PAY-116",
          "taskRefs": [
            "PAY-116"
          ],
          "category": "synthetic-fixture",
          "effortHours": {
            "optimistic": 52,
            "expected": 78,
            "pessimistic": 117
          },
          "aiSuitability": 0.6,
          "requiredSkills": [
            "synthetic-fixture"
          ],
          "securitySensitivity": "none",
          "dependencies": []
        },
        {
          "id": "PAY-117",
          "taskRefs": [
            "PAY-117"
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
          "id": "PAY-118",
          "taskRefs": [
            "PAY-118"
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
          "id": "PAY-119",
          "taskRefs": [
            "PAY-119"
          ],
          "category": "risk",
          "effortHours": {
            "optimistic": 52,
            "expected": 78,
            "pessimistic": 117
          },
          "aiSuitability": 0.6,
          "requiredSkills": [
            "risk",
            "synthetic-fixture"
          ],
          "securitySensitivity": "none",
          "dependencies": []
        },
        {
          "id": "PAY-120",
          "taskRefs": [
            "PAY-120"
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
          "dependencies": [
            "PAY-119"
          ]
        },
        {
          "id": "PAY-121",
          "taskRefs": [
            "PAY-121"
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
          "id": "PAY-122",
          "taskRefs": [
            "PAY-122"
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
            "compliance",
            "synthetic-fixture"
          ],
          "securitySensitivity": "high",
          "dependencies": []
        },
        {
          "id": "PAY-123",
          "taskRefs": [
            "PAY-123"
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
          "id": "PAY-124",
          "taskRefs": [
            "PAY-124"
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
          "id": "PAY-125",
          "taskRefs": [
            "PAY-125"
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
          "id": "PAY-126",
          "taskRefs": [
            "PAY-126"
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
          "id": "PAY-127",
          "taskRefs": [
            "PAY-127"
          ],
          "category": "infra",
          "effortHours": {
            "optimistic": 12,
            "expected": 18,
            "pessimistic": 27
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
          "id": "PAY-128",
          "taskRefs": [
            "PAY-128"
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
          "id": "PAY-129",
          "taskRefs": [
            "PAY-129"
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
          "id": "PAY-130",
          "taskRefs": [
            "PAY-130"
          ],
          "category": "risk",
          "effortHours": {
            "optimistic": 32,
            "expected": 48,
            "pessimistic": 72
          },
          "aiSuitability": 0.6,
          "requiredSkills": [
            "risk",
            "synthetic-fixture"
          ],
          "securitySensitivity": "none",
          "dependencies": []
        },
        {
          "id": "PAY-131",
          "taskRefs": [
            "PAY-131"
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
          "id": "PAY-132",
          "taskRefs": [
            "PAY-132"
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
          "id": "PAY-133",
          "taskRefs": [
            "PAY-133"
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
          "id": "PAY-134",
          "taskRefs": [
            "PAY-134"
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
          "dependencies": [
            "PAY-107"
          ]
        }
      ],
      "assignments": [
        {
          "packetId": "PAY-101",
          "resourceRef": "mid-level-product-engineers",
          "share": 1,
          "executionMode": "human"
        },
        {
          "packetId": "PAY-102",
          "resourceRef": "mid-level-product-engineers",
          "share": 1,
          "executionMode": "human"
        },
        {
          "packetId": "PAY-103",
          "resourceRef": "ai-coding-agents",
          "share": 0.6,
          "executionMode": "ai_generation"
        },
        {
          "packetId": "PAY-103",
          "resourceRef": "mid-level-product-engineers",
          "share": 0.4,
          "executionMode": "human"
        },
        {
          "packetId": "PAY-104",
          "resourceRef": "ai-coding-agents",
          "share": 0.6,
          "executionMode": "ai_generation"
        },
        {
          "packetId": "PAY-104",
          "resourceRef": "mid-level-product-engineers",
          "share": 0.4,
          "executionMode": "human"
        },
        {
          "packetId": "PAY-105",
          "resourceRef": "ai-coding-agents",
          "share": 0.6,
          "executionMode": "ai_generation"
        },
        {
          "packetId": "PAY-105",
          "resourceRef": "mid-level-product-engineers",
          "share": 0.4,
          "executionMode": "human"
        },
        {
          "packetId": "PAY-106",
          "resourceRef": "ai-coding-agents",
          "share": 0.6,
          "executionMode": "ai_generation"
        },
        {
          "packetId": "PAY-106",
          "resourceRef": "mid-level-product-engineers",
          "share": 0.4,
          "executionMode": "human"
        },
        {
          "packetId": "PAY-107",
          "resourceRef": "ai-coding-agents",
          "share": 0.6,
          "executionMode": "ai_generation"
        },
        {
          "packetId": "PAY-107",
          "resourceRef": "mid-level-product-engineers",
          "share": 0.4,
          "executionMode": "human"
        },
        {
          "packetId": "PAY-108",
          "resourceRef": "ai-coding-agents",
          "share": 0.6,
          "executionMode": "ai_generation"
        },
        {
          "packetId": "PAY-108",
          "resourceRef": "mid-level-product-engineers",
          "share": 0.4,
          "executionMode": "human"
        },
        {
          "packetId": "PAY-109",
          "resourceRef": "ai-coding-agents",
          "share": 0.6,
          "executionMode": "ai_generation"
        },
        {
          "packetId": "PAY-109",
          "resourceRef": "mid-level-product-engineers",
          "share": 0.4,
          "executionMode": "human"
        },
        {
          "packetId": "PAY-110",
          "resourceRef": "ai-coding-agents",
          "share": 0.6,
          "executionMode": "ai_generation"
        },
        {
          "packetId": "PAY-110",
          "resourceRef": "mid-level-product-engineers",
          "share": 0.4,
          "executionMode": "human"
        },
        {
          "packetId": "PAY-111",
          "resourceRef": "ai-coding-agents",
          "share": 0.6,
          "executionMode": "ai_generation"
        },
        {
          "packetId": "PAY-111",
          "resourceRef": "mid-level-product-engineers",
          "share": 0.4,
          "executionMode": "human"
        },
        {
          "packetId": "PAY-112",
          "resourceRef": "ai-coding-agents",
          "share": 0.6,
          "executionMode": "ai_generation"
        },
        {
          "packetId": "PAY-112",
          "resourceRef": "mid-level-product-engineers",
          "share": 0.4,
          "executionMode": "human"
        },
        {
          "packetId": "PAY-113",
          "resourceRef": "ai-coding-agents",
          "share": 0.6,
          "executionMode": "ai_generation"
        },
        {
          "packetId": "PAY-113",
          "resourceRef": "mid-level-product-engineers",
          "share": 0.4,
          "executionMode": "human"
        },
        {
          "packetId": "PAY-114",
          "resourceRef": "ai-coding-agents",
          "share": 0.6,
          "executionMode": "ai_generation"
        },
        {
          "packetId": "PAY-114",
          "resourceRef": "mid-level-product-engineers",
          "share": 0.4,
          "executionMode": "human"
        },
        {
          "packetId": "PAY-115",
          "resourceRef": "ai-coding-agents",
          "share": 0.6,
          "executionMode": "ai_generation"
        },
        {
          "packetId": "PAY-115",
          "resourceRef": "mid-level-product-engineers",
          "share": 0.4,
          "executionMode": "human"
        },
        {
          "packetId": "PAY-116",
          "resourceRef": "ai-coding-agents",
          "share": 0.6,
          "executionMode": "ai_generation"
        },
        {
          "packetId": "PAY-116",
          "resourceRef": "mid-level-product-engineers",
          "share": 0.4,
          "executionMode": "human"
        },
        {
          "packetId": "PAY-117",
          "resourceRef": "ai-coding-agents",
          "share": 0.6,
          "executionMode": "ai_generation"
        },
        {
          "packetId": "PAY-117",
          "resourceRef": "mid-level-product-engineers",
          "share": 0.4,
          "executionMode": "human"
        },
        {
          "packetId": "PAY-118",
          "resourceRef": "ai-coding-agents",
          "share": 0.6,
          "executionMode": "ai_generation"
        },
        {
          "packetId": "PAY-118",
          "resourceRef": "mid-level-product-engineers",
          "share": 0.4,
          "executionMode": "human"
        },
        {
          "packetId": "PAY-119",
          "resourceRef": "ai-coding-agents",
          "share": 0.6,
          "executionMode": "ai_generation"
        },
        {
          "packetId": "PAY-119",
          "resourceRef": "mid-level-product-engineers",
          "share": 0.4,
          "executionMode": "human"
        },
        {
          "packetId": "PAY-120",
          "resourceRef": "ai-coding-agents",
          "share": 0.6,
          "executionMode": "ai_generation"
        },
        {
          "packetId": "PAY-120",
          "resourceRef": "mid-level-product-engineers",
          "share": 0.4,
          "executionMode": "human"
        },
        {
          "packetId": "PAY-121",
          "resourceRef": "ai-coding-agents",
          "share": 0.6,
          "executionMode": "ai_generation"
        },
        {
          "packetId": "PAY-121",
          "resourceRef": "mid-level-product-engineers",
          "share": 0.4,
          "executionMode": "human"
        },
        {
          "packetId": "PAY-122",
          "resourceRef": "mid-level-product-engineers",
          "share": 1,
          "executionMode": "human"
        },
        {
          "packetId": "PAY-123",
          "resourceRef": "ai-coding-agents",
          "share": 0.6,
          "executionMode": "ai_generation"
        },
        {
          "packetId": "PAY-123",
          "resourceRef": "mid-level-product-engineers",
          "share": 0.4,
          "executionMode": "human"
        },
        {
          "packetId": "PAY-124",
          "resourceRef": "ai-coding-agents",
          "share": 0.6,
          "executionMode": "ai_generation"
        },
        {
          "packetId": "PAY-124",
          "resourceRef": "mid-level-product-engineers",
          "share": 0.4,
          "executionMode": "human"
        },
        {
          "packetId": "PAY-125",
          "resourceRef": "ai-coding-agents",
          "share": 0.6,
          "executionMode": "ai_generation"
        },
        {
          "packetId": "PAY-125",
          "resourceRef": "mid-level-product-engineers",
          "share": 0.4,
          "executionMode": "human"
        },
        {
          "packetId": "PAY-126",
          "resourceRef": "ai-coding-agents",
          "share": 0.6,
          "executionMode": "ai_generation"
        },
        {
          "packetId": "PAY-126",
          "resourceRef": "mid-level-product-engineers",
          "share": 0.4,
          "executionMode": "human"
        },
        {
          "packetId": "PAY-127",
          "resourceRef": "ai-coding-agents",
          "share": 0.6,
          "executionMode": "ai_generation"
        },
        {
          "packetId": "PAY-127",
          "resourceRef": "mid-level-product-engineers",
          "share": 0.4,
          "executionMode": "human"
        },
        {
          "packetId": "PAY-128",
          "resourceRef": "ai-coding-agents",
          "share": 0.6,
          "executionMode": "ai_generation"
        },
        {
          "packetId": "PAY-128",
          "resourceRef": "mid-level-product-engineers",
          "share": 0.4,
          "executionMode": "human"
        },
        {
          "packetId": "PAY-129",
          "resourceRef": "ai-coding-agents",
          "share": 0.6,
          "executionMode": "ai_generation"
        },
        {
          "packetId": "PAY-129",
          "resourceRef": "mid-level-product-engineers",
          "share": 0.4,
          "executionMode": "human"
        },
        {
          "packetId": "PAY-130",
          "resourceRef": "ai-coding-agents",
          "share": 0.6,
          "executionMode": "ai_generation"
        },
        {
          "packetId": "PAY-130",
          "resourceRef": "mid-level-product-engineers",
          "share": 0.4,
          "executionMode": "human"
        },
        {
          "packetId": "PAY-131",
          "resourceRef": "ai-coding-agents",
          "share": 0.6,
          "executionMode": "ai_generation"
        },
        {
          "packetId": "PAY-131",
          "resourceRef": "mid-level-product-engineers",
          "share": 0.4,
          "executionMode": "human"
        },
        {
          "packetId": "PAY-132",
          "resourceRef": "ai-coding-agents",
          "share": 0.6,
          "executionMode": "ai_generation"
        },
        {
          "packetId": "PAY-132",
          "resourceRef": "mid-level-product-engineers",
          "share": 0.4,
          "executionMode": "human"
        },
        {
          "packetId": "PAY-133",
          "resourceRef": "ai-coding-agents",
          "share": 0.6,
          "executionMode": "ai_generation"
        },
        {
          "packetId": "PAY-133",
          "resourceRef": "mid-level-product-engineers",
          "share": 0.4,
          "executionMode": "human"
        },
        {
          "packetId": "PAY-134",
          "resourceRef": "ai-coding-agents",
          "share": 0.6,
          "executionMode": "ai_generation"
        },
        {
          "packetId": "PAY-134",
          "resourceRef": "mid-level-product-engineers",
          "share": 0.4,
          "executionMode": "human"
        }
      ],
      "reviewChains": {
        "PAY-101": [
          {
            "resourceRef": "senior-platform-engineers",
            "hours": {
              "optimistic": 5.2,
              "expected": 7.800000000000001,
              "pessimistic": 11.700000000000001
            },
            "kind": "code_review"
          }
        ],
        "PAY-102": [
          {
            "resourceRef": "senior-platform-engineers",
            "hours": {
              "optimistic": 3.2,
              "expected": 4.800000000000001,
              "pessimistic": 7.2
            },
            "kind": "code_review"
          }
        ],
        "PAY-103": [
          {
            "resourceRef": "senior-platform-engineers",
            "hours": {
              "optimistic": 5.2,
              "expected": 7.800000000000001,
              "pessimistic": 11.700000000000001
            },
            "kind": "code_review"
          }
        ],
        "PAY-104": [
          {
            "resourceRef": "senior-platform-engineers",
            "hours": {
              "optimistic": 3.2,
              "expected": 4.800000000000001,
              "pessimistic": 7.2
            },
            "kind": "code_review"
          }
        ],
        "PAY-105": [
          {
            "resourceRef": "senior-platform-engineers",
            "hours": {
              "optimistic": 1.6,
              "expected": 3.2,
              "pessimistic": 6.4
            },
            "kind": "code_review"
          }
        ],
        "PAY-106": [
          {
            "resourceRef": "senior-platform-engineers",
            "hours": {
              "optimistic": 5.2,
              "expected": 7.800000000000001,
              "pessimistic": 11.700000000000001
            },
            "kind": "code_review"
          }
        ],
        "PAY-107": [
          {
            "resourceRef": "senior-platform-engineers",
            "hours": {
              "optimistic": 3.2,
              "expected": 4.800000000000001,
              "pessimistic": 7.2
            },
            "kind": "code_review"
          }
        ],
        "PAY-108": [
          {
            "resourceRef": "senior-platform-engineers",
            "hours": {
              "optimistic": 2,
              "expected": 3,
              "pessimistic": 4.5
            },
            "kind": "code_review"
          }
        ],
        "PAY-109": [
          {
            "resourceRef": "senior-platform-engineers",
            "hours": {
              "optimistic": 3.2,
              "expected": 4.800000000000001,
              "pessimistic": 7.2
            },
            "kind": "code_review"
          }
        ],
        "PAY-110": [
          {
            "resourceRef": "senior-platform-engineers",
            "hours": {
              "optimistic": 2,
              "expected": 3,
              "pessimistic": 4.5
            },
            "kind": "code_review"
          }
        ],
        "PAY-111": [
          {
            "resourceRef": "senior-platform-engineers",
            "hours": {
              "optimistic": 1.6,
              "expected": 3.2,
              "pessimistic": 6.4
            },
            "kind": "code_review"
          }
        ],
        "PAY-112": [
          {
            "resourceRef": "senior-platform-engineers",
            "hours": {
              "optimistic": 2,
              "expected": 3,
              "pessimistic": 4.5
            },
            "kind": "code_review"
          }
        ],
        "PAY-113": [
          {
            "resourceRef": "senior-platform-engineers",
            "hours": {
              "optimistic": 1.2000000000000002,
              "expected": 2,
              "pessimistic": 4
            },
            "kind": "code_review"
          }
        ],
        "PAY-114": [
          {
            "resourceRef": "senior-platform-engineers",
            "hours": {
              "optimistic": 2,
              "expected": 3,
              "pessimistic": 4.5
            },
            "kind": "code_review"
          }
        ],
        "PAY-115": [
          {
            "resourceRef": "senior-platform-engineers",
            "hours": {
              "optimistic": 3.2,
              "expected": 4.800000000000001,
              "pessimistic": 7.2
            },
            "kind": "code_review"
          }
        ],
        "PAY-116": [
          {
            "resourceRef": "senior-platform-engineers",
            "hours": {
              "optimistic": 5.2,
              "expected": 7.800000000000001,
              "pessimistic": 11.700000000000001
            },
            "kind": "code_review"
          }
        ],
        "PAY-117": [
          {
            "resourceRef": "senior-platform-engineers",
            "hours": {
              "optimistic": 1.2000000000000002,
              "expected": 2,
              "pessimistic": 4
            },
            "kind": "code_review"
          }
        ],
        "PAY-118": [
          {
            "resourceRef": "senior-platform-engineers",
            "hours": {
              "optimistic": 2,
              "expected": 3,
              "pessimistic": 4.5
            },
            "kind": "code_review"
          }
        ],
        "PAY-119": [
          {
            "resourceRef": "senior-platform-engineers",
            "hours": {
              "optimistic": 5.2,
              "expected": 7.800000000000001,
              "pessimistic": 11.700000000000001
            },
            "kind": "code_review"
          }
        ],
        "PAY-120": [
          {
            "resourceRef": "senior-platform-engineers",
            "hours": {
              "optimistic": 3.2,
              "expected": 4.800000000000001,
              "pessimistic": 7.2
            },
            "kind": "code_review"
          }
        ],
        "PAY-121": [
          {
            "resourceRef": "senior-platform-engineers",
            "hours": {
              "optimistic": 1.6,
              "expected": 3.2,
              "pessimistic": 6.4
            },
            "kind": "code_review"
          }
        ],
        "PAY-122": [
          {
            "resourceRef": "senior-platform-engineers",
            "hours": {
              "optimistic": 2,
              "expected": 3,
              "pessimistic": 4.5
            },
            "kind": "code_review"
          }
        ],
        "PAY-123": [
          {
            "resourceRef": "senior-platform-engineers",
            "hours": {
              "optimistic": 2,
              "expected": 3,
              "pessimistic": 4.5
            },
            "kind": "code_review"
          }
        ],
        "PAY-124": [
          {
            "resourceRef": "senior-platform-engineers",
            "hours": {
              "optimistic": 1.2000000000000002,
              "expected": 2,
              "pessimistic": 4
            },
            "kind": "code_review"
          }
        ],
        "PAY-125": [
          {
            "resourceRef": "senior-platform-engineers",
            "hours": {
              "optimistic": 2,
              "expected": 3,
              "pessimistic": 4.5
            },
            "kind": "code_review"
          }
        ],
        "PAY-126": [
          {
            "resourceRef": "senior-platform-engineers",
            "hours": {
              "optimistic": 2,
              "expected": 3,
              "pessimistic": 4.5
            },
            "kind": "code_review"
          }
        ],
        "PAY-127": [
          {
            "resourceRef": "senior-platform-engineers",
            "hours": {
              "optimistic": 1.2000000000000002,
              "expected": 2,
              "pessimistic": 4
            },
            "kind": "code_review"
          }
        ],
        "PAY-128": [
          {
            "resourceRef": "senior-platform-engineers",
            "hours": {
              "optimistic": 3.2,
              "expected": 4.800000000000001,
              "pessimistic": 7.2
            },
            "kind": "code_review"
          }
        ],
        "PAY-129": [
          {
            "resourceRef": "senior-platform-engineers",
            "hours": {
              "optimistic": 1.6,
              "expected": 3.2,
              "pessimistic": 6.4
            },
            "kind": "code_review"
          }
        ],
        "PAY-130": [
          {
            "resourceRef": "senior-platform-engineers",
            "hours": {
              "optimistic": 3.2,
              "expected": 4.800000000000001,
              "pessimistic": 7.2
            },
            "kind": "code_review"
          }
        ],
        "PAY-131": [
          {
            "resourceRef": "senior-platform-engineers",
            "hours": {
              "optimistic": 1.2000000000000002,
              "expected": 2,
              "pessimistic": 4
            },
            "kind": "code_review"
          }
        ],
        "PAY-132": [
          {
            "resourceRef": "senior-platform-engineers",
            "hours": {
              "optimistic": 2,
              "expected": 3,
              "pessimistic": 4.5
            },
            "kind": "code_review"
          }
        ],
        "PAY-133": [
          {
            "resourceRef": "senior-platform-engineers",
            "hours": {
              "optimistic": 1.2000000000000002,
              "expected": 2,
              "pessimistic": 4
            },
            "kind": "code_review"
          }
        ],
        "PAY-134": [
          {
            "resourceRef": "senior-platform-engineers",
            "hours": {
              "optimistic": 3.2,
              "expected": 4.800000000000001,
              "pessimistic": 7.2
            },
            "kind": "code_review"
          }
        ]
      },
      "mentorships": [],
      "cost": {
        "labor": {
          "optimistic": 21840,
          "expected": 39226.88,
          "pessimistic": 70029.12
        },
        "ai": {
          "optimistic": 80.94,
          "expected": 124.73,
          "pessimistic": 193.73
        },
        "mentor": {
          "optimistic": 0,
          "expected": 0,
          "pessimistic": 0
        },
        "reviewer": {
          "optimistic": 9282,
          "expected": 16440,
          "pessimistic": 30506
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
          "optimistic": 3053.23,
          "expected": 4730.54,
          "pessimistic": 7520.24
        },
        "rework": {
          "optimistic": 2362,
          "expected": 4191.92,
          "pessimistic": 7551.97
        },
        "total": {
          "optimistic": 36618.17,
          "expected": 64714.07,
          "pessimistic": 115801.06
        },
        "assumptions": [
          "AI cost for PAY-103: 30k in / 15k out tokens per effort hour, retry factor 1.18 from model reliability 0.85.",
          "AI cost for PAY-104: 30k in / 15k out tokens per effort hour, retry factor 1.18 from model reliability 0.85.",
          "AI cost for PAY-105: 30k in / 15k out tokens per effort hour, retry factor 1.18 from model reliability 0.85.",
          "AI cost for PAY-106: 30k in / 15k out tokens per effort hour, retry factor 1.18 from model reliability 0.85.",
          "AI cost for PAY-107: 30k in / 15k out tokens per effort hour, retry factor 1.18 from model reliability 0.85.",
          "AI cost for PAY-108: 30k in / 15k out tokens per effort hour, retry factor 1.18 from model reliability 0.85.",
          "AI cost for PAY-109: 30k in / 15k out tokens per effort hour, retry factor 1.18 from model reliability 0.85.",
          "AI cost for PAY-110: 30k in / 15k out tokens per effort hour, retry factor 1.18 from model reliability 0.85.",
          "AI cost for PAY-111: 30k in / 15k out tokens per effort hour, retry factor 1.18 from model reliability 0.85.",
          "AI cost for PAY-112: 30k in / 15k out tokens per effort hour, retry factor 1.18 from model reliability 0.85.",
          "AI cost for PAY-113: 30k in / 15k out tokens per effort hour, retry factor 1.18 from model reliability 0.85.",
          "AI cost for PAY-114: 30k in / 15k out tokens per effort hour, retry factor 1.18 from model reliability 0.85.",
          "AI cost for PAY-115: 30k in / 15k out tokens per effort hour, retry factor 1.18 from model reliability 0.85.",
          "AI cost for PAY-116: 30k in / 15k out tokens per effort hour, retry factor 1.18 from model reliability 0.85.",
          "AI cost for PAY-117: 30k in / 15k out tokens per effort hour, retry factor 1.18 from model reliability 0.85.",
          "AI cost for PAY-118: 30k in / 15k out tokens per effort hour, retry factor 1.18 from model reliability 0.85.",
          "AI cost for PAY-119: 30k in / 15k out tokens per effort hour, retry factor 1.18 from model reliability 0.85.",
          "AI cost for PAY-120: 30k in / 15k out tokens per effort hour, retry factor 1.18 from model reliability 0.85.",
          "AI cost for PAY-121: 30k in / 15k out tokens per effort hour, retry factor 1.18 from model reliability 0.85.",
          "AI cost for PAY-123: 30k in / 15k out tokens per effort hour, retry factor 1.18 from model reliability 0.85.",
          "AI cost for PAY-124: 30k in / 15k out tokens per effort hour, retry factor 1.18 from model reliability 0.85.",
          "AI cost for PAY-125: 30k in / 15k out tokens per effort hour, retry factor 1.18 from model reliability 0.85.",
          "AI cost for PAY-126: 30k in / 15k out tokens per effort hour, retry factor 1.18 from model reliability 0.85.",
          "AI cost for PAY-127: 30k in / 15k out tokens per effort hour, retry factor 1.18 from model reliability 0.85.",
          "AI cost for PAY-128: 30k in / 15k out tokens per effort hour, retry factor 1.18 from model reliability 0.85.",
          "AI cost for PAY-129: 30k in / 15k out tokens per effort hour, retry factor 1.18 from model reliability 0.85.",
          "AI cost for PAY-130: 30k in / 15k out tokens per effort hour, retry factor 1.18 from model reliability 0.85.",
          "AI cost for PAY-131: 30k in / 15k out tokens per effort hour, retry factor 1.18 from model reliability 0.85.",
          "AI cost for PAY-132: 30k in / 15k out tokens per effort hour, retry factor 1.18 from model reliability 0.85.",
          "AI cost for PAY-133: 30k in / 15k out tokens per effort hour, retry factor 1.18 from model reliability 0.85.",
          "AI cost for PAY-134: 30k in / 15k out tokens per effort hour, retry factor 1.18 from model reliability 0.85.",
          "Rework of AI-generated work is priced at the human fix rate (reviewer rate, else fallback), not token rates: humans diagnose and fix agent output.",
          "Coordination overhead: k=0.05 across 8 people at avg $104/h."
        ],
        "warnings": []
      },
      "durationWeeks": {
        "optimistic": 20.97,
        "expected": 32.49,
        "pessimistic": 51.65
      },
      "schedule": [
        {
          "packetId": "PAY-101",
          "startWeek": 0,
          "finishWeek": 2.09,
          "slackWeeks": 3.41,
          "onCriticalPath": false,
          "waitedForResources": false
        },
        {
          "packetId": "PAY-103",
          "startWeek": 0.25,
          "finishWeek": 3.93,
          "slackWeeks": 1.73,
          "onCriticalPath": false,
          "waitedForResources": true
        },
        {
          "packetId": "PAY-105",
          "startWeek": 0.66,
          "finishWeek": 4.68,
          "slackWeeks": 27.81,
          "onCriticalPath": false,
          "waitedForResources": true
        },
        {
          "packetId": "PAY-106",
          "startWeek": 0.83,
          "finishWeek": 6.51,
          "slackWeeks": 0,
          "onCriticalPath": true,
          "waitedForResources": true
        },
        {
          "packetId": "PAY-109",
          "startWeek": 1.24,
          "finishWeek": 7.64,
          "slackWeeks": 24.85,
          "onCriticalPath": false,
          "waitedForResources": true
        },
        {
          "packetId": "PAY-110",
          "startWeek": 1.49,
          "finishWeek": 8.35,
          "slackWeeks": 24.14,
          "onCriticalPath": false,
          "waitedForResources": true
        },
        {
          "packetId": "PAY-111",
          "startWeek": 1.65,
          "finishWeek": 9.1,
          "slackWeeks": 23.39,
          "onCriticalPath": false,
          "waitedForResources": true
        },
        {
          "packetId": "PAY-112",
          "startWeek": 1.82,
          "finishWeek": 9.81,
          "slackWeeks": 22.68,
          "onCriticalPath": false,
          "waitedForResources": true
        },
        {
          "packetId": "PAY-113",
          "startWeek": 1.98,
          "finishWeek": 10.28,
          "slackWeeks": 22.21,
          "onCriticalPath": false,
          "waitedForResources": true
        },
        {
          "packetId": "PAY-114",
          "startWeek": 2.07,
          "finishWeek": 10.98,
          "slackWeeks": 21.51,
          "onCriticalPath": false,
          "waitedForResources": true
        },
        {
          "packetId": "PAY-115",
          "startWeek": 2.23,
          "finishWeek": 12.11,
          "slackWeeks": 20.38,
          "onCriticalPath": false,
          "waitedForResources": true
        },
        {
          "packetId": "PAY-116",
          "startWeek": 2.48,
          "finishWeek": 13.95,
          "slackWeeks": 18.54,
          "onCriticalPath": false,
          "waitedForResources": true
        },
        {
          "packetId": "PAY-117",
          "startWeek": 2.89,
          "finishWeek": 14.42,
          "slackWeeks": 18.07,
          "onCriticalPath": false,
          "waitedForResources": true
        },
        {
          "packetId": "PAY-118",
          "startWeek": 2.98,
          "finishWeek": 15.13,
          "slackWeeks": 17.36,
          "onCriticalPath": false,
          "waitedForResources": true
        },
        {
          "packetId": "PAY-119",
          "startWeek": 3.14,
          "finishWeek": 16.96,
          "slackWeeks": 0,
          "onCriticalPath": true,
          "waitedForResources": true
        },
        {
          "packetId": "PAY-121",
          "startWeek": 3.55,
          "finishWeek": 17.71,
          "slackWeeks": 14.78,
          "onCriticalPath": false,
          "waitedForResources": true
        },
        {
          "packetId": "PAY-122",
          "startWeek": 3.72,
          "finishWeek": 18.42,
          "slackWeeks": 14.07,
          "onCriticalPath": false,
          "waitedForResources": true
        },
        {
          "packetId": "PAY-123",
          "startWeek": 3.82,
          "finishWeek": 19.13,
          "slackWeeks": 13.36,
          "onCriticalPath": false,
          "waitedForResources": true
        },
        {
          "packetId": "PAY-124",
          "startWeek": 3.98,
          "finishWeek": 19.6,
          "slackWeeks": 12.89,
          "onCriticalPath": false,
          "waitedForResources": true
        },
        {
          "packetId": "PAY-125",
          "startWeek": 4.07,
          "finishWeek": 20.3,
          "slackWeeks": 12.19,
          "onCriticalPath": false,
          "waitedForResources": true
        },
        {
          "packetId": "PAY-126",
          "startWeek": 4.23,
          "finishWeek": 21.01,
          "slackWeeks": 11.48,
          "onCriticalPath": false,
          "waitedForResources": true
        },
        {
          "packetId": "PAY-127",
          "startWeek": 4.38,
          "finishWeek": 21.48,
          "slackWeeks": 11.01,
          "onCriticalPath": false,
          "waitedForResources": true
        },
        {
          "packetId": "PAY-128",
          "startWeek": 4.48,
          "finishWeek": 22.61,
          "slackWeeks": 9.88,
          "onCriticalPath": false,
          "waitedForResources": true
        },
        {
          "packetId": "PAY-129",
          "startWeek": 4.73,
          "finishWeek": 23.36,
          "slackWeeks": 9.13,
          "onCriticalPath": false,
          "waitedForResources": true
        },
        {
          "packetId": "PAY-130",
          "startWeek": 4.9,
          "finishWeek": 24.49,
          "slackWeeks": 8,
          "onCriticalPath": false,
          "waitedForResources": true
        },
        {
          "packetId": "PAY-131",
          "startWeek": 5.15,
          "finishWeek": 24.96,
          "slackWeeks": 7.53,
          "onCriticalPath": false,
          "waitedForResources": true
        },
        {
          "packetId": "PAY-132",
          "startWeek": 5.25,
          "finishWeek": 25.67,
          "slackWeeks": 6.82,
          "onCriticalPath": false,
          "waitedForResources": true
        },
        {
          "packetId": "PAY-133",
          "startWeek": 5.4,
          "finishWeek": 26.14,
          "slackWeeks": 6.35,
          "onCriticalPath": false,
          "waitedForResources": true
        },
        {
          "packetId": "PAY-102",
          "startWeek": 5.5,
          "finishWeek": 27.27,
          "slackWeeks": 5.22,
          "onCriticalPath": false,
          "waitedForResources": true
        },
        {
          "packetId": "PAY-104",
          "startWeek": 5.65,
          "finishWeek": 28.4,
          "slackWeeks": 4.09,
          "onCriticalPath": false,
          "waitedForResources": true
        },
        {
          "packetId": "PAY-107",
          "startWeek": 6.51,
          "finishWeek": 29.53,
          "slackWeeks": 0,
          "onCriticalPath": true,
          "waitedForResources": false
        },
        {
          "packetId": "PAY-120",
          "startWeek": 16.96,
          "finishWeek": 30.65,
          "slackWeeks": 1.84,
          "onCriticalPath": false,
          "waitedForResources": false
        },
        {
          "packetId": "PAY-108",
          "startWeek": 29.53,
          "finishWeek": 31.36,
          "slackWeeks": 1.13,
          "onCriticalPath": false,
          "waitedForResources": false
        },
        {
          "packetId": "PAY-134",
          "startWeek": 29.68,
          "finishWeek": 32.49,
          "slackWeeks": 0,
          "onCriticalPath": true,
          "waitedForResources": true
        }
      ],
      "criticalPath": [
        "PAY-106",
        "PAY-119",
        "PAY-107",
        "PAY-134"
      ],
      "risk": 0.243,
      "confidence": 0.639,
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
          "message": "Expected duration 32.49 weeks exceeds the 14-week deadline.",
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
- Estimate effort for "Fix drift between ledger totals and settlement reports" (PAY-105).
- Estimate effort for "Refund webhooks intermittently duplicated" (PAY-111).
- Estimate effort for "Rule editor autosave loses drafts" (PAY-121).
- Estimate effort for "Investigate intermittent 502s at the edge during deploys" (PAY-129).

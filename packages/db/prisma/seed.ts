import { PrismaClient, Role } from "@prisma/client";
import bcrypt from "bcryptjs";
import { createHash } from "node:crypto";

import { buildCompanyContext, ContextImportSchema, loadFixture } from "@cba/contracts";

import { assertSeedAllowed } from "./seed-guard";

// Destructive-reset protection: local development only (see seed-guard.ts).
assertSeedAllowed();

const prisma = new PrismaClient();

function hashPayload(payload: unknown): string {
  return createHash("sha256").update(JSON.stringify(payload)).digest("hex");
}

async function main() {
  await prisma.contextFactLog.deleteMany();
  await prisma.companyContext.deleteMany();
  await prisma.resourceProfile.deleteMany();
  // Planning-era tables must go before their parents (AnalysisRun,
  // IntegrationConnection, Company) or the FK constraints abort the reset.
  await prisma.llmAnalysisCache.deleteMany();
  await prisma.llmUsageEvent.deleteMany();
  await prisma.usagePolicy.deleteMany();
  await prisma.planningAnalysis.deleteMany();
  await prisma.externalWorkItem.deleteMany();
  await prisma.integrationSyncRun.deleteMany();
  await prisma.integrationEvent.deleteMany();
  await prisma.integrationConnection.deleteMany();
  await prisma.reportExport.deleteMany();
  await prisma.reviewDecision.deleteMany();
  await prisma.outcomeRecord.deleteMany();
  await prisma.recommendation.deleteMany();
  await prisma.analysisRun.deleteMany();
  await prisma.task.deleteMany();
  await prisma.project.deleteMany();
  await prisma.internshipProgram.deleteMany();
  await prisma.costAssumption.deleteMany();
  await prisma.auditLog.deleteMany();
  await prisma.promptVersion.deleteMany();
  await prisma.adminSettings.deleteMany();
  await prisma.user.deleteMany();
  await prisma.department.deleteMany();
  await prisma.company.deleteMany();

  const company = await prisma.company.create({
    data: {
      name: "Acme Pilot Co",
      jurisdictionPolicy: { US: true, "US-CA": true } as object,
    },
  });

  const engineering = await prisma.department.create({
    data: { companyId: company.id, name: "Engineering" },
  });

  const passwordHash = await bcrypt.hash("password123", 10);

  const [admin, manager, finance, reviewer] = await Promise.all([
    prisma.user.create({
      data: {
        companyId: company.id,
        departmentId: engineering.id,
        email: "admin@acme.test",
        name: "Ada Admin",
        passwordHash,
        role: Role.admin,
      },
    }),
    prisma.user.create({
      data: {
        companyId: company.id,
        departmentId: engineering.id,
        email: "manager@acme.test",
        name: "Morgan Manager",
        passwordHash,
        role: Role.manager,
      },
    }),
    prisma.user.create({
      data: {
        companyId: company.id,
        departmentId: engineering.id,
        email: "finance@acme.test",
        name: "Finley Finance",
        passwordHash,
        role: Role.finance_analyst,
      },
    }),
    prisma.user.create({
      data: {
        companyId: company.id,
        departmentId: engineering.id,
        email: "reviewer@acme.test",
        name: "Riley Reviewer",
        passwordHash,
        role: Role.reviewer,
      },
    }),
  ]);

  await prisma.adminSettings.create({
    data: {
      companyId: company.id,
      scoringWeights: {
        cost: 0.25,
        speed: 0.15,
        quality: 0.2,
        risk: 0.2,
        strategic: 0.1,
        learning: 0.05,
        confidence: 0.05,
      },
      providerAllowlist: ["mock"],
      confidenceReviewThreshold: 0.7,
      deadlineMissPolicyThreshold: 0.85,
      strategicOffsetCap: 50_000,
    },
  });

  const assumptions = [
    { key: "intern_hourly_wage", baseValue: 25, unit: "USD/hour", lowValue: 20, highValue: 35 },
    { key: "payroll_burden_rate", baseValue: 0.12, unit: "ratio", lowValue: 0.1, highValue: 0.2 },
    { key: "supervisor_hourly_cost", baseValue: 90, unit: "USD/hour", lowValue: 80, highValue: 120 },
    { key: "employee_hourly_cost", baseValue: 110, unit: "USD/hour", lowValue: 90, highValue: 140 },
    { key: "contractor_hourly_rate", baseValue: 125, unit: "USD/hour", lowValue: 100, highValue: 160 },
    { key: "ai_blended_usage_cost", baseValue: 40, unit: "USD/task-hour", lowValue: 8, highValue: 60 },
    { key: "reviewer_hourly_cost", baseValue: 90, unit: "USD/hour", lowValue: 80, highValue: 120 },
  ];

  for (const a of assumptions) {
    await prisma.costAssumption.create({
      data: {
        companyId: company.id,
        scope: "global",
        key: a.key,
        baseValue: a.baseValue,
        lowValue: a.lowValue,
        highValue: a.highValue,
        unit: a.unit,
        source: "Finance FY2026 placeholder",
        owner: finance.email,
        staleAfterDays: 90,
        version: 1,
      },
    });
  }

  const agents = [
    "TaskIntakeAgent",
    "TaskDecompositionAgent",
    "HumanLaborEstimatorAgent",
    "AICapabilityEstimatorAgent",
    "CostModelAgent",
    "DeadlineRiskAgent",
    "ComplianceAgent",
    "RecommendationExplanationAgent",
    "CriticVerifierAgent",
  ];

  for (const agentName of agents) {
    await prisma.promptVersion.create({
      data: {
        companyId: company.id,
        agentName,
        version: "v1",
        template: `You are ${agentName}. Return structured JSON only. Never use protected characteristics. Never make hiring decisions.`,
        active: true,
      },
    });
  }

  const providers = [
    "slack",
    "hris",
    "payroll",
    "project_management",
    "jira",
    "time_tracking",
    "finance",
    "google_workspace",
    "microsoft_365",
    "ai_provider_pricing",
  ] as const;

  for (const provider of providers) {
    await prisma.integrationConnection.create({
      data: {
        companyId: company.id,
        provider,
        status: "disconnected",
        scopes: [] as string[],
        dataCategories: [] as string[],
        notificationConfig:
          provider === "slack"
            ? {
                analysis_completed: true,
                human_review_requested: true,
                review_decision: true,
                report_exported: true,
                prohibited_data_warning: true,
              }
            : {},
      },
    });
  }

  // Provenance-tagged planning context from the shared contracts template,
  // so local dev matches the fixture the frontend builds against.
  const contextImport = ContextImportSchema.parse(loadFixture("context-import-template"));
  const storedContext = buildCompanyContext(contextImport, new Date().toISOString());

  await prisma.companyContext.create({
    data: {
      companyId: company.id,
      schemaVersion: storedContext.schemaVersion,
      sectionsJson: {
        org: storedContext.org,
        team: storedContext.team,
        work: storedContext.work,
        history: storedContext.history,
      } as object,
      factMetaJson: storedContext.factMeta as object,
      completenessScore: storedContext.completenessScore,
      missingFactsJson: storedContext.missingFacts,
      contradictoryFactsJson: storedContext.contradictoryFacts,
    },
  });

  for (const [path, meta] of Object.entries(storedContext.factMeta)) {
    await prisma.contextFactLog.create({
      data: {
        companyId: company.id,
        path,
        valueJson: { status: meta.status } as object,
        provenance: meta.provenance,
        status: meta.status,
        confidence: meta.confidence,
      },
    });
  }

  for (const profile of contextImport.team.resourceProfiles) {
    await prisma.resourceProfile.create({
      data: {
        companyId: company.id,
        label: profile.label,
        resourceType: profile.type,
        roleLevel: profile.level,
        headcount: profile.headcount,
        availabilityPct: profile.availabilityPct,
        allocationPct: profile.allocationPct,
        maxConcurrency: profile.maxConcurrency,
        hourlyCostLowUsd: profile.hourlyCostUsd?.optimistic,
        hourlyCostBaseUsd: profile.hourlyCostUsd?.expected,
        hourlyCostHighUsd: profile.hourlyCostUsd?.pessimistic,
        skillsJson: profile.skills,
        mentorHoursPerWeek: profile.mentorHoursPerWeek,
        reviewHoursPerWeek: profile.reviewHoursPerWeek,
        aiModelJson: profile.aiModel ?? undefined,
      },
    });
  }

  const task = await prisma.task.create({
    data: {
      companyId: company.id,
      createdById: manager.id,
      title: "Build internal KPI dashboard",
      description:
        "Create an internal KPI dashboard from SQL data with simple charts.",
      taskType: "software_engineering",
      businessValue: 12_000,
      deadlineAt: new Date("2026-08-01T17:00:00Z"),
      qualityThreshold: 0.8,
      regulatorySensitivity: "low",
      securitySensitivity: "medium",
      expectedUsers: "Internal ops and finance",
      dependencies: "SQL warehouse access",
      reviewRequirements: "Security and code review required",
      complexity: 0.65,
      ambiguity: 0.45,
      requiresHumanReview: true,
      profileJson: {
        task_type: "software_engineering",
        complexity: 0.65,
        ambiguity: 0.45,
        required_skills: ["Python", "SQL", "dashboarding"],
      },
    },
  });

  const run = await prisma.analysisRun.create({
    data: {
      companyId: company.id,
      initiatedById: manager.id,
      taskId: task.id,
      mode: "task_level",
      status: "review_required",
      modelVersions: { agents: "mock-v1", core: "0.1.0" },
      completedAt: new Date(),
    },
  });

  const recommendation = await prisma.recommendation.create({
    data: {
      analysisRunId: run.id,
      recommendedOption: "hybrid_intern_ai",
      rankedOptionsJson: [
        {
          optionType: "hybrid_intern_ai",
          expectedTotalCost: 3390,
          expectedQuality: 0.84,
          confidence: 0.72,
        },
        {
          optionType: "employee_only",
          expectedTotalCost: 3850,
          expectedQuality: 0.9,
          confidence: 0.8,
        },
      ],
      sensitivityJson: [
        {
          assumption: "supervision_hours",
          base: 8,
          flipThreshold: 14,
          impactOnScore: 0.18,
        },
      ],
      assumptionsJson: assumptions,
      warningsJson: [
        "Decision support only. Human review required for staffing allocation.",
      ],
      confidence: 0.72,
      requiresHumanReview: true,
      reviewStatus: "pending",
      explanation:
        "Hybrid intern + AI balances cost, learning value, and quality for an internal dashboard. AI-only falls below the quality threshold.",
      jsonSummary: {
        recommended_option: "hybrid_intern_ai",
        expected_cost: 3390,
        expected_roi: 2.54,
        confidence: 0.72,
        requires_human_review: true,
      },
    },
  });

  const auditEvents = [
    { eventType: "task.created", targetId: task.id, actorId: manager.id },
    {
      eventType: "analysis_run.created",
      targetId: run.id,
      actorId: manager.id,
    },
    {
      eventType: "recommendation.generated",
      targetId: recommendation.id,
      actorId: manager.id,
    },
  ];

  for (const event of auditEvents) {
    const payload = { ...event, companyId: company.id };
    await prisma.auditLog.create({
      data: {
        companyId: company.id,
        actorId: event.actorId,
        eventType: event.eventType,
        targetId: event.targetId,
        payloadHash: hashPayload(payload),
        eventPayload: payload,
      },
    });
  }

  console.log("Seeded company:", company.name);
  console.log("Users (password: password123):");
  console.log("- admin@acme.test (admin)");
  console.log("- manager@acme.test (manager)");
  console.log("- finance@acme.test (finance_analyst)");
  console.log("- reviewer@acme.test (reviewer)");
  console.log("Example recommendation:", recommendation.id);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });

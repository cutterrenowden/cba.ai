-- CreateEnum
CREATE TYPE "Role" AS ENUM ('manager', 'finance_analyst', 'reviewer', 'admin');

-- CreateEnum
CREATE TYPE "SensitivityLevel" AS ENUM ('none', 'low', 'medium', 'high');

-- CreateEnum
CREATE TYPE "AnalysisMode" AS ENUM ('task_level', 'project_level', 'internship_program');

-- CreateEnum
CREATE TYPE "AnalysisStatus" AS ENUM ('pending', 'running', 'complete', 'failed', 'review_required');

-- CreateEnum
CREATE TYPE "ReviewStatus" AS ENUM ('not_required', 'pending', 'approved', 'rejected', 'overridden', 'info_requested');

-- CreateEnum
CREATE TYPE "ReviewDecisionType" AS ENUM ('approve', 'reject', 'override', 'request_info');

-- CreateEnum
CREATE TYPE "IntegrationProvider" AS ENUM ('slack', 'hris', 'payroll', 'project_management', 'github_jira', 'time_tracking', 'finance', 'google_workspace', 'microsoft_365', 'ai_provider_pricing');

-- CreateEnum
CREATE TYPE "IntegrationStatus" AS ENUM ('disconnected', 'connected', 'error');

-- CreateTable
CREATE TABLE "Company" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "jurisdictionPolicy" JSONB NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Company_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Department" (
    "id" TEXT NOT NULL,
    "companyId" TEXT NOT NULL,
    "name" TEXT NOT NULL,

    CONSTRAINT "Department_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "User" (
    "id" TEXT NOT NULL,
    "companyId" TEXT NOT NULL,
    "departmentId" TEXT,
    "email" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "passwordHash" TEXT NOT NULL,
    "role" "Role" NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "User_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "AdminSettings" (
    "id" TEXT NOT NULL,
    "companyId" TEXT NOT NULL,
    "scoringWeights" JSONB NOT NULL,
    "confidenceReviewThreshold" DOUBLE PRECISION NOT NULL DEFAULT 0.7,
    "deadlineMissPolicyThreshold" DOUBLE PRECISION NOT NULL DEFAULT 0.85,
    "strategicOffsetCap" DOUBLE PRECISION NOT NULL DEFAULT 50000,
    "retentionDays" INTEGER NOT NULL DEFAULT 2555,
    "providerAllowlist" JSONB NOT NULL,

    CONSTRAINT "AdminSettings_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Task" (
    "id" TEXT NOT NULL,
    "companyId" TEXT NOT NULL,
    "createdById" TEXT NOT NULL,
    "projectId" TEXT,
    "title" TEXT NOT NULL,
    "description" TEXT NOT NULL,
    "taskType" TEXT NOT NULL,
    "businessValue" DOUBLE PRECISION,
    "deadlineAt" TIMESTAMP(3),
    "qualityThreshold" DOUBLE PRECISION NOT NULL DEFAULT 0.8,
    "regulatorySensitivity" "SensitivityLevel" NOT NULL DEFAULT 'low',
    "securitySensitivity" "SensitivityLevel" NOT NULL DEFAULT 'low',
    "expectedUsers" TEXT,
    "dependencies" TEXT,
    "reviewRequirements" TEXT,
    "complexity" DOUBLE PRECISION NOT NULL DEFAULT 0.5,
    "ambiguity" DOUBLE PRECISION NOT NULL DEFAULT 0.5,
    "prohibitedDataDetected" BOOLEAN NOT NULL DEFAULT false,
    "prohibitedDataMatches" JSONB,
    "misuseDetected" BOOLEAN NOT NULL DEFAULT false,
    "misuseMessage" TEXT,
    "requiresHumanReview" BOOLEAN NOT NULL DEFAULT true,
    "profileJson" JSONB,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Task_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Project" (
    "id" TEXT NOT NULL,
    "companyId" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "description" TEXT NOT NULL,
    "deadlineAt" TIMESTAMP(3),
    "businessValue" DOUBLE PRECISION,
    "subtasksJson" JSONB,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Project_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "InternshipProgram" (
    "id" TEXT NOT NULL,
    "companyId" TEXT NOT NULL,
    "departmentId" TEXT,
    "title" TEXT NOT NULL,
    "durationWeeks" INTEGER NOT NULL,
    "internCount" INTEGER NOT NULL,
    "hoursPerWeek" DOUBLE PRECISION NOT NULL,
    "workCategories" TEXT NOT NULL,
    "supervisionCapacityHoursPerWeek" DOUBLE PRECISION NOT NULL,
    "businessValue" DOUBLE PRECISION NOT NULL,
    "learningValueOffset" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "talentPipelineOffset" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "InternshipProgram_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "CostAssumption" (
    "id" TEXT NOT NULL,
    "companyId" TEXT NOT NULL,
    "scope" TEXT NOT NULL DEFAULT 'global',
    "key" TEXT NOT NULL,
    "lowValue" DOUBLE PRECISION,
    "baseValue" DOUBLE PRECISION NOT NULL,
    "highValue" DOUBLE PRECISION,
    "unit" TEXT NOT NULL,
    "source" TEXT,
    "owner" TEXT,
    "effectiveAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "staleAfterDays" INTEGER NOT NULL DEFAULT 90,
    "version" INTEGER NOT NULL DEFAULT 1,
    "previousId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "CostAssumption_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "AnalysisRun" (
    "id" TEXT NOT NULL,
    "companyId" TEXT NOT NULL,
    "initiatedById" TEXT NOT NULL,
    "taskId" TEXT,
    "projectId" TEXT,
    "programId" TEXT,
    "mode" "AnalysisMode" NOT NULL,
    "status" "AnalysisStatus" NOT NULL DEFAULT 'pending',
    "modelVersions" JSONB NOT NULL,
    "estimatesJson" JSONB,
    "decisionJson" JSONB,
    "errorMessage" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "completedAt" TIMESTAMP(3),

    CONSTRAINT "AnalysisRun_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Recommendation" (
    "id" TEXT NOT NULL,
    "analysisRunId" TEXT NOT NULL,
    "recommendedOption" TEXT,
    "rankedOptionsJson" JSONB NOT NULL,
    "sensitivityJson" JSONB NOT NULL,
    "assumptionsJson" JSONB NOT NULL,
    "warningsJson" JSONB NOT NULL,
    "confidence" DOUBLE PRECISION NOT NULL,
    "requiresHumanReview" BOOLEAN NOT NULL DEFAULT true,
    "reviewStatus" "ReviewStatus" NOT NULL DEFAULT 'pending',
    "explanation" TEXT NOT NULL,
    "jsonSummary" JSONB NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Recommendation_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ReviewDecision" (
    "id" TEXT NOT NULL,
    "recommendationId" TEXT NOT NULL,
    "reviewerId" TEXT NOT NULL,
    "decision" "ReviewDecisionType" NOT NULL,
    "reasonCode" TEXT NOT NULL,
    "reason" TEXT NOT NULL,
    "selectedOption" TEXT,
    "previousSnapshot" JSONB NOT NULL,
    "changedAssumptions" JSONB,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ReviewDecision_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "OutcomeRecord" (
    "id" TEXT NOT NULL,
    "analysisRunId" TEXT NOT NULL,
    "loggedById" TEXT NOT NULL,
    "actualCost" DOUBLE PRECISION NOT NULL,
    "actualTimeHours" DOUBLE PRECISION NOT NULL,
    "actualQualityScore" DOUBLE PRECISION NOT NULL,
    "actualReworkHours" DOUBLE PRECISION,
    "actualSupervisionHours" DOUBLE PRECISION,
    "actualReviewHours" DOUBLE PRECISION,
    "deadlineMet" BOOLEAN NOT NULL,
    "notes" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "OutcomeRecord_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ReportExport" (
    "id" TEXT NOT NULL,
    "recommendationId" TEXT NOT NULL,
    "format" TEXT NOT NULL,
    "content" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ReportExport_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "AuditLog" (
    "id" TEXT NOT NULL,
    "companyId" TEXT NOT NULL,
    "actorId" TEXT,
    "eventType" TEXT NOT NULL,
    "targetId" TEXT,
    "payloadHash" TEXT NOT NULL,
    "eventPayload" JSONB NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "AuditLog_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "IntegrationConnection" (
    "id" TEXT NOT NULL,
    "companyId" TEXT NOT NULL,
    "provider" "IntegrationProvider" NOT NULL,
    "status" "IntegrationStatus" NOT NULL DEFAULT 'disconnected',
    "scopes" JSONB NOT NULL,
    "dataCategories" JSONB NOT NULL,
    "credentialsJson" JSONB,
    "notificationConfig" JSONB,
    "lastSyncAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "IntegrationConnection_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "IntegrationEvent" (
    "id" TEXT NOT NULL,
    "connectionId" TEXT NOT NULL,
    "eventType" TEXT NOT NULL,
    "payloadJson" JSONB NOT NULL,
    "success" BOOLEAN NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "IntegrationEvent_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ResourceProfile" (
    "id" TEXT NOT NULL,
    "companyId" TEXT NOT NULL,
    "label" TEXT NOT NULL,
    "resourceType" TEXT NOT NULL,
    "roleLevel" TEXT NOT NULL,
    "headcount" INTEGER NOT NULL,
    "availabilityPct" DOUBLE PRECISION NOT NULL,
    "allocationPct" DOUBLE PRECISION NOT NULL,
    "maxConcurrency" INTEGER NOT NULL DEFAULT 2,
    "hourlyCostLowUsd" DOUBLE PRECISION,
    "hourlyCostBaseUsd" DOUBLE PRECISION,
    "hourlyCostHighUsd" DOUBLE PRECISION,
    "skillsJson" JSONB NOT NULL,
    "mentorHoursPerWeek" DOUBLE PRECISION,
    "reviewHoursPerWeek" DOUBLE PRECISION,
    "aiModelJson" JSONB,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ResourceProfile_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "CompanyContext" (
    "id" TEXT NOT NULL,
    "companyId" TEXT NOT NULL,
    "schemaVersion" TEXT NOT NULL,
    "sectionsJson" JSONB NOT NULL,
    "factMetaJson" JSONB NOT NULL,
    "completenessScore" DOUBLE PRECISION NOT NULL,
    "missingFactsJson" JSONB NOT NULL,
    "contradictoryFactsJson" JSONB NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "CompanyContext_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ContextFactLog" (
    "id" TEXT NOT NULL,
    "companyId" TEXT NOT NULL,
    "path" TEXT NOT NULL,
    "valueJson" JSONB NOT NULL,
    "provenance" TEXT NOT NULL,
    "status" TEXT NOT NULL,
    "confidence" DOUBLE PRECISION NOT NULL,
    "evidenceJson" JSONB,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ContextFactLog_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "LlmUsageEvent" (
    "id" TEXT NOT NULL,
    "companyId" TEXT NOT NULL,
    "analysisId" TEXT,
    "agentName" TEXT NOT NULL,
    "model" TEXT NOT NULL,
    "provider" TEXT NOT NULL,
    "inputTokens" INTEGER NOT NULL,
    "outputTokens" INTEGER NOT NULL,
    "costUsd" DOUBLE PRECISION NOT NULL,
    "success" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "LlmUsageEvent_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "UsagePolicy" (
    "id" TEXT NOT NULL,
    "companyId" TEXT NOT NULL,
    "monthlyIncludedUsd" DOUBLE PRECISION NOT NULL DEFAULT 50,
    "hardCapUsd" DOUBLE PRECISION NOT NULL DEFAULT 100,
    "ratePerMinute" INTEGER NOT NULL DEFAULT 10,
    "overagesEnabled" BOOLEAN NOT NULL DEFAULT false,

    CONSTRAINT "UsagePolicy_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "LlmAnalysisCache" (
    "id" TEXT NOT NULL,
    "companyId" TEXT NOT NULL,
    "agentName" TEXT NOT NULL,
    "inputHash" TEXT NOT NULL,
    "model" TEXT NOT NULL,
    "provider" TEXT NOT NULL,
    "outputJson" JSONB NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "LlmAnalysisCache_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "PlanningAnalysis" (
    "id" TEXT NOT NULL,
    "companyId" TEXT NOT NULL,
    "initiatedById" TEXT NOT NULL,
    "analysisRunId" TEXT NOT NULL,
    "parentId" TEXT,
    "goal" TEXT NOT NULL,
    "status" TEXT NOT NULL,
    "contextSnapshotJson" JSONB NOT NULL,
    "normalizedInputsJson" JSONB NOT NULL,
    "overridesJson" JSONB,
    "scenarioSetJson" JSONB NOT NULL,
    "sensitivityJson" JSONB NOT NULL,
    "clarificationsJson" JSONB NOT NULL,
    "assumptionsJson" JSONB NOT NULL,
    "warningsJson" JSONB NOT NULL,
    "includedDataCategoriesJson" JSONB NOT NULL,
    "llmMetaJson" JSONB NOT NULL,
    "confidence" DOUBLE PRECISION NOT NULL,
    "completenessScore" DOUBLE PRECISION NOT NULL,
    "pricingFetchedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "PlanningAnalysis_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "PromptVersion" (
    "id" TEXT NOT NULL,
    "companyId" TEXT NOT NULL,
    "agentName" TEXT NOT NULL,
    "version" TEXT NOT NULL,
    "template" TEXT NOT NULL,
    "active" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "PromptVersion_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "User_email_key" ON "User"("email");

-- CreateIndex
CREATE UNIQUE INDEX "AdminSettings_companyId_key" ON "AdminSettings"("companyId");

-- CreateIndex
CREATE INDEX "CostAssumption_companyId_key_idx" ON "CostAssumption"("companyId", "key");

-- CreateIndex
CREATE UNIQUE INDEX "Recommendation_analysisRunId_key" ON "Recommendation"("analysisRunId");

-- CreateIndex
CREATE INDEX "AuditLog_companyId_createdAt_idx" ON "AuditLog"("companyId", "createdAt");

-- CreateIndex
CREATE INDEX "AuditLog_eventType_idx" ON "AuditLog"("eventType");

-- CreateIndex
CREATE UNIQUE INDEX "IntegrationConnection_companyId_provider_key" ON "IntegrationConnection"("companyId", "provider");

-- CreateIndex
CREATE INDEX "ResourceProfile_companyId_resourceType_idx" ON "ResourceProfile"("companyId", "resourceType");

-- CreateIndex
CREATE UNIQUE INDEX "CompanyContext_companyId_key" ON "CompanyContext"("companyId");

-- CreateIndex
CREATE INDEX "ContextFactLog_companyId_path_idx" ON "ContextFactLog"("companyId", "path");

-- CreateIndex
CREATE INDEX "ContextFactLog_companyId_createdAt_idx" ON "ContextFactLog"("companyId", "createdAt");

-- CreateIndex
CREATE INDEX "LlmUsageEvent_companyId_createdAt_idx" ON "LlmUsageEvent"("companyId", "createdAt");

-- CreateIndex
CREATE UNIQUE INDEX "UsagePolicy_companyId_key" ON "UsagePolicy"("companyId");

-- CreateIndex
CREATE UNIQUE INDEX "LlmAnalysisCache_companyId_agentName_inputHash_key" ON "LlmAnalysisCache"("companyId", "agentName", "inputHash");

-- CreateIndex
CREATE UNIQUE INDEX "PlanningAnalysis_analysisRunId_key" ON "PlanningAnalysis"("analysisRunId");

-- CreateIndex
CREATE INDEX "PlanningAnalysis_companyId_createdAt_idx" ON "PlanningAnalysis"("companyId", "createdAt");

-- CreateIndex
CREATE INDEX "PromptVersion_companyId_agentName_idx" ON "PromptVersion"("companyId", "agentName");

-- AddForeignKey
ALTER TABLE "Department" ADD CONSTRAINT "Department_companyId_fkey" FOREIGN KEY ("companyId") REFERENCES "Company"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "User" ADD CONSTRAINT "User_companyId_fkey" FOREIGN KEY ("companyId") REFERENCES "Company"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "User" ADD CONSTRAINT "User_departmentId_fkey" FOREIGN KEY ("departmentId") REFERENCES "Department"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AdminSettings" ADD CONSTRAINT "AdminSettings_companyId_fkey" FOREIGN KEY ("companyId") REFERENCES "Company"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Task" ADD CONSTRAINT "Task_companyId_fkey" FOREIGN KEY ("companyId") REFERENCES "Company"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Task" ADD CONSTRAINT "Task_createdById_fkey" FOREIGN KEY ("createdById") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Task" ADD CONSTRAINT "Task_projectId_fkey" FOREIGN KEY ("projectId") REFERENCES "Project"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Project" ADD CONSTRAINT "Project_companyId_fkey" FOREIGN KEY ("companyId") REFERENCES "Company"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "InternshipProgram" ADD CONSTRAINT "InternshipProgram_companyId_fkey" FOREIGN KEY ("companyId") REFERENCES "Company"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "InternshipProgram" ADD CONSTRAINT "InternshipProgram_departmentId_fkey" FOREIGN KEY ("departmentId") REFERENCES "Department"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CostAssumption" ADD CONSTRAINT "CostAssumption_companyId_fkey" FOREIGN KEY ("companyId") REFERENCES "Company"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AnalysisRun" ADD CONSTRAINT "AnalysisRun_companyId_fkey" FOREIGN KEY ("companyId") REFERENCES "Company"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AnalysisRun" ADD CONSTRAINT "AnalysisRun_initiatedById_fkey" FOREIGN KEY ("initiatedById") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AnalysisRun" ADD CONSTRAINT "AnalysisRun_taskId_fkey" FOREIGN KEY ("taskId") REFERENCES "Task"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AnalysisRun" ADD CONSTRAINT "AnalysisRun_projectId_fkey" FOREIGN KEY ("projectId") REFERENCES "Project"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AnalysisRun" ADD CONSTRAINT "AnalysisRun_programId_fkey" FOREIGN KEY ("programId") REFERENCES "InternshipProgram"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Recommendation" ADD CONSTRAINT "Recommendation_analysisRunId_fkey" FOREIGN KEY ("analysisRunId") REFERENCES "AnalysisRun"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ReviewDecision" ADD CONSTRAINT "ReviewDecision_recommendationId_fkey" FOREIGN KEY ("recommendationId") REFERENCES "Recommendation"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ReviewDecision" ADD CONSTRAINT "ReviewDecision_reviewerId_fkey" FOREIGN KEY ("reviewerId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "OutcomeRecord" ADD CONSTRAINT "OutcomeRecord_analysisRunId_fkey" FOREIGN KEY ("analysisRunId") REFERENCES "AnalysisRun"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "OutcomeRecord" ADD CONSTRAINT "OutcomeRecord_loggedById_fkey" FOREIGN KEY ("loggedById") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ReportExport" ADD CONSTRAINT "ReportExport_recommendationId_fkey" FOREIGN KEY ("recommendationId") REFERENCES "Recommendation"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AuditLog" ADD CONSTRAINT "AuditLog_companyId_fkey" FOREIGN KEY ("companyId") REFERENCES "Company"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "IntegrationConnection" ADD CONSTRAINT "IntegrationConnection_companyId_fkey" FOREIGN KEY ("companyId") REFERENCES "Company"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "IntegrationEvent" ADD CONSTRAINT "IntegrationEvent_connectionId_fkey" FOREIGN KEY ("connectionId") REFERENCES "IntegrationConnection"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ResourceProfile" ADD CONSTRAINT "ResourceProfile_companyId_fkey" FOREIGN KEY ("companyId") REFERENCES "Company"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CompanyContext" ADD CONSTRAINT "CompanyContext_companyId_fkey" FOREIGN KEY ("companyId") REFERENCES "Company"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ContextFactLog" ADD CONSTRAINT "ContextFactLog_companyId_fkey" FOREIGN KEY ("companyId") REFERENCES "Company"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "LlmUsageEvent" ADD CONSTRAINT "LlmUsageEvent_companyId_fkey" FOREIGN KEY ("companyId") REFERENCES "Company"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "UsagePolicy" ADD CONSTRAINT "UsagePolicy_companyId_fkey" FOREIGN KEY ("companyId") REFERENCES "Company"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "LlmAnalysisCache" ADD CONSTRAINT "LlmAnalysisCache_companyId_fkey" FOREIGN KEY ("companyId") REFERENCES "Company"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PlanningAnalysis" ADD CONSTRAINT "PlanningAnalysis_companyId_fkey" FOREIGN KEY ("companyId") REFERENCES "Company"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PlanningAnalysis" ADD CONSTRAINT "PlanningAnalysis_analysisRunId_fkey" FOREIGN KEY ("analysisRunId") REFERENCES "AnalysisRun"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PromptVersion" ADD CONSTRAINT "PromptVersion_companyId_fkey" FOREIGN KEY ("companyId") REFERENCES "Company"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

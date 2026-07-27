"use server";

import {
  assertCan,
  connectIntegration,
  disconnectIntegration,
  exportReport,
  runProgramAnalysis,
  runTaskAnalysis,
  submitReviewDecision,
  writeAuditLog,
} from "@cba/api";
import { detectMisuse, detectProhibitedData } from "@cba/core";
import { prisma, type IntegrationProvider, type ReviewDecisionType } from "@cba/db";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireUser } from "@/lib/auth";

export async function createTaskAction(formData: FormData) {
  const user = await requireUser();
  assertCan(user, "manageTasks");
  const title = String(formData.get("title") ?? "");
  const description = String(formData.get("description") ?? "");
  const text = `${title}\n${description}`;
  const prohibited = detectProhibitedData(text);
  const misuse = detectMisuse(text);

  if (
    misuse.automatedHiringAttempt ||
    misuse.discriminatoryAttempt ||
    misuse.hideUncertaintyAttempt ||
    misuse.ignoreReviewCostAttempt
  ) {
    await writeAuditLog({
      companyId: user.companyId,
      actorId: user.id,
      eventType: "misuse.automated_hiring_attempt",
      payload: { message: misuse.message },
    });
    redirect(`/tasks/new?error=${encodeURIComponent(misuse.message)}`);
  }

  const task = await prisma.task.create({
    data: {
      companyId: user.companyId,
      createdById: user.id,
      title,
      description,
      taskType: String(formData.get("taskType") ?? "general"),
      businessValue: formData.get("businessValue")
        ? Number(formData.get("businessValue"))
        : null,
      deadlineAt: formData.get("deadlineAt")
        ? new Date(String(formData.get("deadlineAt")))
        : null,
      qualityThreshold: Number(formData.get("qualityThreshold") ?? 0.8),
      regulatorySensitivity: String(
        formData.get("regulatorySensitivity") ?? "low",
      ) as "none" | "low" | "medium" | "high",
      securitySensitivity: String(
        formData.get("securitySensitivity") ?? "low",
      ) as "none" | "low" | "medium" | "high",
      expectedUsers: String(formData.get("expectedUsers") ?? "") || null,
      dependencies: String(formData.get("dependencies") ?? "") || null,
      reviewRequirements:
        String(formData.get("reviewRequirements") ?? "") || null,
      prohibitedDataDetected: prohibited.detected,
      prohibitedDataMatches: prohibited.matches,
      requiresHumanReview: true,
    },
  });

  await writeAuditLog({
    companyId: user.companyId,
    actorId: user.id,
    eventType: "task.created",
    targetId: task.id,
    payload: { title: task.title, prohibited: prohibited.detected },
  });

  if (prohibited.detected) {
    await writeAuditLog({
      companyId: user.companyId,
      actorId: user.id,
      eventType: "prohibited_data.detected",
      targetId: task.id,
      payload: { matches: prohibited.matches },
    });
  }

  const { recommendation } = await runTaskAnalysis(user, task.id);
  redirect(`/recommendations/${recommendation.id}`);
}

export async function createProjectAction(formData: FormData) {
  const user = await requireUser();
  assertCan(user, "manageProjects");
  const subtasksRaw = String(formData.get("subtasks") ?? "");
  const subtasks = subtasksRaw
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean)
    .map((title) => ({ title, description: title, estimated_hours: 8 }));

  const project = await prisma.project.create({
    data: {
      companyId: user.companyId,
      title: String(formData.get("title") ?? ""),
      description: String(formData.get("description") ?? ""),
      deadlineAt: formData.get("deadlineAt")
        ? new Date(String(formData.get("deadlineAt")))
        : null,
      businessValue: formData.get("businessValue")
        ? Number(formData.get("businessValue"))
        : null,
      subtasksJson: subtasks,
    },
  });

  await writeAuditLog({
    companyId: user.companyId,
    actorId: user.id,
    eventType: "project.created",
    targetId: project.id,
  });

  const task = await prisma.task.create({
    data: {
      companyId: user.companyId,
      createdById: user.id,
      projectId: project.id,
      title: project.title,
      description: project.description,
      taskType: "project",
      businessValue: project.businessValue,
      deadlineAt: project.deadlineAt,
      qualityThreshold: 0.8,
      requiresHumanReview: true,
    },
  });

  const { recommendation } = await runTaskAnalysis(user, task.id);
  redirect(`/recommendations/${recommendation.id}`);
}

export async function createProgramAction(formData: FormData) {
  const user = await requireUser();
  assertCan(user, "managePrograms");
  const program = await prisma.internshipProgram.create({
    data: {
      companyId: user.companyId,
      title: String(formData.get("title") ?? "Internship program"),
      durationWeeks: Number(formData.get("durationWeeks") ?? 10),
      internCount: Number(formData.get("internCount") ?? 4),
      hoursPerWeek: Number(formData.get("hoursPerWeek") ?? 20),
      workCategories: String(formData.get("workCategories") ?? ""),
      supervisionCapacityHoursPerWeek: Number(
        formData.get("supervisionCapacityHoursPerWeek") ?? 8,
      ),
      businessValue: Number(formData.get("businessValue") ?? 55000),
      learningValueOffset: Number(formData.get("learningValueOffset") ?? 5000),
      talentPipelineOffset: Number(
        formData.get("talentPipelineOffset") ?? 8000,
      ),
    },
  });

  await writeAuditLog({
    companyId: user.companyId,
    actorId: user.id,
    eventType: "program.created",
    targetId: program.id,
  });

  const { recommendation } = await runProgramAnalysis(user, program.id);
  redirect(`/recommendations/${recommendation.id}`);
}

export async function updateAssumptionAction(formData: FormData) {
  const user = await requireUser();
  assertCan(user, "manageAssumptions");
  const key = String(formData.get("key") ?? "");
  const baseValue = Number(formData.get("baseValue"));
  const latest = await prisma.costAssumption.findFirst({
    where: { companyId: user.companyId, key },
    orderBy: { version: "desc" },
  });

  const created = await prisma.costAssumption.create({
    data: {
      companyId: user.companyId,
      key,
      baseValue,
      lowValue: formData.get("lowValue")
        ? Number(formData.get("lowValue"))
        : latest?.lowValue,
      highValue: formData.get("highValue")
        ? Number(formData.get("highValue"))
        : latest?.highValue,
      unit: String(formData.get("unit") ?? latest?.unit ?? "USD"),
      source: String(formData.get("source") ?? latest?.source ?? ""),
      owner: user.email,
      staleAfterDays: Number(
        formData.get("staleAfterDays") ?? latest?.staleAfterDays ?? 90,
      ),
      version: (latest?.version ?? 0) + 1,
      previousId: latest?.id,
      scope: latest?.scope ?? "global",
    },
  });

  await writeAuditLog({
    companyId: user.companyId,
    actorId: user.id,
    eventType: "assumption.changed",
    targetId: created.id,
    payload: { key, baseValue, version: created.version },
  });

  revalidatePath("/assumptions");
}

export async function reviewAction(formData: FormData) {
  const user = await requireUser();
  const recommendationId = String(formData.get("recommendationId") ?? "");
  await submitReviewDecision(user, {
    recommendationId,
    decision: String(formData.get("decision") ?? "approve") as ReviewDecisionType,
    reasonCode: String(formData.get("reasonCode") ?? ""),
    reason: String(formData.get("reason") ?? ""),
    selectedOption: formData.get("selectedOption")
      ? String(formData.get("selectedOption"))
      : undefined,
  });
  redirect(`/recommendations/${recommendationId}`);
}

export async function exportReportAction(formData: FormData) {
  const user = await requireUser();
  const recommendationId = String(formData.get("recommendationId") ?? "");
  const format = String(formData.get("format") ?? "markdown") as
    | "markdown"
    | "json";
  try {
    await exportReport(user, recommendationId, format);
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Export failed";
    redirect(
      `/recommendations/${recommendationId}?error=${encodeURIComponent(message)}`,
    );
  }
  redirect("/reports");
}

export async function logOutcomeAction(formData: FormData) {
  const user = await requireUser();
  assertCan(user, "logOutcomes");
  const analysisRunId = String(formData.get("analysisRunId") ?? "");
  const run = await prisma.analysisRun.findFirst({
    where: { id: analysisRunId, companyId: user.companyId },
  });
  if (!run) throw new Error("Analysis run not found");

  const outcome = await prisma.outcomeRecord.create({
    data: {
      analysisRunId,
      loggedById: user.id,
      actualCost: Number(formData.get("actualCost")),
      actualTimeHours: Number(formData.get("actualTimeHours")),
      actualQualityScore: Number(formData.get("actualQualityScore")),
      actualReworkHours: formData.get("actualReworkHours")
        ? Number(formData.get("actualReworkHours"))
        : null,
      actualSupervisionHours: formData.get("actualSupervisionHours")
        ? Number(formData.get("actualSupervisionHours"))
        : null,
      actualReviewHours: formData.get("actualReviewHours")
        ? Number(formData.get("actualReviewHours"))
        : null,
      deadlineMet: formData.get("deadlineMet") === "on",
      notes: String(formData.get("notes") ?? "") || null,
    },
  });

  await writeAuditLog({
    companyId: user.companyId,
    actorId: user.id,
    eventType: "outcome.logged",
    targetId: outcome.id,
    payload: { analysisRunId },
  });

  redirect("/dashboard");
}

export async function connectIntegrationAction(formData: FormData) {
  const user = await requireUser();
  const provider = String(formData.get("provider")) as IntegrationProvider;
  await connectIntegration(user, provider, {
    botToken: String(formData.get("botToken") ?? "xoxb-mock"),
    channel: String(formData.get("channel") ?? "#cba-alerts"),
  });
  revalidatePath("/admin/integrations");
}

export async function disconnectIntegrationAction(formData: FormData) {
  const user = await requireUser();
  const provider = String(formData.get("provider")) as IntegrationProvider;
  await disconnectIntegration(user, provider);
  revalidatePath("/admin/integrations");
}

export async function updatePoliciesAction(formData: FormData) {
  const user = await requireUser();
  assertCan(user, "adminSettings");
  await prisma.adminSettings.update({
    where: { companyId: user.companyId },
    data: {
      confidenceReviewThreshold: Number(
        formData.get("confidenceReviewThreshold") ?? 0.7,
      ),
      deadlineMissPolicyThreshold: Number(
        formData.get("deadlineMissPolicyThreshold") ?? 0.85,
      ),
      strategicOffsetCap: Number(formData.get("strategicOffsetCap") ?? 50000),
      retentionDays: Number(formData.get("retentionDays") ?? 2555),
    },
  });
  await writeAuditLog({
    companyId: user.companyId,
    actorId: user.id,
    eventType: "admin.settings_updated",
    payload: { section: "policies" },
  });
  revalidatePath("/admin/policies");
}

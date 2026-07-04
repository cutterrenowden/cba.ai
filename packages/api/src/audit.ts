import { prisma } from "@cba/db";
import { createHash } from "node:crypto";

export function hashPayload(payload: unknown): string {
  return createHash("sha256").update(JSON.stringify(payload)).digest("hex");
}

export async function writeAuditLog(input: {
  companyId: string;
  actorId?: string | null;
  eventType: string;
  targetId?: string | null;
  payload?: Record<string, unknown>;
}) {
  const eventPayload = {
    ...input.payload,
    eventType: input.eventType,
    targetId: input.targetId ?? null,
    actorId: input.actorId ?? null,
    at: new Date().toISOString(),
  };

  return prisma.auditLog.create({
    data: {
      companyId: input.companyId,
      actorId: input.actorId ?? null,
      eventType: input.eventType,
      targetId: input.targetId ?? null,
      payloadHash: hashPayload(eventPayload),
      eventPayload,
    },
  });
}

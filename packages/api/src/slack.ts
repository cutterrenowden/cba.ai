import { prisma } from "@cba/db";
import { getProvider } from "@cba/integrations";
import { writeAuditLog } from "./audit";

const APP_URL = process.env.APP_URL ?? "http://localhost:3000";

export async function notifySlack(
  companyId: string,
  input: {
    eventType: string;
    title: string;
    summary: string;
    deepLinkPath: string;
  },
) {
  const connection = await prisma.integrationConnection.findUnique({
    where: {
      companyId_provider: { companyId, provider: "slack" },
    },
  });

  if (!connection || connection.status !== "connected") {
    return null;
  }

  const config = (connection.notificationConfig ?? {}) as Record<
    string,
    boolean
  >;
  if (config[input.eventType] === false) {
    return null;
  }

  const slack = getProvider("slack");
  const result = await slack.notify?.({
    eventType: input.eventType,
    title: input.title,
    summary: input.summary,
    deepLink: `${APP_URL}${input.deepLinkPath}`,
  });

  await prisma.integrationEvent.create({
    data: {
      connectionId: connection.id,
      eventType: input.eventType,
      payloadJson: JSON.parse(JSON.stringify(result?.payload ?? {})),
      success: result?.success ?? false,
    },
  });

  await writeAuditLog({
    companyId,
    eventType: "slack.notification_sent",
    targetId: connection.id,
    payload: {
      eventType: input.eventType,
      success: result?.success ?? false,
      providerMessageId: result?.providerMessageId,
    },
  });

  return result;
}

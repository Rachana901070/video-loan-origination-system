import { prisma } from "@/lib/prisma";

export type EventActor = "SYSTEM" | "BORROWER" | "ADMIN";

export interface EventPayload {
  [key: string]: unknown;
}

export async function logEvent(
  sessionId: string | null,
  eventType: string,
  actor: EventActor,
  payload?: EventPayload
): Promise<void> {
  await prisma.eventLog.create({
    data: {
      sessionId,
      eventType,
      actor,
      payload: JSON.stringify(payload ?? {}),
    },
  });
}

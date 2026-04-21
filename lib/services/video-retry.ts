import { prisma } from "@/lib/prisma";
import { logEvent } from "@/lib/event-logger";

const MAX_VIDEO_RETRIES = 3;

export async function incrementVideoRetry(sessionId: string): Promise<{
  incremented: number;
  flagged: boolean;
  maxReached: boolean;
}> {
  const session = await prisma.session.findUnique({
    where: { sessionId },
    select: { retryCount: true, status: true },
  });

  if (!session) throw new Error("Session not found");

  const newCount = session.retryCount + 1;
  const maxReached = newCount >= MAX_VIDEO_RETRIES;

  await prisma.session.update({
    where: { sessionId },
    data: { retryCount: newCount },
  });

  await logEvent(sessionId, "VIDEO_RETRY", "SYSTEM", {
    retryCount: newCount,
    maxReached,
  });

  let flagged = false;
  if (maxReached) {
    await prisma.session.update({
      where: { sessionId },
      data: { status: "FLAGGED" },
    });
    await logEvent(sessionId, "SESSION_FLAGGED", "SYSTEM", {
      reason: "Max video retries exceeded",
    });
    flagged = true;
  }

  return { incremented: newCount, flagged, maxReached };
}

export async function canRetryVideo(sessionId: string): Promise<boolean> {
  const session = await prisma.session.findUnique({
    where: { sessionId },
    select: { retryCount: true, status: true },
  });

  if (!session) return false;
  if (session.status !== "ACTIVE") return false;
  return session.retryCount < MAX_VIDEO_RETRIES;
}

export async function getRetryStatus(
  sessionId: string
): Promise<{ retryCount: number; maxRetries: number; canRetry: boolean }> {
  const session = await prisma.session.findUnique({
    where: { sessionId },
    select: { retryCount: true, status: true },
  });

  if (!session) {
    return { retryCount: 0, maxRetries: MAX_VIDEO_RETRIES, canRetry: false };
  }

  return {
    retryCount: session.retryCount,
    maxRetries: MAX_VIDEO_RETRIES,
    canRetry: session.status === "ACTIVE" && session.retryCount < MAX_VIDEO_RETRIES,
  };
}

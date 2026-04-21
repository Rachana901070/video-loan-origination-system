export async function logEvent(
  sessionId: string | null,
  eventType: string,
  actor: string,
  payload?: Record<string, unknown>
): Promise<void> {
  console.log(`[EVENT] ${eventType} | ${actor} | ${sessionId ?? "null"}`, payload);
}

const attempts = new Map<string, { count: number; resetAt: number }>();

const WINDOW_MS = 60 * 60 * 1000;
const MAX_PER_WINDOW = 3;

export function recordAttempt(phoneHash: string): {
  allowed: boolean;
  current: number;
  resetAt: number;
} {
  const now = Date.now();
  const existing = attempts.get(phoneHash);

  if (!existing || now > existing.resetAt) {
    attempts.set(phoneHash, { count: 1, resetAt: now + WINDOW_MS });
    return { allowed: true, current: 1, resetAt: now + WINDOW_MS };
  }

  if (existing.count >= MAX_PER_WINDOW) {
    return { allowed: false, current: existing.count, resetAt: existing.resetAt };
  }

  existing.count += 1;
  attempts.set(phoneHash, existing);
  return { allowed: true, current: existing.count, resetAt: existing.resetAt };
}

export function checkRateLimit(phoneHash: string): {
  allowed: boolean;
  current: number;
  remaining: number;
  resetAt: number;
} {
  const now = Date.now();
  const existing = attempts.get(phoneHash);

  if (!existing || now > existing.resetAt) {
    return { allowed: true, current: 0, remaining: MAX_PER_WINDOW, resetAt: now + WINDOW_MS };
  }

  return {
    allowed: existing.count < MAX_PER_WINDOW,
    current: existing.count,
    remaining: Math.max(0, MAX_PER_WINDOW - existing.count),
    resetAt: existing.resetAt,
  };
}

export function clearRateLimit(phoneHash: string): void {
  attempts.delete(phoneHash);
}

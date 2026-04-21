import { prisma } from "@/lib/prisma";
import { logEvent } from "@/lib/event-logger";
import { STEPS, type Step } from "@/lib/steps";
export type { Step } from "@/lib/steps";

function getNextStep(current: Step): Step | null {
  const idx = STEPS.indexOf(current);
  return idx < STEPS.length - 1 ? STEPS[idx + 1] : null;
}

export function getStepUrl(sessionId: string, step: Step): string {
  const slug = step.toLowerCase();
  return `/apply/${sessionId}/${slug}`;
}

export function isStepAccessible(
  session: { lastCompletedStep: string | null; currentStep: string | null },
  targetStep: Step
): boolean {
  const targetIdx = STEPS.indexOf(targetStep);
  const lastIdx = session.lastCompletedStep
    ? STEPS.indexOf(session.lastCompletedStep as Step)
    : -1;
  const currentIdx = session.currentStep
    ? STEPS.indexOf(session.currentStep as Step)
    : -1;

  if (targetIdx <= lastIdx + 1) return true;
  if (targetIdx === currentIdx) return true;
  return false;
}

export async function advanceStep(
  sessionId: string,
  completedStep: Step
): Promise<void> {
  await prisma.session.update({
    where: { sessionId },
    data: {
      lastCompletedStep: completedStep,
      currentStep: getNextStep(completedStep) ?? completedStep,
    },
  });
  await logEvent(sessionId, "STEP_ADVANCED", "SYSTEM", {
    completedStep,
    nextStep: getNextStep(completedStep),
  });
}

export async function updateCurrentStep(
  sessionId: string,
  step: Step
): Promise<void> {
  await prisma.session.update({
    where: { sessionId },
    data: { currentStep: step },
  });
}

export async function markForReview(
  sessionId: string,
  reason: string
): Promise<void> {
  await prisma.session.update({
    where: { sessionId },
    data: { status: "FLAGGED" },
  });
  await logEvent(sessionId, "SESSION_FLAGGED", "SYSTEM", { reason });
}

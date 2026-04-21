import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { logEvent } from "@/lib/event-logger";
import { advanceStep, type Step } from "@/lib/services/session-steps";
import { STEPS } from "@/lib/steps";

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ sessionId: string }> }
) {
  try {
    const { sessionId } = await params;
    const body = await req.json();
    const { action, step, metadata } = body;

    const session = await prisma.session.findUnique({ where: { sessionId } });
    if (!session) {
      return NextResponse.json({ error: "Session not found" }, { status: 404 });
    }

    if (action === "advance" && step) {
      const stepEnum = step.toUpperCase() as Step;
      if (!STEPS.includes(stepEnum)) {
        return NextResponse.json({ error: "Invalid step" }, { status: 400 });
      }
      await advanceStep(sessionId, stepEnum);
      return NextResponse.json({ success: true, step: stepEnum });
    }

    if (action === "update_metadata" && metadata) {
      const existing = JSON.parse(session.metadata ?? "{}");
      await prisma.session.update({
        where: { sessionId },
        data: { metadata: JSON.stringify({ ...existing, ...metadata }) },
      });
      await logEvent(sessionId, "METADATA_UPDATED", "SYSTEM", metadata);
      return NextResponse.json({ success: true });
    }

    const { currentStep, lastCompletedStep, retryCount, status } = body;
    const updateData: Record<string, unknown> = {};
    if (currentStep !== undefined) updateData.currentStep = currentStep;
    if (lastCompletedStep !== undefined) updateData.lastCompletedStep = lastCompletedStep;
    if (retryCount !== undefined) updateData.retryCount = retryCount;
    if (status !== undefined) updateData.status = status;

    const updated = await prisma.session.update({
      where: { sessionId },
      data: updateData,
    });

    await logEvent(sessionId, "SESSION_UPDATED", "SYSTEM", {
      currentStep: body.currentStep,
      lastCompletedStep: body.lastCompletedStep,
      status: body.status,
    });

    return NextResponse.json(updated);
  } catch (err) {
    console.error("[sessions] PATCH/:id error:", err);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}

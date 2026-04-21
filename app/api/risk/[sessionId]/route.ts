import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { makeRiskDecision, getRiskDecision } from "@/lib/services/risk";
import { advanceStep } from "@/lib/services/session-steps";
import { getStepUrl, type Step } from "@/lib/services/session-steps";

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ sessionId: string }> }
) {
  const { sessionId } = await params;

  try {
    const session = await prisma.session.findUnique({
      where: { sessionId },
      select: { status: true, currentStep: true },
    });

    if (!session) {
      return NextResponse.json({ error: "Session not found" }, { status: 404 });
    }

    const decision = await getRiskDecision(sessionId);

    return NextResponse.json({
      sessionId,
      status: session.status,
      decision,
    });
  } catch (error) {
    console.error("Error fetching risk decision:", error);
    return NextResponse.json({ error: "Failed to fetch risk decision" }, { status: 500 });
  }
}

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ sessionId: string }> }
) {
  const { sessionId } = await params;

  try {
    const body = await request.json();
    const { action } = body;

    if (action === "assess") {
      const decision = await makeRiskDecision(sessionId);

      if (decision.outcome === "APPROVED") {
        await advanceStep(sessionId, "RISK");
      }

      return NextResponse.json({
        success: true,
        decision,
        nextUrl: decision.outcome === "APPROVED" 
          ? getStepUrl(sessionId, "OFFER" as Step)
          : null,
      });
    }

    return NextResponse.json({ error: "Invalid action" }, { status: 400 });
  } catch (error) {
    console.error("Error making risk decision:", error);
    return NextResponse.json({ error: "Failed to make risk decision" }, { status: 500 });
  }
}
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { saveConsentRecord, getConsentRecords, hasConsented } from "@/lib/services/consent";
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

    const records = await getConsentRecords(sessionId);
    const requiredConsents = ["LOAN_PURPOSE", "INCOME_DECLARATION", "TERMS_ACCEPTANCE"];
    const hasAllConsents = requiredConsents.every(
      (type) => records.some((r) => r.consentType === type)
    );

    return NextResponse.json({
      sessionId,
      status: session.status,
      consents: records,
      required: requiredConsents,
      allCaptured: hasAllConsents,
    });
  } catch (error) {
    console.error("Error fetching consent status:", error);
    return NextResponse.json({ error: "Failed to fetch consent status" }, { status: 500 });
  }
}

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ sessionId: string }> }
) {
  const { sessionId } = await params;

  try {
    const body = await request.json();
    const { consentType, transcript, confidence } = body;

    if (!consentType || !transcript) {
      return NextResponse.json(
        { error: "consentType and transcript required" },
        { status: 400 }
      );
    }

    await saveConsentRecord(sessionId, {
      consentType,
      transcript,
      confidence: confidence ?? 0.8,
    });

    const records = await getConsentRecords(sessionId);
    const requiredConsents = ["LOAN_PURPOSE", "INCOME_DECLARATION", "TERMS_ACCEPTANCE"];
    const hasAllConsents = requiredConsents.every(
      (type) => records.some((r) => r.consentType === type)
    );

    if (hasAllConsents) {
      await advanceStep(sessionId, "CONSENT");
    }

    return NextResponse.json({
      success: true,
      consents: records,
      allCaptured: hasAllConsents,
      nextUrl: hasAllConsents ? getStepUrl(sessionId, "RISK" as Step) : null,
    });
  } catch (error) {
    console.error("Error saving consent:", error);
    return NextResponse.json({ error: "Failed to save consent" }, { status: 500 });
  }
}
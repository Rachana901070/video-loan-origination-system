import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { generateOffer, getLatestOffer, acceptOffer } from "@/lib/services/offers";
import { advanceStep } from "@/lib/services/session-steps";
import { getStepUrl, type Step } from "@/lib/services/session-steps";

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ sessionId: string }> }
) {
  const { sessionId } = await params;

  try {
    const offer = await getLatestOffer(sessionId);

    return NextResponse.json({ offer });
  } catch (error) {
    console.error("Error fetching offer:", error);
    return NextResponse.json({ error: "Failed to fetch offer" }, { status: 500 });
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

    if (action === "generate") {
      const offer = await generateOffer(sessionId);
      return NextResponse.json({ success: true, offer });
    }

    if (action === "accept") {
      const { offerId } = body;
      const success = await acceptOffer(sessionId, offerId);

      if (success) {
        await advanceStep(sessionId, "OFFER");
      }

      return NextResponse.json({
        success,
        nextUrl: success ? getStepUrl(sessionId, "DISBURSEMENT" as Step) : null,
      });
    }

    return NextResponse.json({ error: "Invalid action" }, { status: 400 });
  } catch (error) {
    console.error("Error processing offer:", error);
    return NextResponse.json({ error: "Failed to process offer" }, { status: 500 });
  }
}
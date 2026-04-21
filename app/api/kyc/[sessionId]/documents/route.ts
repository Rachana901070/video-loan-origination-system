import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { logEvent } from "@/lib/event-logger";
import { advanceStep } from "@/lib/services/session-steps";

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ sessionId: string }> }
) {
  try {
    const { sessionId } = await params;
    const docs = await prisma.kycDocument.findMany({
      where: { sessionId },
      orderBy: { createdAt: "asc" },
    });

    const parsed = docs.map((doc) => ({
      documentType: doc.documentType,
      verificationStatus: doc.verificationStatus,
      ocrConfidence: doc.ocrConfidence,
      parsedData: JSON.parse(doc.parsedData ?? "{}"),
      createdAt: doc.createdAt,
    }));

    return NextResponse.json({ documents: parsed });
  } catch (err) {
    console.error("[kyc] GET error:", err);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ sessionId: string }> }
) {
  try {
    const { sessionId } = await params;
    const body = await req.json();
    const { action } = body;

    const docs = await prisma.kycDocument.findMany({
      where: { sessionId },
    });

    if (action === "advance") {
      const aadhaar = docs.find((d) => d.documentType === "AADHAAR_XML");
      const pan = docs.find((d) => d.documentType === "PAN_NUMBER");

      if (!aadhaar || !pan) {
        return NextResponse.json(
          { error: "Both Aadhaar and PAN documents must be uploaded before proceeding" },
          { status: 400 }
        );
      }

      if (aadhaar.verificationStatus === "MISMATCH" || pan.verificationStatus === "MISMATCH") {
        await prisma.session.update({
          where: { sessionId },
          data: { status: "FLAGGED" },
        });
        await logEvent(sessionId, "SESSION_FLAGGED", "SYSTEM", {
          reason: "Document mismatch",
        });
        return NextResponse.json(
          { error: "Document mismatch detected. Application flagged for review." },
          { status: 422 }
        );
      }

      await advanceStep(sessionId, "KYC");
      return NextResponse.json({ success: true });
    }

    return NextResponse.json({ error: "Unknown action" }, { status: 400 });
  } catch (err) {
    console.error("[kyc] POST error:", err);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}

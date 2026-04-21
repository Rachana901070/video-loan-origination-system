import { NextRequest, NextResponse } from "next/server";
import { storeFile } from "@/lib/file-storage";
import { prisma } from "@/lib/prisma";
import { logEvent } from "@/lib/event-logger";
import {
  processAadhaarUpload,
  processPANUpload,
  checkDocumentMismatch,
} from "@/lib/services/kyc-verification";

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ sessionId: string }> }
) {
  try {
    const { sessionId } = await params;
    const session = await prisma.session.findUnique({ where: { sessionId } });
    if (!session) {
      return NextResponse.json({ error: "Session not found" }, { status: 404 });
    }

    const contentType = req.headers.get("content-type") ?? "";
    let result: unknown;

    if (contentType.includes("multipart/form-data")) {
      const formData = await req.formData();
      const documentType = formData.get("documentType") as string;
      const file = formData.get("file") as File | null;
      const shareCode = formData.get("shareCode") as string | null;
      const panNumber = formData.get("panNumber") as string | null;
      const cardImageBase64 = formData.get("cardImage") as string | null;

      if (documentType === "AADHAAR_XML") {
        if (!file || !shareCode) {
          return NextResponse.json(
            { error: "File and share code are required" },
            { status: 400 }
          );
        }

        const buffer = Buffer.from(await file.arrayBuffer());
        const stored = await storeFile(sessionId, buffer, file.type);
        const xmlContent = buffer.toString("utf-8");

        result = await processAadhaarUpload(sessionId, xmlContent, shareCode, stored.path);
      } else if (documentType === "PAN_NUMBER") {
        if (!panNumber) {
          return NextResponse.json(
            { error: "PAN number is required" },
            { status: 400 }
          );
        }

        let fileRef: string | null = null;
        if (cardImageBase64) {
          const imageBuffer = Buffer.from(cardImageBase64, "base64");
          const stored = await storeFile(sessionId, imageBuffer, "image/jpeg");
          fileRef = stored.path;
        }

        result = await processPANUpload(sessionId, panNumber, cardImageBase64, fileRef);
      } else {
        return NextResponse.json(
          { error: "Unknown document type" },
          { status: 400 }
        );
      }
    } else {
      return NextResponse.json(
        { error: "Content-Type must be multipart/form-data" },
        { status: 415 }
      );
    }

    await logEvent(sessionId, "KYC_DOCUMENT_PROCESSED", "SYSTEM", {
      documentType: (result as { documentType: string }).documentType,
      status: (result as { status: string }).status,
    });

    const mismatch = await checkDocumentMismatch(sessionId);
    if (mismatch.hasMismatch) {
      return NextResponse.json(
        {
          ...(result as Record<string, unknown>),
          mismatchDetected: true,
          mismatchDetails: mismatch.details,
          message: "Name mismatch detected between Aadhaar and PAN. Your application has been flagged for review.",
        },
        { status: 200 }
      );
    }

    return NextResponse.json(result);
  } catch (err) {
    console.error("[kyc] POST error:", err);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}

import { prisma } from "@/lib/prisma";
import { logEvent } from "@/lib/event-logger";
import { parseAadhaarXML, type AadhaarData } from "@/lib/services/aadhaar-parser";
import { MockOCRAdapter } from "@/lib/adapters/ocr";

const ocrAdapter = new MockOCRAdapter();

export type VerificationStatus = "PENDING" | "VERIFIED" | "MISMATCH" | "REVIEW";

export interface KycVerificationResult {
  documentType: string;
  status: VerificationStatus;
  parsedData: Record<string, unknown>;
  ocrConfidence?: number;
}

export async function processAadhaarUpload(
  sessionId: string,
  xmlContent: string,
  shareCode: string,
  fileReference: string
): Promise<KycVerificationResult> {
  const parseResult = parseAadhaarXML(xmlContent, shareCode);

  if (!parseResult.success || !parseResult.data) {
    await saveDocument(sessionId, "AADHAAR_XML", fileReference, { error: parseResult.error }, "PENDING", 0);
    await logEvent(sessionId, "AADHAAR_UPLOAD_FAILED", "BORROWER", { error: parseResult.error });
    return {
      documentType: "AADHAAR_XML",
      status: "PENDING",
      parsedData: { error: parseResult.error },
    };
  }

  const data: AadhaarData = parseResult.data;
  await saveDocument(
    sessionId,
    "AADHAAR_XML",
    fileReference,
    {
      aadhaarNumber: data.aadhaarNumber,
      name: data.name,
      dob: data.dob,
      gender: data.gender,
      address: data.address,
    },
    "VERIFIED",
    1.0
  );

  await logEvent(sessionId, "AADHAAR_VERIFIED", "SYSTEM", {
    name: data.name,
    aadhaarLast4: data.aadhaarNumber.slice(-4),
  });

  return {
    documentType: "AADHAAR_XML",
    status: "VERIFIED",
    parsedData: { ...data },
    ocrConfidence: 1.0,
  };
}

export async function processPANUpload(
  sessionId: string,
  panNumber: string,
  cardImageBase64: string | null,
  fileReference: string | null
): Promise<KycVerificationResult> {
  const normalizedPAN = panNumber.toUpperCase().replace(/\s/g, "");

  if (!/^[A-Z]{5}[0-9]{4}[A-Z]$/.test(normalizedPAN)) {
    await saveDocument(sessionId, "PAN_NUMBER", fileReference ?? "none", { error: "Invalid PAN format" }, "PENDING", 0);
    await logEvent(sessionId, "PAN_UPLOAD_FAILED", "BORROWER", { error: "Invalid PAN format" });
    return {
      documentType: "PAN_NUMBER",
      status: "PENDING",
      parsedData: { error: "Invalid PAN format" },
    };
  }

  let parsedData: Record<string, unknown> = { panNumber: normalizedPAN };
  let confidence = 1.0;
  let status: VerificationStatus = "VERIFIED";

  if (cardImageBase64 && fileReference) {
    try {
      const ocrResult = await ocrAdapter.extractText(cardImageBase64);
      const ocrPAN = ocrResult.documentNumber.toUpperCase().replace(/\s/g, "");
      const name = ocrResult.name;

      parsedData = {
        panNumber: normalizedPAN,
        ocrName: name,
        ocrPAN: ocrPAN,
        match: ocrPAN === normalizedPAN,
      };
      confidence = ocrResult.confidence;

      if (ocrPAN !== normalizedPAN) {
        status = "MISMATCH";
        await logEvent(sessionId, "PAN_MISMATCH", "SYSTEM", {
          declaredPAN: normalizedPAN,
          ocrPAN,
        });
      }
    } catch {
      await logEvent(sessionId, "PAN_OCR_FAILED", "SYSTEM", {});
    }
  }

  await saveDocument(sessionId, "PAN_NUMBER", fileReference ?? "none", parsedData, status, confidence);
  await logEvent(sessionId, "PAN_VERIFIED", "SYSTEM", { panNumber: normalizedPAN, status });

  return {
    documentType: "PAN_NUMBER",
    status,
    parsedData,
    ocrConfidence: confidence,
  };
}

export async function checkDocumentMismatch(sessionId: string): Promise<{
  hasMismatch: boolean;
  details?: { field: string; aadhaarValue: string; panValue: string };
}> {
  const docs = await prisma.kycDocument.findMany({
    where: { sessionId },
    orderBy: { createdAt: "asc" },
  });

  const aadhaar = docs.find((d) => d.documentType === "AADHAAR_XML");
  const pan = docs.find((d) => d.documentType === "PAN_NUMBER");

  if (!aadhaar || !pan) return { hasMismatch: false };

  const aadhaarData = JSON.parse(aadhaar.parsedData ?? "{}");
  const panData = JSON.parse(pan.parsedData ?? "{}");

  const aadhaarName = String(aadhaarData.name ?? "").toUpperCase().replace(/\s+/g, " ").trim();
  const panOCRName = String(panData.ocrName ?? "").toUpperCase().replace(/\s+/g, " ").trim();

  if (panOCRName && aadhaarName && panOCRName !== aadhaarName) {
    const aadhaarDOB = String(aadhaarData.dob ?? "");
    const panDOB = String(panData.dob ?? "");

    await prisma.kycDocument.updateMany({
      where: { sessionId, documentType: { in: ["AADHAAR_XML", "PAN_NUMBER"] } },
      data: { verificationStatus: "MISMATCH" },
    });

    await logEvent(sessionId, "DOCUMENT_MISMATCH", "SYSTEM", {
      field: "name",
      aadhaarName,
      panName: panOCRName,
    });

    return {
      hasMismatch: true,
      details: {
        field: "name",
        aadhaarValue: aadhaarName,
        panValue: panOCRName,
      },
    };
  }

  return { hasMismatch: false };
}

async function saveDocument(
  sessionId: string,
  documentType: string,
  fileReference: string,
  parsedData: Record<string, unknown>,
  status: string,
  confidence: number
): Promise<void> {
  await prisma.kycDocument.upsert({
    where: { documentId: `${sessionId}-${documentType}` },
    create: {
      documentId: `${sessionId}-${documentType}`,
      sessionId,
      documentType,
      fileReference,
      parsedData: JSON.stringify(parsedData),
      verificationStatus: status,
      ocrConfidence: confidence,
    },
    update: {
      fileReference,
      parsedData: JSON.stringify(parsedData),
      verificationStatus: status,
      ocrConfidence: confidence,
    },
  });
}

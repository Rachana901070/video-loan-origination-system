import { prisma } from "@/lib/prisma";
import { logEvent } from "@/lib/event-logger";
import { createHash } from "crypto";

export interface BankDetails {
  bankName: string;
  accountNumber: string;
  ifscCode: string;
  accountHolder: string;
}

export interface DisbursementResult {
  success: boolean;
  reference: string;
  message: string;
}

function validateIFSC(ifsc: string): boolean {
  if (!/^[A-Z]{4}[0-9]{7}$/i.test(ifsc)) return false;
  return true;
}

function maskAccountNumber(account: string): string {
  if (account.length < 4) return account;
  return "****" + account.slice(-4);
}

export async function saveBankDetails(
  sessionId: string,
  bankDetails: BankDetails
): Promise<boolean> {
  if (!validateIFSC(bankDetails.ifscCode)) {
    return false;
  }

  const maskedAccount = maskAccountNumber(bankDetails.accountNumber);
  const ifscHash = createHash("sha256").update(bankDetails.ifscCode).digest("hex").slice(0, 8);

  await prisma.application.update({
    where: { sessionId },
    data: {
      extractedData: JSON.stringify({
        bankName: bankDetails.bankName,
        maskedAccount,
        ifscHash,
        accountHolder: bankDetails.accountHolder,
      }),
    },
  });

  await logEvent(sessionId, "BANK_DETAILS_SAVED", "SYSTEM", {
    bankName: bankDetails.bankName,
    maskedAccount,
  });

  return true;
}

export async function processDisbursement(
  sessionId: string
): Promise<DisbursementResult> {
  const application = await prisma.application.findUnique({
    where: { sessionId },
    include: { session: true },
  });

  if (!application) {
    return {
      success: false,
      reference: "",
      message: "Application not found",
    };
  }

  const offer = await prisma.offer.findFirst({
    where: { sessionId },
    orderBy: { createdAt: "desc" },
  });

  if (!offer || offer.status !== "ACCEPTED") {
    return {
      success: false,
      reference: "",
      message: "No accepted offer found",
    };
  }

  if (!application.extractedData) {
    return {
      success: false,
      reference: "",
      message: "Bank details not provided",
    };
  }

  const disbursementReference = `DISB-${Date.now()}-${sessionId.slice(0, 8)}`;

  await prisma.application.update({
    where: { sessionId },
    data: {
      disbursementStatus: "SUCCESS",
      disbursementReference,
    },
  });

  await prisma.session.update({
    where: { sessionId },
    data: { status: "COMPLETED" },
  });

  await logEvent(sessionId, "DISBURSEMENT_SUCCESS", "SYSTEM", {
    reference: disbursementReference,
    amount: offer.loanAmount,
  });

  return {
    success: true,
    reference: disbursementReference,
    message: "Disbursement initiated successfully",
  };
}

export async function getDisbursementStatus(
  sessionId: string
): Promise<{
  status: string | null;
  reference: string | null;
  amount: number | null;
} | null> {
  const application = await prisma.application.findUnique({
    where: { sessionId },
  });

  if (!application) return null;

  const offer = await prisma.offer.findFirst({
    where: { sessionId },
    orderBy: { createdAt: "desc" },
  });

  return {
    status: application.disbursementStatus,
    reference: application.disbursementReference,
    amount: offer?.loanAmount ?? null,
  };
}
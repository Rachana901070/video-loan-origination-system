import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { saveBankDetails, processDisbursement, getDisbursementStatus } from "@/lib/services/disbursement";
import { advanceStep } from "@/lib/services/session-steps";

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ sessionId: string }> }
) {
  const { sessionId } = await params;

  try {
    const status = await getDisbursementStatus(sessionId);

    return NextResponse.json({ status });
  } catch (error) {
    console.error("Error fetching disbursement status:", error);
    return NextResponse.json({ error: "Failed to fetch status" }, { status: 500 });
  }
}

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ sessionId: string }> }
) {
  const { sessionId } = await params;

  try {
    const body = await request.json();
    const { action, ...data } = body;

    if (action === "save_bank_details") {
      const { bankName, accountNumber, ifscCode, accountHolder } = data;

      if (!bankName || !accountNumber || !ifscCode || !accountHolder) {
        return NextResponse.json(
          { error: "All bank details are required" },
          { status: 400 }
        );
      }

      const success = await saveBankDetails(sessionId, {
        bankName,
        accountNumber,
        ifscCode,
        accountHolder,
      });

      return NextResponse.json({ success });
    }

    if (action === "disburse") {
      const result = await processDisbursement(sessionId);

      if (result.success) {
        await advanceStep(sessionId, "DISBURSEMENT");
      }

      return NextResponse.json(result);
    }

    return NextResponse.json({ error: "Invalid action" }, { status: 400 });
  } catch (error) {
    console.error("Error processing disbursement:", error);
    return NextResponse.json({ error: "Failed to process" }, { status: 500 });
  }
}
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { verifyAdminToken } from "@/lib/admin-auth";

export async function GET(req: NextRequest) {
  try {
    const token = req.cookies.get("admin_token")?.value;
    const session = token ? verifyAdminToken(token) : null;
    if (!session || session.role === "VIEWER") {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const pendingReview = await prisma.riskDecision.findMany({
      where: { outcome: "REVIEW" },
      include: {
        session: {
          include: {
            documents: true,
            videoSessions: true,
            application: true,
            consentRecords: true,
          },
        },
      },
      orderBy: { decidedAt: "asc" },
    });

    return NextResponse.json(pendingReview);
  } catch (err) {
    console.error("[admin/review] GET error:", err);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const token = req.cookies.get("admin_token")?.value;
    const session = token ? verifyAdminToken(token) : null;
    if (!session || session.role === "VIEWER") {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const { sessionId, decision } = await req.json();
    if (!sessionId || !decision) {
      return NextResponse.json({ error: "sessionId and decision are required" }, { status: 400 });
    }

    if (!["APPROVED", "REJECTED"].includes(decision)) {
      return NextResponse.json({ error: "Decision must be APPROVED or REJECTED" }, { status: 400 });
    }

    const riskDecision = await prisma.riskDecision.updateMany({
      where: { sessionId, outcome: "REVIEW" },
      data: { outcome: decision },
    });

    const appSession = await prisma.session.update({
      where: { sessionId },
      data: { status: decision === "APPROVED" ? "APPROVED" : "REJECTED" },
    });

    return NextResponse.json({ updated: riskDecision.count, sessionStatus: appSession.status });
  } catch (err) {
    console.error("[admin/review] PATCH error:", err);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}

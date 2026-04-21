import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { verifyCampaignLink } from "@/lib/campaign";
import { logEvent } from "@/lib/event-logger";

function getClientIP(req: NextRequest): string {
  return req.headers.get("x-forwarded-for")?.split(",")[0].trim() ??
    req.headers.get("x-real-ip") ??
    "0.0.0.0";
}

export async function GET(req: NextRequest) {
  try {
    const token = req.nextUrl.searchParams.get("token");
    if (!token) {
      return NextResponse.json({ error: "Token is required" }, { status: 400 });
    }

    const payload = verifyCampaignLink(token);
    if (!payload) {
      return NextResponse.json({ error: "Invalid or expired token" }, { status: 401 });
    }

    const existingSession = await prisma.session.findFirst({
      where: {
        borrowerPhone: `***${payload.phoneHash.slice(-4)}`,
        status: "ACTIVE",
        expiresAt: { gt: new Date() },
      },
    });

    if (existingSession) {
      return NextResponse.json({ sessionId: existingSession.sessionId, resumed: true });
    }

    const ip = getClientIP(req);
    const session = await prisma.session.create({
      data: {
        campaignId: payload.campaignId,
        borrowerPhone: `***${payload.phoneHash.slice(-4)}`,
        borrowerEmail: payload.emailHash ? `***${payload.emailHash.slice(-4)}@masked.local` : null,
        expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000),
        status: "ACTIVE",
        metadata: JSON.stringify({ ip, createdVia: "campaign_link" }),
      },
    });

    await logEvent(session.sessionId, "SESSION_CREATED", "SYSTEM", { campaignId: payload.campaignId, ip });

    return NextResponse.json({ sessionId: session.sessionId, resumed: false });
  } catch (err) {
    console.error("[sessions] GET error:", err);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}

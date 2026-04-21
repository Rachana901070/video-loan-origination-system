import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { signCampaignLink } from "@/lib/campaign";
import { logEvent } from "@/lib/event-logger";

export async function POST(req: NextRequest) {
  try {
    const { campaignId, phone, email } = await req.json();
    if (!campaignId || !phone) {
      return NextResponse.json({ error: "campaignId and phone are required" }, { status: 400 });
    }

    const campaign = await prisma.campaign.findUnique({ where: { campaignId } });
    if (!campaign || !campaign.isActive) {
      return NextResponse.json({ error: "Campaign not found or inactive" }, { status: 404 });
    }
    if (campaign.expiresAt && new Date() > campaign.expiresAt) {
      return NextResponse.json({ error: "Campaign has expired" }, { status: 410 });
    }

    const token = signCampaignLink(campaignId, phone, email);
    const baseUrl = process.env.NEXT_PUBLIC_BASE_URL ?? "http://localhost:3000";
    const applyUrl = `${baseUrl}/apply?token=${token}`;

    await logEvent(null, "CAMPAIGN_LINK_GENERATED", "SYSTEM", {
      campaignId,
      phoneHash: phone.slice(-4),
    });

    return NextResponse.json({ applyUrl, token });
  } catch (err) {
    console.error("[campaigns] POST error:", err);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}

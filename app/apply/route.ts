import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { verifyCampaignLink } from "@/lib/campaign";
import { logEvent } from "@/lib/event-logger";
import { advanceStep } from "@/lib/services/session-steps";
import { STEPS } from "@/lib/steps";
import {
  sendSessionCreatedNotification,
  sendSessionResumedNotification,
} from "@/lib/services/notifications";
import { recordAttempt } from "@/lib/services/rate-limiter";

function getClientIP(req: NextRequest): string {
  return (
    req.headers.get("x-forwarded-for")?.split(",")[0].trim() ??
    req.headers.get("x-real-ip") ??
    "0.0.0.0"
  );
}

function parseUserAgent(ua: string | null): { device: string; os: string; browser: string } {
  const uaStr = ua ?? "Unknown";
  let device = "Desktop";
  let os = "Unknown";
  let browser = "Unknown";

  if (/mobile|android|iphone|ipad/i.test(uaStr)) {
    device = uaStr.includes("iPad") ? "Tablet" : "Mobile";
  }
  if (/windows/i.test(uaStr)) os = "Windows";
  else if (/mac/i.test(uaStr)) os = "macOS";
  else if (/linux/i.test(uaStr)) os = "Linux";
  else if (/android/i.test(uaStr)) os = "Android";
  else if (/iphone|ipad/i.test(uaStr)) os = "iOS";

  if (/chrome/i.test(uaStr) && !/edge/i.test(uaStr)) browser = "Chrome";
  else if (/safari/i.test(uaStr) && !/chrome/i.test(uaStr)) browser = "Safari";
  else if (/firefox/i.test(uaStr)) browser = "Firefox";
  else if (/edge/i.test(uaStr)) browser = "Edge";

  return { device, os, browser };
}

export async function GET(req: NextRequest) {
  const token = req.nextUrl.searchParams.get("token");
  if (!token) {
    return NextResponse.redirect(new URL("/", req.url));
  }

  const payload = verifyCampaignLink(token);
  if (!payload) {
    return NextResponse.redirect(new URL("/?error=invalid_token", req.url));
  }

  const ip = getClientIP(req);
  const ua = req.headers.get("user-agent");
  const { device, os, browser } = parseUserAgent(ua);
  const geo = req.headers.get("cf-ipcountry") ?? null;

  const phoneHash = payload.phoneHash;
  const rateLimit = recordAttempt(phoneHash);

  if (!rateLimit.allowed) {
    await logEvent(null, "RATE_LIMITED", "SYSTEM", { phoneHash: phoneHash.slice(-4), ip });
    return NextResponse.redirect(
      new URL(`/apply/blocked?reason=rate_limit&reset=${rateLimit.resetAt}`, req.url)
    );
  }

  const existing = await prisma.session.findFirst({
    where: {
      campaignId: payload.campaignId,
      status: { in: ["ACTIVE", "FLAGGED"] },
      expiresAt: { gt: new Date() },
      metadata: { contains: payload.phoneHash },
    },
    orderBy: { createdAt: "desc" },
  });

  if (existing) {
    const isResumed = existing.status === "FLAGGED" ? false : true;

    await prisma.session.update({
      where: { sessionId: existing.sessionId },
      data: { metadata: JSON.stringify({ ...JSON.parse(existing.metadata ?? "{}"), lastResumedAt: new Date().toISOString(), resumeIp: ip }) },
    });

    await logEvent(existing.sessionId, "SESSION_RESUMED", "BORROWER", {
      ip,
      device,
      os,
      browser,
      geo,
      resumedFrom: existing.currentStep ?? existing.lastCompletedStep ?? "START",
    });

    if (isResumed) {
      await sendSessionResumedNotification(existing.sessionId);
    }

    const redirectStep = existing.currentStep ?? existing.lastCompletedStep ?? STEPS[0];
    const redirectSlug = redirectStep.toLowerCase();
    return NextResponse.redirect(
      new URL(`/apply/${existing.sessionId}/${redirectSlug}`, req.url)
    );
  }

  const session = await prisma.session.create({
    data: {
      campaignId: payload.campaignId,
      borrowerPhone: `***${phoneHash.slice(-4)}`,
      borrowerEmail: payload.emailHash
        ? `***${payload.emailHash.slice(-4)}@masked.local`
        : null,
      expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000),
      status: "ACTIVE",
      currentStep: STEPS[0],
      metadata: JSON.stringify({ ip, device, os, browser, geo, createdVia: "campaign_link", phoneHash }),
    },
  });

  await logEvent(session.sessionId, "SESSION_CREATED", "SYSTEM", {
    campaignId: payload.campaignId,
    ip,
    device,
    os,
    browser,
    geo,
  });

  await advanceStep(session.sessionId, STEPS[0]);

  await sendSessionCreatedNotification(session.sessionId);

  return NextResponse.redirect(
    new URL(`/apply/${session.sessionId}/${STEPS[0].toLowerCase()}`, req.url)
  );
}

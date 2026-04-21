import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { logEvent } from "@/lib/event-logger";
import { incrementVideoRetry, canRetryVideo } from "@/lib/services/video-retry";
import { advanceStep } from "@/lib/services/session-steps";
import { getAgoraProvider, MockAgoraProvider } from "@/lib/agora";

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ sessionId: string }> }
) {
  try {
    const { sessionId } = await params;
    const videos = await prisma.videoSession.findMany({
      where: { sessionId },
      orderBy: { startedAt: "desc" },
    });

    return NextResponse.json({
      videoSessions: videos.map((v) => ({
        videoSessionId: v.videoSessionId,
        status: v.status,
        startedAt: v.startedAt,
        endedAt: v.endedAt,
        duration: v.duration,
        recordingReference: v.recordingReference,
        geoLocation: v.geoLocation ? JSON.parse(v.geoLocation) : null,
        livenessScore: v.livenessScore,
        faceMatchConfidence: v.faceMatchConfidence,
      })),
    });
  } catch (err) {
    console.error("[video] GET error:", err);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ sessionId: string }> }
) {
  try {
    const { sessionId } = await params;
    const body = await req.json().catch(() => ({}));
    const { action, duration, success, geoLocation, recordingReference, deviceFingerprint } = body;

    const session = await prisma.session.findUnique({ where: { sessionId } });
    if (!session) {
      return NextResponse.json({ error: "Session not found" }, { status: 404 });
    }

    if (action === "start") {
      const agora = getAgoraProvider();
      await agora.initialize(process.env.AGORA_APP_ID ?? "mock-agora-app-id");
      const config = await agora.getAgoraConfig(sessionId, Math.floor(Math.random() * 100000));

      const videoSession = await prisma.videoSession.create({
        data: {
          sessionId,
          agoraChannelId: config.channelName,
          status: "IN_PROGRESS",
          startedAt: new Date(),
        },
      });

      await logEvent(sessionId, "VIDEO_SESSION_STARTED", "BORROWER", {
        videoSessionId: videoSession.videoSessionId,
        channelId: config.channelName,
        uid: config.uid,
      });

      return NextResponse.json({
        success: true,
        videoSessionId: videoSession.videoSessionId,
        agoraConfig: config,
      });
    }

    if (action === "retry") {
      const canRetry = await canRetryVideo(sessionId);
      if (!canRetry) {
        return NextResponse.json(
          { error: "Maximum retries exceeded", canRetry: false },
          { status: 429 }
        );
      }

      const result = await incrementVideoRetry(sessionId);
      await logEvent(sessionId, "VIDEO_RETRY_INITIATED", "BORROWER", {
        retryCount: result.incremented,
        attempt: result.incremented,
      });

      return NextResponse.json({
        success: true,
        retryCount: result.incremented,
        attempt: result.incremented,
      });
    }

    if (action === "submit_metadata") {
      await prisma.videoSession.updateMany({
        where: { sessionId, status: "IN_PROGRESS" },
        data: {
          geoLocation: geoLocation ? JSON.stringify(geoLocation) : null,
        },
      });

      await logEvent(sessionId, "VIDEO_METADATA_SUBMITTED", "BORROWER", {
        geoLocationSource: geoLocation?.source ?? "none",
        deviceFingerprint: deviceFingerprint ? "provided" : "none",
      });

      return NextResponse.json({ success: true });
    }

    if (action === "end") {
      const videoSession = await prisma.videoSession.findFirst({
        where: { sessionId, status: "IN_PROGRESS" },
        orderBy: { startedAt: "desc" },
      });

      if (!videoSession) {
        return NextResponse.json({ error: "No active video session found" }, { status: 404 });
      }

      const agora = getAgoraProvider() as MockAgoraProvider;
      const recordingRef = recordingReference ?? null;
      if (agora.isRecording()) {
        await agora.stopCloudRecording(agora.getRecordingId()!);
      }

      const endedAt = new Date();
      const actualDuration = duration ?? Math.floor(
        ((endedAt.getTime() - (videoSession.startedAt?.getTime() ?? endedAt.getTime())) / 1000)
      );

      await prisma.videoSession.update({
        where: { videoSessionId: videoSession.videoSessionId },
        data: {
          status: success ? "COMPLETED" : "FAILED",
          endedAt,
          duration: actualDuration,
          recordingReference: recordingRef,
          geoLocation: geoLocation ? JSON.stringify(geoLocation) : videoSession.geoLocation,
          livenessScore: success ? 0.85 : null,
          faceMatchConfidence: success ? 0.82 : null,
        },
      });

      await logEvent(sessionId, "VIDEO_SESSION_ENDED", "BORROWER", {
        videoSessionId: videoSession.videoSessionId,
        success,
        duration: actualDuration,
        hasRecording: !!recordingRef,
        geoLocationSource: geoLocation?.source ?? "none",
      });

      if (success) {
        await advanceStep(sessionId, "VIDEO");
      }

      return NextResponse.json({
        success: true,
        videoSessionId: videoSession.videoSessionId,
        recordingReference: recordingRef,
        duration: actualDuration,
      });
    }

    if (action === "flag_session") {
      await prisma.session.update({
        where: { sessionId },
        data: { status: "FLAGGED" },
      });

      await prisma.videoSession.updateMany({
        where: { sessionId, status: "IN_PROGRESS" },
        data: { status: "FAILED" },
      });

      await logEvent(sessionId, "SESSION_FLAGGED", "SYSTEM", {
        reason: "Video retry limit exceeded",
      });

      return NextResponse.json({ success: true, flagged: true });
    }

    if (action === "get_agora_config") {
      const agora = getAgoraProvider();
      await agora.initialize(process.env.AGORA_APP_ID ?? "mock-agora-app-id");
      const config = await agora.getAgoraConfig(sessionId, Math.floor(Math.random() * 100000));
      return NextResponse.json(config);
    }

    return NextResponse.json({ error: "Unknown action" }, { status: 400 });
  } catch (err) {
    console.error("[video] POST error:", err);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}

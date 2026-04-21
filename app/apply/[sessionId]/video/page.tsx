"use client";

import { useState, useCallback } from "react";
import { useRouter } from "next/navigation";
import { use } from "react";
import ProgressTracker from "@/app/components/ProgressTracker";
import RetryBanner from "@/app/components/RetryBanner";
import VideoCall from "@/app/components/VideoCall";

interface VideoPageProps {
  params: Promise<{ sessionId: string }>;
}

export default function VideoPage({ params }: VideoPageProps) {
  const { sessionId } = use(params);
  const router = useRouter();
  const [retryCount, setRetryCount] = useState(0);
  const [maxRetries] = useState(3);
  const [retryStatus, setRetryStatus] = useState({ retryCount: 0, maxRetries: 3, canRetry: true });

  const handleComplete = useCallback(
    async (data: {
      videoSessionId: string;
      recordingReference: string | null;
      duration: number;
      geoLocation: { latitude: number | null; longitude: number | null; accuracy: number | null; source: string; timestamp: string } | null;
      livenessScore: number;
      faceMatchConfidence: number;
    }) => {
      try {
        const res = await fetch(`/api/sessions/${sessionId}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ action: "advance_step", step: "VIDEO" }),
        });

        if (res.ok) {
          router.push(`/apply/${sessionId}/consent`);
        }
      } catch {
        router.push(`/apply/${sessionId}/consent`);
      }
    },
    [sessionId, router]
  );

  const handleError = useCallback(
    async (error: string) => {
      console.error("Video call error:", error);
      try {
        await fetch(`/api/video/${sessionId}`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ action: "flag_session" }),
        });
      } catch {
        // ignore
      }
      router.push(`/apply/${sessionId}/consent`);
    },
    [sessionId, router]
  );

  const handleRetry = useCallback(async () => {
    try {
      const res = await fetch(`/api/video/${sessionId}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "retry" }),
      });
      const data = await res.json();
      if (res.ok) {
        setRetryCount(data.retryCount ?? 0);
        setRetryStatus({ retryCount: data.retryCount ?? 0, maxRetries, canRetry: true });
      }
    } catch {
      // ignore
    }
  }, [sessionId, maxRetries]);

  return (
    <div className="min-h-screen bg-zinc-50 dark:bg-black p-4 sm:p-6 flex items-center justify-center">
      <div className="max-w-xl w-full bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl p-4 sm:p-6">
        <ProgressTracker
          sessionId={sessionId}
          currentStep="VIDEO"
          lastCompletedStep="KYC"
        />
        <RetryBanner
          retryCount={retryStatus.retryCount}
          maxRetries={retryStatus.maxRetries}
          canRetry={retryStatus.canRetry}
        />
        <div className="mt-6">
          <VideoCall
            sessionId={sessionId}
            onComplete={handleComplete}
            onError={handleError}
            onRetry={handleRetry}
            maxRetries={maxRetries}
            currentRetry={retryCount}
          />
        </div>
      </div>
    </div>
  );
}

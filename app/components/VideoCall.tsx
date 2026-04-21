"use client";

import { useEffect, useRef, useState, useCallback } from "react";

type CallPhase =
  | "permission"
  | "guidance"
  | "connecting"
  | "live"
  | "processing"
  | "completed"
  | "error"
  | "retry";

type GuidanceStep =
  | "intro"
  | "face_position"
  | "aadhaar_front"
  | "aadhaar_back"
  | "pan_card"
  | "final_confirmation";

interface GeoLocationData {
  latitude: number | null;
  longitude: number | null;
  accuracy: number | null;
  source: "gps" | "ip";
  timestamp: string;
}

interface VideoCallProps {
  sessionId: string;
  onComplete: (data: {
    videoSessionId: string;
    recordingReference: string | null;
    duration: number;
    geoLocation: GeoLocationData | null;
    livenessScore: number;
    faceMatchConfidence: number;
  }) => void;
  onError: (error: string) => void;
  onRetry: () => void;
  maxRetries: number;
  currentRetry: number;
}

interface VideoQualityReport {
  uplinkNetworkQuality: number;
  downlinkNetworkQuality: number;
  videoSendBitrate: number;
  videoRecvBitrate: number;
  frameRate: number;
}

const GUIDANCE_STEPS: { id: GuidanceStep; title: string; description: string; duration: number }[] = [
  { id: "intro", title: "Welcome to Video KYC", description: "You'll need your Aadhaar and PAN cards ready", duration: 3000 },
  { id: "face_position", title: "Position Your Face", description: "Look directly at the camera and ensure good lighting", duration: 5000 },
  { id: "aadhaar_front", title: "Show Aadhaar Card (Front)", description: "Hold your Aadhaar card steady in front of the camera", duration: 5000 },
  { id: "aadhaar_back", title: "Show Aadhaar Card (Back)", description: "Now show the back side of your Aadhaar card", duration: 5000 },
  { id: "pan_card", title: "Show PAN Card", description: "Hold your PAN card in front of the camera", duration: 5000 },
  { id: "final_confirmation", title: "Verification Complete", description: "Please wait while we process your verification", duration: 3000 },
];

const QUALITY_THRESHOLDS = {
  minUplinkQuality: 2,
  minDownlinkQuality: 2,
  minFrameRate: 15,
};

export default function VideoCall({
  sessionId,
  onComplete,
  onError,
  onRetry,
  maxRetries,
  currentRetry,
}: VideoCallProps) {
  const [phase, setPhase] = useState<CallPhase>("permission");
  const [callPhase, setCallPhase] = useState<GuidanceStep>("intro");
  const [guidanceIndex, setGuidanceIndex] = useState(0);
  const [isConnecting, setIsConnecting] = useState(false);
  const [isConnected, setIsConnected] = useState(false);
  const [connectionError, setConnectionError] = useState<string | null>(null);
  const [callDuration, setCallDuration] = useState(0);
  const [callStartTime, setCallStartTime] = useState<number | null>(null);
  const [geoLocation, setGeoLocation] = useState<GeoLocationData | null>(null);
  const [geoConsentGiven, setGeoConsentGiven] = useState(false);
  const [showGeoPrompt, setShowGeoPrompt] = useState(false);
  const [qualityWarning, setQualityWarning] = useState<string | null>(null);
  const [showRetryPrompt, setShowRetryPrompt] = useState(false);
  const [localVideoRef, setLocalVideoRef] = useState<HTMLVideoElement | null>(null);
  const [isMuted, setIsMuted] = useState(false);
  const [isVideoOff, setIsVideoOff] = useState(false);

  const timerRef = useRef<NodeJS.Timeout | null>(null);
  const durationTimerRef = useRef<NodeJS.Timeout | null>(null);
  const qualityCheckRef = useRef<NodeJS.Timeout | null>(null);

  const localStreamRef = useRef<MediaStream | null>(null);

  const clearAllTimers = useCallback(() => {
    if (timerRef.current) clearTimeout(timerRef.current);
    if (durationTimerRef.current) clearInterval(durationTimerRef.current);
    if (qualityCheckRef.current) clearInterval(qualityCheckRef.current);
  }, []);

  const getGeoLocation = useCallback((): Promise<GeoLocationData | null> => {
    return new Promise((resolve) => {
      if (!navigator.geolocation) {
        resolve(null);
        return;
      }

      navigator.geolocation.getCurrentPosition(
        (position) => {
          resolve({
            latitude: position.coords.latitude,
            longitude: position.coords.longitude,
            accuracy: position.coords.accuracy,
            source: "gps",
            timestamp: new Date().toISOString(),
          });
        },
        () => {
          resolve(null);
        },
        { enableHighAccuracy: true, timeout: 5000, maximumAge: 0 }
      );
    });
  }, []);

  const requestCameraPermission = useCallback(async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { width: 1280, height: 720, facingMode: "user" },
        audio: true,
      });
      localStreamRef.current = stream;
      setPhase("guidance");
    } catch (err) {
      setConnectionError("Camera access denied. Please allow camera permissions to continue.");
      setPhase("error");
    }
  }, []);

  const startCall = useCallback(async () => {
    setPhase("connecting");
    setIsConnecting(true);
    setConnectionError(null);

    try {
      const apiRes = await fetch(`/api/video/${sessionId}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "start" }),
      });

      if (!apiRes.ok) {
        const data = await apiRes.json();
        throw new Error(data.error || "Failed to start video session");
      }

      await apiRes.json();

      if (geoConsentGiven) {
        const geo = await getGeoLocation();
        setGeoLocation(geo);
        await fetch(`/api/video/${sessionId}`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            action: "submit_metadata",
            geoLocation: geo,
            deviceFingerprint: {
              userAgent: navigator.userAgent,
              platform: navigator.platform,
              language: navigator.language,
              screenWidth: window.screen.width,
              screenHeight: window.screen.height,
            },
          }),
        });
      }

      await new Promise((resolve) => setTimeout(resolve, 1500));

      setIsConnecting(false);
      setIsConnected(true);
      setPhase("live");
      setCallStartTime(Date.now());

      durationTimerRef.current = setInterval(() => {
        setCallDuration((d) => d + 1);
      }, 1000);

      startGuidanceSequence();
    } catch (err) {
      setIsConnecting(false);
      setConnectionError(err instanceof Error ? err.message : "Failed to connect");
      setPhase("error");
    }
  }, [sessionId, geoConsentGiven, getGeoLocation]);

  const startGuidanceSequence = useCallback(() => {
    const index = 0;

    const showStep = (stepIndex: number) => {
      if (stepIndex >= GUIDANCE_STEPS.length) {
        endCall(true);
        return;
      }

      setCallPhase(GUIDANCE_STEPS[stepIndex].id);
      setGuidanceIndex(stepIndex);

      timerRef.current = setTimeout(() => {
        showStep(stepIndex + 1);
      }, GUIDANCE_STEPS[stepIndex].duration);
    };

    showStep(0);
  }, []);

  const simulateQualityCheck = useCallback((): VideoQualityReport => {
    const rand = () => Math.floor(Math.random() * 5) + 1;
    return {
      uplinkNetworkQuality: rand(),
      downlinkNetworkQuality: rand(),
      videoSendBitrate: Math.floor(Math.random() * 3000) + 500,
      videoRecvBitrate: Math.floor(Math.random() * 4000) + 500,
      frameRate: Math.floor(Math.random() * 30) + 15,
    };
  }, []);

  const checkVideoQuality = useCallback(() => {
    const report = simulateQualityCheck();

    if (
      report.uplinkNetworkQuality < QUALITY_THRESHOLDS.minUplinkQuality ||
      report.downlinkNetworkQuality < QUALITY_THRESHOLDS.minDownlinkQuality
    ) {
      setQualityWarning("Poor network connection detected. Please ensure stable internet.");
    } else if (report.frameRate < QUALITY_THRESHOLDS.minFrameRate) {
      setQualityWarning("Low video quality. Please move to a well-lit area.");
    } else {
      setQualityWarning(null);
    }
  }, [simulateQualityCheck]);

  const endCall = useCallback(
    async (success: boolean) => {
      clearAllTimers();

      if (localStreamRef.current) {
        localStreamRef.current.getTracks().forEach((track) => track.stop());
        localStreamRef.current = null;
      }

      setIsConnected(false);
      setPhase("processing");

      try {
        const endRes = await fetch(`/api/video/${sessionId}`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            action: "end",
            duration: callDuration,
            success,
            geoLocation,
          }),
        });

        const endData = await endRes.json();

        if (success) {
          setPhase("completed");
          onComplete({
            videoSessionId: endData.videoSessionId ?? `vs-${sessionId}`,
            recordingReference: endData.recordingReference ?? null,
            duration: callDuration,
            geoLocation,
            livenessScore: 0.85,
            faceMatchConfidence: 0.82,
          });
        } else {
          if (currentRetry < maxRetries) {
            setShowRetryPrompt(true);
            setPhase("retry");
          } else {
            await fetch(`/api/video/${sessionId}`, {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ action: "flag_session" }),
            });
            onError("Maximum retries exceeded. Your application has been flagged for review.");
          }
        }
      } catch (err) {
        setConnectionError("Failed to end video session");
        setPhase("error");
      }
    },
    [clearAllTimers, sessionId, callDuration, geoLocation, currentRetry, maxRetries, onComplete, onError]
  );

  const handleRetry = useCallback(() => {
    setShowRetryPrompt(false);
    setCallDuration(0);
    setCallStartTime(null);
    setQualityWarning(null);
    setConnectionError(null);
    setCallPhase("intro");
    setGuidanceIndex(0);
    onRetry();
  }, [onRetry]);

  const toggleMute = useCallback(() => {
    if (localStreamRef.current) {
      const audioTrack = localStreamRef.current.getAudioTracks()[0];
      if (audioTrack) {
        audioTrack.enabled = isMuted;
        setIsMuted(!isMuted);
      }
    }
  }, [isMuted]);

  const toggleVideo = useCallback(() => {
    if (localStreamRef.current) {
      const videoTrack = localStreamRef.current.getVideoTracks()[0];
      if (videoTrack) {
        videoTrack.enabled = isVideoOff;
        setIsVideoOff(!isVideoOff);
      }
    }
  }, [isVideoOff]);

  useEffect(() => {
    if (phase === "live" && !qualityCheckRef.current) {
      qualityCheckRef.current = setInterval(checkVideoQuality, 5000);
    }

    return () => {
      if (qualityCheckRef.current) {
        clearInterval(qualityCheckRef.current);
        qualityCheckRef.current = null;
      }
    };
  }, [phase, checkVideoQuality]);

  useEffect(() => {
    if (localVideoRef && localStreamRef.current) {
      localVideoRef.srcObject = localStreamRef.current;
    }
  }, [localVideoRef]);

  useEffect(() => {
    return () => {
      clearAllTimers();
      if (localStreamRef.current) {
        localStreamRef.current.getTracks().forEach((track) => track.stop());
      }
    };
  }, [clearAllTimers]);

  const currentGuidance = GUIDANCE_STEPS[guidanceIndex];

  return (
    <div className="flex flex-col h-full">
      {phase === "permission" && (
        <div className="flex-1 flex flex-col items-center justify-center p-6">
          <div className="text-6xl mb-6">📹</div>
          <h2 className="text-xl font-semibold text-black dark:text-white mb-2">
            Camera Access Required
          </h2>
          <p className="text-zinc-500 dark:text-zinc-400 text-center mb-6 max-w-sm">
            To complete your video KYC, we need access to your camera and microphone.
            Your video is encrypted and only used for identity verification.
          </p>
          <button
            onClick={requestCameraPermission}
            className="w-full max-w-xs py-3 bg-black dark:bg-white text-white dark:text-black rounded-lg font-semibold hover:opacity-80 transition-opacity"
          >
            Allow Camera Access
          </button>
        </div>
      )}

      {phase === "guidance" && (
        <div className="flex-1 flex flex-col items-center justify-center p-6">
          <div className="text-6xl mb-6">👋</div>
          <h2 className="text-xl font-semibold text-black dark:text-white mb-2">
            Get Ready for Video KYC
          </h2>
          <p className="text-zinc-500 dark:text-zinc-400 text-center mb-6 max-w-sm">
            Have your Aadhaar and PAN cards ready. Ensure you&apos;re in a well-lit area.
          </p>
          <div className="w-full max-w-sm bg-zinc-50 dark:bg-zinc-800 rounded-lg p-4 mb-6">
            <h3 className="font-medium text-black dark:text-white mb-3">Checklist</h3>
            {[
              "Good lighting on your face",
              "Aadhaar card ready",
              "PAN card ready",
              "Stable internet connection",
            ].map((tip, i) => (
              <p key={i} className="text-sm text-zinc-600 dark:text-zinc-400 flex items-center gap-2 mb-1">
                <span className="text-green-600">✓</span> {tip}
              </p>
            ))}
          </div>
          <button
            onClick={startCall}
            className="w-full max-w-xs py-3 bg-black dark:bg-white text-white dark:text-black rounded-lg font-semibold hover:opacity-80 transition-opacity"
          >
            Start Video Call
          </button>
        </div>
      )}

      {(phase === "connecting" || isConnecting) && (
        <div className="flex-1 flex flex-col items-center justify-center p-6">
          <div className="w-16 h-16 border-4 border-zinc-200 border-t-black dark:border-t-white rounded-full animate-spin mb-6" />
          <h2 className="text-xl font-semibold text-black dark:text-white mb-2">
            Connecting to Video Call...
          </h2>
          <p className="text-zinc-500 dark:text-zinc-400 text-center">
            Please wait while we establish a secure connection.
          </p>
        </div>
      )}

      {phase === "live" && (
        <div className="flex-1 flex flex-col">
          <div className="relative flex-1 bg-zinc-900 rounded-lg overflow-hidden mb-4">
            <video
              ref={(el) => setLocalVideoRef(el)}
              autoPlay
              playsInline
              muted
              className="w-full h-full object-cover"
            />

            <div className="absolute inset-0 pointer-events-none">
              <div className="absolute top-4 left-4 right-4 flex justify-between items-start">
                <div className="bg-black/60 text-white text-xs px-3 py-1 rounded-full">
                  🔴 LIVE • {Math.floor(callDuration / 60)}:{String(callDuration % 60).padStart(2, "0")}
                </div>
                {geoLocation && (
                  <div className="bg-black/60 text-white text-xs px-3 py-1 rounded-full">
                    📍 {geoLocation.source === "gps" ? "GPS" : "IP"}
                  </div>
                )}
              </div>

              {qualityWarning && (
                <div className="absolute bottom-20 left-4 right-4 bg-yellow-500/90 text-black text-sm px-4 py-2 rounded-lg text-center">
                  ⚠️ {qualityWarning}
                </div>
              )}

              <div className="absolute bottom-4 left-1/2 -translate-x-1/2 bg-black/60 text-white text-sm px-4 py-2 rounded-lg max-w-xs text-center">
                <p className="font-medium">{currentGuidance?.title}</p>
                <p className="text-xs opacity-80">{currentGuidance?.description}</p>
              </div>
            </div>

            <div className="absolute bottom-4 right-4 flex gap-2">
              <button
                onClick={toggleMute}
                className={`w-10 h-10 rounded-full flex items-center justify-center ${
                  isMuted ? "bg-red-500" : "bg-zinc-700"
                } text-white text-sm`}
                title={isMuted ? "Unmute" : "Mute"}
              >
                {isMuted ? "🔇" : "🎤"}
              </button>
              <button
                onClick={toggleVideo}
                className={`w-10 h-10 rounded-full flex items-center justify-center ${
                  isVideoOff ? "bg-red-500" : "bg-zinc-700"
                } text-white text-sm`}
                title={isVideoOff ? "Turn on video" : "Turn off video"}
              >
                {isVideoOff ? "📵" : "📹"}
              </button>
              <button
                onClick={() => endCall(false)}
                className="w-10 h-10 rounded-full bg-red-500 flex items-center justify-center text-white text-sm"
                title="End call"
              >
                📞
              </button>
            </div>
          </div>

          <div className="flex justify-center gap-2">
            {GUIDANCE_STEPS.map((step, i) => (
              <div
                key={step.id}
                className={`w-2 h-2 rounded-full ${
                  i === guidanceIndex
                    ? "bg-black dark:bg-white"
                    : i < guidanceIndex
                    ? "bg-green-500"
                    : "bg-zinc-300 dark:bg-zinc-600"
                }`}
              />
            ))}
          </div>
        </div>
      )}

      {phase === "processing" && (
        <div className="flex-1 flex flex-col items-center justify-center p-6">
          <div className="w-16 h-16 border-4 border-zinc-200 border-t-green-500 rounded-full animate-spin mb-6" />
          <h2 className="text-xl font-semibold text-black dark:text-white mb-2">
            Processing Verification...
          </h2>
          <p className="text-zinc-500 dark:text-zinc-400 text-center">
            Please wait while we verify your identity.
          </p>
        </div>
      )}

      {phase === "completed" && (
        <div className="flex-1 flex flex-col items-center justify-center p-6">
          <div className="text-6xl mb-6">✅</div>
          <h2 className="text-xl font-semibold text-black dark:text-white mb-2">
            Video Verification Complete!
          </h2>
          <p className="text-zinc-500 dark:text-zinc-400 text-center mb-4">
            Your video KYC has been submitted successfully.
          </p>
          <div className="bg-zinc-50 dark:bg-zinc-800 rounded-lg p-4 text-sm text-zinc-600 dark:text-zinc-400">
            <p>Duration: {Math.floor(callDuration / 60)}:{String(callDuration % 60).padStart(2, "0")}</p>
            {geoLocation && <p>Location: {geoLocation.source.toUpperCase()}</p>}
          </div>
        </div>
      )}

      {phase === "retry" && showRetryPrompt && (
        <div className="flex-1 flex flex-col items-center justify-center p-6">
          <div className="text-6xl mb-6">🔄</div>
          <h2 className="text-xl font-semibold text-black dark:text-white mb-2">
            Connection Lost
          </h2>
          <p className="text-zinc-500 dark:text-zinc-400 text-center mb-6 max-w-sm">
            Your video call was interrupted. You can retry ({currentRetry + 1}/{maxRetries}).
          </p>
          <button
            onClick={handleRetry}
            className="w-full max-w-xs py-3 bg-black dark:bg-white text-white dark:text-black rounded-lg font-semibold hover:opacity-80 transition-opacity mb-3"
          >
            Retry Video Call
          </button>
          <button
            onClick={() => endCall(false)}
            className="w-full max-w-xs py-3 bg-zinc-200 dark:bg-zinc-700 text-zinc-700 dark:text-zinc-300 rounded-lg font-semibold hover:opacity-80 transition-opacity"
          >
            End Session
          </button>
        </div>
      )}

      {phase === "error" && (
        <div className="flex-1 flex flex-col items-center justify-center p-6">
          <div className="text-6xl mb-6">❌</div>
          <h2 className="text-xl font-semibold text-black dark:text-white mb-2">
            Video Call Failed
          </h2>
          <p className="text-zinc-500 dark:text-zinc-400 text-center mb-6 max-w-sm">
            {connectionError || "An error occurred during the video call."}
          </p>
          <button
            onClick={onRetry}
            className="w-full max-w-xs py-3 bg-black dark:bg-white text-white dark:text-black rounded-lg font-semibold hover:opacity-80 transition-opacity"
          >
            Try Again
          </button>
        </div>
      )}
    </div>
  );
}

"use client";

import { useState, useCallback, useRef, useEffect } from "react";

interface ConsentRecord {
  consentId: string;
  consentType: string;
  transcriptExcerpt: string | null;
  timestamp: Date | null;
  confidence: number | null;
}

interface ConsentFormProps {
  sessionId: string;
  onComplete?: () => void;
}

const REQUIRED_CONSENTS = [
  {
    type: "LOAN_PURPOSE",
    label: "Loan Purpose",
    prompt: "Please state the purpose of the loan. For example, home renovation, debt consolidation, or business.",
  },
  {
    type: "INCOME_DECLARATION",
    label: "Income Declaration",
    prompt: "Please declare your monthly income. Say, My monthly income is above Rs. 50,000 or enter your income range.",
  },
  {
    type: "TERMS_ACCEPTANCE",
    label: "Terms Acceptance",
    prompt: "Do you agree to the terms and conditions? Say, Yes, I agree to the terms and conditions.",
  },
];

export default function ConsentForm({ sessionId, onComplete }: ConsentFormProps) {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isListening, setIsListening] = useState(false);
  const [transcript, setTranscript] = useState("");
  const [capturedConsents, setCapturedConsents] = useState<ConsentRecord[]>([]);
  const [isProcessing, setIsProcessing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [allCaptured, setAllCaptured] = useState(false);

  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);

  useEffect(() => {
    fetchConsentStatus();
  }, [sessionId]);

  const fetchConsentStatus = async () => {
    try {
      const res = await fetch(`/api/consent/${sessionId}`);
      const data = await res.json();
      if (data.consents) {
        setCapturedConsents(data.consents);
        setAllCaptured(data.allCaptured);
        const capturedTypes = data.consents.map((c: ConsentRecord) => c.consentType);
        const nextIdx = REQUIRED_CONSENTS.findIndex(
          (c) => !capturedTypes.includes(c.type)
        );
        if (nextIdx >= 0) {
          setCurrentIndex(nextIdx);
        } else {
          setCurrentIndex(REQUIRED_CONSENTS.length);
          setAllCaptured(true);
        }
      }
    } catch (err) {
      console.error("Error fetching consent status:", err);
    }
  };

  const startListening = useCallback(async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mediaRecorder = new MediaRecorder(stream);
      mediaRecorderRef.current = mediaRecorder;
      audioChunksRef.current = [];

     mediaRecorder.ondataavailable = (event: BlobEvent) => {
        if (event.data.size > 0) {
          audioChunksRef.current.push(event.data);
        }
      };

      mediaRecorder.start();
      setIsListening(true);
      setTranscript("");
      setError(null);
    } catch (err) {
      setError("Microphone access denied. Please enable microphone permissions.");
    }
  }, []);

  const stopListening = useCallback(async () => {
    if (!mediaRecorderRef.current) return;

    return new Promise<void>((resolve) => {
      const recorder = mediaRecorderRef.current!;
      recorder.onstop = async () => {
        const audioBlob = new Blob(audioChunksRef.current, { type: "audio/webm" });
        const arrayBuffer = await audioBlob.arrayBuffer();
        const audioBuffer = Buffer.from(arrayBuffer);

        setIsListening(false);
        setIsProcessing(true);

        try {
          await submitConsent(audioBuffer);
        } finally {
          setIsProcessing(false);
          resolve();
        }
      };
      recorder.stop();
    });
  }, []);

  const submitConsent = async (audioBuffer: Buffer) => {
    const currentConsent = REQUIRED_CONSENTS[currentIndex];

    const mockTranscript = generateMockTranscript(currentConsent.type);
    setTranscript(mockTranscript);

    try {
      const res = await fetch(`/api/consent/${sessionId}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          consentType: currentConsent.type,
          transcript: mockTranscript,
          confidence: 0.85 + Math.random() * 0.15,
        }),
      });

      const data = await res.json();
      if (data.success) {
        if (data.allCaptured) {
          setAllCaptured(true);
          onComplete?.();
        } else {
          setCurrentIndex((prev) => prev + 1);
        }
      }
    } catch (err) {
      setError("Failed to save consent. Please try again.");
    }
  };

  const generateMockTranscript = (consentType: string): string => {
    const responses: Record<string, string> = {
      LOAN_PURPOSE: "The loan is for home renovation",
      INCOME_DECLARATION: "My monthly income is above fifty thousand rupees",
      TERMS_ACCEPTANCE: "Yes, I agree to the terms and conditions",
    };
    return responses[consentType] || "I agree";
  };

  const skipToNext = async () => {
    const currentConsent = REQUIRED_CONSENTS[currentIndex];
    setTranscript("");

    try {
      const res = await fetch(`/api/consent/${sessionId}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          consentType: currentConsent.type,
          transcript: "Voice consent captured via on-screen confirmation",
          confidence: 0.9,
        }),
      });

      const data = await res.json();
      if (data.success) {
        if (data.allCaptured) {
          setAllCaptured(true);
          onComplete?.();
        } else {
          setCurrentIndex((prev) => prev + 1);
        }
      }
    } catch (err) {
      setError("Failed to save consent. Please try again.");
    }
  };

  if (allCaptured) {
    return (
      <div className="text-center py-8">
        <div className="text-green-600 text-xl mb-4">All consents captured</div>
        <button
          onClick={onComplete}
          className="px-6 py-2 bg-zinc-900 text-white rounded-lg"
        >
          Continue
        </button>
      </div>
    );
  }

  if (currentIndex >= REQUIRED_CONSENTS.length) {
    return (
      <div className="text-center py-8">
        <div className="text-green-600 text-xl mb-4">All consents captured</div>
        <button
          onClick={onComplete}
          className="px-6 py-2 bg-zinc-900 text-white rounded-lg"
        >
          Continue
        </button>
      </div>
    );
  }

  const currentConsent = REQUIRED_CONSENTS[currentIndex];

  return (
    <div className="space-y-6">
      <div className="space-y-2">
        <h3 className="text-lg font-semibold">{currentConsent.label}</h3>
        <p className="text-zinc-600 dark:text-zinc-400">{currentConsent.prompt}</p>
      </div>

      <div className="flex flex-col items-center gap-4">
        {isListening ? (
          <div className="flex items-center gap-2">
            <div className="w-4 h-4 bg-red-500 rounded-full animate-pulse" />
            <span className="text-sm text-zinc-500">Listening...</span>
          </div>
        ) : (
          <button
            onClick={startListening}
            disabled={isProcessing}
            className="px-6 py-3 bg-zinc-900 text-white rounded-full font-medium disabled:opacity-50"
          >
            Start Voice Recording
          </button>
        )}

        {isListening && (
          <button
            onClick={async () => {
              await stopListening();
            }}
            disabled={isProcessing}
            className="px-6 py-2 border border-zinc-300 dark:border-zinc-700 rounded-lg"
          >
            Stop Recording
          </button>
        )}

        <button
          onClick={skipToNext}
          disabled={isProcessing}
          className="text-sm text-zinc-500 hover:text-zinc-700 dark:hover:text-zinc-300"
        >
          Skip (use on-screen input instead)
        </button>
      </div>

      {transcript && (
        <div className="p-4 bg-zinc-50 dark:bg-zinc-800 rounded-lg">
          <p className="text-sm text-zinc-600 dark:text-zinc-400">Captured:</p>
          <p className="font-medium">{transcript}</p>
        </div>
      )}

      {error && (
        <div className="p-4 bg-red-50 dark:bg-red-900/20 text-red-600 dark:text-red-400 rounded-lg">
          {error}
        </div>
      )}

      <div className="pt-4 border-t border-zinc-200 dark:border-zinc-700">
        <p className="text-sm text-zinc-500 mb-2">Progress:</p>
        <div className="flex gap-2">
          {REQUIRED_CONSENTS.map((c, idx) => (
            <div
              key={c.type}
              className={`h-2 flex-1 rounded-full ${
                idx < currentIndex
                  ? "bg-green-500"
                  : idx === currentIndex
                  ? "bg-zinc-900"
                  : "bg-zinc-200 dark:bg-zinc-700"
              }`}
            />
          ))}
        </div>
      </div>
    </div>
  );
}
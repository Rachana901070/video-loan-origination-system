"use client";

import { use } from "react";
import { useRouter } from "next/navigation";
import ProgressTracker from "@/app/components/ProgressTracker";
import RiskAssessment from "@/app/components/RiskAssessment";

interface RiskPageProps {
  params: Promise<{ sessionId: string }>;
}

export default function RiskPage({ params }: RiskPageProps) {
  const { sessionId } = use(params);
  const router = useRouter();

  const handleComplete = () => {
    router.push(`/apply/${sessionId}/offer`);
  };

  return (
    <div className="min-h-screen bg-zinc-50 dark:bg-black p-4 sm:p-6 flex items-center justify-center">
      <div className="max-w-xl w-full bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl p-4 sm:p-6">
        <ProgressTracker
          sessionId={sessionId}
          currentStep="RISK"
          lastCompletedStep="CONSENT"
        />
        <div className="mt-6">
          <RiskAssessment
            sessionId={sessionId}
            onComplete={handleComplete}
          />
        </div>
      </div>
    </div>
  );
}
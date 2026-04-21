"use client";

import { use } from "react";
import { useRouter } from "next/navigation";
import ProgressTracker from "@/app/components/ProgressTracker";
import ConsentForm from "@/app/components/ConsentForm";

interface ConsentPageProps {
  params: Promise<{ sessionId: string }>;
}

export default function ConsentPage({ params }: ConsentPageProps) {
  const { sessionId } = use(params);
  const router = useRouter();

  const handleComplete = () => {
    router.push(`/apply/${sessionId}/risk`);
  };

  return (
    <div className="min-h-screen bg-zinc-50 dark:bg-black p-4 sm:p-6 flex items-center justify-center">
      <div className="max-w-xl w-full bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl p-4 sm:p-6">
        <ProgressTracker
          sessionId={sessionId}
          currentStep="CONSENT"
          lastCompletedStep="VIDEO"
        />
        <div className="mt-6">
          <ConsentForm
            sessionId={sessionId}
            onComplete={handleComplete}
          />
        </div>
      </div>
    </div>
  );
}
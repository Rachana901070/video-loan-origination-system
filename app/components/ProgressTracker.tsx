"use client";

import { STEPS, STEP_LABELS, type Step } from "@/lib/steps";

interface ProgressTrackerProps {
  sessionId: string;
  currentStep: string | null;
  lastCompletedStep: string | null;
}

export default function ProgressTracker({
  sessionId,
  currentStep,
  lastCompletedStep,
}: ProgressTrackerProps) {
  const completedIdx = lastCompletedStep
    ? STEPS.indexOf(lastCompletedStep as Step)
    : -1;

  return (
    <div className="w-full mb-8">
      <div className="flex items-center justify-between">
        {STEPS.map((step, idx) => {
          const isCompleted = idx <= completedIdx;
          const isCurrent = step === currentStep;
          const isAccessible = idx <= completedIdx + 1;

          const dot = (
            <div
              key={step}
              className={`flex flex-col items-center gap-1 ${
                !isAccessible ? "opacity-40" : ""
              }`}
            >
              <a
                href={
                  isAccessible && step !== currentStep
                    ? `/apply/${sessionId}/${step.toLowerCase()}`
                    : undefined
                }
                className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold transition-colors ${
                  isCompleted
                    ? "bg-green-600 text-white"
                    : isCurrent
                    ? "bg-black dark:bg-white text-white dark:text-black"
                    : "bg-zinc-200 dark:bg-zinc-700 text-zinc-500 dark:text-zinc-400"
                } ${isAccessible && step !== currentStep ? "hover:opacity-80 cursor-pointer" : ""}`}
              >
                {isCompleted ? "✓" : idx + 1}
              </a>
              <span className="text-xs text-zinc-500 dark:text-zinc-400 text-center leading-tight max-w-[60px] hidden sm:block">
                {STEP_LABELS[step]}
              </span>
            </div>
          );

          return (
            <div key={step} className="flex items-center">
              {dot}
              {idx < STEPS.length - 1 && (
                <div
                  className={`flex-1 h-0.5 mx-1 sm:mx-2 ${
                    idx < completedIdx
                      ? "bg-green-600"
                      : "bg-zinc-200 dark:bg-zinc-700"
                  }`}
                />
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}

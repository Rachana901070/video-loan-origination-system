import { prisma } from "@/lib/prisma";
import { notFound } from "next/navigation";
import ProgressTracker from "@/app/components/ProgressTracker";
import EligibilityForm from "@/app/components/EligibilityForm";

export default async function EligibilityPage({
  params,
}: {
  params: Promise<{ sessionId: string }>;
}) {
  const { sessionId } = await params;
  const session = await prisma.session.findUnique({ where: { sessionId } });

  if (!session) notFound();

  if (session.status === "FLAGGED") {
    return (
      <div className="min-h-screen bg-zinc-50 dark:bg-black p-6 flex items-center justify-center">
        <div className="max-w-md w-full bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl p-8 text-center">
          <div className="w-16 h-16 bg-yellow-100 dark:bg-yellow-900 rounded-full flex items-center justify-center mx-auto mb-4">
            <span className="text-3xl">⚠</span>
          </div>
          <h1 className="text-xl font-bold text-black dark:text-white mb-2">
            Application Under Review
          </h1>
          <p className="text-zinc-600 dark:text-zinc-400 text-sm">
            Your application has been flagged for manual review. Our team will
            contact you within 24 hours.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-zinc-50 dark:bg-black p-4 sm:p-6 flex items-center justify-center">
      <div className="max-w-lg w-full bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl p-6 sm:p-8">
        <ProgressTracker
          sessionId={sessionId}
          currentStep={session.currentStep ?? "ELIGIBILITY"}
          lastCompletedStep={session.lastCompletedStep}
        />

        <div className="mb-6">
          <h1 className="text-2xl font-bold text-black dark:text-white mb-1">
            Eligibility Check
          </h1>
          <p className="text-zinc-500 dark:text-zinc-400 text-sm">
            Answer a few questions to see if you qualify for a personal loan.
          </p>
        </div>

        <EligibilityForm sessionId={sessionId} />
      </div>
    </div>
  );
}

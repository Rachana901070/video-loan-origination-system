import { prisma } from "@/lib/prisma";
import { notFound } from "next/navigation";
import ProgressTracker from "@/app/components/ProgressTracker";
import KycForm from "@/app/components/KycForm";

export default async function KycPage({
  params,
}: {
  params: Promise<{ sessionId: string }>;
}) {
  const { sessionId } = await params;
  const session = await prisma.session.findUnique({ where: { sessionId } });
  if (!session) notFound();

  return (
    <div className="min-h-screen bg-zinc-50 dark:bg-black p-4 sm:p-6 flex items-center justify-center">
      <div className="max-w-lg w-full bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl p-6 sm:p-8">
        <ProgressTracker
          sessionId={sessionId}
          currentStep={session.currentStep ?? "KYC"}
          lastCompletedStep={session.lastCompletedStep}
        />

        <div className="mb-6">
          <h1 className="text-2xl font-bold text-black dark:text-white mb-1">
            Document Upload
          </h1>
          <p className="text-zinc-500 dark:text-zinc-400 text-sm">
            Upload your identity documents to verify your identity.
          </p>
        </div>

        <KycForm sessionId={sessionId} />
      </div>
    </div>
  );
}

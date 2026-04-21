import { prisma } from "@/lib/prisma";
import { redirect } from "next/navigation";

export default async function ApplyPage({
  params,
}: {
  params: Promise<{ sessionId: string }>;
}) {
  const { sessionId } = await params;
  const session = await prisma.session.findUnique({ where: { sessionId } });

  if (!session) {
    redirect("/");
  }

  if (new Date() > session.expiresAt) {
    redirect("/?error=session_expired");
  }

  redirect(`/apply/${sessionId}/eligibility`);
}

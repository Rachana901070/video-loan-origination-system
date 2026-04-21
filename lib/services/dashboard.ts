import { prisma } from "@/lib/prisma";

export interface DashboardStats {
  activeSessions: number;
  pendingReview: number;
  approvedToday: number;
  rejectedToday: number;
  completedToday: number;
  totalDisbursed: number;
}

export interface RecentActivity {
  sessionId: string | null;
  eventType: string;
  actor: string;
  timestamp: Date;
  payload: string | null;
}

export async function getDashboardStats(): Promise<DashboardStats> {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const tomorrow = new Date(today);
  tomorrow.setDate(tomorrow.getDate() + 1);

  const [activeSessions, pendingReview, approvedToday, rejectedToday, completedToday, totalDisbursed] =
    await Promise.all([
      prisma.session.count({
        where: { status: { in: ["ACTIVE", "FLAGGED"] } },
      }),
      prisma.riskDecision.count({
        where: { outcome: "REVIEW" },
      }),
      prisma.riskDecision.count({
        where: {
          outcome: "APPROVED",
          decidedAt: { gte: today, lt: tomorrow },
        },
      }),
      prisma.riskDecision.count({
        where: {
          outcome: "REJECTED",
          decidedAt: { gte: today, lt: tomorrow },
        },
      }),
      prisma.session.count({
        where: {
          status: "COMPLETED",
          updatedAt: { gte: today, lt: tomorrow },
        },
      }),
prisma.offer.aggregate({
        where: { status: "ACCEPTED" },
        _sum: { loanAmount: true },
      }),
    ]);

  return {
    activeSessions,
    pendingReview,
    approvedToday,
    rejectedToday,
    completedToday,
    totalDisbursed: totalDisbursed._sum.loanAmount ?? 0,
  };
}

export async function getRecentActivity(limit = 20): Promise<RecentActivity[]> {
  const logs = await prisma.eventLog.findMany({
    orderBy: { timestamp: "desc" },
    take: limit,
  });

  return logs.map((log) => ({
    sessionId: log.sessionId,
    eventType: log.eventType,
    actor: log.actor,
    timestamp: log.timestamp,
    payload: log.payload,
  }));
}

export async function getSessionStatsByStatus(): Promise<Record<string, number>> {
  const sessions = await prisma.session.groupBy({
    by: ["status"],
    _count: true,
  });

  return sessions.reduce(
    (acc, { status, _count }) => {
      acc[status] = _count;
      return acc;
    },
    {} as Record<string, number>
  );
}
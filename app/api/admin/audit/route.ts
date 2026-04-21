import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { verifyAdminToken } from "@/lib/admin-auth";

export async function GET(req: NextRequest) {
  try {
    const token = req.cookies.get("admin_token")?.value;
    const session = token ? verifyAdminToken(token) : null;
    if (!session) {
      return NextResponse.json({ error: "Not authenticated" }, { status: 401 });
    }

    const searchParams = req.nextUrl.searchParams;
    const page = parseInt(searchParams.get("page") ?? "1", 10);
    const limit = parseInt(searchParams.get("limit") ?? "50", 10);
    const skip = (page - 1) * limit;
    const sessionId = searchParams.get("sessionId");
    const eventType = searchParams.get("eventType");
    const startDate = searchParams.get("startDate");
    const endDate = searchParams.get("endDate");
    const export_ = searchParams.get("export");

    const where: Record<string, unknown> = {};
    if (sessionId) where.sessionId = { contains: sessionId };
    if (eventType) where.eventType = { contains: eventType };
    if (startDate || endDate) {
      where.timestamp = {};
      if (startDate) (where.timestamp as Record<string, Date>).gte = new Date(startDate);
      if (endDate) (where.timestamp as Record<string, Date>).lte = new Date(endDate);
    }

    if (export_ === "csv") {
      const events = await prisma.eventLog.findMany({
        where,
        orderBy: { timestamp: "desc" },
        include: { session: { select: { sessionId: true, borrowerPhone: true } } },
      });

      const csv = [
        "timestamp,sessionId,eventType,actor,payload",
        ...events.map((e) =>
          [e.timestamp, e.sessionId, e.eventType, e.actor, `"${(e.payload || "").replace(/"/g, '""')}"`].join(",")
        ),
      ].join("\n");

      return new NextResponse(csv, {
        headers: {
          "Content-Type": "text/csv",
          "Content-Disposition": `attachment; filename="audit-${new Date().toISOString().split("T")[0]}.csv"`,
        },
      });
    }

    const [events, total] = await Promise.all([
      prisma.eventLog.findMany({
        where,
        orderBy: { timestamp: "desc" },
        skip,
        take: limit,
        include: { session: { select: { sessionId: true, borrowerPhone: true } } },
      }),
      prisma.eventLog.count({ where }),
    ]);

    return NextResponse.json({ events, total, page, limit });
  } catch (err) {
    console.error("[admin/audit] GET error:", err);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}

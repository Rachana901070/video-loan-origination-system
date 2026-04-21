import { NextRequest, NextResponse } from "next/server";
import { verifyAdminToken } from "@/lib/admin-auth";
import { prisma } from "@/lib/prisma";
import { logEvent } from "@/lib/event-logger";

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ key: string }> }
) {
  try {
    const { key } = await params;
    const config = await prisma.configuration.findUnique({ where: { key } });
    return NextResponse.json({ key: config?.key, value: config ? JSON.parse(config.value) : null });
  } catch (err) {
    console.error("[admin/config] GET error:", err);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}

export async function PUT(
  req: NextRequest,
  { params }: { params: Promise<{ key: string }> }
) {
  try {
    const token = req.cookies.get("admin_token")?.value;
    const session = token ? verifyAdminToken(token) : null;
    if (!session || session.role !== "ADMIN") {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const { key } = await params;
    const { value } = await req.json();
    const config = await prisma.configuration.upsert({
      where: { key },
      create: { key, value: JSON.stringify(value), updatedBy: session.userId },
      update: { value: JSON.stringify(value), updatedBy: session.userId },
    });

    await logEvent(null, "CONFIG_UPDATED", "ADMIN", { key, updatedBy: session.userId });

    return NextResponse.json({ key: config.key, value: JSON.parse(config.value) });
  } catch (err) {
    console.error("[admin/config] PUT error:", err);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}

import { NextRequest, NextResponse } from "next/server";
import { verifyAdminToken } from "@/lib/admin-auth";
import { prisma } from "@/lib/prisma";

export async function GET(req: NextRequest) {
  try {
    const token = req.cookies.get("admin_token")?.value;
    const session = token ? verifyAdminToken(token) : null;
    if (!session) {
      return NextResponse.json({ error: "Not authenticated" }, { status: 401 });
    }

    const configs = await prisma.configuration.findMany({ orderBy: { key: "asc" } });
    return NextResponse.json(
      configs.map((c) => ({ key: c.key, value: JSON.parse(c.value), updatedAt: c.updatedAt }))
    );
  } catch (err) {
    console.error("[admin/config] GET all error:", err);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}

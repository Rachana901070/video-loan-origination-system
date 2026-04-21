import { NextRequest, NextResponse } from "next/server";
import { verifyAdminToken } from "@/lib/admin-auth";
import { getDashboardStats, getRecentActivity } from "@/lib/services/dashboard";

export async function GET(req: NextRequest) {
  try {
    const token = req.cookies.get("admin_token")?.value;
    const session = token ? verifyAdminToken(token) : null;
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const [stats, activity] = await Promise.all([
      getDashboardStats(),
      getRecentActivity(15),
    ]);

    return NextResponse.json({ stats, activity });
  } catch (err) {
    console.error("[admin/dashboard] GET error:", err);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
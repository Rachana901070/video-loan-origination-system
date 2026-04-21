import { NextRequest, NextResponse } from "next/server";
import { authenticateAdmin, signAdminToken } from "@/lib/admin-auth";

export async function POST(req: NextRequest) {
  try {
    const { email, password } = await req.json();
    if (!email || !password) {
      return NextResponse.json({ error: "Email and password are required" }, { status: 400 });
    }

    const session = await authenticateAdmin(email, password);
    if (!session) {
      return NextResponse.json({ error: "Invalid credentials" }, { status: 401 });
    }

    const token = signAdminToken(session);
    const response = NextResponse.json({ user: { email: session.email, role: session.role } });
    response.cookies.set("admin_token", token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      maxAge: 8 * 60 * 60,
      path: "/",
    });
    return response;
  } catch (err) {
    console.error("[admin/login] error:", err);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}

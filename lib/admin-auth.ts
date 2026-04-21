import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { prisma } from "@/lib/prisma";

const JWT_SECRET = process.env.JWT_SECRET ?? "dev-jwt-secret-change-in-production";

export type AdminRole = "ADMIN" | "REVIEWER" | "VIEWER";

export interface AdminSession {
  userId: string;
  email: string;
  role: AdminRole;
}

export async function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, 10);
}

export async function verifyPassword(password: string, hash: string): Promise<boolean> {
  return bcrypt.compare(password, hash);
}

export function signAdminToken(session: AdminSession): string {
  return jwt.sign(session, JWT_SECRET, { expiresIn: "8h" });
}

export function verifyAdminToken(token: string): AdminSession | null {
  try {
    return jwt.verify(token, JWT_SECRET) as AdminSession;
  } catch {
    return null;
  }
}

export async function createAdminUser(
  email: string,
  password: string,
  role: AdminRole = "VIEWER"
) {
  const passwordHash = await hashPassword(password);
  return prisma.user.create({
    data: { email, password: passwordHash, role },
  });
}

export async function authenticateAdmin(
  email: string,
  password: string
): Promise<AdminSession | null> {
  const user = await prisma.user.findUnique({ where: { email } });
  if (!user) return null;
  const valid = await verifyPassword(password, user.password);
  if (!valid) return null;
  return { userId: user.userId, email: user.email, role: user.role as AdminRole };
}

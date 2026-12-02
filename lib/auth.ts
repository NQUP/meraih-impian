import "server-only";
import { createHmac, timingSafeEqual } from "crypto";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { UserRole } from "@prisma/client";

const COOKIE_NAME = "meraih_impian_session";
const secret = process.env.SESSION_SECRET ?? process.env.NEXTAUTH_SECRET;

type SessionPayload = { id: string; role: UserRole; email: string; name: string; expiresAt: number };

function sign(value: string) {
  if (!secret) throw new Error("SESSION_SECRET belum dikonfigurasi.");
  return createHmac("sha256", secret).update(value).digest("base64url");
}

export async function createSession(user: { id: string; role: UserRole; email: string; name: string }) {
  const payload: SessionPayload = { ...user, expiresAt: Date.now() + 1000 * 60 * 60 * 24 * 7 };
  const encoded = Buffer.from(JSON.stringify(payload)).toString("base64url");
  const token = `${encoded}.${sign(encoded)}`;
  const cookieStore = await cookies();
  cookieStore.set(COOKIE_NAME, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 24 * 7,
  });
}

export async function clearSession() {
  const cookieStore = await cookies();
  cookieStore.delete(COOKIE_NAME);
}

export async function getSession(): Promise<SessionPayload | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(COOKIE_NAME)?.value;
  if (!token || !secret) return null;
  const [encoded, receivedSignature] = token.split(".");
  if (!encoded || !receivedSignature) return null;
  const expectedSignature = sign(encoded);
  if (receivedSignature.length !== expectedSignature.length) return null;
  if (!timingSafeEqual(Buffer.from(receivedSignature), Buffer.from(expectedSignature))) return null;

  try {
    const session = JSON.parse(Buffer.from(encoded, "base64url").toString("utf8")) as SessionPayload;
    return session.expiresAt > Date.now() ? session : null;
  } catch {
    return null;
  }
}

export async function requireUser() {
  const session = await getSession();
  if (!session) redirect("/login");
  return session;
}

export async function requireAdmin() {
  const session = await requireUser();
  if (session.role !== UserRole.ADMIN) redirect("/dashboard");
  return session;
}


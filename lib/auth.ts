import "server-only";
import { createHash, randomBytes } from "node:crypto";
import {cookies,headers} from "next/headers";
import { redirect } from "next/navigation";
import { UserRole } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import {sessionDeviceLabel} from "@/lib/session-device";

const COOKIE_NAME = "meraih_impian_session";
export const tokenHash = (token: string) => createHash("sha256").update(token).digest("hex");
const lifetime = 7 * 24 * 60 * 60 * 1000;

export async function createSession(user: { id: string }) {
  const token = randomBytes(32).toString("base64url");
  const expiresAt = new Date(Date.now() + lifetime);
  const cookieStore = await cookies();
  const previous = cookieStore.get(COOKIE_NAME)?.value;
  if (previous) await prisma.authSession.deleteMany({ where: { tokenHash: tokenHash(previous) } });
  await prisma.authSession.create({ data: { tokenHash: tokenHash(token), userId: user.id, expiresAt,deviceLabel:sessionDeviceLabel((await headers()).get("user-agent")??"") } });
  cookieStore.set(COOKIE_NAME, token, { httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "lax", path: "/", expires: expiresAt });
}

export async function clearSession() {
  const cookieStore = await cookies();
  const token = cookieStore.get(COOKIE_NAME)?.value;
  if (token) await prisma.authSession.deleteMany({ where: { tokenHash: tokenHash(token) } });
  cookieStore.delete(COOKIE_NAME);
}

export async function getSession() {
  const token = (await cookies()).get(COOKIE_NAME)?.value;
  if (!token || !/^[A-Za-z0-9_-]{43}$/.test(token)) return null;
  const session = await prisma.authSession.findUnique({ where: { tokenHash: tokenHash(token) }, select: {
    expiresAt: true, user: { select: { id: true, email: true, name: true, role: true, emailVerifiedAt: true, disabledAt: true, avatar:{select:{updatedAt:true}} } },
  } });
  if (!session || session.expiresAt <= new Date() || session.user.disabledAt) return null;
  return session.user;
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


export async function currentSessionHash(){
 const token=(await cookies()).get(COOKIE_NAME)?.value;
 return token&&/^[A-Za-z0-9_-]{43}$/.test(token)?tokenHash(token):null;
}

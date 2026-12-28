import "server-only";
import { createHash } from "node:crypto";
import { prisma } from "@/lib/prisma";

// Fixed-window counters are atomic across all server instances.
export async function allowRequest(scope: string, identity: string, limit: number, windowMs: number) {
  const windowStart = Math.floor(Date.now() / windowMs) * windowMs;
  const key = createHash("sha256").update(scope + ":" + identity + ":" + windowStart).digest("hex");
  const row = await prisma.rateLimit.upsert({ where: { key }, create: { key, count: 1, expiresAt: new Date(windowStart + windowMs) }, update: { count: { increment: 1 } } });
  return row.count <= limit;
}

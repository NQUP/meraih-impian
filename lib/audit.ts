import "server-only";
import { prisma } from "@/lib/prisma";
export async function audit(actorId: string, action: string, resourceId?: string) {
  await prisma.auditLog.create({ data: { actorId, action, resourceId } });
}

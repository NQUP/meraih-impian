import { requireAdmin } from "@/lib/auth";
import { MaterialManager } from "@/components/material-manager";
export default async function AdminMaterials({ searchParams }: { searchParams: Promise<{edit?:string;q?:string;page?:string;message?:string;error?:string}> }) {
  const user = await requireAdmin();
  return <MaterialManager userId={user.id} teacher={false} params={await searchParams}/>;
}

import { requireUser } from "@/lib/auth";
import { redirect } from "next/navigation";
import { MaterialManager } from "@/components/material-manager";
export default async function TeacherMaterials({ searchParams }: { searchParams: Promise<{baru?:string;status?:string;edit?:string;q?:string;page?:string;message?:string;error?:string}> }) {
  const user = await requireUser();
  if (user.role !== "TEACHER") redirect("/dashboard");
  return <MaterialManager userId={user.id} teacher params={await searchParams}/>;
}

import { redirect } from "next/navigation";
import { requireAdmin } from "@/lib/auth";
export default async function VoucherAdmin(){ await requireAdmin(); redirect("/admin/paket"); }

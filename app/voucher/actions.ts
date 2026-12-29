"use server";
import { redirect } from "next/navigation";
import { requireAdmin, requireUser } from "@/lib/auth";
// Archived action names for old clients; all published packages are now free.
export async function createVoucher(){ await requireAdmin(); redirect("/admin/paket"); }
export async function disableVoucher(){ await requireAdmin(); redirect("/admin/paket"); }
export async function redeemVoucher(){ await requireUser(); redirect("/bank-soal"); }

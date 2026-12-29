import { requireAdmin } from "@/lib/auth";
import { Suspense } from "react";
import { AdminNavigation } from "@/components/admin-navigation";

export default async function AdminLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  await requireAdmin();
  return <div className="mi-workspace min-h-screen lg:flex"><Suspense fallback={<aside className="admin-sidebar w-full border-b border-slate-200 bg-white px-4 py-4 lg:min-h-screen lg:w-64 lg:shrink-0 lg:border-b-0 lg:border-r lg:px-4 lg:py-6" aria-hidden="true" />}><AdminNavigation /></Suspense><main className="admin-main min-w-0 flex-1">{children}</main></div>;
}

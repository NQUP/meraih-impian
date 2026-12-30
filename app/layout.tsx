import { BrandLogo } from "@/components/brand-logo";
import type { Metadata } from "next";
import { Suspense } from "react";
import "@fortawesome/fontawesome-free/css/all.min.css";
import "./globals.css";
import "sweetalert2/dist/sweetalert2.min.css";
import {FlashAlerts} from "@/components/action-feedback";
import "./workspace-theme.css";
import "./motion.css";
import "./math-editor.css";
import "./form-modal.css";
import {cookies} from "next/headers";
import {parseWorkspaceTheme,WORKSPACE_THEME_COOKIE} from "@/lib/workspace-theme";
import { SiteFooter, SiteHeader } from "@/components/site-header";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";
import { AppShell } from "@/components/app-shell";

export const metadata: Metadata = {
  title: { default: "Meraih Impian", template: "%s | Meraih Impian" },
  description: "Platform bank soal dan latihan ujian untuk pelajar Indonesia.",
  ...(process.env.APP_URL?{metadataBase:new URL(process.env.APP_URL)}:{}),
  openGraph:{title:"Meraih Impian",description:"Bank soal, latihan dan tryout untuk pelajar Indonesia.",locale:"id_ID",type:"website"},
};

function HeaderFallback() {
  return <header className="border-b border-slate-100 bg-white"><div className="mx-auto flex h-[72px] max-w-6xl items-center px-5 lg:px-0"><BrandLogo /></div></header>;
}

export const dynamic = "force-dynamic";
export default async function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  const [session,cookieStore]=await Promise.all([getSession(),cookies()]);
  const theme=parseWorkspaceTheme(cookieStore.get(WORKSPACE_THEME_COOKIE)?.value);
  const unread=session?await prisma.notification.count({where:{userId:session.id,readAt:null}}):0;
  return <html lang="id"><body><AppShell initialTheme={theme} user={session?{name:session.name,email:session.email,role:session.role,unread,avatarUrl:session.avatar?"/api/profile/avatar?v="+session.avatar.updatedAt.getTime():null}:null} header={<Suspense fallback={<HeaderFallback />}><SiteHeader /></Suspense>} footer={<SiteFooter />}>{children}</AppShell><Suspense fallback={null}><FlashAlerts/></Suspense></body></html>;
}

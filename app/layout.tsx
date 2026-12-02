import type { Metadata } from "next";
import { Suspense } from "react";
import "@fortawesome/fontawesome-free/css/all.min.css";
import "./globals.css";
import { SiteFooter, SiteHeader } from "@/components/site-header";
import { AppShell } from "@/components/app-shell";

export const metadata: Metadata = {
  title: { default: "Meraih Impian", template: "%s | Meraih Impian" },
  description: "Platform bank soal dan latihan ujian untuk pelajar Indonesia.",
};

function HeaderFallback() {
  return <header className="border-b border-slate-100 bg-white"><div className="mx-auto flex h-[72px] max-w-6xl items-center px-5 lg:px-0"><span className="font-bold">meraih impian</span></div></header>;
}

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="id"><body><AppShell header={<Suspense fallback={<HeaderFallback />}><SiteHeader /></Suspense>} footer={<SiteFooter />}>{children}</AppShell></body></html>;
}

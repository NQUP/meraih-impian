"use client";

import Link from "next/link";
import { BrandLogo } from "@/components/brand-logo";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { logoutAction } from "@/app/actions";

const studentNavigation = [
  ["Dashboard", "/dashboard", "fa-solid fa-chart-line"],
  ["Bank Soal", "/bank-soal", "fa-solid fa-book-open"],
  ["Materi", "/materi", "fa-solid fa-book"],
  ["Tryout", "/tryout", "fa-solid fa-stopwatch"],
  ["Hasil Latihan", "/hasil", "fa-solid fa-square-poll-vertical"],
  ["Perkembangan", "/perkembangan", "fa-solid fa-chart-simple"],
  ["Profil", "/profil", "fa-regular fa-user"],
  ["Favorit", "/favorit", "fa-regular fa-heart"],
] as const;

const teacherNavigation = [
  ["Dashboard", "/guru", "fa-solid fa-chart-line"],
  ["Manajemen Soal", "/guru/soal", "fa-solid fa-book-open"],
  ["Impor Soal", "/guru/impor", "fa-solid fa-file-import"],
  ["Materi", "/guru/materi", "fa-solid fa-book"],
  ["Paket Latihan", "/guru/paket", "fa-solid fa-layer-group"],
  ["Siswa Bimbingan", "/guru/siswa", "fa-solid fa-users"],
  ["Profil", "/profil", "fa-regular fa-user"],
] as const;

function Brand() {
  return <Link href="/" className="flex items-center gap-2 font-bold tracking-tight text-slate-800"><BrandLogo /></Link>;
}

function WorkspaceSidebar({ pathname, teacher }: { pathname: string; teacher:boolean }) {
  const navigation = teacher ? teacherNavigation : studentNavigation;
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  return <aside className="workspace-sidebar flex w-full shrink-0 flex-col border-b border-slate-200 bg-white px-4 py-3 lg:sticky lg:top-0 lg:h-screen lg:w-[244px] lg:border-b-0 lg:border-r lg:px-4 lg:py-6">
    <div className="flex items-center justify-between">
      <Brand />
      <button
        aria-controls="workspace-navigation"
        aria-expanded={isMobileMenuOpen}
        aria-label={isMobileMenuOpen ? "Tutup menu" : "Buka menu"}
        className="btn btn-outline-secondary btn-sm size-10 lg:hidden"
        onClick={() => setIsMobileMenuOpen((isOpen) => !isOpen)}
        type="button"
      >
        <i aria-hidden="true" className={`text-lg ${isMobileMenuOpen ? "fa-solid fa-xmark" : "fa-solid fa-bars"}`} />
      </button>
    </div>
    <p className="mt-8 hidden px-3 text-xs font-semibold text-slate-500 lg:block">{teacher?"Ruang guru":"Ruang belajar"}</p>
    <nav
      className={`${isMobileMenuOpen ? "flex" : "hidden"} mt-3 flex-col gap-1 lg:mt-3 lg:flex`}
      id="workspace-navigation"
      aria-label={teacher?"Navigasi guru":"Navigasi siswa"}
    >
      {navigation.map(([label, href, icon]) => {
        const isActive = href === "/guru" || href === "/dashboard" || href === "/profil" ? pathname === href : pathname === href || pathname.startsWith(href + "/");
        return <Link key={label} href={href} aria-current={isActive?"page":undefined} onClick={() => setIsMobileMenuOpen(false)} className={`workspace-nav-link flex shrink-0 items-center gap-3 whitespace-nowrap rounded-lg px-3 py-2.5 text-sm font-medium transition ${isActive ? "active" : "text-slate-600"}`}><i aria-hidden="true" className={`w-4 shrink-0 text-center ${icon}`} />{label}</Link>;
      })}
    </nav>
    <div className={`${isMobileMenuOpen ? "flex" : "hidden"} mt-2 justify-end lg:mt-auto lg:flex lg:flex-col`}>
      <Link href="/tentang#bantuan" className="mb-3 hidden px-3 py-2 text-sm text-slate-600 lg:block"><i className="fa-regular fa-circle-question mr-2" aria-hidden="true"/>Pusat bantuan</Link>
      <form action={logoutAction}><button className="btn btn-outline-secondary btn-sm text-left lg:mt-2 lg:w-full"><i aria-hidden="true" className="fa-solid fa-arrow-right-from-bracket mr-2 w-4 text-center" />Keluar</button></form>
    </div>
  </aside>;
}

export function AppShell({ signedIn,role,header, footer, children }: { signedIn:boolean;role?:"STUDENT"|"TEACHER"|"ADMIN";header: React.ReactNode; footer: React.ReactNode; children: React.ReactNode }) {
  const pathname = usePathname();
  const isQuiz = pathname.includes("/kerjakan");
  const isAdmin = pathname.startsWith("/admin");
  const isTeacher = role === "TEACHER";
  const hasTeacherSidebar = signedIn && isTeacher && (pathname === "/guru" || pathname.startsWith("/guru/") || pathname === "/profil");
  const hasSidebar = signedIn && role === "STUDENT" && ["/dashboard", "/bank-soal", "/materi", "/tryout", "/hasil", "/favorit","/profil","/perkembangan"].some((route) => pathname.startsWith(route));
  if (isQuiz || isAdmin) return <main className="min-h-screen bg-white">{children}</main>;
  if (hasSidebar || hasTeacherSidebar) return <div className="mi-workspace min-h-screen lg:flex"><WorkspaceSidebar pathname={pathname} teacher={isTeacher} /><main className="workspace-main min-w-0 flex-1">{children}</main></div>;
  return <><div>{header}</div><main>{children}</main><div>{footer}</div></>;
}

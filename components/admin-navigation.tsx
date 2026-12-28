"use client";

import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { useState } from "react";
import { logoutAction } from "@/app/actions";

const items = [
  ["Ringkasan", "/admin", "fa-solid fa-gauge-high"],
  ["Manajemen Soal", "/admin/soal", "fa-solid fa-book-open"],
  ["Paket Latihan", "/admin/paket", "fa-solid fa-layer-group"],
  ["Pengguna", "/admin/pengguna", "fa-solid fa-users"],
  ["Impor soal","/admin/impor","fa-solid fa-file-import"],
  ["Laporan","/admin/laporan","fa-solid fa-chart-column"],
  ["Audit aktivitas","/admin/audit","fa-solid fa-clock-rotate-left"],
  ["Pengaturan website","/admin/pengaturan","fa-solid fa-gear"],
  ["Data master", "/admin/master", "fa-solid fa-sliders"],
];

export function AdminNavigation() {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  return (
    <aside className="admin-sidebar flex w-full flex-col border-b border-slate-200 bg-white px-4 py-3 lg:min-h-screen lg:w-64 lg:shrink-0 lg:border-b-0 lg:border-r lg:px-4 lg:py-6">
      <div className="flex items-center justify-between">
        <Link href="/admin" className="group flex items-center gap-2 font-bold tracking-tight text-slate-800">
          <span className="grid size-8 place-items-center rounded-lg bg-blue-600 text-[10px] text-white transition duration-300 group-hover:rotate-6 group-hover:scale-110">MI</span>
          <span>meraih impian</span>
        </Link>
        <button
          aria-controls="admin-navigation"
          aria-expanded={isMobileMenuOpen}
          aria-label={isMobileMenuOpen ? "Tutup menu" : "Buka menu"}
          className="grid size-10 place-items-center rounded-lg text-slate-600 transition hover:bg-slate-100 hover:text-blue-700 lg:hidden"
          onClick={() => setIsMobileMenuOpen((isOpen) => !isOpen)}
          type="button"
        >
          <i aria-hidden="true" className={`text-lg ${isMobileMenuOpen ? "fa-solid fa-xmark" : "fa-solid fa-bars"}`} />
        </button>
      </div>
      <p className="mt-12 hidden px-3 text-[10px] font-bold uppercase tracking-wider text-slate-400 lg:block">Workspace admin</p>
      <nav
        className={`${isMobileMenuOpen ? "flex" : "hidden"} mt-3 flex-col gap-1 lg:flex`}
        id="admin-navigation"
        aria-label="Navigasi admin"
      >
        {items.map(([label, href, icon]) => {
          const baseHref = href.split(/[?#]/)[0];
          const tab = new URLSearchParams(href.split("?")[1] ?? "").get("tab");
          const active = tab
            ? pathname === baseHref && searchParams.get("tab") === tab
            : baseHref === "/admin"
              ? pathname === "/admin" && !searchParams.has("tab")
              : pathname.startsWith(baseHref);

          return (
            <Link
              href={href}
              key={label}
              onClick={() => setIsMobileMenuOpen(false)}
              className={`admin-nav-link flex shrink-0 items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium ${active ? "active bg-blue-50 text-blue-700" : "text-slate-500 hover:bg-slate-50 hover:text-slate-900"}`}
            >
              <i aria-hidden="true" className={`admin-nav-icon ${icon}`} />
              {label}
            </Link>
          );
        })}
      </nav>
      <div className={`${isMobileMenuOpen ? "block" : "hidden"} mt-3 lg:mt-auto lg:block`}>
        <div className="hidden rounded-xl bg-slate-50 p-4 lg:block">
          <p className="flex items-center gap-2 text-xs font-semibold text-emerald-700"><span className="size-2 rounded-full bg-emerald-500" />Sistem normal</p>
          <p className="mt-3 text-[11px] leading-4 text-slate-400">Data diperbarui otomatis<br />setiap selesai perubahan</p>
        </div>
        <form action={logoutAction}>
          <button className="w-full rounded-lg px-3 py-2 text-left text-sm text-slate-500 transition hover:bg-slate-50 hover:text-slate-900 lg:mt-5">
            <i aria-hidden="true" className="fa-solid fa-arrow-right-from-bracket mr-2" />
            Keluar dari admin
          </button>
        </form>
      </div>
    </aside>
  );
}

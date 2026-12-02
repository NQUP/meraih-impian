"use client";

import Link from "next/link";
import { useState } from "react";

type SiteLink = { href: string; label: string };

export function SiteMobileMenu({
  accountHref,
  accountLabel,
  links,
  showSignup,
}: {
  accountHref: string;
  accountLabel: string;
  links: SiteLink[];
  showSignup: boolean;
}) {
  const [isOpen, setIsOpen] = useState(false);

  return (
    <div className="relative md:hidden">
      <button
        aria-controls="site-mobile-navigation"
        aria-expanded={isOpen}
        aria-label={isOpen ? "Tutup menu" : "Buka menu"}
        className="grid size-10 place-items-center rounded-lg border border-slate-200 bg-white text-slate-600 transition hover:border-blue-200 hover:bg-blue-50 hover:text-blue-700"
        onClick={() => setIsOpen((open) => !open)}
        type="button"
      >
        <i aria-hidden="true" className={`text-lg ${isOpen ? "fa-solid fa-xmark" : "fa-solid fa-bars"}`} />
      </button>
      <div
        className={`${isOpen ? "block" : "hidden"} absolute right-0 top-full z-50 mt-2 w-72 max-w-[calc(100vw-2rem)] overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xl shadow-slate-900/10`}
        id="site-mobile-navigation"
      >
        <nav aria-label="Navigasi utama" className="grid gap-1 p-2">
          {links.map(({ href, label }) => (
            <Link
              className="rounded-xl px-3 py-2.5 text-sm font-medium text-slate-600 transition hover:bg-blue-50 hover:text-blue-700"
              href={href}
              key={href}
              onClick={() => setIsOpen(false)}
            >
              {label}
            </Link>
          ))}
        </nav>
        <div className="flex gap-2 border-t border-slate-100 p-3">
          <Link
            className="flex min-h-10 flex-1 items-center justify-center rounded-xl border border-blue-100 px-3 py-2 text-sm font-semibold text-blue-700 transition hover:bg-blue-50"
            href={accountHref}
            onClick={() => setIsOpen(false)}
          >
            {accountLabel}
          </Link>
          {showSignup && (
            <Link
              className="flex min-h-10 flex-1 items-center justify-center rounded-xl bg-blue-600 px-3 py-2 text-sm font-semibold text-white transition hover:bg-blue-700"
              href="/registrasi"
              onClick={() => setIsOpen(false)}
            >
              Daftar
            </Link>
          )}
        </div>
      </div>
    </div>
  );
}

"use client";

import Link from "@/components/navigation-link";
import { useState } from "react";
import { usePathname } from "next/navigation";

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
  const pathname=usePathname();

  return (
    <div className="relative lg:hidden">
      <button
        aria-controls="site-mobile-navigation"
        aria-expanded={isOpen}
        aria-label={isOpen ? "Tutup menu" : "Buka menu"}
        className="btn btn-outline-secondary btn-sm size-10"
        onClick={() => setIsOpen((open) => !open)}
        type="button"
      >
        <i aria-hidden="true" className={`text-lg ${isOpen ? "fa-solid fa-xmark" : "fa-solid fa-bars"}`} />
      </button>
      <div
        className={`${isOpen ? "block mi-route-enter" : "hidden"} absolute right-0 top-full z-50 mt-2 w-72 max-w-[calc(100vw-2rem)] overflow-hidden rounded-lg border border-slate-200 bg-white  shadow-slate-900/10`}
        id="site-mobile-navigation"
      >
        <nav aria-label="Navigasi utama" className="grid gap-1 p-2">
          {links.map(({ href, label }) => (
            <Link
              className={`rounded-lg px-3 py-2.5 text-sm font-medium ${(href==="/" ? pathname==="/" : pathname===href||pathname.startsWith(href+"/"))?"bg-teal-50 text-teal-800":"text-slate-600 hover:bg-teal-50"}`}
              aria-current={(href==="/" ? pathname==="/" : pathname===href||pathname.startsWith(href+"/"))?"page":undefined}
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
            className="btn btn-outline-primary flex-1"
            href={accountHref}
            onClick={() => setIsOpen(false)}
          >
            {accountLabel}
          </Link>
          {showSignup && (
            <Link
              className="btn btn-primary flex-1"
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

import Image from "next/image";
import type { ReactNode } from "react";

export function AuthLayout({ children }: { children: ReactNode }) {
  return <section className="site-container flex min-h-[70vh] items-center justify-center py-8 sm:py-12">
    <div className="mi-auth-layout">
      <aside className="mi-auth-photo" aria-hidden="true">
        <Image src="/brand/study-hero.webp" alt="" fill sizes="500px" className="object-cover object-center"/>
        <div className="mi-auth-photo-shade"/>
        <div className="mi-auth-photo-copy">
          <p className="text-sm font-medium text-teal-100">Meraih Impian</p>
          <h2 className="mt-2 max-w-sm text-3xl font-bold leading-tight">Satu latihan lebih dekat dengan impianmu.</h2>
          <p className="mt-3 max-w-sm text-sm leading-6 text-slate-100">Bank soal, pembahasan, dan tryout sesuai jenjang pendidikan.</p>
        </div>
      </aside>
      <div className="flex min-w-0 flex-col justify-center px-6 py-8 sm:px-10 sm:py-10">{children}</div>
    </div>
  </section>;
}

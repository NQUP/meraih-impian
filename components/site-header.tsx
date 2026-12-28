import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";
import { SiteMobileMenu } from "@/components/site-mobile-menu";

const primaryLinks = [
  { label: "Beranda", href: "/" },
  { label: "Bank Soal", href: "/bank-soal" },
  { label: "Tryout", href: "/tryout" },
  { label: "Tentang Kami", href: "/tentang" },
];

export async function SiteHeader() {
  const session = await getSession();
  const accountHref = session ? (session.role === "ADMIN" ? "/admin" : session.role === "TEACHER" ? "/guru" : "/dashboard") : "/login";
  const accountLabel = session ? session.name.split(" ")[0] : "Masuk";

  return (
    <header className="sticky top-0 z-40 border-b border-slate-100 bg-white/95 backdrop-blur">
      <div className="mx-auto flex min-h-16 w-full max-w-6xl items-center justify-between gap-4 px-5 lg:px-6">
        <Link href="/" className="group flex shrink-0 items-center gap-2 font-bold tracking-tight text-slate-800">
          <span className="grid size-8 place-items-center rounded-lg bg-blue-600 text-[10px] text-white transition duration-300 group-hover:rotate-6 group-hover:scale-110">MI</span>
          <span>meraih impian</span>
        </Link>
        <nav aria-label="Navigasi utama" className="hidden items-center gap-8 text-sm text-slate-500 md:flex">
          {primaryLinks.map(({ label, href }) => (
            <Link className="relative transition-colors duration-200 after:absolute after:-bottom-2 after:left-0 after:h-0.5 after:w-0 after:rounded-full after:bg-blue-600 after:transition-all after:duration-300 hover:text-blue-600 hover:after:w-full" href={href} key={href}>
              {label}
            </Link>
          ))}
        </nav>
        <div className="hidden items-center gap-2 text-sm font-medium md:flex">
          <Link className="rounded-lg px-3 py-2 text-blue-700 transition duration-200 hover:-translate-y-0.5 hover:bg-blue-50" href={accountHref}>
            {accountLabel}
          </Link>
          {!session && <Link className="rounded-lg bg-blue-600 px-4 py-2 text-white shadow-sm transition duration-200 hover:-translate-y-0.5 hover:bg-blue-700 hover:shadow-md active:translate-y-0" href="/registrasi">Daftar</Link>}
        </div>
        <SiteMobileMenu accountHref={accountHref} accountLabel={accountLabel} links={primaryLinks} showSignup={!session} />
      </div>
    </header>
  );
}

export async function SiteFooter() {
  const setting=await prisma.siteSetting.findUnique({where:{id:"main"}});
  return (
    <footer className="bg-slate-800 py-12 text-slate-300">
      <div className="mx-auto grid w-full max-w-6xl gap-8 px-5 text-sm md:grid-cols-[1.5fr_repeat(3,1fr)] lg:px-6">
        <div>
          <div className="flex items-center gap-2 font-bold text-white">
            <span className="grid size-7 place-items-center rounded-md bg-blue-600 text-[9px]">MI</span>
            meraih impian
          </div>
          <p className="mt-4 max-w-xs text-slate-400">Teman belajar untuk setiap langkah menuju impianmu.</p>{setting?.supportEmail&&<a className="mt-3 block text-sm text-slate-300" href={`mailto:${setting.supportEmail}`}>{setting.supportEmail}</a>}
        </div>
        <div>
          <strong className="text-white">Platform</strong>
          <ul className="mt-3 space-y-2 text-slate-400">
            {[["Bank Soal", "/bank-soal"], ["Tryout", "/tryout"], ["Jenjang Pendidikan", "/jenjang"]].map(([label, href]) => (
              <li key={href}><Link className="inline-block transition duration-200 hover:translate-x-1 hover:text-white" href={href}>{label}</Link></li>
            ))}
          </ul>
        </div>
        <div>
          <strong className="text-white">Meraih impian</strong>
          <ul className="mt-3 space-y-2 text-slate-400">
            {[["Tentang Kami", "/tentang"], ["Pusat Bantuan", "/tentang#bantuan"], ["Hubungi Kami", "/tentang#kontak"]].map(([label, href]) => (
              <li key={href}><Link className="inline-block transition duration-200 hover:translate-x-1 hover:text-white" href={href}>{label}</Link></li>
            ))}
          </ul>
        </div>
        <div>
          <strong className="text-white">Legal</strong>
          <p className="mt-3 space-y-2 text-slate-400"><Link href="/privasi">Kebijakan Privasi</Link><br /><Link href="/ketentuan">Syarat & Ketentuan</Link></p>
        </div>
      </div>
      <div className="mx-auto mt-10 w-full max-w-6xl border-t border-slate-700 px-5 pt-5 text-xs text-slate-500 lg:px-6">© 2026 Meraih Impian. Semua hak dilindungi.</div>
    </footer>
  );
}

import { BrandLogo } from "@/components/brand-logo";
import Link from "@/components/navigation-link";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";
import { SiteMobileMenu } from "@/components/site-mobile-menu";
import { SiteNavigation } from "@/components/site-navigation";

const primaryLinks = [
  { label: "Beranda", href: "/" },
  { label: "Bank Soal", href: "/bank-soal" },
  { label: "Tryout", href: "/tryout" },
  { label: "Jenjang", href: "/jenjang" },
  { label: "Materi", href: "/materi" },
];

export async function SiteHeader() {
  const session = await getSession();
  const accountHref = session ? (session.role === "ADMIN" ? "/admin" : session.role === "TEACHER" ? "/guru" : "/dashboard") : "/login";
  const accountLabel = session ? "Dashboard" : "Masuk";

  return (
    <header className="site-header sticky top-0 z-40 border-b border-[#dce6e6] bg-white">
      <div className="site-container flex min-h-[72px] items-center justify-between gap-4">
        <Link href="/" className="group flex shrink-0 items-center gap-2 font-bold tracking-tight text-slate-800">
          <BrandLogo />
        </Link>
        <SiteNavigation links={primaryLinks} />
        <div className="hidden items-center gap-2 text-sm font-medium lg:flex">
          <Link className="btn btn-outline-primary" href={accountHref}>
            {accountLabel}
          </Link>
          {!session && <Link className="btn btn-primary" href="/registrasi">Daftar gratis</Link>}
        </div>
        <SiteMobileMenu accountHref={accountHref} accountLabel={accountLabel} links={primaryLinks} showSignup={!session} />
      </div>
    </header>
  );
}

export async function SiteFooter() {
  const setting=await prisma.siteSetting.findUnique({where:{id:"main"}});
  return (
    <footer className="bg-[#153b43] py-10 text-slate-200">
      <div className="site-container grid gap-8 text-sm md:grid-cols-[1.5fr_repeat(3,1fr)]">
        <div>
          <Link href="/" className="inline-flex"><BrandLogo theme="dark" /></Link>
          <p className="mt-4 max-w-xs text-slate-300">Teman belajar untuk setiap langkah menuju impianmu.</p>{setting?.supportEmail&&<a className="mt-3 block text-sm text-slate-300" href={`mailto:${setting.supportEmail}`}>{setting.supportEmail}</a>}
        </div>
        <div>
          <strong className="text-white">Platform</strong>
          <ul className="mt-3 space-y-2 text-slate-300">
            {[["Bank Soal", "/bank-soal"], ["Materi", "/materi"], ["Tryout", "/tryout"], ["Jenjang Pendidikan", "/jenjang"]].map(([label, href]) => (
              <li key={href}><Link className="inline-block transition duration-200 hover:translate-x-1 hover:text-white" href={href}>{label}</Link></li>
            ))}
          </ul>
        </div>
        <div>
          <strong className="text-white">Meraih impian</strong>
          <ul className="mt-3 space-y-2 text-slate-300">
            {[["Tentang Kami", "/tentang"], ["Pusat Bantuan", "/tentang#bantuan"], ["Hubungi Kami", "/tentang#kontak"]].map(([label, href]) => (
              <li key={href}><Link className="inline-block transition duration-200 hover:translate-x-1 hover:text-white" href={href}>{label}</Link></li>
            ))}
          </ul>
        </div>
        <div>
          <strong className="text-white">Legal</strong>
          <p className="mt-3 space-y-2 text-slate-300"><Link href="/privasi">Kebijakan Privasi</Link><br /><Link href="/ketentuan">Syarat & Ketentuan</Link></p>
        </div>
      </div>
      <div className="site-container mt-10 pt-5 text-xs text-slate-300">© 2026 Meraih Impian. Semua hak dilindungi.</div>
    </footer>
  );
}

"use client";
import Link from "@/components/navigation-link";
import { usePathname } from "next/navigation";

export function SiteNavigation({ links }: { links: {label:string; href:string}[] }) {
  const pathname=usePathname();
  return <nav aria-label="Navigasi utama" className="hidden items-center gap-6 lg:flex lg:gap-8">
    {links.map(({href,label})=>{
      const active=href==="/"?pathname==="/":pathname===href||pathname.startsWith(href+"/");
      return <Link key={href} href={href} className="site-nav-link" aria-current={active?"page":undefined}>{label}</Link>;
    })}
  </nav>;
}

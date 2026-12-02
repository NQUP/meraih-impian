import Link from "next/link";

type Crumb = { label: string; href?: string };

export function PageIntro({ eyebrow, title, description, crumbs = [] }: { eyebrow: string; title: string; description: string; crumbs?: Crumb[] }) {
  return <section className="page-intro"><div className="shell">
    {crumbs.length > 0 && <nav className="crumbs">{crumbs.map((crumb, index) => <span key={`${crumb.label}-${index}`}>{crumb.href ? <Link href={crumb.href}>{crumb.label}</Link> : crumb.label}{index < crumbs.length - 1 && " / "}</span>)}</nav>}
    <p className="eyebrow">{eyebrow}</p><h1>{title}</h1><p>{description}</p>
  </div></section>;
}


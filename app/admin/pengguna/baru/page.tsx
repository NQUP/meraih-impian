import Link from "next/link";
import { createAdminUserAction } from "@/app/actions";
import { AdminUserForm } from "@/components/admin-user-form";
import { PageIntro } from "@/components/page-intro";
import { requireAdmin } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export default async function NewAdminUserPage() {
  await requireAdmin();
  const [levels, classes] = await Promise.all([
    prisma.educationLevel.findMany({ orderBy: { sortOrder: "asc" }, select: { id: true, name: true } }),
    prisma.class.findMany({ include: { educationLevel: { select: { name: true } } }, orderBy: [{ educationLevel: { sortOrder: "asc" } }, { sortOrder: "asc" }] }),
  ]);
  return <>
    <PageIntro eyebrow="Manajemen pengguna" title="Tambah pengguna" description="Buat akun siswa, guru, atau admin baru." crumbs={[{ label: "Pengguna", href: "/admin?tab=users" }, { label: "Tambah pengguna" }]} />
    <section className="content-section"><div className="admin-content"><section className="admin-panel">
      <AdminUserForm action={createAdminUserAction} levels={levels} classes={classes} />
      <Link className="btn btn-outline-secondary w-fit" href="/admin?tab=users">Kembali ke pengguna</Link>
    </section></div></section>
  </>;
}

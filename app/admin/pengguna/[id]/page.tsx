import Link from "next/link";
import { notFound } from "next/navigation";
import { updateAdminUserAction } from "@/app/actions";
import { AdminUserForm } from "@/components/admin-user-form";
import { PageIntro } from "@/components/page-intro";
import { requireAdmin } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export default async function EditAdminUserPage({ params }: { params: Promise<{ id: string }> }) {
  await requireAdmin();
  const { id } = await params;
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id)) notFound();
  const [user, levels, classes] = await Promise.all([
    prisma.user.findUnique({ where: { id }, select: { id: true, name: true, email: true, role: true, educationLevelId: true, classId: true } }),
    prisma.educationLevel.findMany({ orderBy: { sortOrder: "asc" }, select: { id: true, name: true } }),
    prisma.class.findMany({ include: { educationLevel: { select: { name: true } } }, orderBy: [{ educationLevel: { sortOrder: "asc" } }, { sortOrder: "asc" }] }),
  ]);
  if (!user) notFound();
  return <>
    <PageIntro eyebrow="Manajemen pengguna" title="Edit pengguna" description={`Perbarui profil, peran, jenjang, atau kelas untuk ${user.name}.`} crumbs={[{ label: "Pengguna", href: "/admin?tab=users" }, { label: "Edit pengguna" }]} />
    <section className="content-section"><div className="admin-content"><section className="admin-panel">
      <AdminUserForm action={updateAdminUserAction} levels={levels} classes={classes} user={user} />
      <Link className="button button-secondary" href="/admin?tab=users">Kembali ke pengguna</Link>
    </section></div></section>
  </>;
}

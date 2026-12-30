
import { createAdminUserAction } from "@/app/actions";
import { AdminUserForm } from "@/components/admin-user-form";
import {DashboardHeading,DashboardPanel} from "@/components/dashboard-ui";
import {BackLink} from "@/components/workspace-controls";
import { requireAdmin } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export default async function NewAdminUserPage() {
  await requireAdmin();
  const [levels, classes, subjects] = await Promise.all([
    prisma.educationLevel.findMany({ orderBy: { sortOrder: "asc" }, select: { id: true, name: true } }),
    prisma.class.findMany({ include: { educationLevel: { select: { name: true } } }, orderBy: [{ educationLevel: { sortOrder: "asc" } }, { sortOrder: "asc" }] }),
    prisma.subject.findMany({select:{id:true,name:true,educationLevel:{select:{name:true}},class:{select:{name:true}}},orderBy:[{educationLevel:{sortOrder:"asc"}},{class:{sortOrder:"asc"}},{name:"asc"}]}),
  ]);
  return <div className="dashboard-page max-w-3xl"><BackLink href="/admin/pengguna">Pengguna</BackLink><DashboardHeading title="Tambah pengguna" description="Buat akun siswa, guru, atau admin."/><DashboardPanel title="Informasi akun"><AdminUserForm action={createAdminUserAction} levels={levels} classes={classes} subjects={subjects}/></DashboardPanel></div>;
}

import Link from "next/link";
import { notFound } from "next/navigation";
import { setUserDisabled, manageAssignment } from "@/app/admin/pengguna/actions";
import { updateAdminUserAction } from "@/app/actions";
import { AdminUserForm } from "@/components/admin-user-form";
import { PageIntro } from "@/components/page-intro";
import { requireAdmin } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export default async function EditAdminUserPage({ params }: { params: Promise<{ id: string }> }) {
  const admin=await requireAdmin();
  const { id } = await params;
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id)) notFound();
  const [user, levels, classes] = await Promise.all([
    prisma.user.findUnique({ where: { id }, select: { id: true, name: true, email: true, role: true, educationLevelId: true, classId: true, disabledAt:true } }),
    prisma.educationLevel.findMany({ orderBy: { sortOrder: "asc" }, select: { id: true, name: true } }),
    prisma.class.findMany({ include: { educationLevel: { select: { name: true } } }, orderBy: [{ educationLevel: { sortOrder: "asc" } }, { sortOrder: "asc" }] }),
  ]);
  if (!user) notFound();
  const assignments=user.role==="TEACHER"?await prisma.teacherAssignment.findMany({where:{teacherId:user.id},include:{student:{select:{id:true,name:true}}}}):[];
  const students=user.role==="TEACHER"?await prisma.user.findMany({where:{role:"STUDENT",disabledAt:null},select:{id:true,name:true,email:true},take:250,orderBy:{name:"asc"}}):[];
  return <>
    <PageIntro eyebrow="Manajemen pengguna" title="Edit pengguna" description={`Perbarui profil, peran, jenjang, atau kelas untuk ${user.name}.`} crumbs={[{ label: "Pengguna", href: "/admin?tab=users" }, { label: "Edit pengguna" }]} />
    <section className="content-section"><div className="admin-content"><section className="admin-panel">
      <AdminUserForm action={updateAdminUserAction} levels={levels} classes={classes} user={user} />
      {admin.id!==user.id&&<form action={setUserDisabled} className="mt-6"><input type="hidden" name="id" value={id}/><input type="hidden" name="disabled" value={user.disabledAt?"false":"true"}/><button className={user.disabledAt?"btn btn-primary":"btn btn-outline-danger"}>{user.disabledAt?"Aktifkan akun":"Nonaktifkan akun"}</button></form>}
      {user.role==="TEACHER"&&<section className="mt-9"><h2 className="text-xl font-bold">Siswa bimbingan</h2><p className="my-3 text-sm text-slate-500">Guru hanya dapat melihat perkembangan siswa yang ditugaskan.</p><form action={manageAssignment} className="form-grid"><input type="hidden" name="teacherId" value={id}/><label className="field"><span>Siswa</span><select className="form-select" name="studentId" required>{students.map(s=><option value={s.id} key={s.id}>{s.name} · {s.email}</option>)}</select></label><button className="btn btn-primary w-fit">Tambahkan</button></form>{assignments.map(a=><form key={a.studentId} action={manageAssignment} className="mt-3 flex justify-between gap-2"><input type="hidden" name="teacherId" value={id}/><input type="hidden" name="studentId" value={a.studentId}/><input type="hidden" name="remove" value="1"/><span>{a.student.name}</span><button className="btn btn-outline-danger btn-sm">Hapus penugasan</button></form>)}</section>}
      <Link className="btn btn-outline-secondary w-fit" href="/admin?tab=users">Kembali ke pengguna</Link>
    </section></div></section>
  </>;
}

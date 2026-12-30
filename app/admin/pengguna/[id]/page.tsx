import {MutationForm} from "@/components/mutation-form";
import {SubmitButton} from "@/components/submit-button";

import { notFound } from "next/navigation";
import { setUserDisabled, manageAssignment } from "@/app/admin/pengguna/actions";
import { updateAdminUserAction,deleteUserAction } from "@/app/actions";
import { AdminUserForm } from "@/components/admin-user-form";
import {DashboardHeading,DashboardPanel} from "@/components/dashboard-ui";
import {BackLink,StatusBadge} from "@/components/workspace-controls";
import {ConfirmSubmit} from "@/components/confirm-submit";
import { requireAdmin } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export default async function EditAdminUserPage({ params }: { params: Promise<{ id: string }> }) {
  const admin=await requireAdmin();
  const { id } = await params;
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id)) notFound();
  const [user, levels, classes, subjects] = await Promise.all([
    prisma.user.findUnique({ where: { id }, select: { id: true, name: true, email: true, role: true, educationLevelId: true, classId: true, disabledAt:true,teacherAllCurriculum:true,teacherCurriculum:{select:{subjectId:true}} } }),
    prisma.educationLevel.findMany({ orderBy: { sortOrder: "asc" }, select: { id: true, name: true } }),
    prisma.class.findMany({ include: { educationLevel: { select: { name: true } } }, orderBy: [{ educationLevel: { sortOrder: "asc" } }, { sortOrder: "asc" }] }),
    prisma.subject.findMany({select:{id:true,name:true,educationLevel:{select:{name:true}},class:{select:{name:true}}},orderBy:[{educationLevel:{sortOrder:"asc"}},{class:{sortOrder:"asc"}},{name:"asc"}]}),
  ]);
  if (!user) notFound();
  const assignments=user.role==="TEACHER"?await prisma.teacherAssignment.findMany({where:{teacherId:user.id},include:{student:{select:{id:true,name:true}}}}):[];
  const students=user.role==="TEACHER"?await prisma.user.findMany({where:{role:"STUDENT",disabledAt:null},select:{id:true,name:true,email:true},take:250,orderBy:{name:"asc"}}):[];
  return <div className="dashboard-page max-w-4xl"><BackLink href="/admin/pengguna">Pengguna</BackLink><DashboardHeading title="Edit pengguna" description={user.name} actions={<StatusBadge status={user.disabledAt?"DISABLED":"ACTIVE"}/>}/>
    <DashboardPanel title="Informasi akun"><AdminUserForm action={updateAdminUserAction} levels={levels} classes={classes} subjects={subjects} user={user}/></DashboardPanel>
    {user.role==="TEACHER"&&<DashboardPanel title="Siswa bimbingan" description="Hubungkan siswa dengan guru agar guru dapat melihat perkembangan belajar." className="mt-4">
      {students.filter(s=>!assignments.some(a=>a.studentId===s.id)).length?<MutationForm action={manageAssignment} className="workspace-filter"><input type="hidden" name="teacherId" value={id}/><label><span className="form-label">Siswa</span><select className="form-select" name="studentId" required defaultValue=""><option value="">Pilih siswa</option>{students.filter(s=>!assignments.some(a=>a.studentId===s.id)).map(s=><option value={s.id} key={s.id}>{s.name} · {s.email}</option>)}</select></label><div className="workspace-filter-actions"><SubmitButton className="btn btn-primary" pendingText="Menambahkan…">Tambahkan</SubmitButton></div></MutationForm>:<p className="text-sm text-slate-500 mb-3">Tidak ada siswa aktif lain yang dapat ditambahkan.</p>}
      {assignments.length?<div className="dashboard-list">{assignments.map(a=><div key={a.studentId} className="dashboard-list-row"><span className="min-w-0">{a.student.name}</span><ConfirmSubmit action={manageAssignment} fields={{teacherId:id,studentId:a.studentId,remove:"1"}} title="Hapus penugasan?" label="Lepaskan" description="Siswa tidak lagi menjadi siswa bimbingan guru ini dan akan dilepas dari kelas bimbingannya."/></div>)}</div>:<p className="text-sm text-slate-500">Belum ada siswa bimbingan.</p>}
    </DashboardPanel>}
    {admin.id!==id&&<DashboardPanel title="Status akun" className="mt-4"><p className="text-sm text-slate-600 mb-3">{user.disabledAt?"Akun nonaktif tidak dapat masuk.":"Menonaktifkan akun juga mengakhiri sesi login yang masih aktif."}</p><ConfirmSubmit action={setUserDisabled} fields={{id,disabled:user.disabledAt?"false":"true"}} title={user.disabledAt?"Aktifkan akun?":"Nonaktifkan akun?"} label={user.disabledAt?"Aktifkan akun":"Nonaktifkan akun"} description={user.disabledAt?"Pengguna dapat masuk kembali.":"Pengguna tidak dapat masuk hingga akun diaktifkan kembali."} className={user.disabledAt?"btn btn-primary":"btn btn-outline-danger"}/><hr className="my-4"/><details><summary className="text-sm text-danger cursor-pointer">Hapus akun permanen</summary><p className="text-sm text-slate-600 my-3">Gunakan nonaktifkan akun jika data masih perlu disimpan. Penghapusan tidak dapat dibatalkan.</p><ConfirmSubmit action={deleteUserAction} fields={{id}} title="Hapus akun permanen?" label="Hapus akun" description="Akun dan data terkait dapat terhapus permanen. Tindakan ini tidak dapat dibatalkan."/></details></DashboardPanel>}
  </div>;
}

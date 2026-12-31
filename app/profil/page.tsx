import {FormModal} from "@/components/form-modal";
import {ConfirmSubmit} from "@/components/confirm-submit";
import {MutationForm} from "@/components/mutation-form";
import { requireUser,currentSessionHash } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import Image from "next/image";
import { SubmitButton } from "@/components/submit-button";
import { updateProfile,changePassword,sendVerification,updateAvatar,removeAvatar,revokeSessions } from "@/app/account-actions";
import { emailConfigured } from "@/lib/account-email";
import {dateWib} from "@/lib/guided-learning";
import { DashboardHeading,DashboardPanel } from "@/components/dashboard-ui";

export default async function Profile({searchParams}:{searchParams:Promise<{message?:string;error?:string}>}){
  const session=await requireUser();
  const student=session.role==="STUDENT";
  const current=await currentSessionHash();
  const sessions=await prisma.authSession.findMany({where:{userId:session.id,expiresAt:{gt:new Date()}},select:{tokenHash:true,createdAt:true,expiresAt:true,deviceLabel:true},orderBy:{createdAt:"desc"},take:100});
  const [user,levels,classes,p]=await Promise.all([
    prisma.user.findUniqueOrThrow({where:{id:session.id}}),
    student?prisma.educationLevel.findMany({orderBy:{sortOrder:"asc"}}):[],
    student?prisma.class.findMany({include:{educationLevel:true},orderBy:{sortOrder:"asc"}}):[],
    searchParams,
  ]);
  return <div className="dashboard-page">
    <DashboardHeading title="Profil saya" description="Kelola informasi pribadi dan keamanan akun."/>
    {(p.message||p.error)&&<p role="status" className={`alert ${p.error?"alert-danger":"alert-success"}`}>{p.error||p.message}</p>}
    <div className="dashboard-split">
      <DashboardPanel title="Informasi pribadi">
        <div className="flex flex-wrap items-center gap-4 mb-5 border-b pb-4">
          {session.avatar?<Image unoptimized src={"/api/profile/avatar?v="+session.avatar.updatedAt.getTime()} alt="Foto profil" width={64} height={64} className="size-16 rounded-full object-cover"/>:<div className="grid size-16 place-items-center rounded-full bg-teal-50 font-semibold text-teal-800 text-xl" aria-label="Inisial profil">{session.name.trim().slice(0,1).toUpperCase()}</div>}
          <div className="min-w-0 flex-1">
            <MutationForm action={updateAvatar} className="flex flex-wrap items-end gap-2"><label className="min-w-0 flex-1"><span className="form-label">Foto profil</span><input className="form-control" type="file" name="avatar" accept="image/png,image/jpeg,image/webp" required/><small className="text-xs text-slate-500">Opsional, hanya terlihat oleh akunmu. Maks. 500 KB.</small></label><SubmitButton className="btn btn-outline-primary btn-sm">Unggah</SubmitButton></MutationForm>
            {session.avatar&&<div className="mt-2"><ConfirmSubmit action={removeAvatar} fields={{}} title="Hapus foto profil?" label="Hapus foto" description="Foto akan dihapus dan diganti dengan inisial nama."/></div>}
          </div>
        </div>
        <MutationForm action={updateProfile} className="form-grid">
          <div className="field field-wide"><label htmlFor="name">Nama</label><input className="form-control" id="name" name="name" defaultValue={user.name} required/></div>
          <div className="field field-wide"><span>Email</span><p className="break-all text-sm text-slate-600">{user.email}</p><p className="text-xs text-slate-500">{user.emailVerifiedAt?"Email terverifikasi":"Email belum terverifikasi"}</p></div>
          {student?<><div className="field"><label htmlFor="level">Jenjang</label><select className="form-select" id="level" name="educationLevelId" defaultValue={user.educationLevelId??""}><option value="">Pilih jenjang</option>{levels.map(l=><option key={l.id} value={l.id}>{l.name}</option>)}</select></div>
            <div className="field"><label htmlFor="class">Kelas</label><select className="form-select" id="class" name="classId" defaultValue={user.classId??""}><option value="">Pilih kelas</option>{classes.map(c=><option key={c.id} value={c.id}>{c.educationLevel.name} · {c.name}</option>)}</select></div>
            <div className="field field-wide"><label htmlFor="goal">Target soal per hari</label><input className="form-control" id="goal" name="dailyGoal" type="number" min="5" max="200" defaultValue={user.dailyGoal} required/></div></>:null}
          <SubmitButton className="btn btn-primary w-fit" pendingText="Menyimpan…">Simpan profil</SubmitButton>
        </MutationForm>
        {!user.emailVerifiedAt&&emailConfigured()&&<MutationForm action={sendVerification}><SubmitButton className="btn btn-outline-primary btn-sm mt-4" pendingText="Mengirim…">Kirim tautan verifikasi</SubmitButton></MutationForm>}
      </DashboardPanel>
      <DashboardPanel title="Keamanan akun">
        <FormModal title="Ubah kata sandi" trigger="Ubah kata sandi" action={changePassword} submitLabel="Ubah kata sandi" pendingLabel="Memperbarui…"><div className="space-y-3">
          <div className="field field-wide"><label htmlFor="current">Kata sandi lama</label><input className="form-control" id="current" name="current" type="password" autoComplete="current-password" required/></div>
          <div className="field field-wide"><label htmlFor="password">Kata sandi baru</label><input className="form-control" id="password" name="password" type="password" minLength={8} maxLength={72} autoComplete="new-password" required/></div>
          </div></FormModal><p className="mt-4 text-xs text-slate-500">Perubahan kata sandi mengeluarkan semua sesi lama.</p>
      </DashboardPanel>
    </div><DashboardPanel title="Sesi login aktif" description="Kelola sesi perangkat yang masih terhubung. Perangkat lama mungkin belum memiliki informasi browser." className="mt-4" action={sessions.some(s=>s.tokenHash!==current)&&<ConfirmSubmit action={revokeSessions} fields={{session:"others"}} label="Keluarkan semua sesi lain" title="Keluarkan sesi lain?" description="Perangkat lain harus masuk kembali. Sesi ini tetap aktif."/>}><div className="dashboard-list">{sessions.map(s=><div key={s.tokenHash} className="dashboard-list-row flex-wrap"><div><strong>{s.deviceLabel??"Perangkat tidak diketahui"}</strong><p className="text-xs text-slate-500">Masuk: {dateWib(s.createdAt)} · Berakhir: {dateWib(s.expiresAt)}</p></div>{s.tokenHash===current?<span className="badge text-bg-success">Sesi ini</span>:<ConfirmSubmit action={revokeSessions} fields={{session:s.tokenHash}} title="Keluarkan sesi ini?" description="Perangkat tersebut harus masuk kembali." label="Keluarkan"/>}</div>)}</div></DashboardPanel>
  </div>;
}

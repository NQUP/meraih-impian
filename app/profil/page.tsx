import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { updateProfile,changePassword,sendVerification } from "@/app/account-actions";
import { emailConfigured } from "@/lib/account-email";
import { DashboardHeading,DashboardPanel } from "@/components/dashboard-ui";

export default async function Profile({searchParams}:{searchParams:Promise<{message?:string;error?:string}>}){
  const session=await requireUser();
  const student=session.role==="STUDENT";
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
        <form action={updateProfile} className="form-grid">
          <div className="field field-wide"><label htmlFor="name">Nama</label><input className="form-control" id="name" name="name" defaultValue={user.name} required/></div>
          <div className="field field-wide"><span>Email</span><p className="break-all text-sm text-slate-600">{user.email}</p><p className="text-xs text-slate-500">{user.emailVerifiedAt?"Email terverifikasi":"Email belum terverifikasi"}</p></div>
          {student?<><div className="field"><label htmlFor="level">Jenjang</label><select className="form-select" id="level" name="educationLevelId" defaultValue={user.educationLevelId??""}><option value="">Pilih jenjang</option>{levels.map(l=><option key={l.id} value={l.id}>{l.name}</option>)}</select></div>
            <div className="field"><label htmlFor="class">Kelas</label><select className="form-select" id="class" name="classId" defaultValue={user.classId??""}><option value="">Pilih kelas</option>{classes.map(c=><option key={c.id} value={c.id}>{c.educationLevel.name} · {c.name}</option>)}</select></div>
            <div className="field field-wide"><label htmlFor="goal">Target soal per hari</label><input className="form-control" id="goal" name="dailyGoal" type="number" min="5" max="200" defaultValue={user.dailyGoal} required/></div></>:null}
          <button className="btn btn-primary w-fit">Simpan profil</button>
        </form>
        {!user.emailVerifiedAt&&emailConfigured()&&<form action={sendVerification}><button className="btn btn-outline-primary btn-sm mt-4">Kirim tautan verifikasi</button></form>}
      </DashboardPanel>
      <DashboardPanel title="Keamanan akun">
        <form action={changePassword} className="form-grid">
          <div className="field field-wide"><label htmlFor="current">Kata sandi lama</label><input className="form-control" id="current" name="current" type="password" autoComplete="current-password" required/></div>
          <div className="field field-wide"><label htmlFor="password">Kata sandi baru</label><input className="form-control" id="password" name="password" type="password" minLength={8} maxLength={72} autoComplete="new-password" required/></div>
          <button className="btn btn-primary w-fit">Ubah kata sandi</button>
        </form><p className="mt-4 text-xs text-slate-500">Perubahan kata sandi mengeluarkan semua sesi lama.</p>
      </DashboardPanel>
    </div>
  </div>;
}

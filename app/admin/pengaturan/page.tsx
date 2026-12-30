import {FormModal} from "@/components/form-modal";
import {MutationForm} from "@/components/mutation-form";
import {requireAdmin} from "@/lib/auth";
import {prisma} from "@/lib/prisma";
import {DashboardHeading,DashboardPanel} from "@/components/dashboard-ui";
import {Feedback} from "@/components/workspace-controls";
import {SubmitButton} from "@/components/submit-button";
import {saveSiteSettings,sendAnnouncement} from "./actions";
export default async function Settings({searchParams}:{searchParams:Promise<{error?:string;success?:string;message?:string}>}){
 await requireAdmin();const [settings,p]=await Promise.all([prisma.siteSetting.findUnique({where:{id:"main"}}),searchParams]);
 return <div className="dashboard-page max-w-4xl"><DashboardHeading title="Pengaturan website" description="Kelola informasi publik dan pengumuman pengguna."/><Feedback error={p.error} message={p.message||(p.success?"Pengaturan tersimpan.":undefined)}/>
 <DashboardPanel title="Informasi website"><MutationForm className="space-y-3" action={saveSiteSettings}><label className="block"><span className="form-label">Pengumuman publik (opsional)</span><textarea className="form-control" name="announcement" maxLength={240} defaultValue={settings?.announcement??""}/></label><label className="block"><span className="form-label">Email bantuan publik</span><input className="form-control" name="supportEmail" type="email" defaultValue={settings?.supportEmail??""}/></label><SubmitButton>Simpan pengaturan</SubmitButton></MutationForm></DashboardPanel>
 <DashboardPanel title="Kirim notifikasi" description="Kirim pengumuman ke kotak notifikasi akun aktif, bukan email." className="mt-4"><FormModal title="Buat pengumuman" trigger="Buat pengumuman" action={sendAnnouncement} submitLabel="Kirim notifikasi" pendingLabel="Mengirim…"><div className="space-y-3"><label className="block"><span className="form-label">Penerima</span><select className="form-select" name="audience" required><option value="">Pilih penerima</option><option value="TEACHER">Semua guru aktif</option><option value="STUDENT">Semua siswa aktif</option><option value="ALL">Semua guru dan siswa aktif</option></select></label><label className="block"><span className="form-label">Judul</span><input className="form-control" name="title" required minLength={3} maxLength={160}/></label><label className="block"><span className="form-label">Isi pengumuman</span><textarea className="form-control" name="body" minLength={5} maxLength={500} required rows={3}/></label><label className="flex gap-2 items-start text-sm"><input type="checkbox" name="confirm" value="yes" required className="form-check-input"/>Saya sudah memeriksa isi dan penerima pengumuman.</label></div></FormModal></DashboardPanel></div>;
}

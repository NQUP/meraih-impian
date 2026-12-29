import { requireAdmin } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { saveSiteSettings } from "./actions";
export default async function Settings({searchParams}:{searchParams:Promise<{error?:string;success?:string}>}){
 await requireAdmin();const [settings,p]=await Promise.all([prisma.siteSetting.findUnique({where:{id:"main"}}),searchParams]);
 return <div className="mx-auto max-w-4xl px-6 py-9"><h1 className="text-3xl font-bold">Pengaturan website</h1><p className="mt-2 text-slate-500">Atur pengumuman dan kontak bantuan yang tampil ke pengunjung.</p>{(p.error||p.success)&&<p className="mt-5 rounded-lg bg-indigo-50 p-4 text-indigo-800">{p.error||"Pengaturan tersimpan."}</p>}<section className="admin-panel editor-panel mt-6"><form className="form-grid" action={saveSiteSettings}><div className="field field-wide"><label htmlFor="announcement">Pengumuman (opsional)</label><textarea className="form-control" id="announcement" name="announcement" maxLength={240} defaultValue={settings?.announcement??""}/></div><div className="field field-wide"><label htmlFor="email">Email bantuan publik</label><input className="form-control" id="email" name="supportEmail" type="email" defaultValue={settings?.supportEmail??""}/></div><button className="btn btn-primary w-fit">Simpan pengaturan</button></form></section></div>
}

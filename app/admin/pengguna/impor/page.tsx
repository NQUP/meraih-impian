import {requireAdmin} from "@/lib/auth";
import {BackLink} from "@/components/workspace-controls";
import {DashboardHeading,DashboardPanel} from "@/components/dashboard-ui";
import {FormModal} from "@/components/form-modal";
import {importUsers} from "./actions";
const cards=[
 {mode:"users",title:"Akun pengguna",info:"Maksimal 30 akun setiap file. Isi role TEACHER atau STUDENT, password unik minimal 12 karakter per akun. Jenjang/kelas opsional, khusus siswa. Guru baru belum mendapatkan akses mata pelajaran."},
 {mode:"assignments",title:"Penugasan siswa bimbingan",info:"Maksimal 200 pasangan email guru dan siswa aktif. Penugasan yang sudah ada tidak digandakan."},
 {mode:"curriculum",title:"Penugasan mata pelajaran guru",info:"Maksimal 200 baris. Nama jenjang, kelas dan mata pelajaran harus sama persis dengan Data master. Kosongkan kelas untuk pelajaran Umum. Akses penuh guru tidak diubah."}
] as const;
export default async function ImportPage(){
 await requireAdmin();
 return <div className="dashboard-page max-w-4xl"><BackLink href="/admin/pengguna">Pengguna</BackLink><DashboardHeading title="Impor pengguna dan penugasan" description="Gunakan template Excel atau CSV. Semua baris divalidasi; jika satu baris gagal, tidak ada perubahan sebagian."/>
 <div className="space-y-4">{cards.map(c=><DashboardPanel key={c.mode} title={c.title} description={c.info}><div className="flex flex-wrap gap-2"><a className="btn btn-outline-primary btn-sm" href={"/api/admin/user-template?format=xlsx&mode="+c.mode}>Unduh Excel</a><a className="btn btn-outline-secondary btn-sm" href={"/api/admin/user-template?format=csv&mode="+c.mode}>Unduh CSV</a><FormModal title={"Impor "+c.title.toLowerCase()} trigger="Pilih file impor" action={importUsers} submitLabel="Impor data" pendingLabel="Mengimpor…"><input type="hidden" name="mode" value={c.mode}/><p className="text-sm text-slate-600">{c.info}</p><label><span className="form-label">File XLSX atau CSV (maks. 500 KB)</span><input className="form-control" type="file" name="file" accept=".xlsx,.csv" required/></label>{c.mode==="users"&&<p className="alert alert-warning mb-0 text-sm">File memuat kata sandi awal. Jangan dibagikan atau disimpan di repository. Hapus file setelah proses selesai dan minta pengguna mengganti kata sandi.</p>}<label className="flex items-start gap-2 text-sm"><input className="form-check-input" name="confirm" type="checkbox" value="yes" required/>Saya sudah memeriksa semua baris dan siap mengimpor.</label></FormModal></div></DashboardPanel>)}</div></div>;
}

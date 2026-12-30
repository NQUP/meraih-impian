import {SubmitButton} from "@/components/submit-button";
import {FilterForm} from "@/components/filter-form";
import Link from "next/link";
import {requireAdmin} from "@/lib/auth";
import {prisma} from "@/lib/prisma";
import {packageOptionsSchema,previewBulkPackages,PACKAGE_BATCH_LIMIT} from "@/lib/bulk-packages";
import {DashboardHeading,DashboardPanel} from "@/components/dashboard-ui";
import {BackLink} from "@/components/workspace-controls";
import {BulkPackageForm} from "@/components/bulk-package-form";

export default async function BulkPackagesPage({searchParams}:{searchParams:Promise<{level?:string;size?:string}>}){
 await requireAdmin();
 const p=await searchParams,parsed=packageOptionsSchema.safeParse({level:p.level??"",size:p.size??20});
 const options=parsed.success?parsed.data:{level:"",size:20};
 const [levels,preview]=await Promise.all([prisma.educationLevel.findMany({select:{id:true,name:true},orderBy:{sortOrder:"asc"}}),previewBulkPackages(prisma,options)]);
 return <div className="dashboard-page max-w-5xl"><BackLink href="/admin/paket">Daftar paket</BackLink><DashboardHeading title="Buat paket massal" description="Susun paket latihan gratis dari soal yang sudah diterbitkan, tanpa memilih soal satu per satu."/>
 <DashboardPanel title="Pengaturan paket"><FilterForm action="" className="workspace-filter !mb-0">
 <label><span className="form-label">Jenjang pendidikan</span><select className="form-select" name="level" defaultValue={options.level}><option value="">Semua jenjang</option>{levels.map(l=><option key={l.id} value={l.id}>{l.name}</option>)}</select></label>
 <label><span className="form-label">Maksimal soal per paket</span><select className="form-select" name="size" defaultValue={options.size}>{[5,10,20,30,50].map(n=><option key={n} value={n}>{n} soal</option>)}</select></label>
 <div className="workspace-filter-actions"><SubmitButton className="btn btn-outline-primary" pendingText="Memuat hasil…">Tampilkan pratinjau</SubmitButton></div></FilterForm><p className="mt-3 text-sm text-slate-600">Soal dikelompokkan berdasarkan pelajaran, topik, semester, dan kurikulum. Sisa soal tetap menjadi paket meskipun jumlahnya lebih sedikit. Paket lama tidak diubah. Soal yang terkait tryout aktif atau mendatang tidak disertakan.</p></DashboardPanel>
 {preview.remaining&&<p className="alert alert-info mt-3">Maksimal {PACKAGE_BATCH_LIMIT} paket dalam satu proses. Kembali ke halaman ini setelah menyimpan untuk memproses sisanya.</p>}
 {preview.invalid>0&&<p className="alert alert-warning mt-3">{preview.invalid} soal dilewati karena topiknya tidak sesuai mata pelajaran. Perbaiki data soal terlebih dahulu.</p>}
 <BulkPackageForm key={preview.rows.map(r=>r.key).join("")+JSON.stringify(options)} options={options} total={preview.total} rows={preview.rows.map(p=>({key:p.key,kind:p.kind,title:p.title,label:p.label,count:p.questions.length,codes:p.questions.map(q=>q.code),quizId:p.quizId}))}/>
 <p className="text-sm text-slate-500 mt-3">Belum ada soal yang diterbitkan? <Link href="/admin/review" className="font-semibold text-teal-800">Periksa antrean review</Link>.</p></div>;
}

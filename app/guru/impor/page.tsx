import Link from "next/link";
import { redirect } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { ImportQuestionForm } from "@/components/import-question-form";
import { importTeacherQuestions } from "./actions";

export default async function TeacherImportPage({searchParams}:{searchParams:Promise<{error?:string;success?:string;page?:string}>}){
 const teacher=await requireUser();
 if(teacher.role!=="TEACHER")redirect("/dashboard");
 const p=await searchParams;
 const raw=Number(p.page??1);
 const page=Number.isSafeInteger(raw)&&raw>0?Math.min(raw,10000):1;
 const historyWhere={actorId:teacher.id,action:"QUESTION_IMPORT"};
 const [subjects,topics,history,total]=await Promise.all([
  prisma.subject.findMany({include:{educationLevel:true,class:true},orderBy:[{educationLevel:{sortOrder:"asc"}},{class:{sortOrder:"asc"}},{name:"asc"}]}),
  prisma.topic.findMany({select:{id:true,subjectId:true,name:true},orderBy:{name:"asc"}}),
  prisma.auditLog.findMany({where:historyWhere,orderBy:{createdAt:"desc"},skip:(page-1)*20,take:20,select:{id:true,resourceId:true,createdAt:true}}),
  prisma.auditLog.count({where:historyWhere})
 ]);
 return <div className="mx-auto max-w-6xl px-5 py-8 sm:px-7">
  <div className="flex flex-wrap items-center justify-between gap-3"><div><h1 className="text-3xl font-bold tracking-tight">Impor soal</h1><p className="mt-2 text-sm text-slate-600">Tambahkan soal dalam jumlah banyak dari Excel atau CSV untuk ditinjau admin.</p></div><Link href="/guru/soal" className="btn btn-outline-primary">Manajemen soal</Link></div>
  {p.error&&<p role="alert" className="alert alert-danger mt-5">{p.error}</p>}
  {p.success&&<p role="status" className="alert alert-success mt-5">{p.success} soal berhasil diimpor dan dikirim untuk review.</p>}
  <div className="mt-6 grid gap-5 lg:grid-cols-[minmax(220px,1fr)_minmax(0,2fr)]">
   <aside className="mi-workspace-card self-start p-5">
    <span className="grid size-12 place-items-center rounded-xl bg-teal-50 text-2xl text-teal-800"><i className="fa-solid fa-file-excel" aria-hidden="true"/></span>
    <h2 className="mt-4 text-lg font-bold">Template soal</h2>
    <p className="mt-2 text-sm leading-6 text-slate-600">Gunakan template agar kolom dan format sesuai. Satu unggahan untuk satu mata pelajaran dan topik.</p>
    <div className="mt-4 grid gap-2"><a href="/api/guru/import-template?format=xlsx" className="btn btn-primary"><i className="fa-solid fa-download mr-2" aria-hidden="true"/>Unduh template Excel</a><a href="/api/guru/import-template?format=csv" className="btn btn-outline-primary">Unduh template CSV</a></div>
    <div className="mt-5 border-t border-slate-200 pt-4 text-sm text-slate-600"><p className="font-semibold text-slate-800">Panduan</p><ol className="mt-2 list-decimal space-y-2 pl-5"><li>Isi kode, pertanyaan, tipe soal, opsi sesuai tipe, kunci, dan pembahasan.</li><li>Pilih jenjang, kelas, pelajaran, dan topik.</li><li>Validasi file, periksa preview, lalu konfirmasi.</li></ol><p className="mt-3">Isi kesulitan dengan angka 1, 2, atau 3. Semester dan kurikulum boleh kosong.</p></div>
   </aside>
   <section className="mi-workspace-card min-w-0 p-5 sm:p-6"><h2 className="mb-5 text-xl font-bold">Unggah file soal</h2><ImportQuestionForm subjects={subjects.map(s=>({id:s.id,name:s.name,levelId:s.educationLevelId,levelName:s.educationLevel.name,classId:s.classId,className:s.class?.name??null}))} topics={topics} action={importTeacherQuestions} previewUrl="/api/guru/import-preview"/></section>
  </div>
  <section className="mi-workspace-card mt-6 p-5 sm:p-6"><div className="flex flex-wrap justify-between gap-2"><div><h2 className="text-lg font-bold">Riwayat impor</h2><p className="mt-1 text-sm text-slate-600">Daftar unggahan yang berhasil kamu kirim. Akun guru lain tidak ditampilkan.</p></div><span className="badge text-bg-light self-start">{total} impor</span></div>
   {history.length?<div className="mt-4 overflow-x-auto"><table className="table align-middle mb-0"><thead><tr><th scope="col">Waktu (WIB)</th><th scope="col">Jumlah soal</th><th scope="col">Hasil impor</th></tr></thead><tbody>{history.map(h=><tr key={h.id}><td>{h.createdAt.toLocaleString("id-ID",{timeZone:"Asia/Jakarta",dateStyle:"medium",timeStyle:"short"})}</td><td>{Number.isSafeInteger(Number(h.resourceId))?Number(h.resourceId):"—"}</td><td><span className="badge text-bg-success">Berhasil dikirim</span></td></tr>)}</tbody></table></div>:<p className="mt-4 rounded-lg bg-slate-50 p-4 text-sm text-slate-600">Belum ada riwayat impor.</p>}
   <nav className="mt-4 flex flex-wrap justify-between gap-3">{page>1&&<Link className="btn btn-outline-secondary btn-sm" href={"/guru/impor?page="+(page-1)}>Sebelumnya</Link>}{page*20<total&&<Link className="btn btn-outline-secondary btn-sm" href={"/guru/impor?page="+(page+1)}>Berikutnya</Link>}</nav>
  </section>
 </div>;
}

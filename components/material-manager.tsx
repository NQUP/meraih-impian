import {getCurriculumScope,curriculumContentWhere,permitsSubject} from "@/lib/teacher-curriculum";
import {MutationForm} from "@/components/mutation-form";
import {FilterForm} from "@/components/filter-form";
import Link from "next/link";
import { notFound } from "next/navigation";
import { z } from "zod";
import { MathText } from "@/components/math-text";
import { DashboardHeading,DashboardPanel,DashboardEmpty } from "./dashboard-ui";
import { BackLink,Feedback,PageNav,StatusBadge } from "./workspace-controls";
import { SubmitButton } from "./submit-button";
import { saveMaterial } from "@/app/materi-actions";
import { prisma } from "@/lib/prisma";

type Params = { baru?:string; status?:string; edit?: string; q?: string; page?: string; message?: string; error?: string };
const statusLabel = { DRAFT: "Draf / perlu revisi", REVIEW: "Menunggu review", PUBLISHED: "Terbit" };

export async function MaterialManager({ userId, teacher, params }: { userId: string; teacher: boolean; params: Params }) {
  const path = teacher ? "/guru/materi" : "/admin/materi";
  const q = typeof params.q === "string" ? params.q.trim().slice(0, 100) : "";
  const rawPage = Number(params.page ?? 1);
  const requested = Number.isSafeInteger(rawPage) && rawPage > 0 ? Math.min(rawPage,1000):1;
  const scope=await getCurriculumScope(prisma,{id:userId,role:teacher?"TEACHER":"ADMIN"});
  const owner = teacher ? { authorId:userId }: {};
  const topicContext = { subject:{ include:{educationLevel:true,class:true} } } as const;
  const status=z.enum(["DRAFT","REVIEW","PUBLISHED"]).safeParse(params.status);
  if(!params.edit&&params.baru!=="1"){
    const where={...owner,...(status.success?{status:status.data}:{}),...(q?{OR:[{title:{contains:q,mode:"insensitive" as const}},{topic:{name:{contains:q,mode:"insensitive" as const}}},{topic:{subject:{name:{contains:q,mode:"insensitive" as const}}}}]}:{})};
    const total=await prisma.learningMaterial.count({where}),page=Math.min(requested,Math.max(1,Math.ceil(total/20)));
    const materials=await prisma.learningMaterial.findMany({where,include:{topic:{include:topicContext}},orderBy:[{updatedAt:"desc"},{id:"desc"}],take:20,skip:(page-1)*20});
    return <div className="dashboard-page"><DashboardHeading title="Materi pembelajaran" description={teacher?"Tulis materi dan pantau status review admin.":"Kelola modul pembelajaran gratis per topik."} actions={<Link className="btn btn-primary btn-sm" href={path+"?baru=1"}>+ Materi baru</Link>}/><Feedback error={params.error} message={params.message}/>
    <section className="dashboard-panel"><FilterForm action="" className="workspace-filter"><label className="workspace-filter-search"><span className="form-label">Cari materi</span><input className="form-control" name="q" placeholder="Judul, topik atau pelajaran" defaultValue={q}/></label><label><span className="form-label">Status</span><select className="form-select" name="status" defaultValue={status.success?status.data:""}><option value="">Semua status</option>{Object.entries(statusLabel).map(([v,l])=><option key={v} value={v}>{l}</option>)}</select></label><div className="workspace-filter-actions"><SubmitButton className="btn btn-primary" pendingText="Memuat hasil…">Filter</SubmitButton>{(q||status.success)&&<Link className="btn btn-outline-secondary" href={path}>Reset</Link>}</div></FilterForm>
    {materials.length?<div className="overflow-x-auto"><table className="table workspace-list-table table-hover align-middle mb-0 text-sm"><thead><tr><th>Materi</th><th>Topik</th><th>Status</th><th>Aksi</th></tr></thead><tbody>{materials.map(m=><tr key={m.id}><td data-label="Materi" className="min-w-[170px]"><strong>{m.title}</strong><p className="text-xs text-slate-500 mt-1">{m.topic.subject.educationLevel.name} · {m.topic.subject.class?.name??"Umum"} · {m.topic.subject.name}</p></td><td data-label="Topik">{m.topic.name}</td><td data-label="Status"><StatusBadge status={m.status}/></td><td data-label="Aksi"><Link className="btn btn-outline-primary btn-sm" href={path+"?edit="+m.id}>{teacher&&m.status==="PUBLISHED"?"Detail":"Edit"}</Link></td></tr>)}</tbody></table></div>:<DashboardEmpty title={q||status.success?"Materi tidak ditemukan":"Belum ada materi"} action={<Link className="btn btn-outline-primary btn-sm" href={path+(q||status.success?"":"?baru=1")}>{q||status.success?"Hapus filter":"Tulis materi"}</Link>}/>}
    <PageNav page={page} total={total} limit={20} href={n=>path+"?"+new URLSearchParams({q,status:status.success?status.data:"",page:String(n)})}/>
    </section></div>;
  }
  const selected=z.string().uuid().safeParse(params.edit).success?await prisma.learningMaterial.findFirst({where:{id:params.edit,...owner},include:{topic:{include:topicContext}}}):null;
  if(params.edit&&!selected)notFound();
  const readonly=teacher&&selected&&(selected.status==="PUBLISHED"||!permitsSubject(scope,selected.topic.subjectId));
  const available=readonly?[]:await prisma.topic.findMany({where:{material:null,...curriculumContentWhere(scope)},include:topicContext,orderBy:[{subject:{name:"asc"}},{name:"asc"}]});
  const topics=selected?[selected.topic,...available]:available;
  return <div className="dashboard-page max-w-4xl"><BackLink href={path}>Daftar materi</BackLink><DashboardHeading title={selected?(readonly?"Detail materi":"Edit materi"):"Tulis materi baru"} description={selected?.title??"Isi materi dan contoh soal untuk satu topik."}/><Feedback error={params.error} message={params.message}/>
      <DashboardPanel title="Detail materi">
        {selected?.reviewNote && <p className="alert alert-warning" role="status">Catatan revisi: {selected.reviewNote}</p>}
        {readonly && selected ? <><p className="mb-4 text-sm text-slate-600">Materi sudah terbit atau berada di luar penugasan. Hubungi admin untuk perubahan.</p><Link className="btn btn-outline-primary" href={"/materi/" + selected.id}>Lihat materi</Link></> : topics.length ? <MutationForm action={saveMaterial} className="space-y-4">
          <input type="hidden" name="id" value={selected?.id ?? ""}/>
          <label className="block"><span className="form-label">Topik</span><select name="topicId" className="form-select" defaultValue={selected?.topicId ?? ""} required><option value="" disabled>Pilih topik</option>{topics.map(t=><option key={t.id} value={t.id}>{t.subject.educationLevel.name} · {t.subject.class?.name ?? "Umum"} · {t.subject.name} · {t.name}</option>)}</select></label>
          <label className="block"><span className="form-label">Judul</span><input name="title" className="form-control" minLength={5} maxLength={160} defaultValue={selected?.title} required/></label>
          <label className="block"><span className="form-label">Ringkasan</span><textarea name="summary" className="form-control" rows={2} minLength={10} maxLength={500} defaultValue={selected?.summary} required/></label>
          <label className="block"><span className="form-label">Penjelasan materi</span><textarea name="content" className="form-control" rows={9} minLength={30} maxLength={30000} defaultValue={selected?.content} required/><span className="form-text">Gunakan paragraf dan baris baru. Rumus matematika dapat ditulis dengan sintaks KaTeX.</span></label>
          <label className="block"><span className="form-label">Contoh soal dan pembahasan</span><textarea name="example" className="form-control" rows={5} minLength={10} maxLength={10000} defaultValue={selected?.example} required/></label>
          {teacher ? <input type="hidden" name="status" value="REVIEW"/> : <><label className="block"><span className="form-label">Status publikasi</span><select className="form-select" name="status" defaultValue={selected?.status ?? "REVIEW"}>{Object.entries(statusLabel).map(([value,label])=><option key={value} value={value}>{label}</option>)}</select></label><label className="block"><span className="form-label">Catatan revisi (untuk status draf)</span><textarea className="form-control" name="reviewNote" maxLength={500} defaultValue={selected?.reviewNote ?? ""}/></label></>}
          <div className="flex flex-wrap gap-2"><SubmitButton>{teacher ? "Ajukan review" : "Simpan materi"}</SubmitButton><Link className="btn btn-outline-secondary" href={path}>Batal</Link></div>{selected?.status==="PUBLISHED"&&<Link className="btn btn-outline-primary ms-2" href={"/materi/" + selected.id}>Lihat materi</Link>}
        </MutationForm> : <p className="text-sm text-slate-600">Tidak ada topik yang belum memiliki materi. Pilih materi di daftar{teacher ? " atau hubungi admin untuk menambahkan topik." : " atau tambahkan topik pada Data master."}</p>}
        {selected && <details className="mt-6 rounded-lg border bg-slate-50 p-4"><summary className="font-semibold cursor-pointer">Pratinjau materi tersimpan</summary><p className="mt-3 whitespace-pre-wrap break-words text-sm leading-7"><MathText text={selected.content}/></p><p className="mt-3 whitespace-pre-wrap break-words text-sm leading-7"><MathText text={selected.example}/></p></details>}
      </DashboardPanel>
  </div>;
}

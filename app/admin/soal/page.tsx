import {ClearQuestionDraft} from "@/components/question-draft-frame";
import {draftKey} from "@/lib/question-draft";
import {SubmitButton} from "@/components/submit-button";
import {FilterForm} from "@/components/filter-form";
import Link from "next/link";
import { notFound } from "next/navigation";
import { z } from "zod";
import { Prisma } from "@prisma/client";
import { requireAdmin } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { cleanQuery,pageNumber } from "@/lib/guided-learning";
import { DashboardHeading,DashboardEmpty } from "@/components/dashboard-ui";
import { Feedback,PageNav,StatusBadge } from "@/components/workspace-controls";
import { MathText } from "@/components/math-text";
import { AdminQuestionEditorPage } from "@/components/admin-question-editor-page";

export default async function QuestionManager({searchParams}:{searchParams:Promise<{draftSaved?:string;edit?:string;q?:string;page?:string;status?:string;subject?:string;message?:string;error?:string}>}){
 const user=await requireAdmin();
 const p=await searchParams;
 if(p.edit){if(!z.string().uuid().safeParse(p.edit).success)notFound();return <AdminQuestionEditorPage id={p.edit} error={p.error}/>;}
 const q=cleanQuery(p.q),status=z.enum(["DRAFT","REVIEW","PUBLISHED"]).safeParse(p.status),subject=z.string().uuid().safeParse(p.subject).success?p.subject:"",limit=25;
 const where:Prisma.QuestionWhereInput={...(status.success?{status:status.data}:{}),...(subject?{subjectId:subject}:{}),...(q?{OR:[{code:{contains:q,mode:"insensitive"}},{content:{contains:q,mode:"insensitive"}}]}:{})};
 const [total,subjects]=await Promise.all([prisma.question.count({where}),prisma.subject.findMany({where:{questions:{some:{}}},include:{educationLevel:true,class:true},orderBy:[{educationLevel:{sortOrder:"asc"}},{class:{sortOrder:"asc"}},{name:"asc"}]})]);
 const page=Math.min(pageNumber(p.page),Math.max(1,Math.ceil(total/limit)));
 const rows=await prisma.question.findMany({where,include:{subject:{select:{name:true}},educationLevel:{select:{name:true}},class:{select:{name:true}}},orderBy:[{updatedAt:"desc"},{id:"desc"}],skip:(page-1)*limit,take:limit});
 const href=(n:number)=>"/admin/soal?"+new URLSearchParams({q,status:status.success?status.data:"",subject:subject??"",page:String(n)});
 return <div className="dashboard-page">{p.draftSaved==="1"&&<ClearQuestionDraft storageKey={draftKey("ADMIN",user.id)}/>} 
  <DashboardHeading title="Bank soal" description="Kelola soal yang tersedia, termasuk draf dan soal terbit." actions={<><Link className="btn btn-outline-secondary btn-sm" href="/admin/impor"><i className="fa-solid fa-file-import mr-2" aria-hidden="true"/>Impor Excel</Link><Link className="btn btn-primary btn-sm" href="/admin/soal/baru">+ Soal baru</Link></>}/>
  <Feedback error={p.error} message={p.message}/>
  <section className="dashboard-panel">
   <FilterForm action="" className="workspace-filter"><label className="workspace-filter-search"><span className="form-label">Cari soal</span><input name="q" className="form-control" defaultValue={q} placeholder="Kode atau isi soal"/></label><label><span className="form-label">Status</span><select className="form-select" name="status" defaultValue={status.success?status.data:""}><option value="">Semua status</option><option value="DRAFT">Draf</option><option value="REVIEW">Draf lama</option><option value="PUBLISHED">Terbit</option></select></label><label><span className="form-label">Mata pelajaran</span><select className="form-select" name="subject" defaultValue={subject??""}><option value="">Semua pelajaran</option>{subjects.map(s=><option key={s.id} value={s.id}>{s.educationLevel.name} · {s.class?.name??"Umum"} · {s.name}</option>)}</select></label><div className="workspace-filter-actions"><SubmitButton className="btn btn-primary" pendingText="Memuat hasil…">Filter</SubmitButton>{(q||status.success||subject)&&<Link href="/admin/soal" className="btn btn-outline-secondary">Reset</Link>}</div></FilterForm>
   {rows.length?<div className="overflow-x-auto"><table className="table workspace-list-table table-hover align-middle mb-0 text-sm"><thead><tr><th>Kode / soal</th><th>Pelajaran</th><th>Status</th><th>Aksi</th></tr></thead><tbody>{rows.map(row=><tr key={row.id}><td data-label="Soal" className="min-w-[190px]"><strong>{row.code}</strong><div className="mt-1 line-clamp-2 text-slate-600"><MathText text={row.content}/></div></td><td data-label="Pelajaran">{row.subject.name}<p className="text-xs text-slate-500">{row.educationLevel.name} · {row.class?.name??"Umum"}</p></td><td data-label="Status"><StatusBadge status={row.status}/></td><td data-label="Aksi"><Link href={"/admin/soal?edit="+row.id} className="btn btn-outline-primary btn-sm">Edit</Link></td></tr>)}</tbody></table></div>:<DashboardEmpty title="Tidak ada soal yang cocok" action={<Link href={q||status.success||subject?"/admin/soal":"/admin/soal/baru"} className="btn btn-outline-primary btn-sm">{q||status.success||subject?"Hapus filter":"Tulis soal pertama"}</Link>}/>}
   <PageNav page={page} total={total} limit={limit} href={href}/>
  </section>
 </div>;
}

import {ClearQuestionDraft} from "@/components/question-draft-frame";
import {draftKey} from "@/lib/question-draft";
import {getCurriculumScope,curriculumContentWhere,permitsSubject} from "@/lib/teacher-curriculum";
import {SubmitButton} from "@/components/submit-button";
import {FilterForm} from "@/components/filter-form";
import Link from "next/link";
import {redirect} from "next/navigation";
import {QuestionBulkSelection,BulkQuestionCheckbox} from "@/components/question-bulk-selection";
import {bulkFilterFromParams,questionListWhere,eligibleQuestionWhere} from "@/lib/question-bulk";
import {z} from "zod";
import {requireUser} from "@/lib/auth";
import {prisma} from "@/lib/prisma";
import {MathText} from "@/components/math-text";
import {DashboardHeading,DashboardEmpty} from "@/components/dashboard-ui";
import {Feedback,PageNav} from "@/components/workspace-controls";
import {pageNumber} from "@/lib/guided-learning";
const statuses={DRAFT:{label:"Draf",style:"bg-slate-100 text-slate-700"},REVIEW:{label:"Draf lama",style:"bg-amber-50 text-amber-800"},PUBLISHED:{label:"Terbit",style:"bg-emerald-50 text-emerald-800"}} as const;
export default async function TeacherQuestions({searchParams}:{searchParams:Promise<{draftSaved?:string;message?:string;error?:string;edit?:string;q?:string;status?:string;page?:string;subject?:string}>}){
 const user=await requireUser();if(user.role!=="TEACHER")redirect("/dashboard");
 const p=await searchParams;if(z.string().uuid().safeParse(p.edit).success)redirect("/guru/soal/"+p.edit);
 const filter=bulkFilterFromParams(p),{q,subject}=filter,requested=pageNumber(p.page),limit=20,status=z.enum(["DRAFT","REVIEW","PUBLISHED"]).safeParse(filter.status);
 const scope=await getCurriculumScope(prisma,user);
 const where=questionListWhere("teacher",filter,user.id);
 const [total,eligible,subjects]=await Promise.all([prisma.question.count({where}),prisma.question.count({where:{AND:[eligibleQuestionWhere("teacher",filter,user.id),curriculumContentWhere(scope)]}}),prisma.subject.findMany({where:{questions:{some:{createdById:user.id}}},select:{id:true,name:true,educationLevel:{select:{name:true}},class:{select:{name:true}}},orderBy:{name:"asc"}})]);
 const page=Math.min(requested,Math.max(1,Math.ceil(total/limit)));
 const questions=await prisma.question.findMany({where,include:{subject:{select:{name:true}},class:{select:{name:true}},educationLevel:{select:{name:true}}},orderBy:[{updatedAt:"desc"},{id:"desc"}],skip:(page-1)*limit,take:limit});
 const stats=questions.length?await prisma.quizAnswer.groupBy({by:["questionId","isCorrect"],where:{questionId:{in:questions.map(q=>q.id)},attempt:{status:"COMPLETED",OR:[{ranked:false},{quiz:{endsAt:null}},{quiz:{endsAt:{lte:new Date()}}}]}},_count:{_all:true}}):[];
 const usage=new Map<string,{total:number;correct:number}>();
 for(const row of stats){const v=usage.get(row.questionId)??{total:0,correct:0};v.total+=row._count._all;if(row.isCorrect)v.correct+=row._count._all;usage.set(row.questionId,v);}
 return <div className="dashboard-page">{p.draftSaved==="1"&&<ClearQuestionDraft storageKey={draftKey("TEACHER",user.id)}/>} <DashboardHeading title="Manajemen soal" description="Kelola soal buatanmu dan pantau persentase jawaban benar." actions={<><Link className="btn btn-outline-primary btn-sm" href="/guru/impor">Impor Excel</Link><Link className="btn btn-primary btn-sm" href="/guru/soal/baru">+ Soal baru</Link></>}/><Feedback message={p.message} error={p.error}/>
 <section className="dashboard-panel">
 <FilterForm action="" className="workspace-filter"><label className="workspace-filter-search"><span className="form-label">Cari soal</span><input className="form-control" name="q" defaultValue={q} placeholder="Cari kode atau isi soal" aria-label="Cari soal"/></label><label><span className="form-label">Status</span><select className="form-select" name="status" aria-label="Filter status" defaultValue={status.success?status.data:""}><option value="">Semua status</option>{Object.entries(statuses).map(([v,s])=><option key={v} value={v}>{s.label}</option>)}</select></label><label><span className="form-label">Mata pelajaran</span><select className="form-select" name="subject" aria-label="Filter pelajaran" defaultValue={subject??""}><option value="">Semua pelajaran</option>{subjects.map(s=><option key={s.id} value={s.id}>{s.educationLevel.name} · {s.class?.name??"Umum"} · {s.name}</option>)}</select></label><div className="workspace-filter-actions"><SubmitButton className="btn btn-primary" pendingText="Memuat hasil…">Filter</SubmitButton>{(q||status.success||subject)&&<Link href="/guru/soal" className="btn btn-outline-secondary">Reset</Link>}</div></FilterForm>
 <QuestionBulkSelection key={JSON.stringify([filter,page])} scope="teacher" filter={filter} rows={questions.filter(x=>x.status==="DRAFT"&&permitsSubject(scope,x.subjectId)).map(x=>[x.id,x.updatedAt.toISOString()])} total={eligible}>
 {questions.length?<div className="overflow-auto"><table className="table table-hover align-middle mb-0 text-sm"><thead><tr>{eligible>0&&<th scope="col" className="w-10"><span className="sr-only">Pilih soal</span></th>}<th>Kode / soal</th><th>Pelajaran</th><th>Status</th><th>Pengerjaan</th><th>Aksi</th></tr></thead><tbody>{questions.map(x=><tr key={x.id}>{eligible>0&&<td>{x.status==="DRAFT"&&permitsSubject(scope,x.subjectId)&&<BulkQuestionCheckbox id={x.id} code={x.code}/>}</td>}<td className="min-w-[180px]"><strong>{x.code}</strong><div className="line-clamp-2 text-slate-600 mt-1"><MathText text={x.content}/></div>{x.reviewNote&&<p className="text-xs text-amber-800 mt-1">Revisi: {x.reviewNote}</p>}</td><td>{x.subject.name}<p className="text-xs text-slate-500">{x.educationLevel.name} · {x.class?.name??"Umum"}</p></td><td><span className={"badge "+statuses[x.status].style}>{statuses[x.status].label}</span></td><td>{usage.has(x.id)?<><strong>{usage.get(x.id)!.total} kali</strong><p className="text-xs text-slate-500">{Math.round(100*usage.get(x.id)!.correct/usage.get(x.id)!.total)}% benar</p></>:<span className="text-xs text-slate-500">Belum ada</span>}</td><td>{permitsSubject(scope,x.subjectId)?<Link className="btn btn-outline-primary btn-sm" href={"/guru/soal/"+x.id}>Edit</Link>:<span className="text-xs text-slate-500">Di luar penugasan</span>}</td></tr>)}</tbody></table></div>:<DashboardEmpty title="Tidak ada soal yang cocok" action={<Link href={q||status.success||subject?"/guru/soal":"/guru/soal/baru"} className="btn btn-primary btn-sm">{q||status.success||subject?"Hapus filter":"Tulis soal pertama"}</Link>}/>}
 </QuestionBulkSelection>
 <PageNav page={page} total={total} limit={limit} href={n=>"/guru/soal?"+new URLSearchParams({q,status:status.success?status.data:"",subject:subject??"",page:String(n)})}/></section></div>;
}

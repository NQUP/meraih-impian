import {duplicatePackage} from "@/app/duplicate-actions";
import {getCurriculumScope,curriculumSubjectWhere,permitsSubject} from "@/lib/teacher-curriculum";
import {MutationForm} from "@/components/mutation-form";
import {FilterForm} from "@/components/filter-form";
import Link from "next/link";
import {notFound} from "next/navigation";
import {z} from "zod";
import {Prisma} from "@prisma/client";
import {prisma} from "@/lib/prisma";
import {cleanQuery,pageNumber} from "@/lib/guided-learning";
import {formatWibDate} from "@/lib/tryout";
import {deleteResourceAction,updateQuizStatusAction,deleteTeacherQuiz} from "@/app/actions";
import {findPackageQuestions} from "@/app/package-editor-actions";
import {DashboardHeading,DashboardPanel,DashboardEmpty} from "./dashboard-ui";
import {BackLink,Feedback,PageNav,StatusBadge} from "./workspace-controls";
import {ConfirmSubmit} from "./confirm-submit";
import {PackageEditor,type PackageDraft} from "./package-editor";
import {SubmitButton} from "./submit-button";

export type PackageParams={edit?:string;baru?:string;q?:string;status?:string;page?:string;message?:string;error?:string};
export async function PackageManager({userId,teacher,params:p}:{userId:string;teacher:boolean;params:PackageParams}){
 const path=teacher?"/guru/paket":"/admin/paket";
 const scope=await getCurriculumScope(prisma,{id:userId,role:teacher?"TEACHER":"ADMIN"});
 const owner={generatedPractice:false,...(teacher?{createdById:userId}:{})};
 if(p.edit||p.baru==="1"){
  if(p.edit&&!z.string().uuid().safeParse(p.edit).success)notFound();
  const selected=p.edit?await prisma.quiz.findFirst({where:{...owner,id:p.edit},include:{quizQuestions:{orderBy:{sortOrder:"asc"},include:{question:{select:{id:true,code:true,content:true,status:true}}}},_count:{select:{attempts:true}},subject:{include:{educationLevel:true,class:true}},topic:true}}):null;
  if(p.edit&&!selected)notFound();
  const authorized=!selected||permitsSubject(scope,selected.subjectId);
  const readonly=selected&&(selected._count.attempts>0||!authorized);
  const initial:PackageDraft={id:selected?.id,title:selected?.title??"",slug:selected?.slug??"",subjectId:selected?.subjectId??"",topicId:selected?.topicId??"",type:selected?.type??"PRACTICE",status:selected?.status==="PUBLISHED"?"PUBLISHED":"DRAFT",durationMinutes:String(selected?.durationMinutes??30),passingScore:String(selected?.passingScore??70),description:selected?.description??"",semester:String(selected?.semester??""),curriculum:selected?.curriculum??"",startsAt:formatWibDate(selected?.startsAt),endsAt:formatWibDate(selected?.endsAt),maxAttempts:String(selected?selected.maxAttempts??"":1)};
  const [subjects,topics,initialRows]=readonly?[[],[],{rows:[],total:0,page:1}] as const:await Promise.all([prisma.subject.findMany({where:curriculumSubjectWhere(scope),include:{educationLevel:true,class:true},orderBy:[{educationLevel:{sortOrder:"asc"}},{class:{sortOrder:"asc"}},{name:"asc"}]}),prisma.topic.findMany({select:{id:true,subjectId:true,name:true},orderBy:{name:"asc"}}),initial.subjectId?findPackageQuestions(initial.subjectId,initial.topicId,"",1):{rows:[],total:0,page:1}]);
  return <div className="dashboard-page max-w-4xl"><BackLink href={path}>Daftar paket</BackLink><DashboardHeading title={selected?(readonly?"Detail paket":"Edit paket"):"Buat paket baru"} description={selected?.title??"Susun soal yang sudah terbit menjadi satu paket."} actions={selected&&authorized&&<><ConfirmSubmit action={duplicatePackage} fields={{id:selected.id}} label="Duplikat paket" title="Salin paket?" description="Salinan menjadi draf tanpa jadwal atau riwayat pengerjaan." className="btn btn-outline-primary btn-sm"/>{!readonly&&<ConfirmSubmit action={teacher?deleteTeacherQuiz:deleteResourceAction} fields={{resource:"quiz",id:selected.id}} title="Hapus paket?" label="Hapus paket" description="Paket akan dihapus permanen jika tidak memiliki data terkait."/>}</>}/><Feedback message={p.message} error={p.error}/>
   {readonly&&selected?<DashboardPanel title={selected.title}><p className="mb-3"><StatusBadge status={selected.status}/></p><p className="text-sm text-slate-600">{selected.subject.educationLevel.name} · {selected.subject.class?.name??"Umum"} · {selected.subject.name} · {selected.quizQuestions.length} soal</p><p className="alert alert-info mt-4">{selected._count.attempts?"Paket sudah memiliki riwayat pengerjaan. Isi soal tidak dapat diubah; buat paket baru untuk perubahan.":"Paket berada di luar penugasan. Hubungi admin."}</p>{selected.description&&<p className="text-sm mb-3 whitespace-pre-wrap">{selected.description}</p>}
    {authorized&&<MutationForm action={updateQuizStatusAction}><input type="hidden" name="id" value={selected.id}/><input type="hidden" name="status" value={selected.status==="PUBLISHED"?"DRAFT":"PUBLISHED"}/><SubmitButton className="btn btn-outline-primary">{selected.status==="PUBLISHED"?"Jadikan draf":"Terbitkan paket"}</SubmitButton></MutationForm>}
    {selected.status==="PUBLISHED"&&<Link className="btn btn-outline-secondary mt-3" href={"/latihan/"+selected.slug}>Lihat paket</Link>}
   </DashboardPanel>:<DashboardPanel title="Detail paket">{subjects.length?<PackageEditor teacher={teacher} subjects={subjects.map(s=>({id:s.id,label:s.educationLevel.name+" · "+(s.class?.name??"Umum")+" · "+s.name}))} topics={topics.filter(t=>subjects.some(s=>s.id===t.subjectId))} initial={initial} initialRows={{...initialRows,rows:[...initialRows.rows]}} initialSelected={selected?.quizQuestions.map(r=>r.question)??[]}/>:<p className="alert alert-info">Belum ada penugasan mata pelajaran. Hubungi admin.</p>}</DashboardPanel>}
  </div>;
 }
 const q=cleanQuery(p.q),status=z.enum(["DRAFT","PUBLISHED"]).safeParse(p.status),limit=20;
 const where:Prisma.QuizWhereInput={...owner,...(status.success?{status:status.data}:{}),...(q?{OR:[{title:{contains:q,mode:"insensitive"}},{subject:{name:{contains:q,mode:"insensitive"}}}]}:{})};
 const total=await prisma.quiz.count({where}),page=Math.min(pageNumber(p.page),Math.max(1,Math.ceil(total/limit)));
 const rows=await prisma.quiz.findMany({where,include:{subject:{include:{educationLevel:true,class:true}},_count:{select:{quizQuestions:true,attempts:true}}},orderBy:[{updatedAt:"desc"},{id:"desc"}],skip:(page-1)*limit,take:limit});
 return <div className="dashboard-page"><DashboardHeading title="Paket latihan & tryout" description={teacher?"Susun, terbitkan, dan kelola paket sesuai penugasan.":"Kelola paket latihan, tryout, dan paket yang disusun guru."} actions={<>{!teacher&&<Link className="btn btn-outline-primary btn-sm" href="/admin/paket/massal"><i className="fa-solid fa-layer-group me-1" aria-hidden="true"/> Buat paket massal</Link>}<Link className="btn btn-primary btn-sm" href={path+"?baru=1"}>+ Paket baru</Link></>}/><Feedback message={p.message} error={p.error}/>
  <section className="dashboard-panel"><FilterForm action="" className="workspace-filter"><label className="workspace-filter-search"><span className="form-label">Cari paket</span><input className="form-control" name="q" placeholder="Judul atau mata pelajaran" defaultValue={q}/></label><label><span className="form-label">Status</span><select className="form-select" name="status" defaultValue={status.success?status.data:""}><option value="">Semua status</option><option value="DRAFT">Draf</option><option value="PUBLISHED">Terbit</option></select></label><div className="workspace-filter-actions"><SubmitButton className="btn btn-primary" pendingText="Memuat hasil…">Filter</SubmitButton>{(q||status.success)&&<Link className="btn btn-outline-secondary" href={path}>Reset</Link>}</div></FilterForm>
   {rows.length?<div className="overflow-x-auto"><table className="table workspace-list-table table-hover align-middle text-sm mb-0"><thead><tr><th>Paket</th><th>Soal</th><th>Status</th><th>Aksi</th></tr></thead><tbody>{rows.map(row=><tr key={row.id}><td data-label="Paket" className="min-w-[190px]"><strong>{row.title}</strong><p className="text-xs text-slate-500 mt-1">{row.subject.educationLevel.name} · {row.subject.class?.name??"Umum"} · {row.subject.name} · {row.type==="TRYOUT"?"Tryout":"Latihan"}</p></td><td data-label="Jumlah soal">{row._count.quizQuestions}</td><td data-label="Status"><StatusBadge status={row.status}/></td><td data-label="Aksi"><Link className="btn btn-outline-primary btn-sm" href={path+"?edit="+row.id}>{row._count.attempts||!permitsSubject(scope,row.subjectId)?"Detail":"Edit"}</Link></td></tr>)}</tbody></table></div>:<DashboardEmpty title={q||status.success?"Paket tidak ditemukan":"Belum ada paket"} action={<Link className="btn btn-outline-primary btn-sm" href={path+(q||status.success?"":"?baru=1")}>{q||status.success?"Hapus filter":"Buat paket pertama"}</Link>}/>}
   <PageNav page={page} total={total} limit={limit} href={n=>path+"?"+new URLSearchParams({q,status:status.success?status.data:"",page:String(n)})}/>
  </section>
 </div>;
}

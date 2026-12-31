import Link from "next/link";
import {prisma} from "@/lib/prisma";
import {getCurriculumScope,curriculumContentWhere} from "@/lib/teacher-curriculum";
import {releasedAttempt} from "@/lib/learning-analytics";
import {DashboardHeading,DashboardPanel,DashboardEmpty,MetricGrid} from "./dashboard-ui";
import {MathText} from "./math-text";

export async function ContentAnalytics({actor}:{actor:{id:string;role:string}}){
 const teacher=actor.role==="TEACHER",scope=await getCurriculumScope(prisma,actor);
 const questionWhere={...curriculumContentWhere(scope),...(teacher?{createdById:actor.id}:{})};
 const answerWhere={question:questionWhere,attempt:{...releasedAttempt(new Date()),user:{role:"STUDENT" as const},...(teacher?{task:{teacherId:actor.id},user:{role:"STUDENT" as const,assignedTeachers:{some:{teacherId:actor.id}}}}:{})}};
 const [status,coverage,wrong]=await Promise.all([
  prisma.question.groupBy({by:["status"],where:questionWhere,_count:{_all:true}}),
  prisma.question.groupBy({by:["subjectId","status"],where:questionWhere,_count:{_all:true}}),
  prisma.quizAnswer.groupBy({by:["questionId"],where:{...answerWhere,isCorrect:false},_count:{questionId:true},orderBy:{_count:{questionId:"desc"}},take:30})
 ]);
 const ids=wrong.map(w=>w.questionId);
 const [subjects,questions,totals]=await Promise.all([
  prisma.subject.findMany({where:{id:{in:[...new Set(coverage.map(c=>c.subjectId))]}},select:{id:true,name:true,educationLevel:{select:{name:true}},class:{select:{name:true}}},orderBy:[{educationLevel:{sortOrder:"asc"}},{class:{sortOrder:"asc"}},{name:"asc"}]}),
  prisma.question.findMany({where:{id:{in:ids},...questionWhere},select:{id:true,code:true,content:true,subject:{select:{name:true}},topic:{select:{name:true}}}}),
  prisma.quizAnswer.groupBy({by:["questionId"],where:{...answerWhere,questionId:{in:ids}},_count:{questionId:true}})
 ]);
 const total=status.reduce((n,x)=>n+x._count._all,0),published=status.find(x=>x.status==="PUBLISHED")?._count._all??0;
 return <div className="dashboard-page"><DashboardHeading title="Analisis kualitas soal" description={teacher?"Cakupan soal milikmu dan kesalahan siswa bimbingan pada tugas yang kamu berikan.":"Pantau cakupan bank soal dan soal yang paling sering dijawab salah."}/>
 <MetricGrid label="Cakupan" items={[{label:"Jumlah soal",value:total,icon:"fa-book-open"},{label:"Terbit",value:published,icon:"fa-circle-check"},{label:"Belum terbit",value:total-published,icon:"fa-pen"}]}/>
 <DashboardPanel title="Soal yang paling sering salah" description="Maksimal 30 soal berdasarkan jumlah jawaban salah, termasuk jawaban kosong. Frekuensi tinggi bukan otomatis berarti kunci jawaban salah." className="mt-4">{wrong.length?<div className="overflow-auto"><table className="table table-hover align-middle text-sm"><thead><tr><th>Soal</th><th>Salah / percobaan</th><th>Persentase salah</th><th>Aksi</th></tr></thead><tbody>{wrong.map(w=>{const q=questions.find(q=>q.id===w.questionId),n=totals.find(x=>x.questionId===w.questionId)?._count.questionId??0;if(!q)return null;return <tr key={q.id}><td className="min-w-56"><strong>{q.code}</strong><p className="line-clamp-2"><MathText text={q.content}/></p><small>{q.subject.name} · {q.topic?.name??"Tanpa topik"}</small></td><td>{w._count.questionId}/{n}</td><td>{n?Math.round(w._count.questionId/n*100):0}%</td><td><Link className="btn btn-outline-primary btn-sm" href={teacher?"/guru/soal/"+q.id:"/admin/soal?edit="+q.id}>Periksa</Link></td></tr>;})}</tbody></table></div>:<DashboardEmpty title="Belum ada jawaban salah untuk dianalisis"/>}</DashboardPanel>
 <DashboardPanel title="Cakupan mata pelajaran" description="Jumlah soal yang telah terbit dan masih perlu disiapkan." className="mt-4">{subjects.length?<div className="overflow-auto"><table className="table table-hover align-middle text-sm"><thead><tr><th>Mata pelajaran</th><th>Terbit</th><th>Belum terbit</th></tr></thead><tbody>{subjects.map(s=>{const counts=coverage.filter(r=>r.subjectId===s.id),n=counts.reduce((a,b)=>a+b._count._all,0),p=counts.find(c=>c.status==="PUBLISHED")?._count._all??0;return <tr key={s.id}><td><strong>{s.name}</strong><p className="text-xs text-slate-500">{s.educationLevel.name} · {s.class?.name??"Umum"}</p></td><td>{p}</td><td>{n-p}</td></tr>;})}</tbody></table></div>:<DashboardEmpty title="Belum ada soal"/>}</DashboardPanel></div>;
}

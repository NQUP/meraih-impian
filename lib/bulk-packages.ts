import {createHash} from "node:crypto";
import {Prisma,type PrismaClient} from "@prisma/client";
import {z} from "zod";
import {randomPracticePool} from "./random-practice";

export const PACKAGE_BATCH_LIMIT=100;
export const QUESTION_BATCH_LIMIT=2000;
export const packageOptionsSchema=z.object({
 level:z.string().uuid().or(z.literal("")).default(""),
 size:z.coerce.number().int().refine(n=>[5,10,20,30,50].includes(n)).default(20),
});
export type BulkPackageOptions=z.infer<typeof packageOptionsSchema>;
type DB=PrismaClient|Prisma.TransactionClient;
const digest=(value:unknown)=>createHash("sha256").update(JSON.stringify(value)).digest("hex");
type PackageQuestion={id:string;code:string;updatedAt:Date;subjectId:string;topicId:string|null;semester:number|null;curriculum:string|null;subject:{name:string;educationLevel:{name:string};class:{name:string}|null};topic:{name:string;subjectId:string}|null};
type Candidate={
 key:string;kind:"new"|"draft";title:string;label:string;questions:{id:string;code:string;updatedAt:Date}[];
 subjectId:string;topicId:string|null;semester:number|null;curriculum:string|null;slug:string;quizId?:string;
};
export function groupPackageQuestions(questions:PackageQuestion[],size:number,counts:ReadonlyMap<string,number>):Candidate[]{
 const groups=new Map<string,PackageQuestion[]>();
 for(const question of questions){
  if(question.topicId&&question.topic?.subjectId!==question.subjectId)continue;
  const key=JSON.stringify([question.subjectId,question.topicId,question.semester,question.curriculum]);
  const list=groups.get(key)??[];list.push(question);groups.set(key,list);
 }
 const sequence=new Map(counts);
 const result:Candidate[]=[];
 for(const group of groups.values()){
  const first=group[0],groupKey=JSON.stringify([first.subjectId,first.topicId]);
  const label=[first.subject.educationLevel.name,first.subject.class?.name??"Umum",first.subject.name,first.topic?.name??"Tanpa topik",first.semester?"Semester "+first.semester:null,first.curriculum].filter(Boolean).join(" · ");
  for(let i=0;i<group.length;i+=size){
   const questions=group.slice(i,i+size).map(q=>({id:q.id,code:q.code,updatedAt:q.updatedAt}));
   const number=(sequence.get(groupKey)??0)+1;sequence.set(groupKey,number);
   const suffix=" · Paket "+number;
   const title=("Latihan "+(first.topic?.name??first.subject.name)+" · "+first.subject.educationLevel.name+" "+(first.subject.class?.name??"Umum")).slice(0,160-suffix.length)+suffix;
   const slug="latihan-massal-"+digest([questions.map(q=>q.id).sort(),number]);
   const data={kind:"new" as const,title,label,slug,subjectId:first.subjectId,topicId:first.topicId,semester:first.semester,curriculum:first.curriculum,questions};
   result.push({...data,key:digest(data)});
  }
 }
 return result;
}

// Only normal, free practice packages count as coverage. A draft with a
// withdrawn question or an ongoing tryout question is not ready to publish.
function usablePractice(now:Date):Prisma.QuizWhereInput{
 return {type:"PRACTICE",generatedPractice:false,premium:false,status:{in:["DRAFT","PUBLISHED"]},quizQuestions:{some:{},none:{question:{NOT:randomPracticePool(now)}}}};
}
export async function previewBulkPackages(db:DB,options:BulkPackageOptions,now=new Date()){
 const scope=options.level?{subject:{educationLevelId:options.level}}:{};
 const usable=usablePractice(now);
 const published:Prisma.QuizWhereInput={type:"PRACTICE",generatedPractice:false,premium:false,status:"PUBLISHED",quizQuestions:{some:{},none:{question:{status:{not:"PUBLISHED"}}}}};
 const where:Prisma.QuestionWhereInput={AND:[randomPracticePool(now),scope,{quizQuestions:{none:{quiz:{OR:[published,{...usable,status:"DRAFT"}]}}}}]};
 const [questions,total,counts,numbered,drafts,draftTotal]=await Promise.all([
  db.question.findMany({where,orderBy:[{subject:{educationLevel:{sortOrder:"asc"}}},{subject:{class:{sortOrder:"asc"}}},{subject:{name:"asc"}},{subjectId:"asc"},{topic:{name:"asc"}},{topicId:"asc"},{semester:"asc"},{curriculum:"asc"},{code:"asc"},{id:"asc"}],take:QUESTION_BATCH_LIMIT,select:{id:true,code:true,updatedAt:true,subjectId:true,topicId:true,semester:true,curriculum:true,subject:{select:{name:true,educationLevel:{select:{name:true}},class:{select:{name:true}}}},topic:{select:{name:true,subjectId:true}}}}),
  db.question.count({where}),
  db.quiz.groupBy({by:["subjectId","topicId"],where:{...scope,generatedPractice:false,type:"PRACTICE"},_count:{_all:true}}),
  db.quiz.findMany({where:{...scope,generatedPractice:false,type:"PRACTICE",slug:{startsWith:"latihan-massal-"}},select:{subjectId:true,topicId:true,title:true}}),
  db.quiz.findMany({where:{...usable,...scope,status:"DRAFT"},orderBy:[{createdAt:"asc"},{id:"asc"}],take:PACKAGE_BATCH_LIMIT+1,select:{id:true,title:true,slug:true,updatedAt:true,subjectId:true,topicId:true,semester:true,curriculum:true,subject:{select:{name:true,educationLevel:{select:{name:true}},class:{select:{name:true}}}},topic:{select:{name:true}},quizQuestions:{orderBy:{sortOrder:"asc"},take:501,select:{question:{select:{id:true,code:true,updatedAt:true,subjectId:true,topicId:true}}}}}}),
  db.quiz.count({where:{...usable,...scope,status:"DRAFT"}}),
 ]);
 const nextNumbers=new Map(counts.map(c=>[JSON.stringify([c.subjectId,c.topicId]),c._count._all]));
 for(const quiz of numbered){const key=JSON.stringify([quiz.subjectId,quiz.topicId]),n=Number(quiz.title.match(/ · Paket (\d+)$/)?.[1]??0);if(Number.isSafeInteger(n)&&n<1_000_000_000)nextNumbers.set(key,Math.max(nextNumbers.get(key)??0,n));}
 const packages=groupPackageQuestions(questions,options.size,nextNumbers);
 const readyDrafts:Candidate[]=drafts.filter(d=>d.quizQuestions.length<=500&&d.quizQuestions.every(({question:q})=>q.subjectId===d.subjectId&&(!d.topicId||q.topicId===d.topicId))).map(d=>{
  const data={kind:"draft" as const,quizId:d.id,title:d.title,slug:d.slug,subjectId:d.subjectId,topicId:d.topicId,semester:d.semester,curriculum:d.curriculum,label:[d.subject.educationLevel.name,d.subject.class?.name??"Umum",d.subject.name,d.topic?.name].filter(Boolean).join(" · "),questions:d.quizQuestions.map(({question:q})=>({id:q.id,code:q.code,updatedAt:q.updatedAt}))};
  return {...data,key:digest([data,d.updatedAt])};
 });
 const rows=[...packages,...readyDrafts].slice(0,PACKAGE_BATCH_LIMIT);
 return {rows,total,remaining:total>questions.length||packages.length+draftTotal>PACKAGE_BATCH_LIMIT,invalid:questions.length-packages.reduce((n,p)=>n+p.questions.length,0)};
}

const executionSchema=z.object({options:packageOptionsSchema,keys:z.array(z.string().regex(/^[a-f0-9]{64}$/)).min(1).max(PACKAGE_BATCH_LIMIT).refine(keys=>new Set(keys).size===keys.length),status:z.enum(["DRAFT","PUBLISHED"])});
export class BulkPackageError extends Error{}
export async function executeBulkPackages(db:PrismaClient,actorId:string,request:unknown){
 const input=executionSchema.safeParse(request);
 if(!input.success)throw new BulkPackageError("Pilih paket dan status publikasi yang valid.");
 const {options,keys,status}=input.data;
 return db.$transaction(async tx=>{
  // Serializes two bulk runs even if they originate in separate tabs.
  await tx.$queryRaw`SELECT pg_advisory_xact_lock(20261230, 17)::text`;
  const actor=await tx.user.findFirst({where:{id:actorId,role:"ADMIN",disabledAt:null},select:{id:true}});
  if(!actor)throw new BulkPackageError("Hanya admin yang dapat membuat paket massal.");
  const preview=await previewBulkPackages(tx,options);
  const selected=preview.rows.filter(p=>keys.includes(p.key));
  if(selected.length!==keys.length)throw new BulkPackageError("Data soal atau paket telah berubah. Muat ulang pratinjau agar pilihan tetap akurat.");
  if(status==="DRAFT"&&selected.some(p=>p.kind==="draft"))throw new BulkPackageError("Pilih hanya paket baru jika akan menyimpannya sebagai draf.");
  // Lock selected questions before writing, so a concurrent edit cannot silently
  // withdraw or alter a question between the preview and package publication.
  const ids=[...new Set(selected.flatMap(p=>p.questions.map(q=>q.id)))].sort();
  await tx.$queryRaw`SELECT id FROM questions WHERE id IN (${Prisma.join(ids.map(id=>Prisma.sql`${id}::uuid`))}) ORDER BY id FOR UPDATE`;
  const draftIds=selected.flatMap(p=>p.quizId?[p.quizId]:[]).sort();
  if(draftIds.length)await tx.$queryRaw`SELECT id FROM quizzes WHERE id IN (${Prisma.join(draftIds.map(id=>Prisma.sql`${id}::uuid`))}) ORDER BY id FOR UPDATE`;
  const checked=await previewBulkPackages(tx,options);
  if(!keys.every(key=>checked.rows.some(r=>r.key===key)))throw new BulkPackageError("Data berubah saat diproses. Muat ulang pratinjau dan coba lagi.");
  let created=0,published=0;
  const audit:{actorId:string;action:string;resourceId:string}[]=[];
  for(const p of selected){
   if(p.kind==="draft"){
    const updated=await tx.quiz.updateMany({where:{id:p.quizId,status:"DRAFT",type:"PRACTICE",generatedPractice:false,premium:false},data:{status:"PUBLISHED"}});
    if(updated.count!==1)throw new BulkPackageError("Paket draf berubah. Muat ulang pratinjau.");
    published++;audit.push({actorId,action:"QUIZ_BULK_PUBLISH",resourceId:p.quizId!});continue;
   }
   const saved=await tx.quiz.create({data:{title:p.title,slug:p.slug,description:"Latihan mandiri · "+p.label,subjectId:p.subjectId,topicId:p.topicId,semester:p.semester,curriculum:p.curriculum,type:"PRACTICE",status,premium:false,generatedPractice:false,createdById:actorId,passingScore:70,quizQuestions:{create:p.questions.map((q,i)=>({questionId:q.id,sortOrder:i+1}))}},select:{id:true}});
   created++;audit.push({actorId,action:status==="PUBLISHED"?"QUIZ_BULK_CREATE_PUBLISHED":"QUIZ_BULK_CREATE_DRAFT",resourceId:saved.id});
  }
  await tx.auditLog.createMany({data:audit});
  return {created,published};
 },{isolationLevel:Prisma.TransactionIsolationLevel.Serializable,timeout:60000,maxWait:10000});
}

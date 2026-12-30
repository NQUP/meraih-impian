import type {Prisma} from "@prisma/client";
import {z} from "zod";

type DB=Prisma.TransactionClient;
type Actor={id:string;role:string};
export type CurriculumScope={all:boolean;subjectIds:string[]};
export const curriculumError="Mata pelajaran di luar penugasan. Hubungi admin untuk mengubah akses.";
export async function getCurriculumScope(db:DB,actor:Actor,lock=false):Promise<CurriculumScope>{
 if(actor.role==="ADMIN")return {all:true,subjectIds:[]};
 // Mutations share-lock the account against admin changes to the scope or role.
 if(lock)await db.$queryRaw`SELECT id FROM users WHERE id=${actor.id}::uuid FOR SHARE`;
 const user=await db.user.findFirst({where:{id:actor.id,role:"TEACHER",disabledAt:null},select:{teacherAllCurriculum:true,teacherCurriculum:{select:{subjectId:true}}}});
 return {all:user?.teacherAllCurriculum??false,subjectIds:user?.teacherCurriculum.map(a=>a.subjectId)??[]};
}
export function permitsSubject(scope:CurriculumScope,subjectId:string){return scope.all||scope.subjectIds.includes(subjectId);}
export function curriculumSubjectWhere(scope:CurriculumScope):Prisma.SubjectWhereInput{return scope.all?{}:{id:{in:scope.subjectIds}};}
export function curriculumContentWhere(scope:CurriculumScope):{subjectId?:{in:string[]}}{return scope.all?{}:{subjectId:{in:scope.subjectIds}};}
export async function readCurriculumSelection(db:DB,form:FormData,role:string){
 if(role!=="TEACHER")return {all:false,subjectIds:[]};
 const mode=form.get("curriculumMode");
 if(mode==="all")return {all:true,subjectIds:[]};
 if(mode!=="limited")throw new Error("Pilih jenis penugasan guru.");
 const subjectIds=z.array(z.string().uuid()).max(5000).parse([...new Set(form.getAll("curriculumSubjectIds"))]);
 if(await db.subject.count({where:{id:{in:subjectIds}}})!==subjectIds.length)throw new Error("Mata pelajaran penugasan tidak valid.");
 return {all:false,subjectIds};
}

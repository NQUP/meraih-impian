"use server";
import {getCurriculumScope,curriculumContentWhere} from "@/lib/teacher-curriculum";
import {revalidatePath} from "next/cache";
import {requireUser} from "@/lib/auth";
import {prisma} from "@/lib/prisma";
import {allowRequest} from "@/lib/rate-limit";
import {applyQuestionBulk} from "@/lib/question-bulk-service";
import {bulkFilterSchema,bulkRequestSchema,bulkScopeSchema,eligibleQuestionWhere,MAX_BULK_QUESTIONS,type BulkEntry} from "@/lib/question-bulk";

export async function selectFilteredQuestions(rawScope:unknown,rawFilter:unknown):Promise<{ok:true;entries:BulkEntry[]}|{ok:false;error:string}>{
 const user=await requireUser();
 const scope=bulkScopeSchema.safeParse(rawScope),filter=bulkFilterSchema.safeParse(rawFilter);
 if(!scope.success||!filter.success||user.role!==(scope.data==="admin"?"ADMIN":"TEACHER"))return {ok:false,error:"Tidak memiliki akses."};
 if(!await allowRequest("question-bulk-select",user.id,20,60000))return {ok:false,error:"Terlalu banyak permintaan. Coba lagi dalam satu menit."};
 try{
  const curriculum=await getCurriculumScope(prisma,user);
  const rows=await prisma.question.findMany({where:{AND:[eligibleQuestionWhere(scope.data,filter.data,user.id),curriculumContentWhere(curriculum)]},select:{id:true,updatedAt:true},orderBy:{id:"asc"},take:MAX_BULK_QUESTIONS+1});
  if(rows.length>MAX_BULK_QUESTIONS)return {ok:false,error:"Maksimal 5.000 soal per proses. Persempit filter terlebih dahulu."};
  return {ok:true,entries:rows.map(q=>[q.id,q.updatedAt.toISOString()])};
 }catch{return {ok:false,error:"Daftar soal gagal dimuat. Coba lagi."};}
}

export async function runQuestionBulk(raw:unknown):Promise<{ok:true;changed:number;skipped:number}|{ok:false;error:string}>{
 const user=await requireUser(),parsed=bulkRequestSchema.safeParse(raw);
 if(!parsed.success)return {ok:false,error:parsed.error.issues[0]?.message??"Pilihan tidak valid."};
 const data=parsed.data;
 if(user.role!==(data.scope==="admin"?"ADMIN":"TEACHER"))return {ok:false,error:"Tidak memiliki akses."};
 if(!await allowRequest("question-bulk-update",user.id,12,60000))return {ok:false,error:"Terlalu banyak permintaan. Coba lagi dalam satu menit."};
 let result;
 try{result=await applyQuestionBulk(prisma,user,data);}catch(error){console.error("Bulk question action failed",error);return {ok:false,error:"Proses gagal. Tidak ada perubahan yang disimpan. Coba lagi setelah memuat ulang."};}
 for(const path of ["/admin/review","/admin/soal","/admin","/guru/soal","/guru","/bank-soal","/notifikasi","/latihan/acak"])revalidatePath(path);
 return {ok:true,...result};
}

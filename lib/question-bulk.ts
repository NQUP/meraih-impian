import type {Prisma} from "@prisma/client";
import {z} from "zod";

export const MAX_BULK_QUESTIONS=5000;
export const bulkScopeSchema=z.enum(["admin","teacher"]);
export type BulkScope=z.infer<typeof bulkScopeSchema>;
export const bulkActionSchema=z.enum(["publish","revision","submit","delete"]);
export type BulkAction=z.infer<typeof bulkActionSchema>;
export const bulkFilterSchema=z.object({
 q:z.string().trim().max(100).default(""),
 topic:z.string().uuid().or(z.literal("")).default(""),
 subject:z.string().uuid().or(z.literal("")).default(""),
 status:z.enum(["","DRAFT","REVIEW","PUBLISHED"]).default(""),
});
export type BulkFilter=z.infer<typeof bulkFilterSchema>;
export function bulkFilterFromParams(p:Record<string,unknown>):BulkFilter{
 const uuid=(value:unknown)=>z.string().uuid().safeParse(value).success?String(value):"";
 const status=bulkFilterSchema.shape.status.safeParse(p.status);
 return {q:typeof p.q==="string"?p.q.trim().slice(0,100):"",topic:uuid(p.topic),subject:uuid(p.subject),status:status.success?status.data:""};
}
export const bulkEntrySchema=z.tuple([z.string().uuid(),z.string().datetime()]);
export type BulkEntry=z.infer<typeof bulkEntrySchema>;
export const bulkRequestSchema=z.object({
 scope:bulkScopeSchema,filter:bulkFilterSchema,action:bulkActionSchema,
 entries:z.array(bulkEntrySchema).min(1).max(MAX_BULK_QUESTIONS).refine(rows=>new Set(rows.map(r=>r[0])).size===rows.length,"Pilihan soal duplikat."),
 note:z.string().trim().max(500).optional(),
}).superRefine((v,ctx)=>{
 if(!isBulkActionAllowed(v.scope,v.action))ctx.addIssue({code:"custom",path:["action"],message:"Aksi tidak diizinkan."});
 if(v.action==="revision"&&(!v.note||v.note.length<5))ctx.addIssue({code:"custom",path:["note"],message:"Isi catatan revisi minimal 5 karakter."});
});
export type BulkRequest=z.infer<typeof bulkRequestSchema>;
export function isBulkActionAllowed(scope:BulkScope,action:BulkAction){
 return scope==="admin"?action==="publish"||action==="revision":action==="submit"||action==="publish"||action==="delete";
}
export function questionListWhere(scope:BulkScope,filter:BulkFilter,userId:string):Prisma.QuestionWhereInput{
 const search=filter.q?{OR:[{code:{contains:filter.q,mode:"insensitive" as const}},{content:{contains:filter.q,mode:"insensitive" as const}}]}:{};
 return scope==="admin"?{status:filter.status||"PUBLISHED",...(filter.topic?{topicId:filter.topic}:{}),...search}:{createdById:userId,...(filter.subject?{subjectId:filter.subject}:{}),...(filter.status?{status:filter.status}:{}),...search};
}
export function eligibleQuestionWhere(scope:BulkScope,filter:BulkFilter,userId:string):Prisma.QuestionWhereInput{
 const base=questionListWhere(scope,filter,userId);
 return scope==="admin"?base:{AND:[base,{status:"DRAFT"}]};
}
export function versionedQuestionWhere(scope:BulkScope,filter:BulkFilter,userId:string,entries:BulkEntry[]):Prisma.QuestionWhereInput{
 return {AND:[eligibleQuestionWhere(scope,filter,userId),{OR:entries.map(([id,version])=>({id,updatedAt:new Date(version)}))}]};
}
// For all-filter selections retain the reviewed versions of rows visible before the fetch.
export function mergeVisibleVersions(all:BulkEntry[],visible:BulkEntry[]):BulkEntry[]{
 const versions=new Map(visible);
 return all.map(([id,version])=>[id,versions.get(id)??version]);
}
export function bulkReturnPath(scope:BulkScope,filter:BulkFilter,message:string){
 const params=new URLSearchParams();
 if(filter.q)params.set("q",filter.q);
 if(scope==="admin"&&filter.topic)params.set("topic",filter.topic);
 if(scope==="admin"&&filter.status)params.set("status",filter.status);
 if(scope==="teacher"){
  if(filter.subject)params.set("subject",filter.subject);
  if(filter.status)params.set("status",filter.status);
 }
 params.set("message",message);
 return (scope==="admin"?"/admin/review":"/guru/soal")+"?"+params;
}

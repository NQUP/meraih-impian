import type {Prisma} from "@prisma/client";

export type MasterKind="level"|"class"|"subject"|"topic";
export class MasterInUse extends Error{constructor(){super("Data masih digunakan. Pindahkan data terkait sebelum menghapusnya.");}}

// Lock the referenced row before counting related records; inserts of new FK
// references cannot race with a delete. Never rely on SET NULL/CASCADE here.
export async function deleteUnusedMaster(tx:Prisma.TransactionClient,kind:MasterKind,id:string){
 await tx.$queryRaw`SELECT 1 AS locked FROM pg_advisory_xact_lock(14628391)`;
 let used:boolean;
 switch(kind){
  case "level":
   await tx.$queryRaw`SELECT id FROM education_levels WHERE id=${id}::uuid FOR UPDATE`;
   used=(await tx.educationLevel.findFirst({where:{id,OR:[{classes:{some:{}}},{subjects:{some:{}}},{questions:{some:{}}},{users:{some:{}}}]},select:{id:true}}))!==null;
   if(used)throw new MasterInUse();
   await tx.educationLevel.delete({where:{id}});return;
  case "class":
   await tx.$queryRaw`SELECT id FROM classes WHERE id=${id}::uuid FOR UPDATE`;
   used=(await tx.class.findFirst({where:{id,OR:[{subjects:{some:{}}},{questions:{some:{}}},{users:{some:{}}}]},select:{id:true}}))!==null;
   if(used)throw new MasterInUse();
   await tx.class.delete({where:{id}});return;
  case "subject":
   await tx.$queryRaw`SELECT id FROM subjects WHERE id=${id}::uuid FOR UPDATE`;
   used=(await tx.subject.findFirst({where:{id,OR:[{topics:{some:{}}},{questions:{some:{}}},{quizzes:{some:{}}},{teacherCurriculum:{some:{}}}]},select:{id:true}}))!==null;
   if(used)throw new MasterInUse();
   await tx.subject.delete({where:{id}});return;
  case "topic":
   await tx.$queryRaw`SELECT id FROM topics WHERE id=${id}::uuid FOR UPDATE`;
   used=(await tx.topic.findFirst({where:{id,OR:[{questions:{some:{}}},{quizzes:{some:{}}},{material:{isNot:null}}]},select:{id:true}}))!==null;
   if(used)throw new MasterInUse();
   await tx.topic.delete({where:{id}});return;
 }
}

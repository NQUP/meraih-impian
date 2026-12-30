import type {Prisma} from "@prisma/client";
export function questionCode(level:string,number:bigint){
 const prefix=level.toUpperCase().replace(/[^A-Z0-9]/g,"").slice(0,16)||"UMUM";
 return "MI-"+prefix+"-"+String(number).padStart(6,"0");
}
// PostgreSQL sequences are atomic across concurrent transactions, never reuse numbers.
// The existence check also protects imported/seeded legacy codes.
export async function nextQuestionCode(db:Prisma.TransactionClient,levelId:string){
 const level=await db.educationLevel.findUniqueOrThrow({where:{id:levelId},select:{name:true}});
 for(;;){
  const [row]=await db.$queryRaw<{number:bigint}[]>`SELECT nextval('question_code_seq') AS number`;
  const code=questionCode(level.name,row.number);
  if(!await db.question.findUnique({where:{code},select:{id:true}}))return code;
 }
}

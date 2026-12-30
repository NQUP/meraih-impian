import "dotenv/config";
import {PrismaClient} from "@prisma/client";
import {mixedBank} from "./content/mixed-bank";
import {questionSchema} from "../lib/validations";
import {questionKey,questionOptions} from "../lib/question-types";
const prisma=new PrismaClient();
async function main(){
 if(process.env.SEED_REVIEW_BANK!=="true")throw new Error("Set SEED_REVIEW_BANK=true untuk menambahkan soal campuran berstatus REVIEW.");
 let created=0;
 for(const unit of mixedBank){
  const level=await prisma.educationLevel.findUniqueOrThrow({where:{name:unit.level}});
  const cls=await prisma.class.findUniqueOrThrow({where:{educationLevelId_name:{educationLevelId:level.id,name:"Kelas "+unit.grade}}});
  const subject=await prisma.subject.upsert({where:{educationLevelId_classId_name:{educationLevelId:level.id,classId:cls.id,name:unit.subject}},update:{},create:{name:unit.subject,educationLevelId:level.id,classId:cls.id}});
  const topic=await prisma.topic.upsert({where:{subjectId_name:{subjectId:subject.id,name:unit.topic}},update:{},create:{subjectId:subject.id,name:unit.topic}});
  for(const [i,item] of unit.questions.entries()){
   const code=`MI-MIX-${unit.key}-${i+1}`;
   if(await prisma.question.findUnique({where:{code},select:{id:true}}))continue;
   const q=questionSchema.parse({...item,code,subjectId:subject.id,topicId:topic.id,educationLevelId:level.id,classId:cls.id,status:"REVIEW",...Object.fromEntries(item.options.map((v,j)=>["option"+String.fromCharCode(65+j),v]))});
   await prisma.question.create({data:{code,content:q.content,questionType:q.questionType,correctAnswer:questionKey(q),explanation:q.explanation,difficulty:q.difficulty,status:"REVIEW",subjectId:subject.id,topicId:topic.id,educationLevelId:level.id,classId:cls.id,options:{create:questionOptions(q)}}});
   created++;
  }
 }
 console.log(created+" soal campuran REVIEW ditambahkan; cek penempatan kelas, kunci, dan pembahasan sebelum terbit.");
}
main().catch(e=>{console.error(e);process.exitCode=1}).finally(()=>prisma.$disconnect());

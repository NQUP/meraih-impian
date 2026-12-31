import "dotenv/config";
import { PrismaClient } from "@prisma/client";
import {expandedLessons} from "./content/expanded-learning";
import { starterLessons } from "./content/starter-learning";
const prisma = new PrismaClient();
const labels=["A","B","C","D"];
const definitions={SD:{description:"Sekolah Dasar",sortOrder:1},SMP:{description:"Sekolah Menengah Pertama",sortOrder:2},SMA:{description:"Sekolah Menengah Atas",sortOrder:3},SMK:{description:"Sekolah Menengah Kejuruan",sortOrder:4}};

async function main(){
  let materials=0,questions=0;
  const expanded=process.argv.includes("--expanded");
  if(expanded&&process.env.SEED_REVIEW_BANK!=="true")throw new Error("Set SEED_REVIEW_BANK=true untuk seed perluasan draf.");
  for(const lesson of expanded?expandedLessons:starterLessons){
    const definition=definitions[lesson.level];
    const level=await prisma.educationLevel.upsert({where:{name:lesson.level},update:{},create:{name:lesson.level,...definition}});
    const cls=await prisma.class.upsert({where:{educationLevelId_name:{educationLevelId:level.id,name:"Kelas "+lesson.grade}},update:{},create:{educationLevelId:level.id,name:"Kelas "+lesson.grade,sortOrder:lesson.grade}});
    const subject=await prisma.subject.upsert({where:{educationLevelId_classId_name:{educationLevelId:level.id,classId:cls.id,name:lesson.subject}},update:{},create:{educationLevelId:level.id,classId:cls.id,name:lesson.subject}});
    const topic=await prisma.topic.upsert({where:{subjectId_name:{subjectId:subject.id,name:lesson.topic}},update:{},create:{subjectId:subject.id,name:lesson.topic}});
    await prisma.$transaction(async tx=>{
      if(!await tx.learningMaterial.findUnique({where:{topicId:topic.id}})){
        await tx.learningMaterial.create({data:{topicId:topic.id,title:lesson.topic,summary:lesson.summary,content:lesson.content,example:lesson.example,status:"REVIEW"}});
        materials++;
      }
      for(const [i,[prompt,answer,distractors,explanation]] of lesson.questions.entries()){
        const code="MI-LRN-"+lesson.key+"-"+String(i+1).padStart(2,"0");
        if(await tx.question.findUnique({where:{code}}))continue;
        const options=[answer,...distractors];
        if(new Set(options).size!==4)throw new Error("Opsi duplikat: "+code);
        const rotation=(i+lesson.grade)%4;
        const ordered=[...options.slice(rotation),...options.slice(0,rotation)];
        await tx.question.create({data:{code,content:prompt,explanation,correctAnswer:labels[ordered.indexOf(answer)],topicId:topic.id,subjectId:subject.id,educationLevelId:level.id,classId:cls.id,difficulty:1,status:"DRAFT",options:{create:ordered.map((v,j)=>({label:labels[j],content:v,isCorrect:v===answer,sortOrder:j+1}))}}});
        questions++;
      }
    });
  }
  console.log(materials+" materi dan "+questions+" soal baru ditambahkan sebagai draf (materi REVIEW). Periksa penempatan kelas, kebenaran dan kelengkapan sebelum terbit.");
}
main().catch(e=>{console.error(e);process.exitCode=1}).finally(()=>prisma.$disconnect());

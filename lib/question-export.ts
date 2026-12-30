import "server-only";
import type {Prisma} from "@prisma/client";
import writeExcelFile from "write-excel-file/node";
import {prisma} from "@/lib/prisma";
import {csvCell,questionHeaders} from "@/lib/csv";

export async function questionExportResponse(where:Prisma.QuestionWhereInput,format:string|null){
 const questions=await prisma.question.findMany({where,orderBy:{code:"asc"},include:{options:true,subject:true,educationLevel:true,class:true,topic:true}});
 const rows=[[...questionHeaders,"subject","level","class","topic","status"],...questions.map(q=>[q.code,q.content,...["A","B","C","D"].map(l=>q.options.find(o=>o.label===l)?.content),q.correctAnswer,q.explanation,q.difficulty,q.semester,q.curriculum,q.questionType,q.options.find(o=>o.label==="E")?.content,q.subject.name,q.educationLevel.name,q.class?.name,q.topic?.name,q.status])];
 if(format==="xlsx"){
  const data=rows.map((row,i)=>row.map(v=>i===0?{value:String(v??""),fontWeight:"bold" as const}:typeof v==="number"?v:String(v??"")));
  const bytes=await writeExcelFile(data,{sheet:"Meraih Impian",stickyRowsCount:1,columns:rows[0].map(()=>({width:24}))}).toBuffer();
  return new Response(new Uint8Array(bytes),{headers:{"Content-Type":"application/vnd.openxmlformats-officedocument.spreadsheetml.sheet","Content-Disposition":'attachment; filename="meraih-impian-questions.xlsx"',"Cache-Control":"no-store"}});
 }
 return new Response("\uFEFF"+rows.map(row=>row.map(csvCell).join(",")).join("\r\n"),{headers:{"Content-Type":"text/csv; charset=utf-8","Content-Disposition":'attachment; filename="meraih-impian-questions.csv"',"Cache-Control":"no-store"}});
}

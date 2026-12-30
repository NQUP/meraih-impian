import writeExcelFile from "write-excel-file/node";
import { csvCell, automaticQuestionHeaders } from "./csv";

// The sample row is deliberately recognizable and should be replaced by the author.
export const questionTemplateRows: (string|number)[][] = [
 [...automaticQuestionHeaders],
 ["Berapa hasil 2 + 3?","3","4","5","6","C","2 + 3 = 5.",1,1,"","SINGLE_CHOICE",""],
 ["Pilih bilangan genap.","2","3","4","5","A,C","2 dan 4 habis dibagi 2.",1,1,"","MULTIPLE_CHOICE",""],
 ["Bumi mengelilingi Matahari.","","","","","A","Bumi mengorbit Matahari.",1,"","","TRUE_FALSE",""],
 ["Berapa jumlah sisi segitiga?","","","","","3 | tiga","Segitiga mempunyai tiga sisi.",1,1,"","SHORT_ANSWER",""]
];

export async function questionTemplateResponse(format:string|null){
 const filename="meraih-impian-template";
 if(format==="xlsx"){
  const data=questionTemplateRows.map((row,i)=>row.map(v=>i===0?{value:String(v),fontWeight:"bold" as const}:v));
  const bytes=await writeExcelFile(data,{sheet:"Meraih Impian",stickyRowsCount:1,columns:automaticQuestionHeaders.map(()=>({width:24}))}).toBuffer();
  return new Response(new Uint8Array(bytes),{headers:{"Content-Type":"application/vnd.openxmlformats-officedocument.spreadsheetml.sheet","Content-Disposition":`attachment; filename="${filename}.xlsx"`,"Cache-Control":"no-store"}});
 }
 return new Response("\uFEFF"+questionTemplateRows.map(row=>row.map(csvCell).join(",")).join("\r\n"),{headers:{"Content-Type":"text/csv; charset=utf-8","Content-Disposition":`attachment; filename="${filename}.csv"`,"Cache-Control":"no-store"}});
}

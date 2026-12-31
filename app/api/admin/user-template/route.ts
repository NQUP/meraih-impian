import {getSession} from "@/lib/auth";
import {userImportHeaders,type UserImportMode} from "@/lib/user-import";
import {csvCell} from "@/lib/csv";
import writeExcelFile from "write-excel-file/node";
export async function GET(req:Request){
 if((await getSession())?.role!=="ADMIN")return new Response("Forbidden",{status:403});
 const p=new URL(req.url).searchParams,mode=p.get("mode");
 if(mode!=="users"&&mode!=="assignments"&&mode!=="curriculum")return new Response("Invalid template",{status:400});
 const headers=[...userImportHeaders[mode as UserImportMode]];
 const base="meraih-impian-"+mode;
 if(p.get("format")==="xlsx"){
  const bytes=await writeExcelFile([headers.map(value=>({value,fontWeight:"bold" as const}))],{sheet:"Template",stickyRowsCount:1,columns:headers.map(()=>({width:26}))}).toBuffer();
  return new Response(new Uint8Array(bytes),{headers:{"content-type":"application/vnd.openxmlformats-officedocument.spreadsheetml.sheet","content-disposition":'attachment; filename="'+base+'.xlsx"',"cache-control":"no-store"}});
 }
 return new Response("\uFEFF"+headers.map(csvCell).join(",")+"\r\n",{headers:{"content-type":"text/csv; charset=utf-8","content-disposition":'attachment; filename="'+base+'.csv"',"cache-control":"no-store"}});
}

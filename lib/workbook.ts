import { readSheet } from "read-excel-file/node";
import { inflateRawSync } from "node:zlib";
import { parseCsv,questionHeaders } from "./csv";
// Check ZIP central-directory size claims before the parser expands the workbook.
// Reject ZIP64 and oversized entries, and cap the entire expanded workbook.
export function checkWorkbookArchive(bytes:Buffer){
 if(bytes.length<22||bytes.readUInt32LE(0)!==0x04034b50)throw new Error("File XLSX tidak valid.");
 let end=-1;
 for(let i=bytes.length-22;i>=Math.max(0,bytes.length-65557);i--){if(bytes.readUInt32LE(i)===0x06054b50&&i+22+bytes.readUInt16LE(i+20)===bytes.length){end=i;break;}}
 if(end<0)throw new Error("Arsip XLSX tidak valid.");
 const count=bytes.readUInt16LE(end+10),size=bytes.readUInt32LE(end+12),offset=bytes.readUInt32LE(end+16);
 if(bytes.readUInt16LE(end+4)!==0||bytes.readUInt16LE(end+6)!==0||count>100||offset+size!==end)throw new Error("Struktur workbook tidak didukung.");
 let pos=offset,total=0;
 for(let i=0;i<count;i++){
  if(pos+46>end||bytes.readUInt32LE(pos)!==0x02014b50)throw new Error("Arsip tidak valid.");
  const expanded=bytes.readUInt32LE(pos+24);
  total+=expanded;if(expanded>2_000_000||total>8_000_000)throw new Error("Workbook terlalu besar setelah diekstrak.");
  const flags=bytes.readUInt16LE(pos+8),method=bytes.readUInt16LE(pos+10),compressed=bytes.readUInt32LE(pos+20),local=bytes.readUInt32LE(pos+42);
  if(flags&1||![0,8].includes(method)||local+30>offset||bytes.readUInt32LE(local)!==0x04034b50)throw new Error("Enkripsi atau format ZIP tidak didukung.");
  const start=local+30+bytes.readUInt16LE(local+26)+bytes.readUInt16LE(local+28);
  if(start+compressed>offset)throw new Error("Ukuran arsip tidak valid.");
  const part=bytes.subarray(start,start+compressed);
  const content=method===8?inflateRawSync(part,{maxOutputLength:Math.max(1,expanded)}):part;
  if(content.length!==expanded)throw new Error("Ukuran arsip tidak sesuai.");
  const name=bytes.subarray(pos+46,pos+46+bytes.readUInt16LE(pos+28)).toString();
  if(/\.xml$/i.test(name)){
   const xml=content.toString("utf8");
   if(/<!DOCTYPE|<!ENTITY/i.test(xml))throw new Error("Deklarasi XML tidak diizinkan.");
   if(/^xl\/worksheets\/[^/]+\.xml$/.test(name)){
    for(const m of xml.matchAll(/<(?:\w+:)?c\b[^>]*\br=["']([A-Z]+)(\d+)["']/g)){
     if(m[1].length>1||m[1]>String.fromCharCode(64+questionHeaders.length)||Number(m[2])>201)throw new Error("Dimensi lembar melebihi template.");
    }
   }
  }
  pos+=46+bytes.readUInt16LE(pos+28)+bytes.readUInt16LE(pos+30)+bytes.readUInt16LE(pos+32);
 }
 if(pos!==end)throw new Error("Struktur workbook tidak valid.");
}
export async function readRows(file:File):Promise<string[][]>{
 if(file.name.toLowerCase().endsWith(".csv"))return parseCsv(await file.text());
 if(!file.name.toLowerCase().endsWith(".xlsx"))throw new Error("Gunakan CSV atau XLSX.");
 const bytes=Buffer.from(await file.arrayBuffer());
 checkWorkbookArchive(bytes);
 const cells=await readSheet(bytes,1,{detailed:true});
 if(!cells.length||cells.length>201||cells.some(row=>row.length>questionHeaders.length))throw new Error("Gunakan template, maksimal 200 soal.");
 const rows:string[][]=[];
 const width=cells[0]?.length??0;
 for(const [i,row] of cells.entries()){
  if(row.slice(width).some(c=>c?.value!=null||c?.formula))throw new Error(`Baris ${i+1}: kolom melebihi template.`);
  const values=Array.from({length:width},(_,j)=>{
   const cell=row[j];const value=cell?.value;
   if(cell?.formula)throw new Error(`Baris ${i+1}: rumus tidak diperbolehkan.`);
   if(value===null||value===undefined)return "";
   if(typeof value==="number"||typeof value==="string")return String(value);
   throw new Error(`Baris ${i+1}: hanya teks dan angka yang diperbolehkan.`);
  });
  if(values.some(v=>v.trim()))rows.push(values);
 }
 return rows;
}

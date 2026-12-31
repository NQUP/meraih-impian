import {z} from "zod";
export const userImportHeaders={
 users:["name","email","role","password","jenjang","kelas"],
 assignments:["teacherEmail","studentEmail"],
 curriculum:["teacherEmail","jenjang","kelas","mataPelajaran"]
} as const;
export type UserImportMode=keyof typeof userImportHeaders;
const email=z.string().trim().email().max(255).transform(v=>v.toLowerCase());
const account=z.object({name:z.string().trim().min(3).max(120),email,role:z.enum(["TEACHER","STUDENT"]),password:z.string().min(12).max(72).refine(v=>new TextEncoder().encode(v).length<=72),jenjang:z.string().trim().max(50),kelas:z.string().trim().max(50)});
const assignment=z.object({teacherEmail:email,studentEmail:email});
const curriculum=z.object({teacherEmail:email,jenjang:z.string().trim().min(1).max(50),kelas:z.string().trim().max(50),mataPelajaran:z.string().trim().min(1).max(100)});
export type UserImportRow= z.infer<typeof account>;
export type AssignmentImportRow=z.infer<typeof assignment>;
export type CurriculumImportRow=z.infer<typeof curriculum>;
export function parseUserImport(mode:"users",rows:string[][]):UserImportRow[];
export function parseUserImport(mode:"assignments",rows:string[][]):AssignmentImportRow[];
export function parseUserImport(mode:"curriculum",rows:string[][]):CurriculumImportRow[];
export function parseUserImport(mode:UserImportMode,rows:string[][]){
 const headers=userImportHeaders[mode];
 if(!rows.length||rows[0].length!==headers.length||headers.some((h,i)=>rows[0][i].trim()!==h))throw new Error("Kolom file tidak sesuai template yang dipilih.");
 const max=mode==="users"?30:200;
 if(rows.length<2||rows.length>max+1)throw new Error("Isi 1–"+max+" baris data.");
 const seen=new Set<string>(),passwords=new Set<string>();
 return rows.slice(1).map((row,i)=>{
  if(row.length!==headers.length)throw new Error("Baris "+(i+2)+": jumlah kolom tidak sesuai.");
  const data=Object.fromEntries(headers.map((h,j)=>[h,row[j]]));
  const parsed=mode==="users"?account.safeParse(data):mode==="assignments"?assignment.safeParse(data):curriculum.safeParse(data);
  if(!parsed.success)throw new Error("Baris "+(i+2)+": periksa kolom "+parsed.error.issues[0].path.join(".")+".");
  const d=parsed.data;
  const key="email" in d?d.email:"studentEmail" in d?d.teacherEmail+"|"+d.studentEmail:[d.teacherEmail,d.jenjang,d.kelas,d.mataPelajaran].join("|");
  if(seen.has(key))throw new Error("Baris "+(i+2)+": data duplikat dalam file.");
  seen.add(key);
  if("password" in d){if(passwords.has(d.password))throw new Error("Baris "+(i+2)+": gunakan kata sandi berbeda untuk setiap akun.");passwords.add(d.password);}
  if("role" in d&&d.role==="TEACHER"&&(d.jenjang||d.kelas))throw new Error("Baris "+(i+2)+": jenjang dan kelas hanya untuk siswa.");
  if("role" in d&&d.kelas&&!d.jenjang)throw new Error("Baris "+(i+2)+": isi jenjang untuk kelas yang dipilih.");
  return d;
 });
}

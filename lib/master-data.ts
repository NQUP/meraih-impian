import {z} from "zod";
export const masterTabs={level:"Jenjang",class:"Kelas",subject:"Mata pelajaran",topic:"Topik"} as const;
export type MasterTab=keyof typeof masterTabs;
export function masterTab(value:unknown):MasterTab{
 return typeof value==="string"&&Object.hasOwn(masterTabs,value)?value as MasterTab:"level";
}
const uuid=z.string().uuid("Pilih data yang valid.");
const base=z.object({id:uuid.or(z.literal("")).optional(),description:z.string().trim().optional().default("")});
const order=z.coerce.number().int("Urutan harus bilangan bulat.").min(0,"Urutan minimal 0.").max(2147483647,"Urutan terlalu besar.");
export const masterSchema=z.discriminatedUnion("kind",[
 base.extend({kind:z.literal("level"),name:z.string().trim().min(1,"Nama jenjang wajib diisi.").max(50),sortOrder:order}),
 base.extend({kind:z.literal("class"),name:z.string().trim().min(1,"Nama kelas wajib diisi.").max(50),educationLevelId:uuid,sortOrder:order}),
 base.extend({kind:z.literal("subject"),name:z.string().trim().min(1,"Nama mata pelajaran wajib diisi.").max(100),educationLevelId:uuid,classId:uuid.or(z.literal("")).optional()}),
 base.extend({kind:z.literal("topic"),name:z.string().trim().min(1,"Nama topik wajib diisi.").max(150),subjectId:uuid})
]);

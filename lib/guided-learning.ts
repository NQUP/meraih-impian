export const dateWib=(date:Date)=>date.toLocaleString("id-ID",{timeZone:"Asia/Jakarta",dateStyle:"medium",timeStyle:"short"})+" WIB";
export function pageNumber(value:unknown){const n=Number(value??1);return Number.isSafeInteger(n)&&n>0?Math.min(n,100000):1;}
export function cleanQuery(value:unknown){return typeof value==="string"?value.trim().slice(0,100):"";}
type TaskState="completed"|"in_progress"|"overdue"|"cancelled"|"pending";
export function taskState(task:{dueAt:Date;cancelledAt:Date|null},attempt:{status:string}|null|undefined,now:Date):TaskState{
 if(attempt?.status==="COMPLETED")return "completed";
 if(attempt?.status==="IN_PROGRESS")return "in_progress";
 if(task.cancelledAt)return "cancelled";
 if(task.dueAt<=now)return "overdue";
 return "pending";
}
export const taskLabels:Record<TaskState,{label:string;style:string}> = {
 completed:{label:"Selesai",style:"bg-emerald-50 text-emerald-800"},
 in_progress:{label:"Sedang dikerjakan",style:"bg-teal-50 text-teal-800"},
 overdue:{label:"Lewat tenggat",style:"bg-rose-50 text-rose-800"},
 cancelled:{label:"Dibatalkan",style:"bg-slate-100 text-slate-600"},
 pending:{label:"Belum dikerjakan",style:"bg-amber-50 text-amber-800"},
};
export function safeNotificationPath(path:string){
 return /^\/(?:tugas\/[a-f0-9-]{36}|guru\/soal(?:\?edit=[a-f0-9-]{36})?|guru\/materi(?:\?edit=[a-f0-9-]{36})?|guru\/tugas\/[a-f0-9-]{36}|admin\/review|admin\/materi|notifikasi|bantuan|tentang#bantuan)$/.test(path)?path:"/notifikasi";
}

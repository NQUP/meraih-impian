import "server-only";
import type {Prisma} from "@prisma/client";
export async function notifyAdmins(tx:Prisma.TransactionClient,title:string,body:string,href:"/admin/review"|"/admin/materi"){
 const admins=await tx.user.findMany({where:{role:"ADMIN",disabledAt:null},select:{id:true}});
 if(admins.length)await tx.notification.createMany({data:admins.map(a=>({userId:a.id,title,body,href}))});
}

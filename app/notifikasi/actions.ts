"use server";
import {redirect} from "next/navigation";
import {revalidatePath} from "next/cache";
import {z} from "zod";
import {requireUser} from "@/lib/auth";
import {prisma} from "@/lib/prisma";
import {safeNotificationPath} from "@/lib/guided-learning";
export async function openNotification(form:FormData){
 const user=await requireUser(),id=z.string().uuid().safeParse(form.get("id"));
 if(!id.success)redirect("/notifikasi");
 const n=await prisma.notification.findFirst({where:{id:id.data,userId:user.id},select:{href:true}});
 if(!n)redirect("/notifikasi");
 await prisma.notification.updateMany({where:{id:id.data,userId:user.id,readAt:null},data:{readAt:new Date()}});
 revalidatePath("/","layout");redirect(safeNotificationPath(n.href));
}
export async function markAllRead(){
 const user=await requireUser();
 await prisma.notification.updateMany({where:{userId:user.id,readAt:null},data:{readAt:new Date()}});
 revalidatePath("/","layout");
}

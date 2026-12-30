"use server";
import {redirect} from "next/navigation";
import {revalidatePath} from "next/cache";
import {Prisma} from "@prisma/client";
import {requireAdmin} from "@/lib/auth";
import {prisma} from "@/lib/prisma";
import {BulkPackageError,executeBulkPackages} from "@/lib/bulk-packages";

export async function submitBulkPackages(_previous:{error:string},form:FormData):Promise<{error:string}>{
 const admin=await requireAdmin();
 let result;
 try{
  result=await executeBulkPackages(prisma,admin.id,{options:{level:form.get("level"),size:form.get("size")},keys:form.getAll("keys"),status:form.get("status")});
 }catch(error){
  if(error instanceof BulkPackageError)return {error:error.message};
  if(error instanceof Prisma.PrismaClientKnownRequestError&&["P2002","P2034","P2028"].includes(error.code))return {error:"Data sedang berubah atau transaksi sibuk. Muat ulang pratinjau dan coba lagi."};
  console.error("Paket massal gagal",error);
  return {error:"Paket belum berhasil diproses. Tidak ada perubahan yang disimpan; coba lagi."};
 }
 revalidatePath("/","layout");
 const message=[result.created?result.created+" paket baru "+(form.get("status")==="PUBLISHED"?"diterbitkan":"disimpan sebagai draf"):"",result.published?result.published+" paket draf diterbitkan":""].filter(Boolean).join(". ")+".";
 redirect("/admin/paket?"+new URLSearchParams({message}));
}

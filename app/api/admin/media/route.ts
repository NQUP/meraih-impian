import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
export async function POST(request:Request){
 const user=await getSession();
 if(user?.role!=="ADMIN")return Response.json({error:"Forbidden"},{status:403});
 const length=Number(request.headers.get("content-length")??0);
 if(length>750000)return Response.json({error:"File terlalu besar"},{status:413});
 const form=await request.formData().catch(()=>null);
 const file=form?.get("file");
 if(!(file instanceof File)||!file.size||file.size>500000)return Response.json({error:"Maksimal 500 KB"},{status:400});
 const bytes=Buffer.from(await file.arrayBuffer());
 const png=bytes.subarray(0,8).equals(Buffer.from([137,80,78,71,13,10,26,10]));
 const jpeg=bytes[0]===0xff&&bytes[1]===0xd8&&bytes[2]===0xff;
 const webp=bytes.subarray(0,4).toString()==="RIFF"&&bytes.subarray(8,12).toString()==="WEBP";
 const mimeType=png?"image/png":jpeg?"image/jpeg":webp?"image/webp":null;
 if(!mimeType||file.type!==mimeType)return Response.json({error:"Hanya PNG, JPEG, atau WebP yang valid."},{status:400});
 const media=await prisma.questionMedia.create({data:{mimeType,data:bytes},select:{id:true}});
 return Response.json({url:`/api/media/${media.id}`});
}

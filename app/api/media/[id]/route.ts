import { prisma } from "@/lib/prisma";
import { z } from "zod";
export async function GET(_request:Request,{params}:{params:Promise<{id:string}>}){
 const {id}=await params;if(!z.string().uuid().safeParse(id).success)return new Response(null,{status:404});
 const media=await prisma.questionMedia.findUnique({where:{id}});
 if(!media)return new Response(null,{status:404});
 return new Response(new Uint8Array(media.data),{headers:{"Content-Type":media.mimeType,"Content-Length":String(media.data.length),"X-Content-Type-Options":"nosniff","Cache-Control":"public,max-age=86400","Content-Security-Policy":"default-src 'none'"}});
}

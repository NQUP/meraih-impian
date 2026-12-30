import {getSession} from "@/lib/auth";
import {prisma} from "@/lib/prisma";
export async function GET(){
 const user=await getSession();if(!user)return new Response("Unauthorized",{status:401,headers:{"Cache-Control":"no-store"}});
 const avatar=await prisma.profileAvatar.findUnique({where:{userId:user.id}});
 if(!avatar)return new Response("Not found",{status:404,headers:{"Cache-Control":"no-store"}});
 return new Response(new Uint8Array(avatar.data),{headers:{"Content-Type":avatar.mimeType,"Cache-Control":"private, no-store","X-Content-Type-Options":"nosniff","Content-Security-Policy":"default-src 'none'"}});
}

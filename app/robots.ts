import type { MetadataRoute } from "next";
export default function robots():MetadataRoute.Robots{
 const base=process.env.APP_URL;
 return {rules:{userAgent:"*",allow:"/",disallow:["/admin","/api","/dashboard","/profil","/hasil","/favorit","/perkembangan","/tugas","/notifikasi","/guru","/voucher","/latihan/*/ranking","/login","/registrasi","/reset-password","/lupa-password","/verifikasi-email","/latihan/*/kerjakan"]},...(base?{sitemap:new URL("/sitemap.xml",base).href}:{})};
}

import {redirect} from "next/navigation";
import {requireUser} from "@/lib/auth";
import {PackageManager,type PackageParams} from "@/components/package-manager";
export default async function Packages({searchParams}:{searchParams:Promise<PackageParams>}){
 const user=await requireUser();if(user.role!=="TEACHER")redirect("/dashboard");return <PackageManager userId={user.id} teacher params={await searchParams}/>;
}

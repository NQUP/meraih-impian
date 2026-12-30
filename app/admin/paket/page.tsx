import {requireAdmin} from "@/lib/auth";
import {PackageManager,type PackageParams} from "@/components/package-manager";
export default async function Packages({searchParams}:{searchParams:Promise<PackageParams>}){
 const user=await requireAdmin();return <PackageManager userId={user.id} teacher={false} params={await searchParams}/>;
}

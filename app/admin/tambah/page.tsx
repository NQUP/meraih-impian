import {redirect} from "next/navigation";
import {requireAdmin} from "@/lib/auth";
import {masterTab} from "@/lib/master-data";
export default async function AddMasterDataPage({searchParams}:{searchParams:Promise<{tab?:string}>}){
 await requireAdmin();
 redirect("/admin/master?"+new URLSearchParams({tab:masterTab((await searchParams).tab),baru:"1"}));
}

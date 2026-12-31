import {requireUser} from "@/lib/auth";
import {redirect} from "next/navigation";
import {ContentAnalytics} from "@/components/content-analytics";
export default async function Page(){const actor=await requireUser();if(actor.role!=="TEACHER")redirect("/dashboard");return <ContentAnalytics actor={actor}/>;}

import {requireAdmin} from "@/lib/auth";
import {ContentAnalytics} from "@/components/content-analytics";
export default async function Page(){return <ContentAnalytics actor={await requireAdmin()}/>;}

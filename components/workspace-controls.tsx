import Link from "next/link";
export function PageNav({page,total,limit,href}:{page:number;total:number;limit:number;href:(page:number)=>string}){
 return <nav aria-label="Paginasi" className="mt-4 flex flex-wrap items-center justify-between gap-2"><p className="text-sm text-slate-500">{total?Math.min((page-1)*limit+1,total):0}–{Math.min(page*limit,total)} dari {total}</p><div className="flex gap-2">{page>1&&<Link href={href(page-1)} className="btn btn-outline-secondary btn-sm">Sebelumnya</Link>}{page*limit<total&&<Link href={href(page+1)} className="btn btn-outline-primary btn-sm">Berikutnya</Link>}</div></nav>;
}
export function Feedback({message,error}:{message?:string;error?:string}){
 return <>{error&&<p role="alert" className="alert alert-danger mt-4">{error}</p>}{message&&<p role="status" className="alert alert-success mt-4">{message}</p>}</>;
}

import Link from "@/components/navigation-link";

export function PageNav({page,total,limit,href}:{page:number;total:number;limit:number;href:(page:number)=>string}){
 const last=Math.max(1,Math.ceil(total/limit));
 if(total===0)return null;
 return <nav aria-label="Paginasi" className="workspace-pagination"><p className="text-sm text-slate-500">{page<=last?`${(page-1)*limit+1}–${Math.min(page*limit,total)} dari ${total}`:`0 dari ${total}`}</p><div className="flex flex-wrap items-center gap-2">{page>1&&<Link href={href(Math.min(page-1,last))} className="btn btn-outline-secondary btn-sm">Sebelumnya</Link>}<span className="text-xs text-slate-500">Halaman {Math.min(page,last)} / {last}</span>{page<last&&<Link href={href(page+1)} className="btn btn-outline-primary btn-sm">Berikutnya</Link>}</div></nav>;
}
export function Feedback({message,error}:{message?:string;error?:string}){
 return <>{error&&<p role="alert" className="alert alert-danger">{error}</p>}{message&&!error&&<p role="status" className="alert alert-success">{message}</p>}</>;
}
export function BackLink({href,children}:{href:string;children:React.ReactNode}){
 return <Link className="workspace-back-link" href={href}><i className="fa-solid fa-arrow-left" aria-hidden="true"/>{children}</Link>;
}
export function StatusBadge({status}:{status:string}){
 const labels:Record<string,[string,string]>={DRAFT:["Draf","text-bg-secondary"],REVIEW:["Menunggu review","text-bg-warning"],PUBLISHED:["Terbit","text-bg-success"],ACTIVE:["Aktif","text-bg-success"],DISABLED:["Nonaktif","text-bg-secondary"]};
 const [label,style]=labels[status]??[status,"text-bg-light"];
 return <span className={"badge "+style}>{label}</span>;
}

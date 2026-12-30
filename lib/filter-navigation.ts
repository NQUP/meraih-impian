// GET forms replace the query rather than retaining stale page/search values.
// URLSearchParams.append preserves repeated checkbox values (e.g. difficulty).
export function filterDestination(current:string,action:string,entries:Iterable<[string,FormDataEntryValue]>){
 const base=new URL(current),target=new URL(action||base.pathname,base);
 if(target.origin!==base.origin)return null;
 const params=new URLSearchParams();
 for(const [name,value] of entries){if(typeof value==="string")params.append(name,value);}
 target.search=params.toString();
 return target.pathname+target.search+target.hash;
}

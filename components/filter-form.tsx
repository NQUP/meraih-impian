"use client";

import {createContext,useTransition,type FormEvent,type ReactNode} from "react";
import {useRouter,usePathname,useSearchParams} from "next/navigation";
import {filterDestination} from "@/lib/filter-navigation";

// GET-only search/filter forms. Native action still works before hydration.
export const FilterPendingContext=createContext(false);

export function FilterForm({action="",className,children}:{action?:string;className?:string;children:ReactNode}){
 const router=useRouter();
 const pathname=usePathname(),query=useSearchParams();
 const [pending,startTransition]=useTransition();
 function submit(event:FormEvent<HTMLFormElement>){
  event.preventDefault();
  if(pending)return;
  const form=event.currentTarget;
  const submitter=(event.nativeEvent as SubmitEvent).submitter;
  const target=filterDestination(window.location.href,action,new FormData(form,submitter));
  if(target!==null)startTransition(()=>router.push(target));
 }
 return <FilterPendingContext.Provider value={pending}><form key={pathname+"?"+query.toString()} method="get" action={action||undefined} className={className} onSubmit={submit} aria-busy={pending}>{children}</form></FilterPendingContext.Provider>;
}
